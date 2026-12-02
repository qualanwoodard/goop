package main

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"
	"goop/tools/run"
	"goop/tools/sync"
	"goop/tools/terraform"
	"goop/tools/update"
)

func main() {
	root := &cobra.Command{
		Use:           "goop",
		Short:         "Goop developer tools",
		SilenceUsage:  true,
		SilenceErrors: true,
	}

	terraformCmd := &cobra.Command{
		Use:                "terraform <directory> [apply arguments...]",
		Short:              "Initialize and apply Terraform in a directory",
		DisableFlagParsing: true, // Terraform owns the flags after the directory.
		RunE: func(cmd *cobra.Command, args []string) error {
			if len(args) == 0 || args[0] == "-h" || args[0] == "--help" {
				return cmd.Help()
			}
			return terraform.Run(args)
		},
	}
	root.AddCommand(terraformCmd)
	root.AddCommand(&cobra.Command{
		Use:                "run <project|directory> [arguments...]",
		Short:              "Run a backend Go project using its deploy.yml IAM role",
		DisableFlagParsing: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			if len(args) == 0 || args[0] == "-h" || args[0] == "--help" {
				return cmd.Help()
			}
			return run.Run(args)
		},
	})

	root.AddCommand(&cobra.Command{
		Use:   "update",
		Short: "Rebuild and install goop from the local checkout",
		Args:  cobra.NoArgs,
		RunE:  func(cmd *cobra.Command, args []string) error { return update.Run() },
	})

	root.AddCommand(&cobra.Command{
		Use:   "sync [project|directory]",
		Short: "Sync generated files for a backend project",
		Args:  cobra.MaximumNArgs(1),
		RunE:  func(cmd *cobra.Command, args []string) error { return sync.Run(args) },
	})

	if err := root.Execute(); err != nil {
		fmt.Fprintln(os.Stderr, "goop:", err)
		os.Exit(1)
	}
}
