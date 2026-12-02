package run

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestRunUsesRootEnvAndForwardsArguments(t *testing.T) {
	root := t.TempDir()
	project := filepath.Join(root, "backend", "example")
	bin := filepath.Join(root, "bin")
	for _, dir := range []string{project, bin, filepath.Join(root, ".git")} {
		if err := os.MkdirAll(dir, 0755); err != nil {
			t.Fatal(err)
		}
	}
	files := map[string]string{
		filepath.Join(root, ".env"):              "GOOP_TEST_VALUE='root value'\nAWS_ACCESS_KEY_ID=source-key\nAWS_SECRET_ACCESS_KEY=source-secret\n",
		filepath.Join(project, ".env"):           "GOOP_TEST_VALUE=nested\n",
		filepath.Join(project, "deploy.yml"):     "iamRole: example-dev\n",
		filepath.Join(root, "backend", "go.mod"): "module example\n",
		filepath.Join(project, "main.go"):        "package main\nfunc main() {}\n",
		filepath.Join(bin, "go"):                 "#!/bin/sh\nprintf '%s\\n' \"$PWD\" \"$GOOP_TEST_VALUE\" \"$AWS_ACCESS_KEY_ID\" \"$AWS_SECRET_ACCESS_KEY\" \"$AWS_SESSION_TOKEN\" \"$@\" > \"$GOOP_TEST_OUTPUT\"\n",
	}
	files[filepath.Join(bin, "aws")] = `#!/bin/sh
[ "$AWS_ACCESS_KEY_ID" = source-key ] || exit 21
[ "$AWS_SECRET_ACCESS_KEY" = source-secret ] || exit 22
[ -z "$AWS_SESSION_TOKEN" ] || exit 23
[ -z "$AWS_PROFILE" ] || exit 24
case "$2" in
 get-caller-identity)
  printf '{"Account":"123456789012","Arn":"arn:aws:iam::123456789012:user/developer"}'
  ;;
 assume-role)
  [ "$4" = "$GOOP_TEST_ROLE_ARN" ] || exit 25
  [ -z "$GOOP_TEST_DENY" ] || exit 26
  printf '{"Credentials":{"AccessKeyId":"role-key","SecretAccessKey":"role-secret","SessionToken":"role-token"}}'
  ;;
 *) exit 27 ;;
esac
`

	for path, content := range files {
		if err := os.WriteFile(path, []byte(content), 0700); err != nil {
			t.Fatal(err)
		}
	}
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	t.Setenv("GOOP_TEST_VALUE", "inherited")
	t.Setenv("GOOP_TEST_ROLE_ARN", "arn:aws:iam::123456789012:role/example-dev")
	t.Setenv("AWS_SESSION_TOKEN", "stale")
	t.Setenv("AWS_PROFILE", "unrelated")
	output := filepath.Join(root, "output")
	t.Setenv("GOOP_TEST_OUTPUT", output)
	cwd, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	defer os.Chdir(cwd)
	for _, tc := range []struct{ cwd, target string }{{root, "example"}, {project, "example"}, {project, "."}, {root, "./backend/example"}} {
		if err := os.Chdir(tc.cwd); err != nil {
			t.Fatal(err)
		}
		if err := Run([]string{tc.target, "--flag", "two words"}); err != nil {
			t.Fatal(err)
		}
		got, err := os.ReadFile(output)
		if err != nil {
			t.Fatal(err)
		}
		want := strings.Join([]string{project, "root value", "role-key", "role-secret", "role-token", "run", ".", "--flag", "two words", ""}, "\n")
		if string(got) != want {
			t.Fatalf("got %q; want %q", got, want)
		}
	}
	// Explicit paths and full ARNs are used as written.
	for _, role := range []string{"custom/example-dev", "arn:aws:iam::123456789012:role/custom/example-dev"} {
		t.Setenv("GOOP_TEST_ROLE_ARN", "arn:aws:iam::123456789012:role/custom/example-dev")
		if err := os.WriteFile(filepath.Join(project, "deploy.yml"), []byte("iamRole: "+role+"\n"), 0600); err != nil {
			t.Fatal(err)
		}
		if err := Run([]string{"example"}); err != nil {
			t.Fatal(err)
		}
	}

	if err := os.Remove(output); err != nil {
		t.Fatal(err)
	}
	t.Setenv("GOOP_TEST_DENY", "yes")
	if err := Run([]string{"example"}); err == nil {
		t.Fatal("expected AssumeRole error")
	}
	if _, err := os.Stat(output); !os.IsNotExist(err) {
		t.Fatal("project ran despite failed role assumption")
	}

	if err := Run([]string{"missing"}); err == nil {
		t.Fatal("expected missing project error")
	}
}

func TestValidateProjectModules(t *testing.T) {
	root := t.TempDir()
	project := filepath.Join(root, "example")
	if err := os.Mkdir(project, 0755); err != nil {
		t.Fatal(err)
	}
	if err := validateProject(project); err == nil {
		t.Fatal("accepted project without an enclosing module")
	}
	if err := validateProject(filepath.Join(root, "missing")); err == nil {
		t.Fatal("accepted missing project directory")
	}
	module := filepath.Join(project, "go.mod")
	if err := os.WriteFile(module, []byte("module example\n"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := validateProject(project); err != nil {
		t.Fatalf("standalone module: %v", err)
	}
	if err := os.Remove(module); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(root, "go.mod"), []byte("module backend\n"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := validateProject(project); err != nil {
		t.Fatalf("shared module: %v", err)
	}
}
