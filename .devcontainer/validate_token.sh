#!/bin/bash
set -e

# GitHub Token Validation Script
echo "🔐 Checking GitHub Token..."

# Function to validate token
validate_github_token() {
    local token="$1"
    
    if [ -z "$token" ]; then
        echo "❌ GitHub token is not set"
        return 1
    fi
    
    # Test API call
    response=$(curl -s -H "Authorization: token $token" \
                    -H "Accept: application/vnd.github+json" \
                    -H "X-GitHub-Api-Version: 2022-11-28" \
                    "https://api.github.com/user")
    
    if echo "$response" | grep -q "login"; then
        username=$(echo "$response" | grep -o '"login":"[^"]*"' | cut -d'"' -f4)
        echo "✅ GitHub token validated for user: $username"
        
        # Check scopes
        scopes=$(curl -s -I -H "Authorization: token $token" \
                           -H "Accept: application/vnd.github+json" \
                           "https://api.github.com/user" | \
                 grep -i "x-oauth-scopes" | cut -d':' -f2 | tr -d ' \r')
        
        if [ -n "$scopes" ]; then
            echo "📋 Token scopes: $scopes"
        else
            echo "⚠️  Warning: Could not retrieve token scopes"
        fi
        
        return 0
    else
        echo "❌ GitHub token validation failed"
        echo "Response: $response"
        return 1
    fi
}

# Main validation
if validate_github_token "$GITHUB_TOKEN"; then
    echo "🎉 GitHub token setup is complete!"
else
    echo ""
    echo "🔧 To set up GitHub token:"
    echo "   1. Run: gh auth login"
    echo "   2. Or set: export GITHUB_TOKEN=your_token"
    echo "   3. Or run: /workspaces/codespaces-models/scripts/github_token_setup.py"
    echo ""
    echo "📚 Get token from: https://github.com/settings/tokens"
    echo "   Required scopes: repo, workflow, user"
fi
