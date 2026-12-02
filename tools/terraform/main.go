package terraform

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"goop/tools/internal/projectenv"
	"goop/tools/internal/repoenv"
)

func Run(args []string) error {
	if len(args) == 0 {
		return errors.New("a Terraform directory is required")
	}
	terraformDir, err := filepath.Abs(args[0])
	if err != nil {
		return fmt.Errorf("resolve Terraform directory: %w", err)
	}
	info, err := os.Stat(terraformDir)
	if err != nil || !info.IsDir() {
		return fmt.Errorf("Terraform directory does not exist: %s", args[0])
	}
	f, err := filepath.Glob(filepath.Join(terraformDir, "*.tf"))
	if err != nil || len(f) == 0 {
		return fmt.Errorf("no .tf files found in %s", terraformDir)
	}

	envPath, err := repoenv.FindDotEnv(terraformDir)
	if err != nil {
		return err
	}
	env, err := projectenv.LoadTerraform(envPath)
	if err != nil {
		return err
	}

	env, err = providerCache(terraformDir, env)
	if err != nil {
		return err
	}

	if err := terraform(terraformDir, env, "init"); err != nil {
		return err
	}
	return terraform(terraformDir, env, append([]string{"apply"}, args[1:]...)...)
}

func terraform(dir string, env []string, args ...string) error {
	path, err := exec.LookPath("terraform")
	if err != nil {
		return errors.New("terraform is not installed or is not on PATH")
	}
	cmd := exec.Command(path, args...)
	cmd.Dir = dir
	cmd.Stdin, cmd.Stdout, cmd.Stderr = os.Stdin, os.Stdout, os.Stderr
	cmd.Env = env
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("terraform %s failed: %w", args[0], err)
	}
	return nil
}

// providerCache shares provider downloads across projects and creates the cache
// directory Terraform expects to already exist. Explicit settings take priority.
func providerCache(dir string, env []string) ([]string, error) {
	var cacheDir string
	for _, entry := range env {
		if value, ok := strings.CutPrefix(entry, "TF_PLUGIN_CACHE_DIR="); ok {
			cacheDir = value
		}
	}
	if cacheDir == "" {
		base, err := os.UserCacheDir()
		if err != nil {
			return nil, fmt.Errorf("locate Terraform provider cache: %w", err)
		}
		cacheDir = filepath.Join(base, "goop", "terraform", "providers")
	}
	if !filepath.IsAbs(cacheDir) {
		cacheDir = filepath.Join(dir, cacheDir)
	}
	if err := os.MkdirAll(cacheDir, 0755); err != nil {
		return nil, fmt.Errorf("create Terraform provider cache %s: %w", cacheDir, err)
	}
	return repoenv.SetEnv(env, "TF_PLUGIN_CACHE_DIR", cacheDir), nil
}
