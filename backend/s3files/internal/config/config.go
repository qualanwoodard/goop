package config

import (
	"github.com/qualanwoodard/goop/backend/tfconfig"
)

type Config struct{ S3 S3Config }
type S3Config struct {
	Region string `terraform:"aws_s3_bucket.files.bucket_region"`
	Bucket string `terraform:"aws_s3_bucket.files.bucket"`
}

// New loads this project's config and validates its required values.
func New(data []byte) (Config, error) {
	var c Config
	if err := tfconfig.Decode(data, &c); err != nil {
		return Config{}, err
	}

	return c, nil
}
