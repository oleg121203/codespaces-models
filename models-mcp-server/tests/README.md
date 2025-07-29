# Tests

This directory contains all tests for the Models MCP Server project, organized according to the development plan structure.

## Structure

```
tests/
├── unit/           # Unit tests (go alongside source)
├── integration/    # Integration tests
│   ├── api_test.go         # API integration tests
│   ├── mcp_test.go         # MCP protocol tests
│   └── pipeline_test.go    # Pipeline execution tests
└── e2e/            # End-to-end tests
    └── e2e_test.go         # Complete workflow tests
```

## Test Categories

### Unit Tests (`unit/`)
- Test individual functions and methods in isolation
- Should be placed alongside source code for easy maintenance
- Fast execution, no external dependencies
- Use mocks for external dependencies

### Integration Tests (`integration/`)
- Test component interactions and workflows
- May use real external services (databases, APIs)
- Test complete request-response cycles
- Verify proper integration between modules

### End-to-End Tests (`e2e/`)
- Test complete user workflows
- Use real services and databases
- Simulate actual user interactions
- Verify the entire system works as expected

## Running Tests

```bash
# Run all tests
go test ./...

# Run unit tests only
go test ./tests/unit/...

# Run integration tests only
go test ./tests/integration/...

# Run e2e tests only
go test ./tests/e2e/...

# Run tests with coverage
go test -cover ./...

# Run tests with race detection
go test -race ./...
```

## Test Guidelines

1. **Naming**: Test files should end with `_test.go`
2. **Function names**: Should start with `Test` followed by the function being tested
3. **Table-driven tests**: Use for testing multiple scenarios
4. **Setup/Teardown**: Use `TestMain` for global setup/teardown
5. **Mocks**: Generate mocks using `scripts/dev/generate-mocks.sh`
6. **Coverage**: Aim for >80% code coverage

## Test Data

- Test data should be stored in `testdata/` directories
- Use minimal, focused test data
- Clean up test data after tests complete

## Database Tests

For tests requiring database access:
- Use test database or in-memory database
- Reset database state between tests
- Use transactions that can be rolled back

## External Dependencies

- Mock external API calls
- Use test doubles for third-party services
- Ensure tests can run without internet connectivity
