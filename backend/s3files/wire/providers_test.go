package wire

import (
	"context"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

func TestS3ClientSignsRequestsWithEnvironmentCredentials(t *testing.T) {
	t.Setenv("AWS_ACCESS_KEY_ID", "test-role-key")
	t.Setenv("AWS_SECRET_ACCESS_KEY", "test-role-secret")
	t.Setenv("AWS_SESSION_TOKEN", "test-role-token")
	t.Setenv("AWS_PROFILE", "")
	t.Setenv("AWS_CONFIG_FILE", filepath.Join(t.TempDir(), "config"))
	t.Setenv("AWS_SHARED_CREDENTIALS_FILE", filepath.Join(t.TempDir(), "credentials"))
	t.Setenv("AWS_EC2_METADATA_DISABLED", "true")
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.Contains(r.Header.Get("Authorization"), "Credential=test-role-key/") {
			t.Error("request was not signed with the environment access key")
			w.WriteHeader(http.StatusForbidden)
			return
		}
		if r.Header.Get("X-Amz-Security-Token") != "test-role-token" {
			t.Error("request is missing the temporary session token")
			w.WriteHeader(http.StatusForbidden)
			return
		}
		w.Header().Set("Content-Type", "application/xml")
		w.Write([]byte(`<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Name>example-files</Name><KeyCount>0</KeyCount><IsTruncated>false</IsTruncated></ListBucketResult>`))
	}))
	defer server.Close()
	ctx := context.Background()
	deps, err := Initialize(ctx, []byte(`{"version":4,"resources":[{"mode":"managed","type":"aws_s3_bucket","name":"files","instances":[{"attributes":{"bucket":"example-files","bucket_region":"us-east-2"}}]}]}`))
	if err != nil {
		t.Fatal(err)
	}
	client := deps.S3
	if deps.Config.S3.Bucket != "example-files" {
		t.Fatal("bucket was not loaded from state")
	}
	if client.Options().Region != "us-east-2" {
		t.Fatal("configured region was not preserved")
	}
	_, err = client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{Bucket: aws.String("example-files")}, func(o *s3.Options) {
		o.BaseEndpoint = aws.String(server.URL)
		o.UsePathStyle = true
	})
	if err != nil {
		t.Fatal(err)
	}
}

func TestInitializeRejectsInvalidTerraformState(t *testing.T) {
	if _, err := Initialize(context.Background(), []byte(`{`)); err == nil {
		t.Fatal("expected config error from injector")
	}
}
