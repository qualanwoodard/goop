package projectenv

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"

	"goop/tools/internal/repoenv"
	"gopkg.in/yaml.v3"
)

type deployment struct {
	IAMRole string `yaml:"iamRole"`
}

func readDeployment(dir string) (deployment, error) {
	var config deployment
	path := filepath.Join(dir, "deploy.yml")
	data, err := os.ReadFile(path)
	if err != nil {
		return config, fmt.Errorf("read project metadata: %w", err)
	}
	if err := yaml.Unmarshal(data, &config); err != nil {
		return config, fmt.Errorf("parse %s: %w", path, err)
	}
	config.IAMRole = strings.TrimSpace(config.IAMRole)
	if config.IAMRole == "" {
		return config, fmt.Errorf("%s must specify iamRole", path)
	}
	return config, nil
}

// sourceEnvironment requires explicit file credentials, avoiding fallback to an
// unrelated shell profile or stale inherited session token.
func sourceEnvironment(values map[string]string) ([]string, error) {
	if values["AWS_ACCESS_KEY_ID"] == "" || values["AWS_SECRET_ACCESS_KEY"] == "" {
		return nil, fmt.Errorf("repository-root .env must set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY")
	}
	var env []string
	for _, entry := range os.Environ() {
		key, _, _ := strings.Cut(entry, "=")
		switch key {
		case "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN", "AWS_SECURITY_TOKEN", "AWS_PROFILE", "AWS_DEFAULT_PROFILE", "AWS_ROLE_ARN", "AWS_WEB_IDENTITY_TOKEN_FILE":
			continue
		}
		env = append(env, entry)
	}
	for key, value := range values {
		switch key {
		case "AWS_PROFILE", "AWS_DEFAULT_PROFILE", "AWS_ROLE_ARN", "AWS_WEB_IDENTITY_TOKEN_FILE", "AWS_SECURITY_TOKEN":
			continue
		}
		env = repoenv.SetEnv(env, key, value)
	}
	return env, nil
}

func awsJSON(env []string, result any, args ...string) error {
	cmd := exec.Command("aws", append(args, "--output", "json", "--no-cli-pager")...)
	cmd.Env = env
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	output, err := cmd.Output()
	if err != nil {
		return fmt.Errorf("AWS %s: %w: %s", strings.Join(args[:2], " "), err, strings.TrimSpace(stderr.String()))
	}
	if err := json.Unmarshal(output, result); err != nil {
		return fmt.Errorf("invalid AWS response: %w", err)
	}
	return nil
}

var roleNamePattern = regexp.MustCompile(`^[A-Za-z0-9_+=,.@/-]+$`)

func assumeRole(env []string, role, sessionName string) ([]string, error) {
	var identity struct{ Account, Arn string }
	if err := awsJSON(env, &identity, "sts", "get-caller-identity"); err != nil {
		return nil, err
	}
	if strings.HasSuffix(identity.Arn, ":root") {
		return nil, fmt.Errorf("AWS account root-user credentials cannot assume roles; use IAM credentials in the repository-root .env that can assume %s", role)
	}
	roleARN := role
	if !strings.HasPrefix(role, "arn:") {
		parts := strings.Split(identity.Arn, ":")
		if len(parts) < 6 || identity.Account == "" {
			return nil, fmt.Errorf("AWS returned an invalid caller identity")
		}
		if !roleNamePattern.MatchString(role) {
			return nil, fmt.Errorf("invalid iamRole name %q", role)
		}
		roleARN = fmt.Sprintf("arn:%s:iam::%s:role/%s", parts[1], identity.Account, role)
	}
	var response struct {
		Credentials struct{ AccessKeyId, SecretAccessKey, SessionToken string }
	}
	if err := awsJSON(env, &response, "sts", "assume-role", "--role-arn", roleARN, "--role-session-name", sessionName, "--duration-seconds", "3600"); err != nil {
		return nil, fmt.Errorf("assume role %s (check that the role exists, trusts the caller, and the caller is allowed sts:AssumeRole): %w", role, err)
	}
	c := response.Credentials
	if c.AccessKeyId == "" || c.SecretAccessKey == "" || c.SessionToken == "" {
		return nil, fmt.Errorf("AWS AssumeRole returned incomplete credentials")
	}
	env = repoenv.SetEnv(env, "AWS_ACCESS_KEY_ID", c.AccessKeyId)
	env = repoenv.SetEnv(env, "AWS_SECRET_ACCESS_KEY", c.SecretAccessKey)
	env = repoenv.SetEnv(env, "AWS_SESSION_TOKEN", c.SessionToken)
	return env, nil
}

// Load reads root credentials and returns the environment for a project's role.
// Failure to load metadata or assume the role never falls back to source credentials.
func Load(dir, envPath, sessionName string) ([]string, error) {
	metadata, err := readDeployment(dir)
	if err != nil {
		return nil, err
	}
	return loadRole(envPath, metadata.IAMRole, sessionName)
}

// LoadTerraform always assumes the terraform role in the source account.
// Project metadata is only used by the application runner.
func LoadTerraform(envPath string) ([]string, error) {
	return loadRole(envPath, "terraform", "goop-terraform")
}

func loadRole(envPath, role, sessionName string) ([]string, error) {
	values, err := repoenv.ReadDotEnv(envPath)
	if err != nil {
		return nil, err
	}
	env, err := sourceEnvironment(values)
	if err != nil {
		return nil, err
	}
	return assumeRole(env, role, sessionName)
}
