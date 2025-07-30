#!/bin/bash

# Validation script to test build.sh
set -e

echo "🧪 Testing build.sh script..."

# Test 1: Syntax check
echo "1. Checking syntax..."
if bash -n build.sh; then
    echo "✅ Syntax check passed"
else
    echo "❌ Syntax check failed"
    exit 1
fi

# Test 2: Help function
echo "2. Testing help function..."
if ./build.sh --help > /dev/null; then
    echo "✅ Help function works"
else
    echo "❌ Help function failed"
    exit 1
fi

# Test 3: Invalid argument handling
echo "3. Testing invalid argument handling..."
if ./build.sh --invalid-arg 2>/dev/null; then
    echo "❌ Should reject invalid arguments"
    exit 1
else
    echo "✅ Invalid argument handling works"
fi

# Test 4: Check file permissions
echo "4. Checking file permissions..."
if [ -x build.sh ]; then
    echo "✅ Build script is executable"
else
    echo "❌ Build script is not executable"
    exit 1
fi

echo ""
echo "🎉 All tests passed! build.sh is ready to use."
echo ""
echo "Note: To fully test the build process, you need:"
echo "- Go installed (1.21 or later)"
echo "- Git repository initialized"
echo "- Source code in ./cmd/models-mcp-server/"
