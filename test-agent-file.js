// Claude 4 Agent Test File
// This file is used to test automatic testing after code changes

const testMessage = "Hello from Claude 4 Agent!";

function testFunction() {
  console.log(testMessage);
  return "Test completed successfully";
}

// Export for testing
module.exports = { testFunction, testMessage };
