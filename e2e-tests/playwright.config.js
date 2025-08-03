// playwright.config.js - MCP Playwright Integration
const { defineConfig, devices } = require("@playwright/test");
const mcpConfig = require("./mcp-playwright.config.js");

module.exports = defineConfig({
  testDir: ".",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 2,
  reporter: ["html", "json"],
  outputDir: "./test-results",
  use: {
    baseURL: mcpConfig.baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    headless: mcpConfig.headless, // Optimized for Alpine Linux and MCP
    timeout: mcpConfig.timeout,
  },

  projects: [
    {
      name: "chromium-mcp",
      use: {
        ...devices["Desktop Chrome"],
        // Chromium optimized for MCP Playwright integration
        viewport: mcpConfig.viewports.desktop,
      },
    },
    {
      name: "firefox-fallback",
      use: {
        ...devices["Desktop Firefox"],
        // Firefox fallback for Alpine Linux compatibility
        viewport: mcpConfig.viewports.desktop,
      },
    },
    {
      name: "mobile-testing",
      use: {
        ...devices["iPhone 13"],
        viewport: mcpConfig.viewports.mobile,
      },
    },
  ],

  webServer: {
    command: 'echo "Сервери вже запущені через make"',
    url: "http://localhost:5173",
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
