#!/bin/bash
# Generate test mocks using mockery

set -e

echo "🎭 Generating test mocks..."

# Check if mockery is installed
if ! command -v mockery &> /dev/null; then
    echo "📦 Installing mockery..."
    go install github.com/vektra/mockery/v2@latest
fi

# Generate mocks for interfaces
echo "🔧 Generating mocks for interfaces..."

# Models interfaces
mockery --dir=pkg/models --name=Provider --output=tests/mocks/models
mockery --dir=pkg/models --name=Registry --output=tests/mocks/models

# Cache interfaces
mockery --dir=pkg/cache --name=Cache --output=tests/mocks/cache

# Vector DB interfaces
mockery --dir=pkg/vectordb --name=Client --output=tests/mocks/vectordb

# Canvas interfaces
mockery --dir=pkg/canvas --name=StateManager --output=tests/mocks/canvas
mockery --dir=pkg/canvas --name=Operations --output=tests/mocks/canvas

# Pipeline interfaces
mockery --dir=pkg/pipeline --name=Orchestrator --output=tests/mocks/pipeline
mockery --dir=pkg/pipeline --name=Executor --output=tests/mocks/pipeline

echo "✅ Mock generation complete!"
