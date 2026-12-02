package sync

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"goop/tools/internal/repoenv"
)

// Run synchronizes generated files for a backend project.
func Run(args []string) error {
	if len(args) > 1 {
		return fmt.Errorf("expected at most one project name or directory")
	}
	target := "."
	if len(args) == 1 {
		target = args[0]
	}
	dir := target
	if target != "." && !filepath.IsAbs(target) && !strings.ContainsAny(target, `/\`) {
		cwd, err := os.Getwd()
		if err != nil {
			return err
		}
		root, err := repoenv.FindRoot(cwd)
		if err != nil {
			return err
		}
		dir = filepath.Join(root, "backend", target)
	} else {
		var err error
		dir, err = filepath.Abs(target)
		if err != nil {
			return fmt.Errorf("resolve project directory: %w", err)
		}
	}
	wireDir := filepath.Join(dir, "wire")
	info, err := os.Stat(filepath.Join(wireDir, "wire.go"))
	if err != nil || !info.Mode().IsRegular() {
		return fmt.Errorf("Wire injector not found at %s", filepath.Join(wireDir, "wire.go"))
	}
	cmd := exec.Command("go", "tool", "wire", ".")
	cmd.Dir = wireDir
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("generate Wire injector for %s: %w", target, err)
	}
	return nil
}
