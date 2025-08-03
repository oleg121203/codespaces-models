/**
 * MCP Playwright Configuration for GitHub Copilot Chat Integration
 * Optimized for Alpine Linux and Canvas MCP application
 */

module.exports = {
  // Base configuration
  baseURL: "http://localhost:5173",
  timeout: 30000,
  
  // Alpine Linux optimized settings
  headless: true,
  browser: "chromium", // MCP Playwright supports chromium best
  
  // Viewport configurations
  viewports: {
    mobile: { width: 375, height: 667 },
    tablet: { width: 768, height: 1024 },
    desktop: { width: 1920, height: 1080 }
  },
  
  // Screenshot settings
  screenshots: {
    mode: "only-on-failure",
    fullPage: true,
    quality: 80,
    path: "./test-results/screenshots"
  },
  
  // MCP-specific selectors (based on real DOM structure)
  selectors: {
    // Main buttons
    agentBuilderButton: 'button:has-text("Create New Agent Builder")',
    workflowBuilderButton: 'button:has-text("Create New Workflow Builder")',
    
    // Navigation elements (after clicking buttons)
    agentBuilderNav: 'button:has-text("Agent Builder")',
    workflowBuilderNav: 'button:has-text("Workflow Builder")',
    
    // Status and workflow elements
    statusMessage: 'status',
    saveButton: 'button:has-text("Save")',
    settingsButton: 'button:has-text("Settings")',
    
    // Workflow controls
    nodeCountDisplay: 'text=/Nodes: \\d+/',
    connectionCountDisplay: 'text=/Connections: \\d+/',
    
    // Main page elements
    mainHeading: 'h1:has-text("Canvas MCP")',
    canvasTypeHeading: 'h2:has-text("Choose Your Canvas Type")',
    recentWorkflowsHeading: 'h2:has-text("Recent Workflows")',
    
    // Workflow cards (flexible selector for any workflow card)
    workflowCard: '.cursor-pointer:has(h3)',
    workflowCardSpecific: '.cursor-pointer:has(h3:text("New Agent"), h3:text("New Workflow"))'
  },
  
  // Test data
  testWorkflows: {
    agent: {
      type: "agent_builder",
      name: "New Agent"
    },
    workflow: {
      type: "workflow_builder", 
      name: "New Workflow"
    }
  },
  
  // MCP Playwright specific settings
  mcpIntegration: {
    enabled: true,
    chatMode: true,
    autoRetry: 3,
    commandTimeout: 15000,
    waitForNavigation: 5000
  }
};
