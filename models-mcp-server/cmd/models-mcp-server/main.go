package main

import (
	"errors"
	"fmt"
	"os"
	"strings"

	"github.com/oleg121203/models-mcp-server/internal/server"
	"github.com/spf13/cobra"
	"github.com/spf13/pflag"
	"github.com/spf13/viper"
)

// These variables are set by the build process using ldflags.
var version = "v1.0.0"
var commit = "dev"
var date = "dev"

var (
	rootCmd = &cobra.Command{
		Use:     "models-mcp-server",
		Short:   "Models MCP Server",
		Long:    `A comprehensive MCP server for AI model management, multimodal capabilities, and rating systems.`,
		Version: fmt.Sprintf("Version: %s\nCommit: %s\nBuild Date: %s", version, commit, date),
	}

	stdioCmd = &cobra.Command{
		Use:   "stdio",
		Short: "Start stdio server",
		Long:  `Start a server that communicates via standard input/output streams using JSON-RPC messages.`,
		RunE: func(_ *cobra.Command, _ []string) error {
			var tokens map[string]string
			if err := viper.UnmarshalKey("tokens", &tokens); err != nil {
				return fmt.Errorf("failed to unmarshal tokens: %w", err)
			}

			var enabledToolsets []string
			if err := viper.UnmarshalKey("toolsets", &enabledToolsets); err != nil {
				return fmt.Errorf("failed to unmarshal toolsets: %w", err)
			}

			config := server.Config{
				Version:                version,
				Tokens:                tokens,
				EnabledToolsets:       enabledToolsets,
				ReadOnly:              viper.GetBool("read-only"),
				EnableCommandLogging:  viper.GetBool("enable-command-logging"),
				LogFilePath:           viper.GetString("log-file"),
				DefaultModel:          viper.GetString("default-model"),
				ModelAutoSelection:    viper.GetBool("model-auto-selection"),
				EnableRatingSystem:    viper.GetBool("enable-rating-system"),
				RatingStorePath:       viper.GetString("rating-store-path"),
				ModelEndpoints:        viper.GetStringMapString("model-endpoints"),
			}

			return server.RunStdioServer(config)
		},
	}

	healthCmd = &cobra.Command{
		Use:   "health",
		Short: "Check server health",
		Long:  `Perform a health check to verify the server can run properly.`,
		RunE: func(_ *cobra.Command, _ []string) error {
			fmt.Println("OK")
			return nil
		},
	}
)

func init() {
	cobra.OnInitialize(initConfig)
	rootCmd.SetGlobalNormalizationFunc(wordSepNormalizeFunc)
	rootCmd.SetVersionTemplate("{{.Short}}\n{{.Version}}\n")

	// Add global flags
	rootCmd.PersistentFlags().StringSlice("toolsets", []string{"models", "multimodal", "rating", "validation"}, "Comma separated list of toolsets to enable")
	rootCmd.PersistentFlags().Bool("read-only", false, "Restrict the server to read-only operations")
	rootCmd.PersistentFlags().String("log-file", "", "Path to log file")
	rootCmd.PersistentFlags().Bool("enable-command-logging", false, "Enable logging of all commands")
	rootCmd.PersistentFlags().String("default-model", "gpt-4o-mini", "Default model to use")
	rootCmd.PersistentFlags().Bool("model-auto-selection", true, "Enable automatic model selection")
	rootCmd.PersistentFlags().Bool("enable-rating-system", true, "Enable model rating system")
	rootCmd.PersistentFlags().String("rating-store-path", "./rating_store.json", "Path to rating store file")

	// Bind flags to viper
	_ = viper.BindPFlag("toolsets", rootCmd.PersistentFlags().Lookup("toolsets"))
	_ = viper.BindPFlag("read-only", rootCmd.PersistentFlags().Lookup("read-only"))
	_ = viper.BindPFlag("log-file", rootCmd.PersistentFlags().Lookup("log-file"))
	_ = viper.BindPFlag("enable-command-logging", rootCmd.PersistentFlags().Lookup("enable-command-logging"))
	_ = viper.BindPFlag("default-model", rootCmd.PersistentFlags().Lookup("default-model"))
	_ = viper.BindPFlag("model-auto-selection", rootCmd.PersistentFlags().Lookup("model-auto-selection"))
	_ = viper.BindPFlag("enable-rating-system", rootCmd.PersistentFlags().Lookup("enable-rating-system"))
	_ = viper.BindPFlag("rating-store-path", rootCmd.PersistentFlags().Lookup("rating-store-path"))

	rootCmd.AddCommand(stdioCmd, healthCmd)
}

func initConfig() {
	viper.SetEnvPrefix("MODELS_MCP")
	viper.AutomaticEnv()

	// Set default model endpoints
	viper.SetDefault("model-endpoints", map[string]string{
		"openai":   "https://api.openai.com/v1",
		"github":   "https://models.inference.ai.azure.com",
		"azure":    "",
		"mistral":  "https://api.mistral.ai/v1",
		"anthropic": "https://api.anthropic.com",
	})

	// Set default tokens
	viper.SetDefault("tokens", map[string]string{
		"github":    os.Getenv("GITHUB_TOKEN"),
		"openai":    os.Getenv("OPENAI_API_KEY"),
		"azure":     os.Getenv("AZURE_OPENAI_API_KEY"),
		"mistral":   os.Getenv("MISTRAL_API_KEY"),
		"anthropic": os.Getenv("ANTHROPIC_API_KEY"),
	})
}

func main() {
	if err := rootCmd.Execute(); err != nil {
		fmt.Fprintf(os.Stderr, "%v\n", err)
		os.Exit(1)
	}
}

func wordSepNormalizeFunc(_ *pflag.FlagSet, name string) pflag.NormalizedName {
	from := []string{"_"}
	to := "-"
	for _, sep := range from {
		name = strings.ReplaceAll(name, sep, to)
	}
	return pflag.NormalizedName(name)
}
