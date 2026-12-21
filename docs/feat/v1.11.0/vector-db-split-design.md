# 向量分库与存储管理设计（第一阶段）

> 状态：设计已确认（待实现）
> 目标：解决 #103 的 `novel-agent.db` 膨胀问题，让向量索引不随数据目录同步，并提供可解释的存储统计与维护入口。
> 本阶段不做向量库位置切换。

## 1. 结论摘要

- 向量索引从 `novel-agent.db` 拆到独立的 `novel-vectors.db`。
- 向量库默认放机器本地的 `goink-local` 持久数据目录，不放在 DataDir 里，避免被 Google Drive / OneDrive 同步。
- 旧库里的向量通过 ATTACH 直拷到新库，不重新跑 embedding；单本失败才回退为重建。
- 向量分库注册进现有 `migrate.Run` 的 `PostDBMigrationSteps`，状态记录在 `migrate_state`；迁移标记为 `NonFatal`，失败不阻塞启动。
- 迁移完成后自动执行一次 VACUUM 回收主库空间；失败非致命，设置页保留“压缩主库”手动兜底。
- 设置页新增“存储”：统计 DataDir 各分类、每本小说大小、向量库大小；每本小说提供“重建索引”（复用现有 `RebuildNovelIndex`），并提供“压缩主库”。
- 启动失败可降级：向量库打不开时回退到主库，搜索仍可用。

## 2. 背景与现状

本机 `~/Goink/novel-agent.db` 实测 118.34 MB，`dbstat` 统计：

| 类别 | 占用 | 占比 |
|---|---|---|
| 向量索引（9 张 `vec_novel_*` 含 shadow 表） | 101.73 MB | 86.0% |
| `messages`（含索引） | 12.29 MB | 10.4% |
| `operation_log` | 1.64 MB | 1.4% |
| 其余业务表 | 约 2.7 MB | 2.2% |

本机 DataDir 其他目录：

| 目录/文件 | 大小 |
|---|---|
| `backups/` | 147 MB |
| `novels/` | 63 MB |
| `models/` | 23 MB |
| `runtime/` | 22 MB |
| `attachments/` | 20 MB |
| `goink.log` | 5.8 MB |

单本小说内部（以 novel 13 为例，总计 19 MB）：`chapters/` 11 MB，`.git/` 7.9 MB，其余接近 0。

结论：向量是最大项；小说正文与 git 历史是第二梯队；迁移备份、附件、模型也不小。存储统计必须按“DataDir 分类 + 每本小说细分”展示，否则用户看不出空间去哪了。

## 3. 存储位置

### 3.1 主库与向量库

| 数据 | 位置 |
|---|---|
| 主库 | `{DataDir}/novel-agent.db`（不变） |
| 向量库 | `goink-local/<hash>/vectors/novel-vectors.db`（机器本地） |

向量库目录按平台：

