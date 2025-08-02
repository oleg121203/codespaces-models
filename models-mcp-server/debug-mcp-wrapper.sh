#!/bin/bash

LOG_FILE="/workspaces/codespaces-models/models-mcp-server/debug-stdio.log"
STDERR_LOG="/workspaces/codespaces-models/models-mcp-server/debug-stderr.log"

# Log session start
echo "=== MCP Debug Session Started: $(date) ===" >> "$LOG_FILE"
echo "Command: $0 $@" >> "$LOG_FILE"
echo "PWD: $(pwd)" >> "$LOG_FILE"
echo "Environment:" >> "$LOG_FILE"
env | grep -E "(PATH|NODE|MCP|PYTHON)" >> "$LOG_FILE"
echo "===========================================" >> "$LOG_FILE"

# Debug info to stderr that VS Code can see
echo "Debug wrapper: Starting MCP server with direct stdio passthrough" >&2
echo "Debug wrapper: Server path: /workspaces/codespaces-models/models-mcp-server/models-mcp-server" >&2
echo "Debug wrapper: Args: $@" >&2

# Create a named pipe for monitoring stdin
FIFO="/tmp/mcp-stdin-$$"
mkfifo "$FIFO" 2>/dev/null || true

# Monitor stdin in background and log it
(
  while IFS= read -r line; do
    echo "[$(date '+%H:%M:%S')] STDIN: $line" >> "$LOG_FILE"
    echo "$line"
  done < "$FIFO"
) &
MONITOR_PID=$!

# Redirect stdin through our monitor
exec 3<&0
exec 0<"$FIFO"

# Start the actual server with stderr logging
/workspaces/codespaces-models/models-mcp-server/models-mcp-server "$@" 2>> "$STDERR_LOG" &
SERVER_PID=$!

# Clean up function
cleanup() {
  kill $MONITOR_PID 2>/dev/null || true
  kill $SERVER_PID 2>/dev/null || true
  rm -f "$FIFO" 2>/dev/null || true
}

trap cleanup EXIT INT TERM

# Restore stdin and feed it to our monitor
exec 0<&3
exec 3<&-

# Copy stdin to the FIFO
cat > "$FIFO" &
CAT_PID=$!

# Wait for server
wait $SERVER_PID
EXIT_CODE=$?

# Clean up
kill $CAT_PID 2>/dev/null || true
cleanup

exit $EXIT_CODE
