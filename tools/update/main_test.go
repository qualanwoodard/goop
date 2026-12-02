package update

import (
	"os"
	"path/filepath"
	"testing"
)

func TestUpdateInstallsLocalCheckout(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, "tools")
	project := filepath.Join(root, "backend", "example")
	bin := filepath.Join(root, "bin")
	for _, path := range []string{filepath.Join(dir, "goop"), project, bin} {
		if err := os.MkdirAll(path, 0755); err != nil {
			t.Fatal(err)
		}
	}
	// A worktree-style .git file is sufficient; no .env is required.
	for path, content := range map[string]string{
		filepath.Join(root, ".git"):           "gitdir: /unused\n",
		filepath.Join(dir, "go.mod"):          "module goop/tools\n",
		filepath.Join(dir, "goop", "main.go"): "// local changes\n",
		filepath.Join(bin, "go"): `#!/bin/sh
[ "$PWD" = "$GOOP_TEST_TOOLS" ] || exit 21
[ "$1" = install ] || exit 22
[ "$2" = ./goop ] || exit 23
[ "$#" = 2 ] || exit 24
[ -z "$GOOP_TEST_FAIL" ] || exit 25
printf 'installed' > "$GOOP_TEST_LOG"
`,
	} {
		if err := os.WriteFile(path, []byte(content), 0700); err != nil {
			t.Fatal(err)
		}
	}
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	t.Setenv("GOOP_TEST_TOOLS", dir)
	log := filepath.Join(root, "log")
	t.Setenv("GOOP_TEST_LOG", log)
	cwd, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	defer os.Chdir(cwd)
	if err := os.Chdir(project); err != nil {
		t.Fatal(err)
	}
	if err := Run(); err != nil {
		t.Fatal(err)
	}
	if got, err := os.ReadFile(log); err != nil || string(got) != "installed" {
		t.Fatalf("got %q, %v", got, err)
	}
	t.Setenv("GOOP_TEST_FAIL", "yes")
	if err := Run(); err == nil {
		t.Fatal("expected install failure")
	}
	if err := os.Remove(filepath.Join(dir, "goop", "main.go")); err != nil {
		t.Fatal(err)
	}
	if err := Run(); err == nil {
		t.Fatal("expected missing source error")
	}
}
