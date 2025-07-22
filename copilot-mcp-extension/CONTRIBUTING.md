# Contributing to Copilot MCP Enhanced

We welcome contributions from the community! This guide will help you get started.

## Development Setup

1. **Prerequisites**
   - Node.js (v16 or higher)
   - npm or yarn
   - Visual Studio Code
   - Git

2. **Clone and Setup**
   ```bash
   git clone <repository-url>
   cd copilot-mcp-extension
   npm install
   ```

3. **Development Workflow**
   ```bash
   npm run compile    # Compile TypeScript
   npm run lint       # Run linter
   npm run test       # Run tests
   npm run package    # Package extension
   ```

## Architecture

### Core Components

- **MCPManager**: Manages MCP server lifecycle and communication
- **AIModelManager**: Handles multiple AI model providers (GitHub, OpenAI, Anthropic)
- **AgentManager**: Manages custom and built-in AI agents
- **BehaviorModelEngine**: Implements adaptive behavior patterns
- **CopilotInterceptor**: Deep integration with GitHub Copilot

### Extension Points

- **Completion Providers**: Custom code completion logic
- **Chat Providers**: Enhanced chat interactions
- **Tree Data Providers**: UI components for servers, models, and agents

## Code Style

- Use TypeScript for all source code
- Follow ESLint configuration
- Use Prettier for code formatting
- Add JSDoc comments for public APIs

## Testing

- Write unit tests for core functionality
- Add integration tests for MCP server communication
- Test with multiple AI model providers

## Submitting Changes

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Make your changes**
4. **Add tests for new functionality**
5. **Run the test suite**
   ```bash
   npm test
   ```
6. **Submit a pull request**

## Debugging

1. **Development Mode**
   - Open the project in VS Code
   - Press F5 to launch Extension Development Host
   - Test your changes in the new VS Code window

2. **Logging**
   - Enable debug logging in settings
   - Check VS Code Developer Console for errors
   - Use extension logs for MCP communication

## Release Process

1. **Version Bump**
   ```bash
   npm version patch|minor|major
   ```

2. **Package Extension**
   ```bash
   npm run package
   ```

3. **Testing**
   - Install .vsix file locally
   - Test all major features
   - Verify MCP server integration

## Code of Conduct

Please be respectful and constructive in all interactions. We're building something amazing together!

## Questions?

- Open an issue for bugs or feature requests
- Join our discussions for general questions
- Check the README for setup and usage guidance

Thank you for contributing! 🚀
