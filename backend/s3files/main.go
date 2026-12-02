package main

import (
	"context"
	_ "embed"
	"fmt"
	"os"

	"github.com/qualanwoodard/goop/backend/s3files/wire"

	"github.com/aws/aws-sdk-go-v2/service/s3"
)

//go:embed terraform.tfstate
var terraformState []byte

func main() {
	ctx := context.Background()
	deps, err := wire.Initialize(ctx, terraformState)
	if err != nil {
		fmt.Fprintln(os.Stderr, "s3files initialize:", err)
		os.Exit(1)
	}
	res, err := deps.S3.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
		Bucket: &deps.Config.S3.Bucket,
	})
	if err != nil {
		fmt.Fprintln(os.Stderr, "s3files list objects:", err)
		os.Exit(1)
	}

	fmt.Printf("Res: %+v\n", res)
}
