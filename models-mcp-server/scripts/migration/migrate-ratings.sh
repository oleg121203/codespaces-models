#!/bin/bash
# Migrate rating data script

set -e

echo "📊 Migrating rating data..."

# Load environment variables
source .env

# Check if backup directory exists
BACKUP_DIR="./backups/ratings"
mkdir -p $BACKUP_DIR

# Create backup of current ratings
echo "💾 Creating backup of current ratings..."
BACKUP_FILE="$BACKUP_DIR/ratings_backup_$(date +%Y%m%d_%H%M%S).sql"

if command -v pg_dump &> /dev/null; then
    pg_dump $DATABASE_URL --table=ratings --data-only > $BACKUP_FILE
    echo "✅ Backup created: $BACKUP_FILE"
fi

# Run rating migration
echo "🔄 Running rating data migration..."
go run cmd/models-api-server/main.go migrate-ratings

# Verify migration
echo "✅ Verifying migration..."
go run cmd/models-api-server/main.go verify-ratings

echo "✅ Rating data migration complete!"
