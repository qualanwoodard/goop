package wire

import (
	"context"

	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/qualanwoodard/goop/backend/s3files/internal/config"
)

// Dependencies holds the initialized dependencies used by the application.
type Dependencies struct {
	Config config.Config
	S3     *s3.Client
}

// newS3Client adapts the project's configuration to the AWS SDK constructors.
func newS3Client(ctx context.Context, cfg config.Config) (*s3.Client, error) {
	awsCfg, err := awsconfig.LoadDefaultConfig(ctx, awsconfig.WithRegion(cfg.S3.Region))
	if err != nil {
		return nil, err
	}
	return s3.NewFromConfig(awsCfg), nil
}
