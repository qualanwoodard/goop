package update

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"

	"goop/tools/internal/repoenv"
)

// Run installs goop from the current checkout, including uncommitted changes.
func Run() error {
	cwd, err := os.Getwd()
	if err != nil {
		return err
	}
	root, err := repoenv.FindRoot(cwd)
	if err != nil {
		return err
	}
	dir := filepath.Join(root, "tools")
	for _, path := range []string{filepath.Join(dir, "go.mod"), filepath.Join(dir, "goop", "main.go")} {
		info, err := os.Stat(path)
		if err != nil || !info.Mode().IsRegular() {
			return fmt.Errorf("goop source not found at %s; run from inside the goop checkout", path)
		}
	}
	cmd := exec.Command("go", "install", "./goop")
	cmd.Dir = dir
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("update goop from %s: %w", dir, err)
	}
	fmt.Fprintln(os.Stdout, "Updated goop from local changes.")
	return nil
}
