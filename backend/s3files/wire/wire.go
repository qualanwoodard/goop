//go:build wireinject

package wire

import (
	"context"

	"github.com/google/wire"
	"github.com/qualanwoodard/goop/backend/s3files/internal/config"
)

// Initialize constructs application dependencies from the embedded state.
func Initialize(ctx context.Context, terraformState []byte) (Dependencies, error) {
	wire.Build(
		config.New,
		newS3Client,
		wire.Struct(new(Dependencies), "*"),
	)
	return Dependencies{}, nil
}
