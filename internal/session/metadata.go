package session

import (
	"encoding/json"
	"fmt"
)

// SetMetadataField merges one JSON field into extra_metadata and preserves all
// other fields. extra_metadata is a shared JSON object used by images, tool
// calls and display metadata, so callers must not overwrite it wholesale.
func SetMetadataField(raw, key string, value any) (string, error) {
	metadata := make(map[string]json.RawMessage)
	if raw != "" {
		if err := json.Unmarshal([]byte(raw), &metadata); err != nil {
			return "", fmt.Errorf("decode metadata: %w", err)
		}
		if metadata == nil {
			metadata = make(map[string]json.RawMessage)
		}
	}
	data, err := json.Marshal(value)
	if err != nil {
		return "", fmt.Errorf("encode metadata.%s: %w", key, err)
	}
	metadata[key] = data
	merged, err := json.Marshal(metadata)
	if err != nil {
		return "", fmt.Errorf("encode metadata: %w", err)
	}
	return string(merged), nil
}
