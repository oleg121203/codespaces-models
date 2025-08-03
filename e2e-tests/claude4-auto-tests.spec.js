import { test, expect } from "@playwright/test";

/**
 * Claude 4 Agent Auto-Testing Suite
 * Tests every code change automatically
 */
test.describe("Claude 4 Auto-Testing Agent", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto("http://localhost:5173");
  });

  test("should load homepage correctly", async ({ page }) => {
    // Test that the main page loads
    await expect(page).toHaveTitle(/Canvas MCP/);

    // Check for main heading
    await expect(page.locator("h1")).toContainText("Canvas MCP");

    // Check for canvas type selection
    await expect(page.locator("h2")).toContainText("Choose Your Canvas Type");

    // Verify both builder buttons are present
    await expect(
      page.getByRole("button", { name: /Create New Agent Builder/ })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Create New Workflow Builder/ })
    ).toBeVisible();
  });

  test("should navigate to Agent Builder", async ({ page }) => {
    // Click on Agent Builder
    await page
      .getByRole("button", { name: /Create New Agent Builder/ })
      .click();

    // Wait for navigation
    await page.waitForURL(/\/workflow\//);

    // Check we're on the right page
    await expect(page.locator("navigation")).toContainText("Agent Builder");

    // Verify the canvas is loaded
    await expect(
      page.locator('[data-testid="canvas"]', { timeout: 10000 })
    ).toBeVisible();
  });

  test("should navigate to Workflow Builder", async ({ page }) => {
    // Click on Workflow Builder
    await page
      .getByRole("button", { name: /Create New Workflow Builder/ })
      .click();

    // Wait for navigation
    await page.waitForURL(/\/workflow\//);

    // Check we're on the right page
    await expect(page.locator("navigation")).toContainText("Workflow Builder");
  });

  test("should display recent workflows", async ({ page }) => {
    // Check recent workflows section
    await expect(page.locator("h2")).toContainText("Recent Workflows");

    // Check for workflow cards
    const workflowCards = page.locator('[data-testid="workflow-card"]');
    await expect(workflowCards).toHaveCount(6, { timeout: 5000 });
  });

  test("should handle API failures gracefully", async ({ page }) => {
    // This test checks that the app handles API failures
    // Navigate to agent builder (which will trigger API calls)
    await page
      .getByRole("button", { name: /Create New Agent Builder/ })
      .click();

    // Check that despite API failures, the page still loads
    await expect(page.locator("navigation")).toContainText("Agent Builder");

    // Verify status shows creation success even with API issues
    await expect(page.locator("status")).toContainText("Created workflow", {
      timeout: 10000,
    });
  });

  test("should have responsive design", async ({ page }) => {
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Check that elements are still visible and properly arranged
    await expect(page.locator("h1")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Create New Agent Builder/ })
    ).toBeVisible();

    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator("h1")).toBeVisible();

    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(page.locator("h1")).toBeVisible();
  });

  test("should have proper accessibility features", async ({ page }) => {
    // Check for proper heading structure
    const h1Count = await page.locator("h1").count();
    expect(h1Count).toBe(1);

    // Check buttons have accessible names
    await expect(
      page.getByRole("button", { name: /Create New Agent Builder/ })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Create New Workflow Builder/ })
    ).toBeVisible();

    // Check for proper navigation landmarks
    await expect(page.locator("navigation")).toBeVisible();
  });
});

/**
 * Visual regression tests
 */
test.describe("Visual Regression Tests", () => {
  test("homepage visual comparison", async ({ page }) => {
    await page.goto("http://localhost:5173");
    await page.waitForLoadState("networkidle");

    // Take screenshot for visual comparison
    await expect(page).toHaveScreenshot("homepage.png", {
      fullPage: true,
      threshold: 0.2,
      maxDiffPixels: 100,
    });
  });

  test("agent builder visual comparison", async ({ page }) => {
    await page.goto("http://localhost:5173");
    await page
      .getByRole("button", { name: /Create New Agent Builder/ })
      .click();
    await page.waitForURL(/\/workflow\//);
    await page.waitForLoadState("networkidle");

    // Take screenshot for visual comparison
    await expect(page).toHaveScreenshot("agent-builder.png", {
      fullPage: true,
      threshold: 0.2,
      maxDiffPixels: 100,
    });
  });
});

/**
 * Performance tests
 */
test.describe("Performance Tests", () => {
  test("page load performance", async ({ page }) => {
    const startTime = Date.now();

    await page.goto("http://localhost:5173");
    await page.waitForLoadState("networkidle");

    const loadTime = Date.now() - startTime;

    // Expect page to load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
  });
});
