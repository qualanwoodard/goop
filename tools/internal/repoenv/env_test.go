package repoenv

import (
	"os"
	"path/filepath"
	"testing"
)

func TestFindDotEnv(t *testing.T) {
	root := t.TempDir()
	project := filepath.Join(root, "backend", "s3files")
	if err := os.MkdirAll(project, 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.Mkdir(filepath.Join(root, ".git"), 0755); err != nil {
		t.Fatal(err)
	}
	rootEnv := filepath.Join(root, ".env")
	projectEnv := filepath.Join(project, ".env")
	for _, path := range []string{rootEnv, projectEnv} {
		if err := os.WriteFile(path, []byte("SOURCE=test\n"), 0600); err != nil {
			t.Fatal(err)
		}
	}
	// Lookup starts from the Terraform target, independently of the caller's cwd.
	got, err := FindDotEnv(project)
	if err != nil || got != rootEnv {
		t.Fatalf("got %q, %v; want %q", got, err, rootEnv)
	}
	// Missing root credentials must not fall back to a nested .env.
	if err := os.Remove(rootEnv); err != nil {
		t.Fatal(err)
	}
	if _, err := FindDotEnv(project); err == nil {
		t.Fatal("expected error for missing root .env")
	}
	if err := os.Mkdir(rootEnv, 0755); err != nil {
		t.Fatal(err)
	}
	if _, err := FindDotEnv(project); err == nil {
		t.Fatal("expected error for .env directory")
	}
}
