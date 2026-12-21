package app

import (
	"context"
	"testing"

	"github.com/stretchr/testify/require"

	"github.com/sigpanic/goink/internal/migrate/engine"
)

func TestRegisterVectorSplitMigrationIdempotent(t *testing.T) {
	original := engine.Registry
	t.Cleanup(func() { engine.Registry = original })
	engine.Registry = nil

	registerVectorSplitMigration(context.Background())
	registerVectorSplitMigration(context.Background())

	require.Len(t, engine.Registry, 1)
	m := engine.Registry[0]
	require.Equal(t, vectorSplitMigrationName, m.Name)
	require.False(t, m.RequiresBackup)
	require.True(t, m.NonFatal)
	require.Len(t, m.PostDBMigrationSteps, 2)
	require.Equal(t, "1-copy-legacy-vectors", m.PostDBMigrationSteps[0].Key())
	require.Equal(t, "2-vacuum-main", m.PostDBMigrationSteps[1].Key())
}
