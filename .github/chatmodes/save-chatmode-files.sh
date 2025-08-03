#!/bin/bash

# Script to save chatmode files without formatting
# Usage: ./save-chatmode-files.sh

echo "Saving chatmode files without formatting..."

# Check if files exist and have correct format
for file in *.chatmode.md; do
    if [[ -f "$file" ]]; then
        echo "Checking $file..."
        
        # Check if file has single quotes format
        if grep -q "tools: \['" "$file"; then
            echo "✅ $file has correct format (single quotes)"
        else
            echo "❌ $file needs fixing"
        fi
        
        # Force save current state
        touch "$file"
    fi
done

echo "Files timestamp updated. Current status:"
ls -la *.chatmode.md
