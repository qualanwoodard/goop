package projectenv

import (
	"os"
	"path/filepath"
	"testing"
)

func TestReadDeployment(t *testing.T) {
	for _, tc := range []struct {
		name, content, want string
		invalid             bool
	}{
		{name: "role name", content: "iamRole: s3files-dev\n", want: "s3files-dev"},
		{name: "quoted role and future metadata", content: "iamRole: 's3files-dev' # runtime\nother: value\n", want: "s3files-dev"},
		{name: "missing role", content: "other: value\n", invalid: true},
		{name: "empty role", content: "iamRole: ''\n", invalid: true},
		{name: "malformed YAML", content: "iamRole: [\n", invalid: true},
		{name: "wrong type", content: "iamRole: [one, two]\n", invalid: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			dir := t.TempDir()
			if err := os.WriteFile(filepath.Join(dir, "deploy.yml"), []byte(tc.content), 0600); err != nil {
				t.Fatal(err)
			}
			got, err := readDeployment(dir)
			if tc.invalid {
				if err == nil {
					t.Fatal("expected invalid metadata error")
				}
				return
			}
			if err != nil || got.IAMRole != tc.want {
				t.Fatalf("got %+v, %v; want %s", got, err, tc.want)
			}
		})
	}
	if _, err := readDeployment(t.TempDir()); err == nil {
		t.Fatal("expected missing deploy.yml error")
	}
}

func TestSourceEnvironmentRequiresFileCredentials(t *testing.T) {
	t.Setenv("AWS_ACCESS_KEY_ID", "shell-key")
	t.Setenv("AWS_SECRET_ACCESS_KEY", "shell-secret")
	if _, err := sourceEnvironment(map[string]string{}); err == nil {
		t.Fatal("must not use inherited credentials")
	}
}

func TestAssumeRoleRejectsRootIdentity(t *testing.T) {
	bin := t.TempDir()
	if err := os.WriteFile(filepath.Join(bin, "aws"), []byte(`#!/bin/sh
[ "$2" = get-caller-identity ] || exit 29
printf '{"Account":"123456789012","Arn":"arn:aws:iam::123456789012:root"}'
`), 0700); err != nil {
		t.Fatal(err)
	}
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	if _, err := assumeRole(os.Environ(), "s3files-dev", "goop-test"); err == nil {
		t.Fatal("expected root-user error")
	}
}