| 平台 | 目录 |
|---|---|
| Windows | `%LOCALAPPDATA%\goink-local\<hash>\vectors\` |
| Linux | `$XDG_DATA_HOME/goink-local/<hash>/vectors/`，默认 `~/.local/share/goink-local/<hash>/vectors/` |
| macOS | `~/Library/Application Support/goink-local/<hash>/vectors/` |

`<hash>` 为 DataDir 绝对路径规范化后的短哈希（SHA-256 前 8 位十六进制；Windows 先转小写），用于隔离多个 DataDir，避免 `vec_novel_N` 表互相污染。

选择理由：

- 这些目录是“持久应用数据”，不是 cache；系统不会自动清理，也不是 Roaming。
- 不在 OneDrive / Google Drive / iCloud 的默认同步根里。
- 不建软链接，应用直接按路径打开，避免 Windows 权限和同步客户端对 reparse point 的不确定行为。

### 3.2 回退

- `LOCALAPPDATA` / `XDG_DATA_HOME` / 用户主目录不可用时，回退到 `{DataDir}/vectors/`，保证功能可用。
- 回退时日志告警；设置页显示实际路径。

### 3.3 命名

父目录统一 `goink-local`，类别子目录 `vectors`，文件名 `novel-vectors.db`；全部小写连字符，三个平台写同一个名字。

### 3.4 本地数据父目录

`goink-local` 是“机器本地、不参与同步”的通用父目录，当前只放向量：

- `goink-local/<hash>/vectors/`：向量索引；
- 未来同类数据直接加子目录，例如 `cache/`（缩略图、临时导出）、`search/`（独立全文索引）；
- 不绑定 DataDir 的本机数据可以放 `goink-local/global/`；
- `<hash>` 按 DataDir 生成，一个 DataDir 的本机数据集中在同一个 `<hash>` 下，便于清理和迁移；
- 这个目录定位是“本机数据、可重建/可丢”；不可重建的重要数据不要放这里，需要单独的备份策略。

存储统计把 `goink-local` 单独列为“本地数据”，标注不参与同步、可重建。

## 4. 启动与关闭流程

现有启动顺序见 `app/handler.go` 的 `initWithConfig`：主库打开 → `migrate.Run` → 创建 stores → 异步初始化向量。Wails 的 `OnStartup` 在独立 goroutine 中执行，窗口和前端可以先渲染初始化页（`StartupOverlay` 的“正在准备数据”），因此启动阶段做同步工作不会卡 UI 线程。

新顺序：

1. 主库打开。
2. 在 `migrate.Run` 之前，把向量分库注册成一个普通 migration：
   - `Name: "vector-db-split"`
   - `RequiresBackup: false`
   - `NonFatal: true`
   - `PostDBMigrationSteps: []engine.Step{...}`
   - 注册必须幂等（`RetryStartup` 会再次执行 `initWithConfig`）。
3. `migrate.Run`：
   - 现有主库 schema 版本迁移；
   - 最终 `db.AutoMigrate(models...)`；
   - 按注册顺序执行所有 migration 的 `PostDBMigrationSteps`，其中最后一个是向量分库；
   - 向量分库包含两个 step：`1-copy-legacy-vectors` 调 `rag.MigrateLegacyVectors`，`2-vacuum-main` 回收主库空间；`migrate_state` 分别记录 `running/done/failed`；
   - 失败时如果 `NonFatal` 为 true，只记日志并继续，不让启动失败。
4. 打开向量库（WAL、`MaxOpenConns(1)`）。
5. 创建 stores、启动 activity 等。
6. 异步初始化（保持现状）：embedder → `rag.InitVectorStore(vectorSQL, embedder)` → `InitRefreshQueue` → `Start` → `RebuildAll`（只做覆盖度检查）。
7. `PhaseReady`。
8. 关闭顺序：停止 RefreshQueue → 关闭向量库 → 关闭主库；`sqlite_vec.Cancel()` 只在最后调用一次。

启动进度：

- 复用现有 `StartupOverlay`（“正在准备数据”）；
- 给 `StartupState` 增加可选 `message` 字段（或单独 `startup:progress` 事件），显示“正在迁移向量索引 3/9”；
- 不把迁移失败写进 `StartupState.error`，那是 `PhaseFailed` 专用字段。

失败降级：

- 迁移失败：`migrate_state` 记录 `failed` + 错误；日志告警；继续启动；下次启动自动重试；
- 向量库目录不可写或打开失败：用主库的 `*sql.DB` 初始化 VectorStore（旧行为），搜索可用；
- embedder 加载失败：搜索不可用，但迁移/统计不受影响；
- 单本迁移失败：保留主库旧表，下次重试，或由用户在存储页触发重建。

## 5. 迁移设计

### 5.1 与 migrate 体系的关系

向量分库**直接注册进现有 `migrate.Run`**，使用 `Migration.PostDBMigrationSteps`：

> `PostDBMigrationSteps` 用于不依赖历史 schema 的迁移，新库也会执行；与数据库步骤共用 `migrate_state`，Key 不可重复；外部资源的备份由步骤负责。

`migrate.Run` 的执行顺序本来就是：

1. 逐组执行 `PreSchemaSteps` → `AutoMigrate` → `PostSchemaSteps`；
2. 最终 `db.AutoMigrate(models...)`；
3. 按注册顺序执行所有 migration 的 `PostDBMigrationSteps`。

向量分库放在第 3 步，正好在 stores/activity 启动之前、所有 schema 迁移之后。

### 5.2 为什么不放数据库阶段

- 它不是主库 schema 变更，不需要 `PreSchemaSteps` / `AutoMigrate` / `PostSchemaSteps`；
- 它依赖的不是历史 schema，而是主库里现存的 `vec_novel_*` 派生表；
- 放到 `PostDBMigrationSteps` 可以复用现成的状态机、执行顺序和“新库也执行”的语义。

### 5.3 通用字段：是否阻塞启动

在 `engine.Migration` 上增加通用字段 `NonFatal bool`：

- 零值 `false`，保持现有迁移“失败即启动失败”的行为；
- 显式设置为 `true` 的 migration，任何 step 失败时 `migrate.Run` 只记日志并继续，不返回 error；
- `RunSteps` 仍然写 `migrate_state = failed` + error，下次启动因为状态不是 `done` 会重试；
- 约束：只给“可选/派生数据”迁移使用；schema 迁移保持 `false`，避免 schema 半迁移还继续启动。

`migrate.Run` 需要在这两个执行点判断 `NonFatal`：

- 数据库阶段 `RunSteps` 失败；
- `PostDBMigrationSteps` 阶段 `RunSteps` 失败。

### 5.4 依赖方向与注册

`migrate` **不 import `rag`**：

- `app` 在 `migrate.Run` 之前注册 migration；
- step 是 `app` 提供的私有适配器，实现 `engine.Step`（`Key()` / `Run(db, log)`），在 `Run` 里调用 `rag.MigrateLegacyVectors(ctx, mainSQL, vectorPath, log)`；
- `migrate` / `engine` 只看到 `engine.Step` 接口；
- `rag` 也不 import `migrate`。

依赖方向：

```text
app → migrate/engine (注册 migration、Step)
app → rag            (注入迁移回调)
migrate/engine       (不依赖 rag)
rag                  (不依赖 migrate)
```

注册必须幂等：按 `Name` 检查 `engine.Registry` 是否已存在，避免 `RetryStartup` 重复注册。

### 5.5 step 类型

`engine.Migration` 有四类 step：

| 字段 | 执行时机 | 典型用途 |
|---|---|---|
| `PreSchemaSteps` | 本组 schema 对齐之前 | 历史字段改名、旧数据预处理 |
| `SchemaStep` | 本组冻结模型的 `AutoMigrate` | 对齐本组 schema |
| `PostSchemaSteps` | 本组 schema 对齐之后 | 数据重写、文件迁移、删旧列 |
| `PostDBMigrationSteps` | 所有 DB 迁移 + 最终 `AutoMigrate` 之后 | 不依赖历史 schema 的迁移；新库也会执行 |

向量分库属于 `PostDBMigrationSteps`。

### 5.6 迁移算法

1. 扫描主库 `sqlite_master`，只取纯 `vec_novel_<id>` 表，排除 `_chunks`、`_rowids`、`_vector_*`、`_metadat*` 等 shadow 表。
2. 每本校验列：`embedding`、`chunk_id`、`content`、`chunk_type`、`chapter_id`、`chunk_index`、`start_position`。
   - 旧 schema（缺 `start_position` 或仍有 `chapter_number`）不拷贝，直接丢弃旧表，交给 `RebuildAll`。
3. 拷贝前用 `块数 × 2KB + SUM(LENGTH(content))` 估算目标向量库体积，检查向量库所在分区剩余空间；不足直接失败，保留旧表。
4. 从现有连接池借一条 `*sql.Conn`，执行一次 `ATTACH DATABASE <向量库路径> AS vec`，整个迁移复用这条连接。
4. 在新 schema 建同名 vec0 表，执行列对列的 `INSERT INTO vec.vec_novel_N ... SELECT ... FROM main.vec_novel_N`。
5. 校验旧表与新表行数。
6. 校验通过后 `DROP TABLE main.vec_novel_N`；失败则删除新表、保留旧表并返回错误，由 `RunSteps` 记录 `failed`。
7. 全部小说处理完后 `DETACH`，释放 `Conn`。
8. 第二个 post-DB step `2-vacuum-main`：`PRAGMA wal_checkpoint(TRUNCATE)` → 读 `PRAGMA freelist_count`；为 0 跳过，否则执行 `VACUUM`。

连接策略：

- 从现有池借连接：`sqlDB.Conn(ctx)`，不自己 `sql.Open` 新连接，不绕开 `MaxOpenConns=1`；
- 整个拷贝 step 持有一条 `*sql.Conn`，ATTACH 一次，按小说顺序拷贝，结束时 DETACH + `Close()`；
- 不要在持有 `Conn` 期间调用 gorm：`engine.RunSteps` 在 step 前后要写 `migrate_state`，池里只有一条连接，会死锁；
- 每条 `INSERT ... SELECT` 单本自动提交，避免长时间事务；SQLite 写串行，第二个连接不会提高吞吐，只会增加锁竞争。

注意：`vec0` 的 shadow 表创建和写入都带 schemaName，已用同版本 go-sqlite3 + sqlite-vec 验证 ATTACH + `INSERT ... SELECT` 可用，KNN 结果与旧表一致。

### 5.7 幂等、状态与中断

主库处于 WAL 模式，SQLite 跨 attached database 的事务不是原子的。因此迁移不能假设“一次事务全部成功”，必须幂等：

- 如果旧表和新表同时存在：比较行数；新表 ≥ 旧表则删旧表，否则删新表重拷；
- 如果只有新表：视为已完成；
- 如果只有旧表：重新拷贝；
- 每条 `INSERT ... SELECT` 单本自动提交，应用中途退出只影响当前本，下次启动继续；
- 全部校验通过前不删旧表，避免丢数据。

`migrate_state` 是迁移的权威记录：

- step 成功后才写 `done`；失败写 `failed` + `error`；
- 如果应用在拷贝中退出，状态停留在 `running`，下次启动重跑；
- 快速预检（目录可写、磁盘空间、schema）失败时直接返回，避免每次启动都做长时间无效拷贝；
- `NonFatal` 只影响本次启动是否继续，不影响状态写入和下次重试。

### 5.8 与 RebuildAll 的关系

- 直拷成功：向量已存在，`RebuildAll` 只做覆盖度检查（补缺失章节、清孤儿），不重新 embedding。
- 旧 schema 或拷贝失败：旧表被丢弃/保留，`RebuildAll` 对该本做全量索引；这是回退路径，不是默认路径。
- 向量库被删除：启动时重建文件，`RebuildAll` 自动全量索引。

### 5.9 备份

- 向量分库设置 `RequiresBackup: false`，不触发升级备份。
- 它只读/删 `vec_novel_*`（派生索引）和写新的向量库文件，不碰 `chapters`、`novels` 和业务表。
- 拷贝校验通过后才 DROP 旧表；失败保留旧表；即使向量全丢，也能从章节文件重建。
- 如果本次升级同时触发了其他 `RequiresBackup` 迁移，备份仍会在所有迁移之前发生，并包含旧向量；这是既有迁移的备份，不是向量分库要求的。
- 迁移完成后自动执行 `2-vacuum-main`：先 `wal_checkpoint(TRUNCATE)`，freelist 为 0 则跳过，否则 VACUUM；失败由 `NonFatal` 记录并留待下次启动重试。
- 设置页仍保留“压缩主库”按钮，作为自动 VACUUM 失败或后续维护的手动兜底。

## 6. 存储统计

### 6.1 统计口径

**总览**

- DataDir 总大小；
- 主库（含 `-wal`/`-shm`）、主库页大小、空闲可回收页；
- 向量库（含 `-wal`/`-shm`，按实际路径）；
- 本地数据目录 `goink-local`（含未来其他本机数据）；
- DataDir 分区剩余；临时目录剩余仅用于 VACUUM 预检，默认不在 UI 展示；
- 其他。

**DataDir 分类**

| 分类 | 说明 |
|---|---|
| 主库 | `novel-agent.db` + WAL/SHM |
| `novels/` | 所有小说目录合计 |
| `attachments/` | 聊天附件 |
| `backups/` | 迁移备份（按备份目录列出） |
| `models/` | ONNX 模型 |
| `runtime/` | 运行时（ONNX、git） |
| 日志 | `goink.log` 及轮转文件 |
| `user/` | 头像等 |
| 其他 | 根目录零散文件（epub/md 等） |

**每本小说**

对 `novels/{id}/` 做一次递归遍历，按一级子项分类：

| 分类 | 说明 |
|---|---|
| 正文与大纲 | `chapters/`、`outlines/`、`volumes/`、`plans/`、`goink.md` |
| git 历史 | `.git/` |
| 技能/素材 | `skills/`、`style_samples/` |
| 其他 | 封面、零散文件 |

展示每本小说的标题（主库读取）、总大小、上述分类；按总大小降序。

**向量**

- 向量库文件大小（精确）；
- 每本小说块数与估算占用：块数 × 2 KB（512 维 float32）+ `metadatatext01` 正文字节；
- 标注“估算”，因为 `mattn/go-sqlite3` 未编译 `dbstat`，拿不到逐表精确页数。

**配置目录**

`~/.goink/` 单独展示：配置文件、加密的 LLM/MCP 配置、`skills/`、`style_samples/`。它不在 DataDir 下，但属于用户数据。

### 6.2 实现口径

- 文件大小用 `os.Stat` / `os.FileInfo.Size()`；目录用 `filepath.WalkDir`，不跟随符号链接。
- 主库分类用 SQL 估算：
  - `messages`：`SUM(LENGTH(CAST(content AS BLOB)) + LENGTH(CAST(thinking_content AS BLOB)) + LENGTH(CAST(extra_metadata AS BLOB)))`；
  - `operation_log`：`SUM(LENGTH(CAST(old_values AS BLOB)) + LENGTH(CAST(new_values AS BLOB)))`；
  - 其他 = 主库文件大小 − 上述估算。
- 用 `CAST(... AS BLOB)` 才能得到字节数，`LENGTH(text)` 返回字符数。
- 向量每本行数：`SELECT COUNT(*) FROM vec_novel_N`；正文用 shadow 表 `vec_novel_N_metadatatext01` 的 `SUM(LENGTH(CAST(data AS BLOB)))`。
- 遍历失败（权限、文件被占用）跳过并记录日志，不中断整体统计。

### 6.3 性能

- 统计按需触发，不在打开设置页时自动反复全量扫描；提供“刷新”。
- 大目录（`novels/`、`backups/`、`attachments/`）走一遍文件系统，通常秒级；700 MB 量级也可以接受。
- `messages` / `operation_log` 的 `SUM(LENGTH)` 是表扫描，慢于文件 stat；放在异步调用里，前端显示“计算中”。
- 统计结果不持久化，避免引入缓存失效问题；如果后续觉得慢，再加 TTL 缓存。

### 6.4 UI

设置 → 存储：

1. 总览卡片：DataDir、主库、向量库、本地数据、其他。
2. 主库：活跃 / 空闲可回收、消息、操作日志、其他。
3. 向量：路径、总大小、每本小说块数与估算。
4. 小说：每本标题、总大小、正文/大纲、git、其他。
5. 其他目录：attachments、backups、models、runtime、日志、user。
6. 配置目录：`~/.goink`。
7. 磁盘：只展示 DataDir 分区剩余；临时目录只在 VACUUM 预检失败的原因里出现。
8. 操作：每本小说行内“重建索引”（复用现有 `RebuildNovelIndex`）、压缩主库；主构成图用 Recharts 横向堆叠条，小说行内用 CSS 小条。

路径以可选中文本展示；“打开目录”可作为后续增强，第一阶段不强制。

## 7. 维护操作

### 7.1 重建单本索引

**是什么**：对单本小说删除现有向量表，重新读取该小说的章节文件，调用 ONNX 重新生成 embedding。

**什么时候用**：

- 某本小说搜索异常或迁移不完整；
- 更换 embedding 模型后；
- 章节被批量修改、索引明显缺失。

**代价**：CPU 密集；重建期间该小说的搜索不可用或不完整。

**行为**：

- 复用现有 `App.RebuildNovelIndex(novelID)`，不在存储页新增全局重建入口；
- 与 RefreshQueue 用维护写锁互斥，后台增量刷新会等待；
- 前端按钮显示 loading，失败 toast；
- 章节正文在 `novels/` 里，重建不会丢正文。

### 7.2 压缩主库（VACUUM）

**是什么**：SQLite 删除表或行后，文件不会自动缩小，释放的页留在 freelist 里。`VACUUM` 会重建整个数据库文件，回收空闲页、整理碎片。

**为什么需要**：迁移把向量表从主库删掉后，700 MB 的文件如果不 VACUUM，仍然占 700 MB；VACUUM 后才会回到约 100 MB。

**安全性**：

- VACUUM 是 SQLite 标准维护操作，事务性执行；中断或失败（如磁盘满）时原库保持完整，不会丢数据；
- 需要约等于**存活数据**大小的临时空间（分库后约 100 MB，不是原 700 MB），期间持有排他锁；
- 会重写整个文件，放在 Google Drive / OneDrive 目录里会触发一次完整重新上传（100 MB 而不是 700 MB）；
- 极少数表如果没有显式 INTEGER PRIMARY KEY，VACUUM 可能改变隐式 rowid；本项目业务表都有显式主键，代码不依赖隐式 rowid。

**行为**：

- 迁移后自动执行 `2-vacuum-main`：先 `PRAGMA wal_checkpoint(TRUNCATE)`，读 `PRAGMA freelist_count`；为 0 跳过，否则执行 `VACUUM`；
- VACUUM 前预检：分别检查 DataDir 和 `os.TempDir()` 所在分区；各留 `主库大小 × 1.2`，同分区留 `× 2.2`；不足直接返回错误，不进入 VACUUM；
- 自动 VACUUM 失败由 `NonFatal` 记录为 `failed`，下次启动重试，不阻塞应用；
- 设置页保留“压缩主库”按钮，作为自动失败或后续维护的手动兜底；手动执行前弹确认，说明临时空间、耗时、期间不要操作；
- UI 只展示 DataDir 分区剩余；临时目录只在预检失败时作为错误原因出现，不占主界面。

### 7.3 压缩向量库（可选）

向量库删除表后同样可能留下空闲页；可以作为第二阶段或隐藏操作。VACUUM 含 vec0 虚拟表的库需要先验证，第一阶段不默认提供。

### 7.4 清理孤儿向量表

- 扫描向量库中的 `vec_novel_<id>`，与主库 `novels` 的 id 对比；
- 删除不存在小说的表；
- 第一阶段不做全局清理入口，后续可单独提供；迁移后的 `RebuildAll` 覆盖度检查只补缺失章节，不会删除孤儿表。

## 8. 代码改动清单

| 模块 | 改动 |
|---|---|
| `internal/platform/runtime.go` 或新增 `vectordir.go` | `VectorDir()`：三平台 `goink-local/<hash>/vectors` 路径 + 回退；可测试纯函数 |
| `internal/config/config.go` | `VectorDBPath()`、DataDir 短哈希 |
| `internal/storage/sqlite.go` | `OpenVectorDB(path) (*sql.DB, error)`：WAL、单连接；调整扩展取消时机 |
| `internal/migrate/engine/registry.go` | `Migration` 增加 `NonFatal bool`（是否阻塞启动） |
| `internal/migrate/migrate.go` | 数据库阶段和 post-DB 阶段 `RunSteps` 失败时按 `NonFatal` 决定返回或继续 |
| `internal/rag/migrate.go`（新增，cgo） | 旧表扫描、schema 校验、目标分区空间预检、整个 step 持有一条 `Conn` 的 ATTACH 直拷、行数校验、幂等 |
| `internal/platform/diskspace_*.go`（新增） | `FreeDiskBytes` / `SameVolume`：Windows 与 Unix 分区可用空间 |
| `internal/storage/vacuum.go`（新增） | `Vacuum(ctx, *sql.DB, dbPath)`：WAL checkpoint + freelist 检查 + DataDir/Temp 双分区预检 + VACUUM，主库/向量库复用 |
| `app/vector_migration.go`（新增） | 幂等注册 `vector-db-split` migration；step 适配器调用 `rag.MigrateLegacyVectors` 和 `storage.Vacuum` |
| `app/handler.go` | 在 `migrate.Run` 前注册向量 migration；打开/注入/关闭向量库；失败回退主库 |
| `app/startup_state.go` | 增加可选 `message` 字段，显示迁移进度/阶段 |
| `app/storage.go`（新增） | `GetStorageStats`、`VacuumMainDB`；VACUUM 复用 `storage.Vacuum` |
| `internal/storage/stats.go`（新增） | 文件大小、DataDir 分类、每本小说遍历、messages/oplog 逻辑体积、主库空闲页、DataDir/Temp 剩余 |
| `internal/rag/refresh_queue.go` | `maintenance` 读写锁：重建单本与后台刷新互斥 |
| `frontend/src/components/startup/StartupOverlay.tsx` | 展示 `message`（如“正在迁移向量索引 3/9”） |
| `frontend/src/components/settings/GeneralConfigTab.tsx` | 移除原“维护 → 重建索引”区块 |
| `frontend/src/components/settings/StorageTab.tsx`（新增） | 存储页；每本小说行内重建（复用 `RebuildNovelIndex`）；Recharts + CSS 条形图；i18n zh/en；测试 |
| `frontend/src/lib/wailsjs` | 由 `make build` / `wails generate module` 重新生成，不手改 |

## 9. 兼容与降级

- **迁移失败不阻塞启动**：`NonFatal: true`；`migrate_state` 记录 `failed`，日志告警，应用继续到 `PhaseReady`；下次启动重试；存储页可显示错误。
- **旧版本回退**：旧版本会在主库重新创建 `vec_novel_*`；再升级回来会再次迁移，幂等，不丢正文。
- **备份/恢复**：备份只含主库；恢复带旧向量表的备份后，下次启动自动迁移。
- **向量库被删**：启动时重建文件，`RebuildAll` 自动补索引。
- **多个 DataDir**：哈希子目录隔离，不会互相污染。
- **磁盘不足/迁移中断**：保留旧表，不删数据；下次启动重试。
- **embedder 不可用**：搜索不可用，但迁移/统计不影响；日志告警。

## 10. 验证计划

**Go 单测**

- 三平台路径解析（纯函数 + GOOS/env 注入）；
- `Migration.NonFatal`：step 失败时 `migrate.Run` 不返回 error，状态写 `failed`；`false` 时仍返回 error；
- 向量迁移注册：`migrate.Run` 的 post-DB 阶段执行；重复注册不产生重复 migration；
- 迁移：旧库向量直拷后行数、内容、KNN 结果一致；重复执行幂等；旧 schema 跳过；模拟失败保留旧表；多 DataDir 哈希隔离；
- `migrate_state`：成功写 `done`；失败写 `failed` + `error`；重跑跳过 `done`、重试 `failed`/`running`；
- 启动：迁移失败时仍到 `PhaseReady`，不进入 `PhaseFailed`；向量库不可用时回退主库；
- 连接：整个拷贝 step 持有一条 `*sql.Conn`，期间不调用 gorm；迁移期间 activity 尚未启动；
- 统计：fixture DB 的分类数字、每本小说目录分类、字节口径；
- 关闭流程两个 DB 都能正常关闭、无 panic。

**集成/E2E**

- 带旧库启动 → 搜索可用；
- 删除小说 → 向量表被删除；
- 删除向量库 → 自动重建；
- 单本重建期间后台刷新不并发写；
- VACUUM 后主库文件明显缩小，数据可读。

**前端**

- StorageTab 渲染、刷新、按钮调用、确认流程、i18n；
- StartupOverlay 显示迁移 `message`，迁移失败不显示启动失败页。

**手工**

- Windows 便携放 Google Drive、Linux、macOS 各跑一次；
- 首次升级大库；
- 迁移中关闭应用；
- 磁盘不足、向量目录只读。

## 11. 风险

- `NonFatal` 只应给可选/派生数据迁移用；schema 迁移误设为 true 会导致 schema 半迁移还继续启动。
- 迁移在启动阶段同步执行，UI 由 `StartupOverlay` 覆盖，不会卡 UI 线程；但 700 MB 量级会拉长启动时间，需要进度提示。
- 迁移失败非致命，但 `migrate_state` 为 `failed` 时每次启动都会重试；用快速预检避免长时间无效拷贝。
- `Conn` 持有期间调用 gorm 会与 `MaxOpenConns=1` 死锁；整个拷贝 step 持有一条 Conn，但不得在持有期间调用 gorm，状态写入在 step 外。
- 迁移必须发生在 activity、RefreshQueue、agent 启动之前，否则写锁竞争会拖慢启动或触发 `database is locked`。
- 向量迁移不备份；依赖“校验后才 DROP、失败保留旧表、可从章节重建”。如果以后迁移会改写核心数据，必须重新评估 `RequiresBackup`。
- VACUUM 需要临时空间和独占时间；迁移后自动执行一次，失败非致命，设置页保留手动兜底和确认。
- 跨库事务在 WAL 下非原子；靠“校验 + 幂等 + 保留旧表”兜底。
- `sqlite_vec.Cancel()` 是全局的，关闭顺序必须统一。
- 现有测试和 e2e 假设单库，需要同步改夹具。
- `rag.InitVectorStore` 是 `sync.Once`，本阶段不做运行时切换，因此不受影响。

## 12. Commit 路线

1. `feat(storage): resolve a machine-local path for the vector index`
   - `goink-local/<hash>/vectors` 路径解析、哈希、三平台测试。
2. `feat(migrate): support non-fatal migrations`
   - `Migration.NonFatal`、`migrate.Run` 两个执行点的失败分支、测试。
3. `feat(storage): open the vector index as a separate database`
   - `OpenVectorDB`、handler 接线、关闭顺序、失败降级、测试。
4. `feat(migrate): split legacy vectors via a post-DB migration`
   - `rag/migrate.go`、app 注册与 step 适配器、ATTACH 直拷、`2-vacuum-main`、幂等、单本失败回退、启动顺序测试。
5. `feat(storage): add usage statistics and maintenance actions`
   - 统计、重建、VACUUM、Wails 绑定、测试。
6. `feat(settings): add the storage management page`
   - 前端、i18n、测试。

## 13. 后续阶段

- 向量库位置切换（重启生效，配置存 `~/.goink`，不存同步的主库）。
- 向量索引模型版本标记，换模型时自动全量重建。
- 增量 VACUUM 策略（当前为迁移后一次自动 + 手动兜底）。
- 旧迁移备份清理入口。
- 消息/操作日志保留策略（单独评估，不混入本阶段）。
