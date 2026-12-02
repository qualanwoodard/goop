package sync

import (
	"os"
	"path/filepath"
	"testing"
)

func TestSyncGeneratesWireForProject(t *testing.T) {
	root := t.TempDir()
	project := filepath.Join(root, "backend", "example")
	wireDir := filepath.Join(project, "wire")
	bin := filepath.Join(root, "bin")
	for _, dir := range []string{wireDir, bin, filepath.Join(root, ".git")} {
		if err := os.MkdirAll(dir, 0755); err != nil {
			t.Fatal(err)
		}
	}
	// No .env or generated injector is present; generation must bootstrap itself.
	for path, content := range map[string]string{
		filepath.Join(root, "backend", "go.mod"): "module example\n",
		filepath.Join(wireDir, "wire.go"):        "// injector source\n",
		filepath.Join(bin, "go"): `#!/bin/sh
[ "$PWD" = "$GOOP_TEST_WIRE_DIR" ] || exit 21
[ "$#" = 3 ] || exit 22
[ "$1" = tool ] && [ "$2" = wire ] && [ "$3" = . ] || exit 23
[ -z "$GOOP_TEST_FAIL" ] || exit 24
printf 'generated' > "$GOOP_TEST_LOG"
`,
	} {
		if err := os.WriteFile(path, []byte(content), 0700); err != nil {
			t.Fatal(err)
		}
	}
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	t.Setenv("GOOP_TEST_WIRE_DIR", wireDir)
	log := filepath.Join(root, "calls")
	t.Setenv("GOOP_TEST_LOG", log)
	cwd, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	defer os.Chdir(cwd)
	for _, tc := range []struct {
		cwd  string
		args []string
	}{
		{root, []string{"example"}},
		{root, []string{"./backend/example"}},
		{project, []string{"example"}},
		{project, []string{"."}},
		{project, nil},
		{root, []string{project}},
	} {
		if err := os.Chdir(tc.cwd); err != nil {
			t.Fatal(err)
		}
		if err := Run(tc.args); err != nil {
			t.Fatalf("sync %v from %s: %v", tc.args, tc.cwd, err)
		}
		if got, err := os.ReadFile(log); err != nil || string(got) != "generated" {
			t.Fatalf("unexpected result %q, %v", got, err)
		}
	}
	t.Setenv("GOOP_TEST_FAIL", "yes")
	if err := Run([]string{"example"}); err == nil {
		t.Fatal("expected generator failure")
	}
	if err := Run([]string{"missing"}); err == nil {
		t.Fatal("expected missing injector error")
	}
	if err := Run([]string{"example", "extra"}); err == nil {
		t.Fatal("expected argument error")
	}
}
