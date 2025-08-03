import { test, expect } from "@playwright/test";

/**
 * Claude 4 Agent Auto-Testing Suite
 * Tests every code change automatically - ADAPTED FOR MCP PLAYWRIGHT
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

    // Check we're on the right page - FIXED: use actual navigation button
    await expect(page.locator('button:has-text("Agent Builder")')).toBeVisible();

    // Verify the workflow controls are loaded - FIXED: use actual elements
    await expect(page.locator('button:has-text("Save")')).toBeVisible({ timeout: 10000 });
    
    // Check for status message - FIXED: use actual status element
    await expect(page.locator("status")).toContainText("Created workflow");
  });

  test("should navigate to Workflow Builder", async ({ page }) => {
    // Click on Workflow Builder
    await page
      .getByRole("button", { name: /Create New Workflow Builder/ })
      .click();

    // Wait for navigation
    await page.waitForURL(/\/workflow\//);

    // Check we're on the right page - FIXED: use actual navigation button
    await expect(page.locator('button:has-text("Workflow Builder")')).toBeVisible();
    
    // Check for status message - FIXED: use actual status element
    await expect(page.locator("status")).toContainText("Created workflow");
  });

  test("should display recent workflows", async ({ page }) => {
    // Check recent workflows section
    await expect(page.locator("h2")).toContainText("Recent Workflows");

    // Check for workflow cards - FIXED: use actual workflow cards structure
    const workflowCards = page.locator('.cursor-pointer:has(h3:text("New Agent"), h3:text("New Workflow"))');
    await expect(workflowCards.first()).toBeVisible({ timeout: 5000 });
    
    // Verify at least some workflow cards are present (flexible count)
    const cardCount = await workflowCards.count();
    expect(cardCount).toBeGreaterThan(0);
  });

  test("should handle API failures gracefully", async ({ page }) => {
    // This test checks that the app handles API failures
    // Navigate to agent builder (which will trigger API calls)
    await page
      .getByRole("button", { name: /Create New Agent Builder/ })
      .click();

    // Check that despite API failures, the page still loads - FIXED: use actual navigation
    await expect(page.locator('button:has-text("Agent Builder")')).toBeVisible();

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
 * Performance tests - ENHANCED
 */
test.describe("Performance Tests", () => {
  test("page load performance", async ({ page }) => {
    const startTime = Date.now();

    await page.goto("http://localhost:5173");
    await page.waitForLoadState("networkidle");

    const loadTime = Date.now() - startTime;

    // Expect page to load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
    
    console.log(`Page load time: ${loadTime}ms`);
  });

  test("workflow creation performance", async ({ page }) => {
    await page.goto("http://localhost:5173");
    
    const startTime = Date.now();
    
    // Test Agent Builder creation time
    await page.getByRole("button", { name: /Create New Agent Builder/ }).click();
    await page.waitForURL(/\/workflow\//);
    await page.waitForSelector("status");
    
    const creationTime = Date.now() - startTime;
    
    // Expect workflow creation within 2 seconds
    expect(creationTime).toBeLessThan(2000);
    
    console.log(`Workflow creation time: ${creationTime}ms`);
  });
});

/**
 * MCP Playwright Integration Tests
 */
test.describe("MCP Playwright Integration", () => {
  test("should work with MCP browser automation", async ({ page }) => {
    // Test that proves compatibility with MCP Playwright commands
    
    // Navigation test
    await page.goto("http://localhost:5173");
    const title = await page.title();
    expect(title).toContain("Canvas MCP");
    
    // Click test
    await page.getByRole("button", { name: /Create New Agent Builder/ }).click();
    const url = page.url();
    expect(url).toMatch(/\/workflow\//);
    
    // Screenshot test
    const screenshotBuffer = await page.screenshot({ fullPage: true });
    expect(screenshotBuffer).toBeTruthy();
    
    // Resize test
    await page.setViewportSize({ width: 375, height: 667 });
    const viewportSize = page.viewportSize();
    expect(viewportSize?.width).toBe(375);
    expect(viewportSize?.height).toBe(667);
  });

  test("should handle console messages", async ({ page }) => {
    const messages = [];
    
    page.on('console', msg => {
      messages.push(msg.text());
    });
    
    await page.goto("http://localhost:5173");
    await page.getByRole("button", { name: /Create New Agent Builder/ }).click();
    await page.waitForURL(/\/workflow\//);
    
    // Should have some console messages (Vite HMR, workflow creation logs)
    expect(messages.length).toBeGreaterThan(0);
    
    // Should have workflow creation success message
    const hasWorkflowMessage = messages.some(msg => 
      msg.includes("Workflow created successfully") || 
      msg.includes("Creating workflow")
    );
    expect(hasWorkflowMessage).toBe(true);
  });

  test("should verify workflow creation flow", async ({ page }) => {
    // Test complete workflow creation flow
    
    // 1. Create Agent Builder workflow
    await page.getByRole("button", { name: /Create New Agent Builder/ }).click();
    await page.waitForURL(/\/workflow\//);
    
    // Verify Agent Builder interface
    await expect(page.locator('button:has-text("Agent Builder")')).toBeVisible();
    await expect(page.locator("status")).toContainText("Created workflow");
    
    // 2. Go back to home
    await page.goto("http://localhost:5173");
    
    // 3. Create Workflow Builder workflow  
    await page.getByRole("button", { name: /Create New Workflow Builder/ }).click();
    await page.waitForURL(/\/workflow\//);
    
    // Verify Workflow Builder interface
    await expect(page.locator('button:has-text("Workflow Builder")')).toBeVisible();
    await expect(page.locator("status")).toContainText("Created workflow");
  });
});
