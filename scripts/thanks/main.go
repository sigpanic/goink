// 从 internal/thanks/thanks.json 生成仓库根目录的 THANKS.md。
// 在仓库根目录执行：
//
//	go run ./scripts/thanks          # 生成/覆盖 THANKS.md
//	go run ./scripts/thanks -check   # 只校验 THANKS.md 是否与 JSON 一致
package main

import (
	"flag"
	"fmt"
	"os"
	"strings"

	"github.com/sigpanic/goink/internal/thanks"
)

const (
	listPath = "internal/thanks/thanks.json"
	docPath  = "THANKS.md"
)

func main() {
	check := flag.Bool("check", false, "verify THANKS.md matches the sponsor list instead of writing it")
	flag.Parse()
	if err := run(*check); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(check bool) error {
	data, err := os.ReadFile(listPath)
	if err != nil {
		return fmt.Errorf("读取赞赏名单失败: %w", err)
	}
	sponsors, err := thanks.Parse(data)
	if err != nil {
		return err
	}
	rendered := render(sponsors)

	if !check {
		if err := os.WriteFile(docPath, []byte(rendered), 0o644); err != nil {
			return fmt.Errorf("写入 %s 失败: %w", docPath, err)
		}
		fmt.Printf("已生成 %s（%d 位赞赏者）\n", docPath, len(sponsors))
		return nil
	}

	current, err := os.ReadFile(docPath)
	if err != nil {
		return fmt.Errorf("读取 %s 失败: %w", docPath, err)
	}
	if string(current) != rendered {
		return fmt.Errorf("%s 与 %s 不一致，请运行 go run ./scripts/thanks", docPath, listPath)
	}
	return nil
}

// render 按固定模板输出名单：条目顺序沿用 JSON 顺序（赞赏时间升序），
// 匿名条目用 `_` 占位；实名条目有 url 时渲染链接，否则只显示名字。
func render(sponsors []thanks.Sponsor) string {
	var b strings.Builder
	b.WriteString("# 致谢\n\n")
	b.WriteString("以下为赞赏名单，感谢每一位赞赏的朋友。(按赞赏时间排序)\n\n")
	b.WriteString("匿名的朋友用 `_` 占位表示。\n\n")
	for i, s := range sponsors {
		fmt.Fprintf(&b, "%d. ", i)
		switch {
		case s.Anonymous:
			b.WriteString("_")
		case s.URL != "":
			fmt.Fprintf(&b, "[@%s](%s)", s.Name, s.URL)
		default:
			fmt.Fprintf(&b, "@%s", s.Name)
		}
		fmt.Fprintf(&b, " — %s\n", s.Date)
	}
	return b.String()
}
