package tfconfig

import (
	"fmt"
	"strings"
	"testing"
)

func TestDecode(t *testing.T) {
	for _, tc := range []struct{ name, state, want, errorText string }{
		{name: "bucket", state: stateWith(`{"bucket":"example-files"}`), want: "example-files"},
		{name: "malformed JSON", state: `{`, errorText: "parse Terraform state"},
		{name: "unsupported version", state: `{"version":3}`, errorText: "unsupported Terraform state version"},
		{name: "missing resource", state: `{"version":4,"resources":[]}`, errorText: "found 0"},
		{name: "missing bucket", state: stateWith(`{}`), errorText: "missing or null"},
		{name: "null bucket", state: stateWith(`{"bucket":null}`), errorText: "missing or null"},
		{name: "empty bucket is project validation", state: stateWith(`{"bucket":""}`), want: ""},
		{name: "wrong attribute type", state: stateWith(`{"bucket":123}`), errorText: "decode Terraform attribute"},
		{name: "data resource is ignored", state: strings.Replace(stateWith(`{"bucket":"wrong"}`), `"managed"`, `"data"`, 1), errorText: "found 0"},
		{name: "module resource is ignored", state: strings.Replace(stateWith(`{"bucket":"wrong"}`), `"mode":`, `"module":"module.other","mode":`, 1), errorText: "found 0"},
		{name: "indexed resource", state: strings.Replace(stateWith(`{"bucket":"wrong"}`), `"attributes":`, `"index_key":0,"attributes":`, 1), errorText: "indexed resource"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var got struct {
				S3 struct {
					Bucket string `terraform:"aws_s3_bucket.files.bucket"`
				}
			}
			err := Decode([]byte(tc.state), &got)
			if tc.errorText != "" {
				if err == nil || !strings.Contains(err.Error(), tc.errorText) {
					t.Fatalf("got %v; want error containing %q", err, tc.errorText)
				}
				return
			}
			if err != nil || got.S3.Bucket != tc.want {
				t.Fatalf("got %+v, %v; want bucket %q", got, err, tc.want)
			}
		})
	}
}

func stateWith(attributes string) string {
	return fmt.Sprintf(`{"version":4,"resources":[{"mode":"managed","type":"aws_s3_bucket","name":"files","instances":[{"attributes":%s}]}]}`, attributes)
}

func TestDecodeOtherFieldTypes(t *testing.T) {
	var config struct {
		Storage struct {
			Enabled bool `terraform:"aws_s3_bucket.files.enabled"`
			Limit   int  `terraform:"aws_s3_bucket.files.limit"`
		}
		Label string
	}
	config.Label = "unchanged"
	if err := Decode([]byte(stateWith(`{"enabled":true,"limit":12}`)), &config); err != nil {
		t.Fatal(err)
	}
	if !config.Storage.Enabled || config.Storage.Limit != 12 || config.Label != "unchanged" {
		t.Fatalf("unexpected config: %+v", config)
	}
}

func TestDecodeRejectsInvalidDestinations(t *testing.T) {
	var pointer *struct{}
	for _, dest := range []any{nil, pointer, struct{}{}, new(string)} {
		if err := Decode([]byte(`{"version":4}`), dest); err == nil {
			t.Fatalf("accepted destination %T", dest)
		}
	}
}

func TestDecodeDoesNotPartiallyUpdateConfig(t *testing.T) {
	config := struct {
		Bucket  string `terraform:"aws_s3_bucket.files.bucket"`
		Missing string `terraform:"aws_s3_bucket.files.missing"`
	}{Bucket: "original"}
	if err := Decode([]byte(stateWith(`{"bucket":"new"}`)), &config); err == nil {
		t.Fatal("expected missing attribute error")
	}
	if config.Bucket != "original" {
		t.Fatal("config was partially updated")
	}
}

func TestDecodeReportsInvalidFields(t *testing.T) {
	for _, dest := range []any{
		&struct {
			Bucket string `terraform:"invalid"`
		}{},
		&struct {
			bucket string `terraform:"aws_s3_bucket.files.bucket"`
		}{},
	} {
		if err := Decode([]byte(stateWith(`{"bucket":"example-files"}`)), dest); err == nil {
			t.Fatalf("accepted invalid fields in %T", dest)
		}
	}
}
