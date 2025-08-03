/**
 * Helper functions for MCP Playwright testing
 * Provides simplified API for GitHub Copilot Chat integration
 */

const config = require('./mcp-playwright.config.js');

class MCPTestHelpers {
  constructor(page) {
    this.page = page;
    this.config = config;
  }

  // Navigation helpers
  async navigateToHome() {
    await this.page.goto(this.config.baseURL);
    await this.page.waitForLoadState('networkidle');
    console.log('✅ Navigated to homepage');
  }

  async createAgentBuilder() {
    await this.page.locator(this.config.selectors.agentBuilderButton).click();
    await this.page.waitForURL(/\/workflow\//);
    await this.page.waitForSelector(this.config.selectors.statusMessage);
    console.log('✅ Agent Builder workflow created');
  }

  async createWorkflowBuilder() {
    await this.page.locator(this.config.selectors.workflowBuilderButton).click();
    await this.page.waitForURL(/\/workflow\//);
    await this.page.waitForSelector(this.config.selectors.statusMessage);
    console.log('✅ Workflow Builder workflow created');
  }

  // Verification helpers
  async verifyHomepage() {
    const results = [];
    
    try {
      await this.page.locator(this.config.selectors.mainHeading).waitFor();
      results.push({ element: 'Main Heading', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Main Heading', status: 'FAIL', error: e.message });
    }

    try {
      await this.page.locator(this.config.selectors.canvasTypeHeading).waitFor();
      results.push({ element: 'Canvas Type Heading', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Canvas Type Heading', status: 'FAIL', error: e.message });
    }

    try {
      await this.page.locator(this.config.selectors.agentBuilderButton).waitFor();
      results.push({ element: 'Agent Builder Button', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Agent Builder Button', status: 'FAIL', error: e.message });
    }

    try {
      await this.page.locator(this.config.selectors.workflowBuilderButton).waitFor();
      results.push({ element: 'Workflow Builder Button', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Workflow Builder Button', status: 'FAIL', error: e.message });
    }

    console.log('📊 Homepage verification results:', results);
    return results;
  }

  async verifyAgentBuilderPage() {
    const results = [];
    
    try {
      await this.page.locator(this.config.selectors.agentBuilderNav).waitFor();
      results.push({ element: 'Agent Builder Navigation', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Agent Builder Navigation', status: 'FAIL', error: e.message });
    }

    try {
      await this.page.locator(this.config.selectors.statusMessage).waitFor();
      const statusText = await this.page.locator(this.config.selectors.statusMessage).textContent();
      if (statusText && statusText.includes('Created workflow')) {
        results.push({ element: 'Status Message', status: 'PASS', text: statusText });
      } else {
        results.push({ element: 'Status Message', status: 'FAIL', text: statusText });
      }
    } catch (e) {
      results.push({ element: 'Status Message', status: 'FAIL', error: e.message });
    }

    try {
      await this.page.locator(this.config.selectors.saveButton).waitFor();
      results.push({ element: 'Save Button', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Save Button', status: 'FAIL', error: e.message });
    }

    console.log('📊 Agent Builder verification results:', results);
    return results;
  }

  async verifyWorkflowBuilderPage() {
    const results = [];
    
    try {
      await this.page.locator(this.config.selectors.workflowBuilderNav).waitFor();
      results.push({ element: 'Workflow Builder Navigation', status: 'PASS' });
    } catch (e) {
      results.push({ element: 'Workflow Builder Navigation', status: 'FAIL', error: e.message });
    }

    try {
      await this.page.locator(this.config.selectors.statusMessage).waitFor();
      const statusText = await this.page.locator(this.config.selectors.statusMessage).textContent();
      if (statusText && statusText.includes('Created workflow')) {
        results.push({ element: 'Status Message', status: 'PASS', text: statusText });
      } else {
        results.push({ element: 'Status Message', status: 'FAIL', text: statusText });
      }
    } catch (e) {
      results.push({ element: 'Status Message', status: 'FAIL', error: e.message });
    }

    console.log('📊 Workflow Builder verification results:', results);
    return results;
  }

  // Screenshot helpers
  async takeScreenshot(name, options = {}) {
    const defaultOptions = {
      fullPage: true,
      path: `${this.config.screenshots.path}/${name}`,
      quality: this.config.screenshots.quality
    };
    
    const screenshot = await this.page.screenshot({ ...defaultOptions, ...options });
    console.log(`📸 Screenshot taken: ${name}`);
    return screenshot;
  }

  // Responsive helpers
  async testResponsiveDesign() {
    const results = [];
    
    for (const [name, viewport] of Object.entries(this.config.viewports)) {
      await this.page.setViewportSize(viewport);
      await this.navigateToHome();
      
      try {
        await this.page.locator(this.config.selectors.mainHeading).waitFor({ timeout: 5000 });
        results.push({ viewport: name, mainHeadingVisible: true });
        await this.takeScreenshot(`responsive-${name}.png`);
      } catch (e) {
        results.push({ viewport: name, mainHeadingVisible: false, error: e.message });
      }
    }
    
    console.log('📱 Responsive design test results:', results);
    return results;
  }

  // Performance helpers
  async measurePageLoad() {
    const startTime = Date.now();
    await this.navigateToHome();
    const loadTime = Date.now() - startTime;
    
    const result = { loadTime, url: this.page.url(), timestamp: new Date().toISOString() };
    console.log(`⚡ Page load performance: ${loadTime}ms`);
    return result;
  }

  async measureWorkflowCreation() {
    await this.navigateToHome();
    
    const startTime = Date.now();
    await this.createAgentBuilder();
    const creationTime = Date.now() - startTime;
    
    const result = { creationTime, url: this.page.url(), timestamp: new Date().toISOString() };
    console.log(`⚡ Workflow creation performance: ${creationTime}ms`);
    return result;
  }

  // Console monitoring
  async monitorConsoleMessages() {
    const messages = [];
    
    this.page.on('console', msg => {
      const message = {
        type: msg.type(),
        text: msg.text(),
        timestamp: new Date().toISOString()
      };
      messages.push(message);
      console.log(`🖥️ Console [${message.type}]: ${message.text}`);
    });
    
    return () => messages;
  }

  // Workflow counting
  async countWorkflows() {
    try {
      const workflowCards = this.page.locator(this.config.selectors.workflowCard);
      const count = await workflowCards.count();
      console.log(`📊 Found ${count} workflow cards`);
      return count;
    } catch (e) {
      console.log(`❌ Error counting workflows: ${e.message}`);
      return 0;
    }
  }

  // Full test suite runner
  async runCompleteTestSuite() {
    console.log('🚀 Starting complete MCP test suite...');
    
    const results = {
      homepage: null,
      agentBuilder: null,
      workflowBuilder: null,
      responsive: null,
      performance: null,
      workflowCount: null,
      timestamp: new Date().toISOString()
    };

    try {
      // Homepage test
      await this.navigateToHome();
      results.homepage = await this.verifyHomepage();
      
      // Agent Builder test
      await this.createAgentBuilder();
      results.agentBuilder = await this.verifyAgentBuilderPage();
      
      // Workflow Builder test
      await this.navigateToHome();
      await this.createWorkflowBuilder();
      results.workflowBuilder = await this.verifyWorkflowBuilderPage();
      
      // Responsive test
      results.responsive = await this.testResponsiveDesign();
      
      // Performance test
      results.performance = await this.measurePageLoad();
      
      // Workflow count test
      await this.navigateToHome();
      results.workflowCount = await this.countWorkflows();
      
      console.log('✅ Complete test suite finished successfully');
      
    } catch (error) {
      console.log(`❌ Test suite failed: ${error.message}`);
      results.error = error.message;
    }
    
    return results;
  }
}

// MCP Chat Commands for GitHub Copilot
const mcpChatCommands = {
  // Basic navigation commands
  navigate: (url = 'http://localhost:5173') => `mcp_playwright_browser_navigate("${url}")`,
  
  // Click commands
  clickAgentBuilder: () => `mcp_playwright_browser_click("Create New Agent Builder button", "agent-builder-btn")`,
  clickWorkflowBuilder: () => `mcp_playwright_browser_click("Create New Workflow Builder button", "workflow-builder-btn")`,
  
  // Screenshot commands
  screenshot: (filename = 'test-screenshot.png') => `mcp_playwright_browser_take_screenshot("${filename}", fullPage: true)`,
  
  // Viewport commands
  setMobile: () => `mcp_playwright_browser_resize(375, 667)`,
  setTablet: () => `mcp_playwright_browser_resize(768, 1024)`,
  setDesktop: () => `mcp_playwright_browser_resize(1920, 1080)`,
  
  // Analysis commands
  snapshot: () => `mcp_playwright_browser_snapshot()`,
  
  // Navigation commands
  goBack: () => `mcp_playwright_browser_navigate_back()`,
  goForward: () => `mcp_playwright_browser_navigate_forward()`,
  
  // Utility commands
  getConsole: () => `mcp_playwright_browser_console_messages()`,
  
  // Generate full test sequence
  fullTestSequence: () => [
    mcpChatCommands.navigate(),
    mcpChatCommands.snapshot(),
    mcpChatCommands.screenshot('homepage.png'),
    mcpChatCommands.clickAgentBuilder(),
    mcpChatCommands.screenshot('agent-builder.png'),
    mcpChatCommands.goBack(),
    mcpChatCommands.clickWorkflowBuilder(),
    mcpChatCommands.screenshot('workflow-builder.png'),
    mcpChatCommands.setMobile(),
    mcpChatCommands.goBack(),
    mcpChatCommands.screenshot('mobile-view.png'),
    mcpChatCommands.setDesktop()
  ].join('\n')
};

module.exports = {
  MCPTestHelpers,
  mcpChatCommands,
  config
};
