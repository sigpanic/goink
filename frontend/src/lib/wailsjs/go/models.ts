export namespace activity {
	
	export class ActivityDelta {
	    NovelsCreated: number;
	    VolumesCreated: number;
	    ChaptersCreated: number;
	    CharactersCreated: number;
	    CharacterGroupsCreated: number;
	    CharacterRelationsCreated: number;
	    LocationsCreated: number;
	    LocationRelationsCreated: number;
	    StoryArcsCreated: number;
	    ArcNodesCreated: number;
	    TimelineEntriesCreated: number;
	    ReaderPerspectivesCreated: number;
	    SettingsCreated: number;
	    PreferencesCreated: number;
	    StyleSamplesCreated: number;
	    SkillsCreated: number;
	    ImagesImported: number;
	    SessionsCreated: number;
	    CreativeSeconds: number;
	    ConversationTurns: number;
	    ToolCalls: number;
	
	    static createFrom(source: any = {}) {
	        return new ActivityDelta(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.NovelsCreated = source["NovelsCreated"];
	        this.VolumesCreated = source["VolumesCreated"];
	        this.ChaptersCreated = source["ChaptersCreated"];
	        this.CharactersCreated = source["CharactersCreated"];
	        this.CharacterGroupsCreated = source["CharacterGroupsCreated"];
	        this.CharacterRelationsCreated = source["CharacterRelationsCreated"];
	        this.LocationsCreated = source["LocationsCreated"];
	        this.LocationRelationsCreated = source["LocationRelationsCreated"];
	        this.StoryArcsCreated = source["StoryArcsCreated"];
	        this.ArcNodesCreated = source["ArcNodesCreated"];
	        this.TimelineEntriesCreated = source["TimelineEntriesCreated"];
	        this.ReaderPerspectivesCreated = source["ReaderPerspectivesCreated"];
	        this.SettingsCreated = source["SettingsCreated"];
	        this.PreferencesCreated = source["PreferencesCreated"];
	        this.StyleSamplesCreated = source["StyleSamplesCreated"];
	        this.SkillsCreated = source["SkillsCreated"];
	        this.ImagesImported = source["ImagesImported"];
	        this.SessionsCreated = source["SessionsCreated"];
	        this.CreativeSeconds = source["CreativeSeconds"];
	        this.ConversationTurns = source["ConversationTurns"];
	        this.ToolCalls = source["ToolCalls"];
	    }
	}
	export class DailyActivity {
	    Date: string;
	    NovelsCreated: number;
	    VolumesCreated: number;
	    ChaptersCreated: number;
	    CharactersCreated: number;
	    CharacterGroupsCreated: number;
	    CharacterRelationsCreated: number;
	    LocationsCreated: number;
	    LocationRelationsCreated: number;
	    StoryArcsCreated: number;
	    ArcNodesCreated: number;
	    TimelineEntriesCreated: number;
	    ReaderPerspectivesCreated: number;
	    SettingsCreated: number;
	    PreferencesCreated: number;
	    StyleSamplesCreated: number;
	    SkillsCreated: number;
	    ImagesImported: number;
	    SessionsCreated: number;
	    CreativeSeconds: number;
	    ConversationTurns: number;
	    ToolCalls: number;
	
	    static createFrom(source: any = {}) {
	        return new DailyActivity(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Date = source["Date"];
	        this.NovelsCreated = source["NovelsCreated"];
	        this.VolumesCreated = source["VolumesCreated"];
	        this.ChaptersCreated = source["ChaptersCreated"];
	        this.CharactersCreated = source["CharactersCreated"];
	        this.CharacterGroupsCreated = source["CharacterGroupsCreated"];
	        this.CharacterRelationsCreated = source["CharacterRelationsCreated"];
	        this.LocationsCreated = source["LocationsCreated"];
	        this.LocationRelationsCreated = source["LocationRelationsCreated"];
	        this.StoryArcsCreated = source["StoryArcsCreated"];
	        this.ArcNodesCreated = source["ArcNodesCreated"];
	        this.TimelineEntriesCreated = source["TimelineEntriesCreated"];
	        this.ReaderPerspectivesCreated = source["ReaderPerspectivesCreated"];
	        this.SettingsCreated = source["SettingsCreated"];
	        this.PreferencesCreated = source["PreferencesCreated"];
	        this.StyleSamplesCreated = source["StyleSamplesCreated"];
	        this.SkillsCreated = source["SkillsCreated"];
	        this.ImagesImported = source["ImagesImported"];
	        this.SessionsCreated = source["SessionsCreated"];
	        this.CreativeSeconds = source["CreativeSeconds"];
	        this.ConversationTurns = source["ConversationTurns"];
	        this.ToolCalls = source["ToolCalls"];
	    }
	}
	export class DailyLLMUsage {
	    Date: string;
	    Provider: string;
	    Model: string;
	    Purpose: string;
	    UsageCount: number;
	    InputTokens: number;
	    OutputTokens: number;
	    TotalTokens: number;
	    CacheHitTokens: number;
	    CacheMissTokens: number;
	    ReasoningTokens: number;
	
	    static createFrom(source: any = {}) {
	        return new DailyLLMUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Date = source["Date"];
	        this.Provider = source["Provider"];
	        this.Model = source["Model"];
	        this.Purpose = source["Purpose"];
	        this.UsageCount = source["UsageCount"];
	        this.InputTokens = source["InputTokens"];
	        this.OutputTokens = source["OutputTokens"];
	        this.TotalTokens = source["TotalTokens"];
	        this.CacheHitTokens = source["CacheHitTokens"];
	        this.CacheMissTokens = source["CacheMissTokens"];
	        this.ReasoningTokens = source["ReasoningTokens"];
	    }
	}
	export class TokenUsage {
	    InputTokens: number;
	    OutputTokens: number;
	    TotalTokens: number;
	    CacheHitTokens: number;
	    CacheMissTokens: number;
	    ReasoningTokens: number;
	
	    static createFrom(source: any = {}) {
	        return new TokenUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.InputTokens = source["InputTokens"];
	        this.OutputTokens = source["OutputTokens"];
	        this.TotalTokens = source["TotalTokens"];
	        this.CacheHitTokens = source["CacheHitTokens"];
	        this.CacheMissTokens = source["CacheMissTokens"];
	        this.ReasoningTokens = source["ReasoningTokens"];
	    }
	}

}

export namespace adapter {
	
	export class ModelInfo {
	    id: string;
	    name: string;
	    context_window: number;
	    max_output_tokens: number;
	    supports_thinking: boolean;
	    reasoning_levels?: string[];
	    supports_vision: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ModelInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.context_window = source["context_window"];
	        this.max_output_tokens = source["max_output_tokens"];
	        this.supports_thinking = source["supports_thinking"];
	        this.reasoning_levels = source["reasoning_levels"];
	        this.supports_vision = source["supports_vision"];
	    }
	}
	export class ModelSelection {
	    adapter_name: string;
	    provider_name: string;
	    model_id: string;
	    reasoning_effort: string;
	
	    static createFrom(source: any = {}) {
	        return new ModelSelection(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.adapter_name = source["adapter_name"];
	        this.provider_name = source["provider_name"];
	        this.model_id = source["model_id"];
	        this.reasoning_effort = source["reasoning_effort"];
	    }
	}
	export class TestConnectionResult {
	    URL: string;
	    Warning: string;
	
	    static createFrom(source: any = {}) {
	        return new TestConnectionResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.URL = source["URL"];
	        this.Warning = source["Warning"];
	    }
	}

}

export namespace app {
	
	export class CharacterGroupInput {
	    name: string;
	    description: string;
	
	    static createFrom(source: any = {}) {
	        return new CharacterGroupInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	    }
	}
	export class CharacterGroupMembershipInput {
	    character_ids: number[];
	    add_group_ids: number[];
	    remove_group_ids: number[];
	
	    static createFrom(source: any = {}) {
	        return new CharacterGroupMembershipInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.character_ids = source["character_ids"];
	        this.add_group_ids = source["add_group_ids"];
	        this.remove_group_ids = source["remove_group_ids"];
	    }
	}
	export class ChatImageInput {
	    novel_id: number;
	    name: string;
	    data: string;
	
	    static createFrom(source: any = {}) {
	        return new ChatImageInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.data = source["data"];
	    }
	}
	export class ChatInput {
	    session_id: string;
	    novel_id: number;
	    message: string;
	    images?: attachment.Ref[];
	    context?: string;
	    model_selection: adapter.ModelSelection;
	
	    static createFrom(source: any = {}) {
	        return new ChatInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.novel_id = source["novel_id"];
	        this.message = source["message"];
	        this.images = this.convertValues(source["images"], attachment.Ref);
	        this.context = source["context"];
	        this.model_selection = this.convertValues(source["model_selection"], adapter.ModelSelection);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ChatResult {
	    session_id: string;
	    turn_id: number;
	    final_text: string;
	
	    static createFrom(source: any = {}) {
	        return new ChatResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.turn_id = source["turn_id"];
	        this.final_text = source["final_text"];
	    }
	}
	export class CommitFileListResult {
	    commit?: git.CommitInfo;
	    files: git.FileEntry[];
	
	    static createFrom(source: any = {}) {
	        return new CommitFileListResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.commit = this.convertValues(source["commit"], git.CommitInfo);
	        this.files = this.convertValues(source["files"], git.FileEntry);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class CompressInput {
	    session_id: string;
	    model_selection: adapter.ModelSelection;
	
	    static createFrom(source: any = {}) {
	        return new CompressInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.model_selection = this.convertValues(source["model_selection"], adapter.ModelSelection);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class CompressResult {
	    turn_id: number;
	
	    static createFrom(source: any = {}) {
	        return new CompressResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.turn_id = source["turn_id"];
	    }
	}
	export class ComputeStyleStatsInput {
	    sample_ids: number[];
	
	    static createFrom(source: any = {}) {
	        return new ComputeStyleStatsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.sample_ids = source["sample_ids"];
	    }
	}
	export class CreateArcNodeInput {
	    story_arc_id: number;
	    title: string;
	    description?: string;
	    target_reading_number: number;
	
	    static createFrom(source: any = {}) {
	        return new CreateArcNodeInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.story_arc_id = source["story_arc_id"];
	        this.title = source["title"];
	        this.description = source["description"];
	        this.target_reading_number = source["target_reading_number"];
	    }
	}
	export class CreateChapterInput {
	    novel_id: number;
	    title: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateChapterInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.title = source["title"];
	    }
	}
	export class CreateCharacterInput {
	    name: string;
	    description?: string;
	    personality?: string;
	    abilities?: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateCharacterInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.personality = source["personality"];
	        this.abilities = source["abilities"];
	    }
	}
	export class CreateLocationInput {
	    name: string;
	    location_type?: string;
	    description?: string;
	    detail_json?: string;
	    parent_location_id?: number;
	    tags?: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateLocationInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.location_type = source["location_type"];
	        this.description = source["description"];
	        this.detail_json = source["detail_json"];
	        this.parent_location_id = source["parent_location_id"];
	        this.tags = source["tags"];
	    }
	}
	export class CreateNovelInput {
	    title: string;
	    description?: string;
	    genre?: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateNovelInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.description = source["description"];
	        this.genre = source["genre"];
	    }
	}
	export class CreateNovelSettingInput {
	    category: string;
	    content: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateNovelSettingInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.category = source["category"];
	        this.content = source["content"];
	    }
	}
	export class CreatePreferenceInput {
	    is_global: boolean;
	    category: string;
	    content: string;
	
	    static createFrom(source: any = {}) {
	        return new CreatePreferenceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.is_global = source["is_global"];
	        this.category = source["category"];
	        this.content = source["content"];
	    }
	}
	export class CreateReaderPerspectiveInput {
	    type: string;
	    content: string;
	    planted_chapter_id: number;
	    related_truth?: string;
	    revealed_chapter_id?: number;
	
	    static createFrom(source: any = {}) {
	        return new CreateReaderPerspectiveInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.type = source["type"];
	        this.content = source["content"];
	        this.planted_chapter_id = source["planted_chapter_id"];
	        this.related_truth = source["related_truth"];
	        this.revealed_chapter_id = source["revealed_chapter_id"];
	    }
	}
	export class CreateStoryArcInput {
	    name: string;
	    arc_type: string;
	    description?: string;
	    importance?: number;
	
	    static createFrom(source: any = {}) {
	        return new CreateStoryArcInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.arc_type = source["arc_type"];
	        this.description = source["description"];
	        this.importance = source["importance"];
	    }
	}
	export class CreateStyleSampleInput {
	    novel_id: number;
	    is_global: boolean;
	    name: string;
	    content: string;
	    tags: string[];
	
	    static createFrom(source: any = {}) {
	        return new CreateStyleSampleInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.is_global = source["is_global"];
	        this.name = source["name"];
	        this.content = source["content"];
	        this.tags = source["tags"];
	    }
	}
	export class CreateTimelineEntryInput {
	    category: string;
	    title: string;
	    content?: string;
	    detail_json?: string;
	    target_reading_number: number;
	    importance?: number;
	    source_chapter_id?: number;
	    source?: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateTimelineEntryInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.category = source["category"];
	        this.title = source["title"];
	        this.content = source["content"];
	        this.detail_json = source["detail_json"];
	        this.target_reading_number = source["target_reading_number"];
	        this.importance = source["importance"];
	        this.source_chapter_id = source["source_chapter_id"];
	        this.source = source["source"];
	    }
	}
	export class DeleteSkillInput {
	    novel_id: number;
	    name: string;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new DeleteSkillInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.source = source["source"];
	    }
	}
	export class DeleteStyleSampleInput {
	    id: number;
	
	    static createFrom(source: any = {}) {
	        return new DeleteStyleSampleInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	    }
	}
	export class ExtractStyleInput {
	    task_id: string;
	    sample_ids: number[];
	    adapter_name: string;
	    provider_name: string;
	    model_id: string;
	    reasoning_effort: string;
	
	    static createFrom(source: any = {}) {
	        return new ExtractStyleInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.task_id = source["task_id"];
	        this.sample_ids = source["sample_ids"];
	        this.adapter_name = source["adapter_name"];
	        this.provider_name = source["provider_name"];
	        this.model_id = source["model_id"];
	        this.reasoning_effort = source["reasoning_effort"];
	    }
	}
	export class GetCharacterGroupMembersInput {
	    novel_id: number;
	    page: number;
	    size: number;
	    search: string;
	    group_id: number;
	    character_id: number;
	
	    static createFrom(source: any = {}) {
	        return new GetCharacterGroupMembersInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.search = source["search"];
	        this.group_id = source["group_id"];
	        this.character_id = source["character_id"];
	    }
	}
	export class GetCharacterGroupsInput {
	    novel_id: number;
	    page: number;
	    size: number;
	    search: string;
	
	    static createFrom(source: any = {}) {
	        return new GetCharacterGroupsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.search = source["search"];
	    }
	}
	export class GetSessionMessagesPageInput {
	    session_id: string;
	    before_turn_id: number;
	    size: number;
	
	    static createFrom(source: any = {}) {
	        return new GetSessionMessagesPageInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.before_turn_id = source["before_turn_id"];
	        this.size = source["size"];
	    }
	}
	export class GetSessionsInput {
	    novel_id: number;
	    page: number;
	    size: number;
	    search: string;
	
	    static createFrom(source: any = {}) {
	        return new GetSessionsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.search = source["search"];
	    }
	}
	export class ImportNovelInput {
	    file_path: string;
	
	    static createFrom(source: any = {}) {
	        return new ImportNovelInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.file_path = source["file_path"];
	    }
	}
	export class ImportWithLLMInput {
	    file_path: string;
	    adapter_name: string;
	    provider_name: string;
	    model_id: string;
	
	    static createFrom(source: any = {}) {
	        return new ImportWithLLMInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.file_path = source["file_path"];
	        this.adapter_name = source["adapter_name"];
	        this.provider_name = source["provider_name"];
	        this.model_id = source["model_id"];
	    }
	}
	export class InstallRemoteSkillInput {
	    name: string;
	    target: string;
	    novel_id: number;
	    expected_content?: string;
	
	    static createFrom(source: any = {}) {
	        return new InstallRemoteSkillInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.target = source["target"];
	        this.novel_id = source["novel_id"];
	        this.expected_content = source["expected_content"];
	    }
	}
	export class ListRemoteSkillsInput {
	    page: number;
	    size: number;
	    query: string;
	
	    static createFrom(source: any = {}) {
	        return new ListRemoteSkillsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.page = source["page"];
	        this.size = source["size"];
	        this.query = source["query"];
	    }
	}
	export class ListSkillsInput {
	    novel_id: number;
	
	    static createFrom(source: any = {}) {
	        return new ListSkillsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	    }
	}
	export class ListSlashCommandsInput {
	    novel_id: number;
	
	    static createFrom(source: any = {}) {
	        return new ListSlashCommandsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	    }
	}
	export class ListStyleSamplesInput {
	    novel_id: number;
	    page: number;
	    size: number;
	    search: string;
	
	    static createFrom(source: any = {}) {
	        return new ListStyleSamplesInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.search = source["search"];
	    }
	}
	export class MoveSkillInput {
	    novel_id: number;
	    name: string;
	    from: string;
	    to: string;
	
	    static createFrom(source: any = {}) {
	        return new MoveSkillInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.from = source["from"];
	        this.to = source["to"];
	    }
	}
	export class PreferenceResult {
	    global: preference.PreferenceItem[];
	    novel: preference.PreferenceItem[];
	    token_count: number;
	    over_budget: boolean;
	
	    static createFrom(source: any = {}) {
	        return new PreferenceResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.global = this.convertValues(source["global"], preference.PreferenceItem);
	        this.novel = this.convertValues(source["novel"], preference.PreferenceItem);
	        this.token_count = source["token_count"];
	        this.over_budget = source["over_budget"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SaveAnnualReportImageInput {
	    year: number;
	    png_base64: string;
	
	    static createFrom(source: any = {}) {
	        return new SaveAnnualReportImageInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.year = source["year"];
	        this.png_base64 = source["png_base64"];
	    }
	}
	export class SaveContentInput {
	    novel_id: number;
	    path: string;
	    content: string;
	    expected_content?: string;
	
	    static createFrom(source: any = {}) {
	        return new SaveContentInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.path = source["path"];
	        this.content = source["content"];
	        this.expected_content = source["expected_content"];
	    }
	}
	export class SaveSettingsInput {
	
	
	    static createFrom(source: any = {}) {
	        return new SaveSettingsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	
	    }
	}
	export class SessionDetail {
	    session_id: string;
	    novel_id: number;
	    title: string;
	    model_selection: adapter.ModelSelection;
	    active_version: number;
	    last_turn_id: number;
	    usage?: number[];
	    created_at: string;
	    updated_at: string;
	
	    static createFrom(source: any = {}) {
	        return new SessionDetail(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.novel_id = source["novel_id"];
	        this.title = source["title"];
	        this.model_selection = this.convertValues(source["model_selection"], adapter.ModelSelection);
	        this.active_version = source["active_version"];
	        this.last_turn_id = source["last_turn_id"];
	        this.usage = source["usage"];
	        this.created_at = source["created_at"];
	        this.updated_at = source["updated_at"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SessionMeta {
	    session_id: string;
	    title: string;
	    updated_at: string;
	
	    static createFrom(source: any = {}) {
	        return new SessionMeta(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.title = source["title"];
	        this.updated_at = source["updated_at"];
	    }
	}
	export class SetActiveNovelInput {
	    novel_id: number;
	
	    static createFrom(source: any = {}) {
	        return new SetActiveNovelInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	    }
	}
	export class SetSelectedModelInput {
	    session_id: string;
	    model_selection: adapter.ModelSelection;
	
	    static createFrom(source: any = {}) {
	        return new SetSelectedModelInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.session_id = source["session_id"];
	        this.model_selection = this.convertValues(source["model_selection"], adapter.ModelSelection);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SettingResult {
	    items: setting.SettingItem[];
	    token_count: number;
	    over_budget: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SettingResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], setting.SettingItem);
	        this.token_count = source["token_count"];
	        this.over_budget = source["over_budget"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SlashCommand {
	    name: string;
	    description: string;
	    type: string;
	    path: string;
	
	    static createFrom(source: any = {}) {
	        return new SlashCommand(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.type = source["type"];
	        this.path = source["path"];
	    }
	}
	export class StartupState {
	    phase: string;
	    error?: string;
	    version: number;
	
	    static createFrom(source: any = {}) {
	        return new StartupState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.phase = source["phase"];
	        this.error = source["error"];
	        this.version = source["version"];
	    }
	}
	export class UpdateArcNodeInput {
	    title: string;
	    description: string;
	    target_reading_number: number;
	    actual_chapter_id?: number;
	    status: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateArcNodeInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.description = source["description"];
	        this.target_reading_number = source["target_reading_number"];
	        this.actual_chapter_id = source["actual_chapter_id"];
	        this.status = source["status"];
	    }
	}
	export class UpdateChapterPlanInput {
	    scope: string;
	    content: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateChapterPlanInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.scope = source["scope"];
	        this.content = source["content"];
	    }
	}
	export class UpdateCharacterInput {
	    name: string;
	    description: string;
	    abilities: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateCharacterInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.abilities = source["abilities"];
	    }
	}
	export class UpdateLocationInput {
	    name: string;
	    location_type: string;
	    description: string;
	    parent_location_id?: number;
	    tags: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateLocationInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.location_type = source["location_type"];
	        this.description = source["description"];
	        this.parent_location_id = source["parent_location_id"];
	        this.tags = source["tags"];
	    }
	}
	export class UpdateNovelInput {
	    title: string;
	    description: string;
	    genre: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateNovelInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.description = source["description"];
	        this.genre = source["genre"];
	    }
	}
	export class UpdateNovelSettingInput {
	    category: string;
	    content: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateNovelSettingInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.category = source["category"];
	        this.content = source["content"];
	    }
	}
	export class UpdatePreferenceInput {
	    category: string;
	    content: string;
	    is_global: boolean;
	
	    static createFrom(source: any = {}) {
	        return new UpdatePreferenceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.category = source["category"];
	        this.content = source["content"];
	        this.is_global = source["is_global"];
	    }
	}
	export class UpdateReaderPerspectiveInput {
	    type: string;
	    content: string;
	    planted_chapter_id?: number;
	    related_truth: string;
	    revealed_chapter_id?: number;
	
	    static createFrom(source: any = {}) {
	        return new UpdateReaderPerspectiveInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.type = source["type"];
	        this.content = source["content"];
	        this.planted_chapter_id = source["planted_chapter_id"];
	        this.related_truth = source["related_truth"];
	        this.revealed_chapter_id = source["revealed_chapter_id"];
	    }
	}
	export class UpdateStoryArcInput {
	    name: string;
	    description: string;
	    arc_type: string;
	    importance: number;
	    status: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateStoryArcInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.arc_type = source["arc_type"];
	        this.importance = source["importance"];
	        this.status = source["status"];
	    }
	}
	export class UpdateStyleSampleInput {
	    id: number;
	    name: string;
	    content: string;
	    tags: string[];
	    is_global: boolean;
	    novel_id: number;
	
	    static createFrom(source: any = {}) {
	        return new UpdateStyleSampleInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.content = source["content"];
	        this.tags = source["tags"];
	        this.is_global = source["is_global"];
	        this.novel_id = source["novel_id"];
	    }
	}
	export class UpdateTimelineEntryInput {
	    title: string;
	    content: string;
	    target_reading_number: number;
	    importance: number;
	    status: string;
	    resolved_chapter_id?: number;
	
	    static createFrom(source: any = {}) {
	        return new UpdateTimelineEntryInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.content = source["content"];
	        this.target_reading_number = source["target_reading_number"];
	        this.importance = source["importance"];
	        this.status = source["status"];
	        this.resolved_chapter_id = source["resolved_chapter_id"];
	    }
	}

}

export namespace apperr {
	
	export class Result__github_com_sigpanic_goink_internal_storage_PageResult_github_com_sigpanic_goink_internal_skill_remote_RemoteSkillMeta__ {
	    data?: storage.PageResult_github_com_sigpanic_goink_internal_skill_remote_RemoteSkillMeta_;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result__github_com_sigpanic_goink_internal_storage_PageResult_github_com_sigpanic_goink_internal_skill_remote_RemoteSkillMeta__(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], storage.PageResult_github_com_sigpanic_goink_internal_skill_remote_RemoteSkillMeta_);
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Result_bool_ {
	    data: boolean;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result_bool_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = source["data"];
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	}
	export class Result_github_com_sigpanic_goink_internal_attachment_Image_ {
	    data: attachment.Image;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result_github_com_sigpanic_goink_internal_attachment_Image_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], attachment.Image);
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Result_github_com_sigpanic_goink_internal_report_AnnualReport_ {
	    data: report.AnnualReport;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result_github_com_sigpanic_goink_internal_report_AnnualReport_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], report.AnnualReport);
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Result_github_com_sigpanic_goink_internal_skill_SkillMeta_ {
	    data: skill.SkillMeta;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result_github_com_sigpanic_goink_internal_skill_SkillMeta_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], skill.SkillMeta);
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Result_string_ {
	    data: string;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result_string_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = source["data"];
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	}
	export class Result_struct____ {
	    // Go type: struct {}
	    data: any;
	    err_code: string;
	    err_msg?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result_struct____(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.data = this.convertValues(source["data"], Object);
	        this.err_code = source["err_code"];
	        this.err_msg = source["err_msg"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace attachment {
	
	export class ImageInfo {
	    mime_type: string;
	    width: number;
	    height: number;
	    size: number;
	
	    static createFrom(source: any = {}) {
	        return new ImageInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.mime_type = source["mime_type"];
	        this.width = source["width"];
	        this.height = source["height"];
	        this.size = source["size"];
	    }
	}
	export class Image {
	    id: string;
	    name: string;
	    original: ImageInfo;
	    standard: ImageInfo;
	
	    static createFrom(source: any = {}) {
	        return new Image(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.original = this.convertValues(source["original"], ImageInfo);
	        this.standard = this.convertValues(source["standard"], ImageInfo);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	export class Ref {
	    attachment_id: string;
	    variant: string;
	
	    static createFrom(source: any = {}) {
	        return new Ref(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.attachment_id = source["attachment_id"];
	        this.variant = source["variant"];
	    }
	}

}

export namespace chapter {
	
	export class Chapter {
	    id: number;
	    novel_id: number;
	    volume_id?: number;
	    sort_order: number;
	    title: string;
	    summary: string;
	    word_count: number;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	    file_path: string;
	    outline_file_path: string;
	    reading_number: number;
	
	    static createFrom(source: any = {}) {
	        return new Chapter(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.volume_id = source["volume_id"];
	        this.sort_order = source["sort_order"];
	        this.title = source["title"];
	        this.summary = source["summary"];
	        this.word_count = source["word_count"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	        this.file_path = source["file_path"];
	        this.outline_file_path = source["outline_file_path"];
	        this.reading_number = source["reading_number"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class DeleteResult {
	    deleted: boolean;
	    references: deletion.Blocker[];
	
	    static createFrom(source: any = {}) {
	        return new DeleteResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.deleted = source["deleted"];
	        this.references = this.convertValues(source["references"], deletion.Blocker);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class PlaceInput {
	    novel_id: number;
	    source_chapter_id?: number;
	    title?: string;
	    target_volume_id?: number;
	    before_chapter_id?: number;
	
	    static createFrom(source: any = {}) {
	        return new PlaceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.source_chapter_id = source["source_chapter_id"];
	        this.title = source["title"];
	        this.target_volume_id = source["target_volume_id"];
	        this.before_chapter_id = source["before_chapter_id"];
	    }
	}

}

export namespace character {
	
	export class Character {
	    id: number;
	    novel_id: number;
	    name: string;
	    description: string;
	    personality: string;
	    abilities: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new Character(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.personality = source["personality"];
	        this.abilities = source["abilities"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class CharacterRelation {
	    id: number;
	    novel_id: number;
	    source_character_id: number;
	    target_character_id: number;
	    relation_describe: string;
	    description: string;
	    chapter_id?: number;
	    is_current: boolean;
	    // Go type: time
	    created_at: any;
	
	    static createFrom(source: any = {}) {
	        return new CharacterRelation(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.source_character_id = source["source_character_id"];
	        this.target_character_id = source["target_character_id"];
	        this.relation_describe = source["relation_describe"];
	        this.description = source["description"];
	        this.chapter_id = source["chapter_id"];
	        this.is_current = source["is_current"];
	        this.created_at = this.convertValues(source["created_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Group {
	    id: number;
	    novel_id: number;
	    name: string;
	    description: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new Group(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class GroupMember {
	    id: number;
	    novel_id: number;
	    group_id: number;
	    character_id: number;
	    // Go type: time
	    created_at: any;
	
	    static createFrom(source: any = {}) {
	        return new GroupMember(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.group_id = source["group_id"];
	        this.character_id = source["character_id"];
	        this.created_at = this.convertValues(source["created_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class GroupView {
	    id: number;
	    novel_id: number;
	    name: string;
	    description: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	    member_count: number;
	
	    static createFrom(source: any = {}) {
	        return new GroupView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	        this.member_count = source["member_count"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace clientcfg {
	
	export class Connection {
	    id: string;
	    name: string;
	    transport: string;
	    command: string;
	    args: string[];
	    endpoint: string;
	    enabled: boolean;
	    allowed_tools: Record<string, boolean>;
	
	    static createFrom(source: any = {}) {
	        return new Connection(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.transport = source["transport"];
	        this.command = source["command"];
	        this.args = source["args"];
	        this.endpoint = source["endpoint"];
	        this.enabled = source["enabled"];
	        this.allowed_tools = source["allowed_tools"];
	    }
	}
	export class Secrets {
	    env: Record<string, string>;
	    bearer_token: string;
	
	    static createFrom(source: any = {}) {
	        return new Secrets(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.env = source["env"];
	        this.bearer_token = source["bearer_token"];
	    }
	}

}

export namespace config {
	
	export class AppSettings {
	    ID: number;
	    last_novel_id: number;
	    default_model_selection: adapter.ModelSelection;
	    approval_mode: string;
	    last_session_id: string;
	    user_name: string;
	    git_name: string;
	    git_email: string;
	    dismissed_version: string;
	    // Go type: time
	    last_update_check_at: any;
	    annual_report_prompt_year: number;
	
	    static createFrom(source: any = {}) {
	        return new AppSettings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ID = source["ID"];
	        this.last_novel_id = source["last_novel_id"];
	        this.default_model_selection = this.convertValues(source["default_model_selection"], adapter.ModelSelection);
	        this.approval_mode = source["approval_mode"];
	        this.last_session_id = source["last_session_id"];
	        this.user_name = source["user_name"];
	        this.git_name = source["git_name"];
	        this.git_email = source["git_email"];
	        this.dismissed_version = source["dismissed_version"];
	        this.last_update_check_at = this.convertValues(source["last_update_check_at"], null);
	        this.annual_report_prompt_year = source["annual_report_prompt_year"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace deletion {
	
	export class Blocker {
	    kind: string;
	    id: number;
	    label: string;
	
	    static createFrom(source: any = {}) {
	        return new Blocker(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.id = source["id"];
	        this.label = source["label"];
	    }
	}

}

export namespace git {
	
	export class CommitInfo {
	    hash: string;
	    shortHash: string;
	    message: string;
	    // Go type: time
	    time: any;
	    authorName: string;
	    authorEmail: string;
	    filesChanged: number;
	    insertions: number;
	    deletions: number;
	
	    static createFrom(source: any = {}) {
	        return new CommitInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.hash = source["hash"];
	        this.shortHash = source["shortHash"];
	        this.message = source["message"];
	        this.time = this.convertValues(source["time"], null);
	        this.authorName = source["authorName"];
	        this.authorEmail = source["authorEmail"];
	        this.filesChanged = source["filesChanged"];
	        this.insertions = source["insertions"];
	        this.deletions = source["deletions"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class FileDiff {
	    path: string;
	    changeType: string;
	    original: string;
	    modified: string;
	
	    static createFrom(source: any = {}) {
	        return new FileDiff(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.changeType = source["changeType"];
	        this.original = source["original"];
	        this.modified = source["modified"];
	    }
	}
	export class FileEntry {
	    path: string;
	    changeType: string;
	    oldPath: string;
	
	    static createFrom(source: any = {}) {
	        return new FileEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.changeType = source["changeType"];
	        this.oldPath = source["oldPath"];
	    }
	}

}

export namespace imp {
	
	export class SkippedChapter {
	    title: string;
	    reason: string;
	
	    static createFrom(source: any = {}) {
	        return new SkippedChapter(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.reason = source["reason"];
	    }
	}
	export class ImportResult {
	    novel_id: number;
	    title: string;
	    chapter_count: number;
	    skipped_count: number;
	    skipped_chapters: SkippedChapter[];
	    needs_llm: boolean;
	    file_path?: string;
	
	    static createFrom(source: any = {}) {
	        return new ImportResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.title = source["title"];
	        this.chapter_count = source["chapter_count"];
	        this.skipped_count = source["skipped_count"];
	        this.skipped_chapters = this.convertValues(source["skipped_chapters"], SkippedChapter);
	        this.needs_llm = source["needs_llm"];
	        this.file_path = source["file_path"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace llm {
	
	export class AvailableModel {
	    model: adapter.ModelInfo;
	    Key: string;
	    AdapterName: string;
	    ProviderName: string;
	    ProviderType: string;
	
	    static createFrom(source: any = {}) {
	        return new AvailableModel(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.model = this.convertValues(source["model"], adapter.ModelInfo);
	        this.Key = source["Key"];
	        this.AdapterName = source["AdapterName"];
	        this.ProviderName = source["ProviderName"];
	        this.ProviderType = source["ProviderType"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ProviderView {
	    key: string;
	    adapter_name: string;
	    provider_type: string;
	    name: string;
	    chat_url: string;
	    api_key: string;
	    platform_url: string;
	    help_text: string;
	    temperature?: number;
	    source: string;
	    builtin_models: adapter.ModelInfo[];
	    custom_models: adapter.ModelInfo[];
	
	    static createFrom(source: any = {}) {
	        return new ProviderView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.key = source["key"];
	        this.adapter_name = source["adapter_name"];
	        this.provider_type = source["provider_type"];
	        this.name = source["name"];
	        this.chat_url = source["chat_url"];
	        this.api_key = source["api_key"];
	        this.platform_url = source["platform_url"];
	        this.help_text = source["help_text"];
	        this.temperature = source["temperature"];
	        this.source = source["source"];
	        this.builtin_models = this.convertValues(source["builtin_models"], adapter.ModelInfo);
	        this.custom_models = this.convertValues(source["custom_models"], adapter.ModelInfo);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class LLMConfigView {
	    providers: ProviderView[];
	
	    static createFrom(source: any = {}) {
	        return new LLMConfigView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.providers = this.convertValues(source["providers"], ProviderView);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ProviderProbeInput {
	    adapter_name: string;
	    provider_name: string;
	    provider_type: string;
	    chat_url: string;
	    api_key: string;
	
	    static createFrom(source: any = {}) {
	        return new ProviderProbeInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.adapter_name = source["adapter_name"];
	        this.provider_name = source["provider_name"];
	        this.provider_type = source["provider_type"];
	        this.chat_url = source["chat_url"];
	        this.api_key = source["api_key"];
	    }
	}
	
	export class TestConnectionInput {
	    adapter_name: string;
	    provider_name: string;
	    provider_type: string;
	    chat_url: string;
	    api_key: string;
	    model_id: string;
	
	    static createFrom(source: any = {}) {
	        return new TestConnectionInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.adapter_name = source["adapter_name"];
	        this.provider_name = source["provider_name"];
	        this.provider_type = source["provider_type"];
	        this.chat_url = source["chat_url"];
	        this.api_key = source["api_key"];
	        this.model_id = source["model_id"];
	    }
	}

}

export namespace location {
	
	export class Location {
	    id: number;
	    novel_id: number;
	    name: string;
	    location_type: string;
	    description: string;
	    detail_json: string;
	    parent_location_id?: number;
	    tags: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new Location(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.location_type = source["location_type"];
	        this.description = source["description"];
	        this.detail_json = source["detail_json"];
	        this.parent_location_id = source["parent_location_id"];
	        this.tags = source["tags"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class LocationRelation {
	    id: number;
	    novel_id: number;
	    location_a_id: number;
	    location_b_id: number;
	    relation_type: string;
	    description: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new LocationRelation(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.location_a_id = source["location_a_id"];
	        this.location_b_id = source["location_b_id"];
	        this.relation_type = source["relation_type"];
	        this.description = source["description"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace mcpclient {
	
	export class ConnectionInput {
	    id: string;
	    name: string;
	    transport: string;
	    command: string;
	    args: string[];
	    endpoint: string;
	    enabled: boolean;
	    credentials?: clientcfg.Secrets;
	
	    static createFrom(source: any = {}) {
	        return new ConnectionInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.transport = source["transport"];
	        this.command = source["command"];
	        this.args = source["args"];
	        this.endpoint = source["endpoint"];
	        this.enabled = source["enabled"];
	        this.credentials = this.convertValues(source["credentials"], clientcfg.Secrets);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ConnectionStatus {
	    connected: boolean;
	    tool_count: number;
	    last_error: string;
	
	    static createFrom(source: any = {}) {
	        return new ConnectionStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.connected = source["connected"];
	        this.tool_count = source["tool_count"];
	        this.last_error = source["last_error"];
	    }
	}
	export class ConnectionView {
	    config: clientcfg.Connection;
	    env_keys: string[];
	    has_bearer_token: boolean;
	    status: ConnectionStatus;
	
	    static createFrom(source: any = {}) {
	        return new ConnectionView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.config = this.convertValues(source["config"], clientcfg.Connection);
	        this.env_keys = source["env_keys"];
	        this.has_bearer_token = source["has_bearer_token"];
	        this.status = this.convertValues(source["status"], ConnectionStatus);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ToolView {
	    name: string;
	    description: string;
	    allowed: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ToolView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.allowed = source["allowed"];
	    }
	}

}

export namespace mcpserver {
	
	export class Status {
	    running: boolean;
	    stopping: boolean;
	    url: string;
	
	    static createFrom(source: any = {}) {
	        return new Status(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.running = source["running"];
	        this.stopping = source["stopping"];
	        this.url = source["url"];
	    }
	}
	export class LocalView {
	    config: servercfg.Local;
	    available_tools: string[];
	    token: string;
	    status: Status;
	    last_error: string;
	
	    static createFrom(source: any = {}) {
	        return new LocalView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.config = this.convertValues(source["config"], servercfg.Local);
	        this.available_tools = source["available_tools"];
	        this.token = source["token"];
	        this.status = this.convertValues(source["status"], Status);
	        this.last_error = source["last_error"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace novel {
	
	export class Novel {
	    id: number;
	    title: string;
	    genre: string;
	    description: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new Novel(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.genre = source["genre"];
	        this.description = source["description"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace pattern {
	
	export class BatchTrace {
	    index: number;
	    input_count: number;
	    output_count: number;
	    approx_tokens: number;
	
	    static createFrom(source: any = {}) {
	        return new BatchTrace(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.index = source["index"];
	        this.input_count = source["input_count"];
	        this.output_count = source["output_count"];
	        this.approx_tokens = source["approx_tokens"];
	    }
	}
	export class BoundaryHint {
	    start_chapter_id: number;
	    end_chapter_id: number;
	    hint: string;
	
	    static createFrom(source: any = {}) {
	        return new BoundaryHint(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.start_chapter_id = source["start_chapter_id"];
	        this.end_chapter_id = source["end_chapter_id"];
	        this.hint = source["hint"];
	    }
	}
	export class ChapterSummaryItem {
	    chapter_id: number;
	    summary: string;
	
	    static createFrom(source: any = {}) {
	        return new ChapterSummaryItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapter_id = source["chapter_id"];
	        this.summary = source["summary"];
	    }
	}
	export class Chunk {
	    name: string;
	    start_chapter_id: number;
	    end_chapter_id: number;
	    content: string;
	
	    static createFrom(source: any = {}) {
	        return new Chunk(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.start_chapter_id = source["start_chapter_id"];
	        this.end_chapter_id = source["end_chapter_id"];
	        this.content = source["content"];
	    }
	}
	export class ChunkRoundTrace {
	    round: number;
	    input_count: number;
	    output_count: number;
	    token_count: number;
	    batches: BatchTrace[];
	    chunks: Chunk[];
	
	    static createFrom(source: any = {}) {
	        return new ChunkRoundTrace(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.round = source["round"];
	        this.input_count = source["input_count"];
	        this.output_count = source["output_count"];
	        this.token_count = source["token_count"];
	        this.batches = this.convertValues(source["batches"], BatchTrace);
	        this.chunks = this.convertValues(source["chunks"], Chunk);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ExtractPatternInput {
	    task_id?: string;
	    novel_id: number;
	    adapter_name: string;
	    provider_name: string;
	    model_id: string;
	    reasoning_effort: string;
	    chapter_ids?: number[];
	
	    static createFrom(source: any = {}) {
	        return new ExtractPatternInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.task_id = source["task_id"];
	        this.novel_id = source["novel_id"];
	        this.adapter_name = source["adapter_name"];
	        this.provider_name = source["provider_name"];
	        this.model_id = source["model_id"];
	        this.reasoning_effort = source["reasoning_effort"];
	        this.chapter_ids = source["chapter_ids"];
	    }
	}
	export class Trace {
	    task_id?: string;
	    novel_id: number;
	    chapter_count: number;
	    context_window: number;
	    batch_budget: number;
	    boundaries: BoundaryHint[];
	    summaries: ChapterSummaryItem[];
	    chunk_rounds: ChunkRoundTrace[];
	    final_tokens: number;
	
	    static createFrom(source: any = {}) {
	        return new Trace(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.task_id = source["task_id"];
	        this.novel_id = source["novel_id"];
	        this.chapter_count = source["chapter_count"];
	        this.context_window = source["context_window"];
	        this.batch_budget = source["batch_budget"];
	        this.boundaries = this.convertValues(source["boundaries"], BoundaryHint);
	        this.summaries = this.convertValues(source["summaries"], ChapterSummaryItem);
	        this.chunk_rounds = this.convertValues(source["chunk_rounds"], ChunkRoundTrace);
	        this.final_tokens = source["final_tokens"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ExtractPatternResult {
	    task_id?: string;
	    name: string;
	    description: string;
	    raw_content: string;
	    file_path: string;
	    trace?: Trace;
	
	    static createFrom(source: any = {}) {
	        return new ExtractPatternResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.task_id = source["task_id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.raw_content = source["raw_content"];
	        this.file_path = source["file_path"];
	        this.trace = this.convertValues(source["trace"], Trace);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace preference {
	
	export class PreferenceItem {
	    id: number;
	    novel_id: number;
	    is_global: boolean;
	    category: string;
	    content: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new PreferenceItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.is_global = source["is_global"];
	        this.category = source["category"];
	        this.content = source["content"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace reader {
	
	export class ReaderPerspective {
	    id: number;
	    novel_id: number;
	    type: string;
	    content: string;
	    related_truth: string;
	    planted_chapter_id?: number;
	    revealed_chapter_id?: number;
	    // Go type: time
	    created_at: any;
	
	    static createFrom(source: any = {}) {
	        return new ReaderPerspective(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.type = source["type"];
	        this.content = source["content"];
	        this.related_truth = source["related_truth"];
	        this.planted_chapter_id = source["planted_chapter_id"];
	        this.revealed_chapter_id = source["revealed_chapter_id"];
	        this.created_at = this.convertValues(source["created_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace remote {
	
	export class RemoteSkillMeta {
	    name: string;
	    description: string;
	    category: string;
	    mode: string;
	    author: string;
	    version: number;
	    file: string;
	
	    static createFrom(source: any = {}) {
	        return new RemoteSkillMeta(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.category = source["category"];
	        this.mode = source["mode"];
	        this.author = source["author"];
	        this.version = source["version"];
	        this.file = source["file"];
	    }
	}

}

export namespace report {
	
	export class ModelUsage {
	    Provider: string;
	    Model: string;
	    UsageCount: number;
	    InputTokens: number;
	    OutputTokens: number;
	    TotalTokens: number;
	    CacheHitTokens: number;
	    CacheMissTokens: number;
	    ReasoningTokens: number;
	
	    static createFrom(source: any = {}) {
	        return new ModelUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Provider = source["Provider"];
	        this.Model = source["Model"];
	        this.UsageCount = source["UsageCount"];
	        this.InputTokens = source["InputTokens"];
	        this.OutputTokens = source["OutputTokens"];
	        this.TotalTokens = source["TotalTokens"];
	        this.CacheHitTokens = source["CacheHitTokens"];
	        this.CacheMissTokens = source["CacheMissTokens"];
	        this.ReasoningTokens = source["ReasoningTokens"];
	    }
	}
	export class MonthlySummary {
	    Month: number;
	    WordsAdded: number;
	    CreativeSeconds: number;
	
	    static createFrom(source: any = {}) {
	        return new MonthlySummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Month = source["Month"];
	        this.WordsAdded = source["WordsAdded"];
	        this.CreativeSeconds = source["CreativeSeconds"];
	    }
	}
	export class WritingSummary {
	    WordsAdded: number;
	    WordsDeleted: number;
	    WordsNet: number;
	    ActiveDays: number;
	    LongestStreak: number;
	
	    static createFrom(source: any = {}) {
	        return new WritingSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.WordsAdded = source["WordsAdded"];
	        this.WordsDeleted = source["WordsDeleted"];
	        this.WordsNet = source["WordsNet"];
	        this.ActiveDays = source["ActiveDays"];
	        this.LongestStreak = source["LongestStreak"];
	    }
	}
	export class DateRange {
	    Start: string;
	    End: string;
	
	    static createFrom(source: any = {}) {
	        return new DateRange(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Start = source["Start"];
	        this.End = source["End"];
	    }
	}
	export class AnnualReport {
	    Year: number;
	    // Go type: time
	    TrackingStartedAt?: any;
	    TrackingStartDate: string;
	    Coverage?: DateRange;
	    Activity: activity.ActivityDelta;
	    Writing: WritingSummary;
	    Usage: activity.TokenUsage;
	    UsageCount: number;
	    DailyActivity: activity.DailyActivity[];
	    DailyWriting: writing.DailyActivity[];
	    DailyLLMUsage: activity.DailyLLMUsage[];
	    Monthly: MonthlySummary[];
	    Novels: writing.NovelWords[];
	    Models: ModelUsage[];
	
	    static createFrom(source: any = {}) {
	        return new AnnualReport(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Year = source["Year"];
	        this.TrackingStartedAt = this.convertValues(source["TrackingStartedAt"], null);
	        this.TrackingStartDate = source["TrackingStartDate"];
	        this.Coverage = this.convertValues(source["Coverage"], DateRange);
	        this.Activity = this.convertValues(source["Activity"], activity.ActivityDelta);
	        this.Writing = this.convertValues(source["Writing"], WritingSummary);
	        this.Usage = this.convertValues(source["Usage"], activity.TokenUsage);
	        this.UsageCount = source["UsageCount"];
	        this.DailyActivity = this.convertValues(source["DailyActivity"], activity.DailyActivity);
	        this.DailyWriting = this.convertValues(source["DailyWriting"], writing.DailyActivity);
	        this.DailyLLMUsage = this.convertValues(source["DailyLLMUsage"], activity.DailyLLMUsage);
	        this.Monthly = this.convertValues(source["Monthly"], MonthlySummary);
	        this.Novels = this.convertValues(source["Novels"], writing.NovelWords);
	        this.Models = this.convertValues(source["Models"], ModelUsage);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	

}

export namespace search {
	
	export class Result {
	    type: string;
	    id: number;
	    title: string;
	    subtitle: string;
	    chapter_id: number;
	    reading_number: number;
	    file_path: string;
	    match_prefix: string;
	    match_hit: string;
	    match_suffix: string;
	    match_position: number;
	    match_len: number;
	    relevance: number;
	    panel_id: string;
	
	    static createFrom(source: any = {}) {
	        return new Result(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.type = source["type"];
	        this.id = source["id"];
	        this.title = source["title"];
	        this.subtitle = source["subtitle"];
	        this.chapter_id = source["chapter_id"];
	        this.reading_number = source["reading_number"];
	        this.file_path = source["file_path"];
	        this.match_prefix = source["match_prefix"];
	        this.match_hit = source["match_hit"];
	        this.match_suffix = source["match_suffix"];
	        this.match_position = source["match_position"];
	        this.match_len = source["match_len"];
	        this.relevance = source["relevance"];
	        this.panel_id = source["panel_id"];
	    }
	}

}

export namespace servercfg {
	
	export class Local {
	    enabled: boolean;
	    port: number;
	    allowed_tools: string[];
	
	    static createFrom(source: any = {}) {
	        return new Local(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.enabled = source["enabled"];
	        this.port = source["port"];
	        this.allowed_tools = source["allowed_tools"];
	    }
	}

}

export namespace session {
	
	export class Message {
	    id: number;
	    session_id: string;
	    turn_id: number;
	    role: string;
	    content: string;
	    thinking_content?: string;
	    has_thinking: boolean;
	    token_count: number;
	    extra_metadata?: string;
	    version: number;
	    to_api: boolean;
	    to_frontend: boolean;
	    event_type?: string;
	    agent_type: string;
	    sub_task_id?: string;
	    // Go type: time
	    created_at: any;
	
	    static createFrom(source: any = {}) {
	        return new Message(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.session_id = source["session_id"];
	        this.turn_id = source["turn_id"];
	        this.role = source["role"];
	        this.content = source["content"];
	        this.thinking_content = source["thinking_content"];
	        this.has_thinking = source["has_thinking"];
	        this.token_count = source["token_count"];
	        this.extra_metadata = source["extra_metadata"];
	        this.version = source["version"];
	        this.to_api = source["to_api"];
	        this.to_frontend = source["to_frontend"];
	        this.event_type = source["event_type"];
	        this.agent_type = source["agent_type"];
	        this.sub_task_id = source["sub_task_id"];
	        this.created_at = this.convertValues(source["created_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class MessagePage {
	    items: Message[];
	    next_before_turn_id: number;
	    has_more: boolean;
	
	    static createFrom(source: any = {}) {
	        return new MessagePage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], Message);
	        this.next_before_turn_id = source["next_before_turn_id"];
	        this.has_more = source["has_more"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace setting {
	
	export class SettingItem {
	    id: number;
	    novel_id: number;
	    category: string;
	    content: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new SettingItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.category = source["category"];
	        this.content = source["content"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace skill {
	
	export class SkillMeta {
	    name: string;
	    description: string;
	    category: string;
	    mode: string;
	    author: string;
	    version: number;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new SkillMeta(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.category = source["category"];
	        this.mode = source["mode"];
	        this.author = source["author"];
	        this.version = source["version"];
	        this.source = source["source"];
	    }
	}

}

export namespace storage {
	
	export class NovelStorage {
	    id: number;
	    title: string;
	    totalBytes: number;
	    contentBytes: number;
	    gitBytes: number;
	    assetBytes: number;
	    otherBytes: number;
	    vectorChunks: number;
	    vectorBytes: number;
	
	    static createFrom(source: any = {}) {
	        return new NovelStorage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.totalBytes = source["totalBytes"];
	        this.contentBytes = source["contentBytes"];
	        this.gitBytes = source["gitBytes"];
	        this.assetBytes = source["assetBytes"];
	        this.otherBytes = source["otherBytes"];
	        this.vectorChunks = source["vectorChunks"];
	        this.vectorBytes = source["vectorBytes"];
	    }
	}
	export class PageResult_github_com_sigpanic_goink_app_SessionMeta_ {
	    items: app.SessionMeta[];
	    total: number;
	    page: number;
	    size: number;
	    total_pages: number;
	
	    static createFrom(source: any = {}) {
	        return new PageResult_github_com_sigpanic_goink_app_SessionMeta_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], app.SessionMeta);
	        this.total = source["total"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.total_pages = source["total_pages"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class PageResult_github_com_sigpanic_goink_internal_character_GroupMember_ {
	    items: character.GroupMember[];
	    total: number;
	    page: number;
	    size: number;
	    total_pages: number;
	
	    static createFrom(source: any = {}) {
	        return new PageResult_github_com_sigpanic_goink_internal_character_GroupMember_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], character.GroupMember);
	        this.total = source["total"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.total_pages = source["total_pages"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class PageResult_github_com_sigpanic_goink_internal_character_GroupView_ {
	    items: character.GroupView[];
	    total: number;
	    page: number;
	    size: number;
	    total_pages: number;
	
	    static createFrom(source: any = {}) {
	        return new PageResult_github_com_sigpanic_goink_internal_character_GroupView_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], character.GroupView);
	        this.total = source["total"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.total_pages = source["total_pages"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class PageResult_github_com_sigpanic_goink_internal_skill_remote_RemoteSkillMeta_ {
	    items: remote.RemoteSkillMeta[];
	    total: number;
	    page: number;
	    size: number;
	    total_pages: number;
	
	    static createFrom(source: any = {}) {
	        return new PageResult_github_com_sigpanic_goink_internal_skill_remote_RemoteSkillMeta_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], remote.RemoteSkillMeta);
	        this.total = source["total"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.total_pages = source["total_pages"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class PageResult_github_com_sigpanic_goink_internal_style_Sample_ {
	    items: style.Sample[];
	    total: number;
	    page: number;
	    size: number;
	    total_pages: number;
	
	    static createFrom(source: any = {}) {
	        return new PageResult_github_com_sigpanic_goink_internal_style_Sample_(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], style.Sample);
	        this.total = source["total"];
	        this.page = source["page"];
	        this.size = source["size"];
	        this.total_pages = source["total_pages"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class StorageCategory {
	    key: string;
	    bytes: number;
	
	    static createFrom(source: any = {}) {
	        return new StorageCategory(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.key = source["key"];
	        this.bytes = source["bytes"];
	    }
	}
	export class VectorDBStats {
	    path: string;
	    fileBytes: number;
	    chunks: number;
	    estimatedBytes: number;
	
	    static createFrom(source: any = {}) {
	        return new VectorDBStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.fileBytes = source["fileBytes"];
	        this.chunks = source["chunks"];
	        this.estimatedBytes = source["estimatedBytes"];
	    }
	}
	export class StorageStats {
	    dataDir: string;
	    dataDirBytes: number;
	    dataDirFreeBytes: number;
	    mainDBBytes: number;
	    mainDBPageBytes: number;
	    mainDBFreeBytes: number;
	    messagesBytes: number;
	    operationLogBytes: number;
	    otherMainDBBytes: number;
	    vectorDB: VectorDBStats;
	    localDataDir: string;
	    localDataBytes: number;
	    configDir: string;
	    configDirBytes: number;
	    tempDirFreeBytes: number;
	    categories: StorageCategory[];
	    novels: NovelStorage[];
	
	    static createFrom(source: any = {}) {
	        return new StorageStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.dataDir = source["dataDir"];
	        this.dataDirBytes = source["dataDirBytes"];
	        this.dataDirFreeBytes = source["dataDirFreeBytes"];
	        this.mainDBBytes = source["mainDBBytes"];
	        this.mainDBPageBytes = source["mainDBPageBytes"];
	        this.mainDBFreeBytes = source["mainDBFreeBytes"];
	        this.messagesBytes = source["messagesBytes"];
	        this.operationLogBytes = source["operationLogBytes"];
	        this.otherMainDBBytes = source["otherMainDBBytes"];
	        this.vectorDB = this.convertValues(source["vectorDB"], VectorDBStats);
	        this.localDataDir = source["localDataDir"];
	        this.localDataBytes = source["localDataBytes"];
	        this.configDir = source["configDir"];
	        this.configDirBytes = source["configDirBytes"];
	        this.tempDirFreeBytes = source["tempDirFreeBytes"];
	        this.categories = this.convertValues(source["categories"], StorageCategory);
	        this.novels = this.convertValues(source["novels"], NovelStorage);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class VacuumResult {
	    FreelistBefore: number;
	    FreelistAfter: number;
	    Skipped: boolean;
	
	    static createFrom(source: any = {}) {
	        return new VacuumResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.FreelistBefore = source["FreelistBefore"];
	        this.FreelistAfter = source["FreelistAfter"];
	        this.Skipped = source["Skipped"];
	    }
	}

}

export namespace storyarc {
	
	export class ArcNode {
	    id: number;
	    novel_id: number;
	    story_arc_id: number;
	    title: string;
	    description: string;
	    target_reading_number: number;
	    actual_chapter_id?: number;
	    status: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new ArcNode(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.story_arc_id = source["story_arc_id"];
	        this.title = source["title"];
	        this.description = source["description"];
	        this.target_reading_number = source["target_reading_number"];
	        this.actual_chapter_id = source["actual_chapter_id"];
	        this.status = source["status"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class StoryArc {
	    id: number;
	    novel_id: number;
	    name: string;
	    description: string;
	    arc_type: string;
	    importance: number;
	    status: string;
	    reactivate_at: string;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new StoryArc(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.arc_type = source["arc_type"];
	        this.importance = source["importance"];
	        this.status = source["status"];
	        this.reactivate_at = source["reactivate_at"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace style {
	
	export class ExtractResult {
	    name: string;
	    description: string;
	    raw_content: string;
	    file_path: string;
	
	    static createFrom(source: any = {}) {
	        return new ExtractResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.raw_content = source["raw_content"];
	        this.file_path = source["file_path"];
	    }
	}
	export class Sample {
	    id: number;
	    novel_id: number;
	    is_global: boolean;
	    name: string;
	    content: string;
	    preview: string;
	    tags: string[];
	    word_count: number;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new Sample(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.is_global = source["is_global"];
	        this.name = source["name"];
	        this.content = source["content"];
	        this.preview = source["preview"];
	        this.tags = source["tags"];
	        this.word_count = source["word_count"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Stats {
	    total_chars: number;
	    total_words: number;
	    sentence_count: number;
	    short_sent_pct: number;
	    mid_sent_pct: number;
	    long_sent_pct: number;
	    avg_sent_len: number;
	    sent_len_std_dev: number;
	    comma_density: number;
	    period_density: number;
	    exclaim_density: number;
	    question_density: number;
	    quote_density: number;
	    paragraph_count: number;
	    avg_para_len: number;
	
	    static createFrom(source: any = {}) {
	        return new Stats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.total_chars = source["total_chars"];
	        this.total_words = source["total_words"];
	        this.sentence_count = source["sentence_count"];
	        this.short_sent_pct = source["short_sent_pct"];
	        this.mid_sent_pct = source["mid_sent_pct"];
	        this.long_sent_pct = source["long_sent_pct"];
	        this.avg_sent_len = source["avg_sent_len"];
	        this.sent_len_std_dev = source["sent_len_std_dev"];
	        this.comma_density = source["comma_density"];
	        this.period_density = source["period_density"];
	        this.exclaim_density = source["exclaim_density"];
	        this.question_density = source["question_density"];
	        this.quote_density = source["quote_density"];
	        this.paragraph_count = source["paragraph_count"];
	        this.avg_para_len = source["avg_para_len"];
	    }
	}

}

export namespace thanks {
	
	export class Sponsor {
	    name?: string;
	    url?: string;
	    date: string;
	    anonymous?: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Sponsor(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.url = source["url"];
	        this.date = source["date"];
	        this.anonymous = source["anonymous"];
	    }
	}
	export class Result {
	    sponsors: Sponsor[];
	    source: string;
	    warningCode?: string;
	
	    static createFrom(source: any = {}) {
	        return new Result(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.sponsors = this.convertValues(source["sponsors"], Sponsor);
	        this.source = source["source"];
	        this.warningCode = source["warningCode"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace timeline {
	
	export class ChapterPlan {
	    novel_id: number;
	    scope: string;
	    content: string;
	
	    static createFrom(source: any = {}) {
	        return new ChapterPlan(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.scope = source["scope"];
	        this.content = source["content"];
	    }
	}
	export class TimelineEntry {
	    id: number;
	    novel_id: number;
	    category: string;
	    status: string;
	    title: string;
	    content: string;
	    detail_json: string;
	    target_reading_number: number;
	    importance: number;
	    source_chapter_id?: number;
	    source: string;
	    resolved_chapter_id?: number;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	
	    static createFrom(source: any = {}) {
	        return new TimelineEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.category = source["category"];
	        this.status = source["status"];
	        this.title = source["title"];
	        this.content = source["content"];
	        this.detail_json = source["detail_json"];
	        this.target_reading_number = source["target_reading_number"];
	        this.importance = source["importance"];
	        this.source_chapter_id = source["source_chapter_id"];
	        this.source = source["source"];
	        this.resolved_chapter_id = source["resolved_chapter_id"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace update {
	
	export class ReleaseInfo {
	    tag_name: string;
	    name: string;
	    body: string;
	    html_url: string;
	    published_at: string;
	
	    static createFrom(source: any = {}) {
	        return new ReleaseInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.tag_name = source["tag_name"];
	        this.name = source["name"];
	        this.body = source["body"];
	        this.html_url = source["html_url"];
	        this.published_at = source["published_at"];
	    }
	}
	export class CheckResult {
	    currentVersion: string;
	    latest: ReleaseInfo;
	    hasUpdate: boolean;
	
	    static createFrom(source: any = {}) {
	        return new CheckResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.currentVersion = source["currentVersion"];
	        this.latest = this.convertValues(source["latest"], ReleaseInfo);
	        this.hasUpdate = source["hasUpdate"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace volume {
	
	export class PlaceInput {
	    novel_id: number;
	    source_volume_id?: number;
	    name?: string;
	    before_volume_id?: number;
	
	    static createFrom(source: any = {}) {
	        return new PlaceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.novel_id = source["novel_id"];
	        this.source_volume_id = source["source_volume_id"];
	        this.name = source["name"];
	        this.before_volume_id = source["before_volume_id"];
	    }
	}
	export class Volume {
	    id: number;
	    novel_id: number;
	    name: string;
	    sort_order: number;
	    // Go type: time
	    created_at: any;
	    // Go type: time
	    updated_at: any;
	    outline_file_path: string;
	
	    static createFrom(source: any = {}) {
	        return new Volume(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.novel_id = source["novel_id"];
	        this.name = source["name"];
	        this.sort_order = source["sort_order"];
	        this.created_at = this.convertValues(source["created_at"], null);
	        this.updated_at = this.convertValues(source["updated_at"], null);
	        this.outline_file_path = source["outline_file_path"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace writing {
	
	export class DailyActivity {
	    date: string;
	    words_net: number;
	    words_added: number;
	    words_deleted: number;
	
	    static createFrom(source: any = {}) {
	        return new DailyActivity(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.date = source["date"];
	        this.words_net = source["words_net"];
	        this.words_added = source["words_added"];
	        this.words_deleted = source["words_deleted"];
	    }
	}
	export class NovelWords {
	    NovelID: number;
	    Title: string;
	    Deleted: boolean;
	    WordsAdded: number;
	
	    static createFrom(source: any = {}) {
	        return new NovelWords(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.NovelID = source["NovelID"];
	        this.Title = source["Title"];
	        this.Deleted = source["Deleted"];
	        this.WordsAdded = source["WordsAdded"];
	    }
	}
	export class WritingStats {
	    total_words: number;
	    total_days_active: number;
	    current_streak: number;
	    longest_streak: number;
	    total_novels: number;
	    total_chapters: number;
	
	    static createFrom(source: any = {}) {
	        return new WritingStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.total_words = source["total_words"];
	        this.total_days_active = source["total_days_active"];
	        this.current_streak = source["current_streak"];
	        this.longest_streak = source["longest_streak"];
	        this.total_novels = source["total_novels"];
	        this.total_chapters = source["total_chapters"];
	    }
	}

}

