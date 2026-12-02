package terraform

import (
	"os"
	"path/filepath"
	"testing"
)

func TestRunAssumesProjectRoleBeforeTerraform(t *testing.T) {
	for _, tc := range []struct {
		name, mode, want string
		fail             bool
	}{
		{name: "init and apply", want: "init\napply -auto-approve -var=example=two words\n"},
		{name: "runtime role ignored", mode: "runtime", want: "init\napply -auto-approve -var=example=two words\n"},
		{name: "assume fails", mode: "deny", fail: true},
		{name: "init fails", mode: "init-fail", fail: true, want: "init\n"},
		{name: "missing metadata", mode: "no-metadata", want: "init\napply -auto-approve -var=example=two words\n"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			root := t.TempDir()
			project := filepath.Join(root, "backend", "terraform")
			bin := filepath.Join(root, "bin")
			for _, dir := range []string{project, bin, filepath.Join(root, ".git")} {
				if err := os.MkdirAll(dir, 0755); err != nil {
					t.Fatal(err)
				}
			}
			files := map[string]string{
				filepath.Join(root, ".env"):          "AWS_ACCESS_KEY_ID=source-key\nAWS_SECRET_ACCESS_KEY=source-secret\n",
				filepath.Join(project, ".env"):       "AWS_ACCESS_KEY_ID=wrong-nested-key\n",
				filepath.Join(project, "deploy.yml"): "iamRole: terraform\n",
				filepath.Join(project, "main.tf"):    "# fixture\n",
				filepath.Join(bin, "aws"): `#!/bin/sh
[ "$AWS_ACCESS_KEY_ID" = source-key ] || exit 21
[ "$AWS_SECRET_ACCESS_KEY" = source-secret ] || exit 22
[ -z "$AWS_SESSION_TOKEN" ] || exit 23
[ -z "$AWS_PROFILE" ] || exit 24
case "$2" in
 get-caller-identity)
  printf '{"Account":"123456789012","Arn":"arn:aws:iam::123456789012:user/developer"}' ;;
 assume-role)
  [ "$4" = arn:aws:iam::123456789012:role/terraform ] || exit 25
  [ "$6" = goop-terraform ] || exit 26
  [ "$GOOP_TEST_MODE" != deny ] || exit 27
  printf '{"Credentials":{"AccessKeyId":"role-key","SecretAccessKey":"role-secret","SessionToken":"role-token"}}' ;;
 *) exit 28 ;;
esac
`,
				filepath.Join(bin, "terraform"): `#!/bin/sh
[ "$AWS_ACCESS_KEY_ID" = role-key ] || exit 31
[ "$AWS_SECRET_ACCESS_KEY" = role-secret ] || exit 32
[ "$AWS_SESSION_TOKEN" = role-token ] || exit 33
[ "$PWD" = "$GOOP_TEST_PROJECT" ] || exit 34
[ "$TF_PLUGIN_CACHE_DIR" = "$GOOP_TEST_CACHE" ] || exit 36
[ -d "$TF_PLUGIN_CACHE_DIR" ] || exit 37
printf '%s\n' "$*" >> "$GOOP_TEST_LOG"
if [ "$1" = init ] && [ "$GOOP_TEST_MODE" = init-fail ]; then exit 35; fi
`,
			}
			if tc.mode == "runtime" {
				files[filepath.Join(project, "deploy.yml")] = "iamRole: s3files\n"
			}

			if tc.mode == "no-metadata" {
				delete(files, filepath.Join(project, "deploy.yml"))
			}
			for path, contents := range files {
				if err := os.WriteFile(path, []byte(contents), 0700); err != nil {
					t.Fatal(err)
				}
			}
			t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
			t.Setenv("AWS_SESSION_TOKEN", "stale")
			t.Setenv("AWS_PROFILE", "unrelated")
			t.Setenv("GOOP_TEST_MODE", tc.mode)
			t.Setenv("GOOP_TEST_PROJECT", project)
			cache := filepath.Join(root, "provider-cache")
			t.Setenv("TF_PLUGIN_CACHE_DIR", cache)
			t.Setenv("GOOP_TEST_CACHE", cache)
			log := filepath.Join(root, "calls")
			t.Setenv("GOOP_TEST_LOG", log)
			err := Run([]string{project, "-auto-approve", "-var=example=two words"})
			if (err != nil) != tc.fail {
				t.Fatalf("unexpected result: %v", err)
			}
			data, err := os.ReadFile(log)
			if tc.want == "" {
				if !os.IsNotExist(err) {
					t.Fatalf("Terraform must not start: %q, %v", data, err)
				}
			} else if err != nil || string(data) != tc.want {
				t.Fatalf("got %q, %v; want %q", data, err, tc.want)
			}
		})
	}
}

func TestProviderCache(t *testing.T) {
	base := t.TempDir()
	t.Setenv("XDG_CACHE_HOME", base)
	for _, tc := range []struct{ name, setting, want string }{
		{name: "default", want: filepath.Join(base, "goop", "terraform", "providers")},
		{name: "custom", setting: filepath.Join(base, "custom"), want: filepath.Join(base, "custom")},
		{name: "relative to project", setting: "relative-cache", want: filepath.Join(base, "relative-cache")},
	} {
		t.Run(tc.name, func(t *testing.T) {
			env, err := providerCache(base, []string{"OTHER=value", "TF_PLUGIN_CACHE_DIR=" + tc.setting})
			if err != nil {
				t.Fatal(err)
			}
			if len(env) != 2 || env[0] != "OTHER=value" || env[1] != "TF_PLUGIN_CACHE_DIR="+tc.want {
				t.Fatalf("unexpected environment: %q", env)
			}
			info, err := os.Stat(tc.want)
			if err != nil || !info.IsDir() {
				t.Fatalf("cache directory not created: %v", err)
			}
		})
	}
	// Reuse an existing cache; do not clear cached providers.
	cachedFile := filepath.Join(base, "custom", "provider")
	if err := os.WriteFile(cachedFile, []byte("cached"), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := providerCache(base, []string{"TF_PLUGIN_CACHE_DIR=" + filepath.Dir(cachedFile)}); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(cachedFile); err != nil {
		t.Fatal("existing cache content was lost")
	}
	if _, err := providerCache(base, []string{"TF_PLUGIN_CACHE_DIR=" + cachedFile}); err == nil {
		t.Fatal("expected error for cache path that is a file")
	}
}
