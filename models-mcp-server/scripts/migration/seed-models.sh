#!/bin/bash
# Seed model data script

set -e

echo "🌱 Seeding model data..."

# Load environment variables
source .env

# Seed GitHub Models
echo "🐙 Seeding GitHub Models..."
go run cmd/models-api-server/main.go seed-models --provider=github

# Seed OpenAI Models
echo "🤖 Seeding OpenAI Models..."
go run cmd/models-api-server/main.go seed-models --provider=openai

# Seed Anthropic Models
echo "🧠 Seeding Anthropic Models..."
go run cmd/models-api-server/main.go seed-models --provider=anthropic

# Seed Meta Models
echo "🦾 Seeding Meta Models..."
go run cmd/models-api-server/main.go seed-models --provider=meta

# Seed Mistral Models
echo "🌬️ Seeding Mistral Models..."
go run cmd/models-api-server/main.go seed-models --provider=mistral

# Seed Cohere Models
echo "🔮 Seeding Cohere Models..."
go run cmd/models-api-server/main.go seed-models --provider=cohere

# Seed AI21 Models
echo "🚀 Seeding AI21 Models..."
go run cmd/models-api-server/main.go seed-models --provider=ai21

# Verify seeded data
echo "✅ Verifying seeded models..."
go run cmd/models-api-server/main.go verify-models

echo "✅ Model data seeding complete!"
