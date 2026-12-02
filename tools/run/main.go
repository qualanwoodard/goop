package run

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"goop/tools/internal/projectenv"
	"goop/tools/internal/repoenv"
)

// Run executes a backend Go project using its configured IAM role.
func Run(args []string) error {
	if len(args) == 0 {
		return fmt.Errorf("a project name or directory is required")
	}
	cwd, err := os.Getwd()
	if err != nil {
		return err
	}
	envPath, err := repoenv.FindDotEnv(cwd)
	if err != nil {
		return err
	}
	dir := args[0]
	if dir != "." && !filepath.IsAbs(dir) && !strings.ContainsAny(dir, `/\`) {
		dir = filepath.Join(filepath.Dir(envPath), "backend", dir)
	} else {
		dir, err = filepath.Abs(dir)
		if err != nil {
			return err
		}
	}
	if err := validateProject(dir); err != nil {
		return err
	}

	env, err := projectenv.Load(dir, envPath, "goop-run")
	if err != nil {
		return err
	}
	cmd := exec.Command("go", append([]string{"run", "."}, args[1:]...)...)
	cmd.Dir = dir
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	cmd.Env = env
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("run %s: %w", args[0], err)
	}
	return nil
}

// validateProject accepts packages inside a shared module as well as standalone modules.
func validateProject(dir string) error {
	info, err := os.Stat(dir)
	if err != nil || !info.IsDir() {
		return fmt.Errorf("Go project directory does not exist: %s", dir)
	}
	for current := dir; ; current = filepath.Dir(current) {
		info, err := os.Stat(filepath.Join(current, "go.mod"))
		if err == nil && info.Mode().IsRegular() {
			return nil
		}
		if err != nil && !os.IsNotExist(err) {
			return fmt.Errorf("find Go module for %s: %w", dir, err)
		}
		if filepath.Dir(current) == current {
			return fmt.Errorf("Go project must belong to a Go module: %s", dir)
		}
	}
}
