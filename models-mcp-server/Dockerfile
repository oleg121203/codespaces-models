# Build stage
FROM golang:1.23-alpine AS builder

# Install build dependencies
RUN apk add --no-cache git ca-certificates tzdata

# Set working directory
WORKDIR /app

# Copy go modules files
COPY go.mod go.sum ./

# Download dependencies
RUN go mod download && go mod verify

# Copy source code
COPY . .

# Build the binary
ARG VERSION=dev
ARG COMMIT_HASH=unknown
ARG BUILD_TIME=unknown
RUN CGO_ENABLED=0 GOOS=linux go build \
    -ldflags "-X 'main.Version=${VERSION}' -X 'main.BuildTime=${BUILD_TIME}' -X 'main.CommitHash=${COMMIT_HASH}'" \
    -a -installsuffix cgo \
    -o models-mcp-server \
    ./cmd/models-mcp-server

# Final stage
FROM alpine:latest

# Install runtime dependencies
RUN apk add --no-cache ca-certificates tzdata

# Create non-root user
RUN addgroup -S mcpserver && adduser -S mcpserver -G mcpserver

# Set working directory
WORKDIR /app

# Copy binary from builder
COPY --from=builder /app/models-mcp-server .

# Copy configuration examples
COPY --from=builder /app/examples ./examples

# Change ownership
RUN chown -R mcpserver:mcpserver /app

# Switch to non-root user
USER mcpserver

# Expose health check port (if implemented)
EXPOSE 8080

# Set default environment variables
ENV MODELS_MCP_LOG_LEVEL=info
ENV MODELS_MCP_TOOLSETS=models,multimodal,rating,validation

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD ./models-mcp-server --health || exit 1

# Default command
ENTRYPOINT ["./models-mcp-server"]
CMD ["stdio"]
