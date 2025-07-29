#!/bin/bash
# Export metrics script

set -e

echo "📊 Exporting metrics..."

# Default configuration
METRICS_URL=${METRICS_URL:-"http://localhost:8080/metrics"}
OUTPUT_DIR=${OUTPUT_DIR:-"./metrics"}
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Create output directory
mkdir -p "$OUTPUT_DIR"

# Export Prometheus metrics
echo "📈 Exporting Prometheus metrics..."
curl -s "$METRICS_URL" > "$OUTPUT_DIR/prometheus_metrics_$TIMESTAMP.txt"

# Export application metrics (if available)
if command -v jq &> /dev/null; then
    echo "📊 Exporting application metrics..."
    
    # API metrics
    curl -s "$API_BASE_URL/api/v1/metrics" | jq '.' > "$OUTPUT_DIR/api_metrics_$TIMESTAMP.json" 2>/dev/null || true
    
    # Canvas metrics
    curl -s "$API_BASE_URL/api/v1/canvas/metrics" | jq '.' > "$OUTPUT_DIR/canvas_metrics_$TIMESTAMP.json" 2>/dev/null || true
    
    # Models metrics
    curl -s "$API_BASE_URL/api/v1/models/metrics" | jq '.' > "$OUTPUT_DIR/models_metrics_$TIMESTAMP.json" 2>/dev/null || true
fi

# Export system metrics (if available)
echo "💻 Exporting system metrics..."
if command -v ps &> /dev/null; then
    ps aux > "$OUTPUT_DIR/system_processes_$TIMESTAMP.txt"
fi

if command -v df &> /dev/null; then
    df -h > "$OUTPUT_DIR/system_disk_$TIMESTAMP.txt"
fi

if command -v free &> /dev/null; then
    free -h > "$OUTPUT_DIR/system_memory_$TIMESTAMP.txt"
fi

echo "✅ Metrics exported to $OUTPUT_DIR/"
echo "📁 Files created:"
ls -la "$OUTPUT_DIR/"*"$TIMESTAMP"*
