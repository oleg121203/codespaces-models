# 📚 Models MCP Server API Documentation

## Overview

The Models MCP Server provides a comprehensive REST API for interacting with GitHub Models, managing canvas collaborations, and handling real-time communications via WebSocket connections.

## 🚀 Quick Start

### Base URLs

- **Development**: `http://localhost:8080`
- **Staging**: `https://staging.models-mcp.com`
- **Production**: `https://models-mcp.com`

### Authentication

All API endpoints require authentication via JWT tokens:

```bash
# Set your GitHub token
export GITHUB_TOKEN="your_github_token_here"

# Make authenticated requests
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/models
```

## 📋 API Endpoints

### 🔍 Health & Status

#### GET /health
**Description**: Basic health check endpoint  
**Authentication**: None required

```bash
curl http://localhost:8080/health
```

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2025-07-30T12:00:00Z",
  "version": "1.0.0"
}
```

#### GET /health/detailed
**Description**: Detailed health information including dependencies  
**Authentication**: None required

```bash
curl http://localhost:8080/health/detailed
```

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2025-07-30T12:00:00Z",
  "version": "1.0.0",
  "dependencies": {
    "github_api": "healthy",
    "database": "healthy",
    "redis": "healthy"
  },
  "metrics": {
    "uptime": "24h15m30s",
    "requests_total": 15420,
    "requests_per_second": 25.3,
    "error_rate": 0.01
  }
}
```

#### GET /ready
**Description**: Kubernetes readiness probe endpoint  
**Authentication**: None required

#### GET /live
**Description**: Kubernetes liveness probe endpoint  
**Authentication**: None required

### 🤖 GitHub Models API

#### GET /api/v1/models
**Description**: List all available GitHub models  
**Authentication**: Required

```bash
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/models
```

**Query Parameters**:
- `category` (optional): Filter by model category
- `limit` (optional): Limit number of results (default: 50)
- `offset` (optional): Pagination offset (default: 0)

**Response**:
```json
{
  "models": [
    {
      "id": "gpt-4",
      "name": "GPT-4",
      "description": "Most capable GPT-4 model",
      "category": "chat",
      "max_tokens": 8192,
      "input_cost_per_token": 0.00003,
      "output_cost_per_token": 0.00006,
      "context_window": 128000,
      "capabilities": ["chat", "completion", "function_calling"]
    }
  ],
  "total": 25,
  "limit": 50,
  "offset": 0
}
```

#### GET /api/v1/models/{model_id}
**Description**: Get detailed information about a specific model  
**Authentication**: Required

```bash
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/models/gpt-4
```

**Response**:
```json
{
  "id": "gpt-4",
  "name": "GPT-4",
  "description": "Most capable GPT-4 model",
  "category": "chat",
  "max_tokens": 8192,
  "input_cost_per_token": 0.00003,
  "output_cost_per_token": 0.00006,
  "context_window": 128000,
  "capabilities": ["chat", "completion", "function_calling"],
  "parameters": {
    "temperature": {
      "type": "float",
      "min": 0.0,
      "max": 2.0,
      "default": 1.0
    },
    "max_tokens": {
      "type": "integer",
      "min": 1,
      "max": 8192,
      "default": 1024
    }
  }
}
```

#### POST /api/v1/models/{model_id}/completions
**Description**: Generate text completions using a specific model  
**Authentication**: Required

```bash
curl -X POST \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "prompt": "Write a hello world program in Go",
       "max_tokens": 150,
       "temperature": 0.7
     }' \
     http://localhost:8080/api/v1/models/gpt-4/completions
```

**Request Body**:
```json
{
  "prompt": "string (required)",
  "max_tokens": "integer (optional, default: 1024)",
  "temperature": "float (optional, default: 1.0)",
  "top_p": "float (optional, default: 1.0)",
  "frequency_penalty": "float (optional, default: 0.0)",
  "presence_penalty": "float (optional, default: 0.0)",
  "stop": "string[] (optional)"
}
```

**Response**:
```json
{
  "id": "comp_abc123",
  "model": "gpt-4",
  "choices": [
    {
      "text": "package main\n\nimport \"fmt\"\n\nfunc main() {\n    fmt.Println(\"Hello, World!\")\n}",
      "index": 0,
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 8,
    "completion_tokens": 25,
    "total_tokens": 33
  },
  "created": 1690789200
}
```

#### POST /api/v1/models/{model_id}/chat
**Description**: Chat with a model using messages format  
**Authentication**: Required

```bash
curl -X POST \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "messages": [
         {"role": "user", "content": "Hello, how are you?"}
       ],
       "max_tokens": 150
     }' \
     http://localhost:8080/api/v1/models/gpt-4/chat
```

**Request Body**:
```json
{
  "messages": [
    {
      "role": "user|assistant|system",
      "content": "string"
    }
  ],
  "max_tokens": "integer (optional)",
  "temperature": "float (optional)",
  "stream": "boolean (optional, default: false)"
}
```

**Response**:
```json
{
  "id": "chat_abc123",
  "model": "gpt-4",
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "Hello! I'm doing well, thank you for asking. How can I help you today?"
      },
      "index": 0,
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 12,
    "completion_tokens": 20,
    "total_tokens": 32
  }
}
```

### 🎨 Canvas Management API

#### GET /api/v1/canvas
**Description**: List all canvas instances  
**Authentication**: Required

```bash
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/canvas
```

**Query Parameters**:
- `user_id` (optional): Filter by user ID
- `limit` (optional): Limit number of results
- `offset` (optional): Pagination offset

**Response**:
```json
{
  "canvases": [
    {
      "id": "canvas_123",
      "title": "My Project Canvas",
      "description": "Collaborative workspace for project planning",
      "created_by": "user_456",
      "created_at": "2025-07-30T10:00:00Z",
      "updated_at": "2025-07-30T12:00:00Z",
      "collaborators": ["user_456", "user_789"],
      "is_public": false,
      "status": "active"
    }
  ],
  "total": 15,
  "limit": 50,
  "offset": 0
}
```

#### POST /api/v1/canvas
**Description**: Create a new canvas  
**Authentication**: Required

```bash
curl -X POST \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "title": "New Project Canvas",
       "description": "Canvas for brainstorming",
       "is_public": false
     }' \
     http://localhost:8080/api/v1/canvas
```

**Request Body**:
```json
{
  "title": "string (required)",
  "description": "string (optional)",
  "is_public": "boolean (optional, default: false)",
  "collaborators": "string[] (optional)"
}
```

**Response**:
```json
{
  "id": "canvas_new123",
  "title": "New Project Canvas",
  "description": "Canvas for brainstorming",
  "created_by": "user_456",
  "created_at": "2025-07-30T12:30:00Z",
  "updated_at": "2025-07-30T12:30:00Z",
  "collaborators": ["user_456"],
  "is_public": false,
  "status": "active",
  "websocket_url": "ws://localhost:8082/canvas/canvas_new123"
}
```

#### GET /api/v1/canvas/{canvas_id}
**Description**: Get detailed canvas information  
**Authentication**: Required

```bash
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/canvas/canvas_123
```

**Response**:
```json
{
  "id": "canvas_123",
  "title": "My Project Canvas",
  "description": "Collaborative workspace for project planning",
  "created_by": "user_456",
  "created_at": "2025-07-30T10:00:00Z",
  "updated_at": "2025-07-30T12:00:00Z",
  "collaborators": [
    {
      "user_id": "user_456",
      "role": "owner",
      "joined_at": "2025-07-30T10:00:00Z"
    },
    {
      "user_id": "user_789",
      "role": "editor",
      "joined_at": "2025-07-30T11:00:00Z"
    }
  ],
  "is_public": false,
  "status": "active",
  "elements": [
    {
      "id": "elem_1",
      "type": "text",
      "content": "Project goals",
      "position": {"x": 100, "y": 200},
      "style": {"color": "#000", "fontSize": 16}
    }
  ],
  "websocket_url": "ws://localhost:8082/canvas/canvas_123"
}
```

#### PUT /api/v1/canvas/{canvas_id}
**Description**: Update canvas information  
**Authentication**: Required (must be owner or collaborator)

```bash
curl -X PUT \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "title": "Updated Canvas Title",
       "description": "Updated description"
     }' \
     http://localhost:8080/api/v1/canvas/canvas_123
```

#### DELETE /api/v1/canvas/{canvas_id}
**Description**: Delete a canvas  
**Authentication**: Required (must be owner)

```bash
curl -X DELETE \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/canvas/canvas_123
```

#### POST /api/v1/canvas/{canvas_id}/collaborators
**Description**: Add collaborators to a canvas  
**Authentication**: Required (must be owner)

```bash
curl -X POST \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "user_ids": ["user_101", "user_102"],
       "role": "editor"
     }' \
     http://localhost:8080/api/v1/canvas/canvas_123/collaborators
```

### 📊 Analytics & Metrics API

#### GET /api/v1/analytics/usage
**Description**: Get API usage analytics  
**Authentication**: Required

```bash
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     http://localhost:8080/api/v1/analytics/usage
```

**Query Parameters**:
- `period` (optional): Time period (hour, day, week, month)
- `start_date` (optional): Start date (ISO 8601)
- `end_date` (optional): End date (ISO 8601)

**Response**:
```json
{
  "period": "day",
  "start_date": "2025-07-30T00:00:00Z",
  "end_date": "2025-07-30T23:59:59Z",
  "metrics": {
    "total_requests": 15420,
    "successful_requests": 15265,
    "failed_requests": 155,
    "error_rate": 0.01,
    "average_response_time": 125.5,
    "p95_response_time": 450.0,
    "p99_response_time": 890.0
  },
  "endpoints": [
    {
      "path": "/api/v1/models",
      "method": "GET",
      "requests": 5420,
      "avg_response_time": 85.2
    }
  ]
}
```

#### GET /metrics
**Description**: Prometheus metrics endpoint  
**Authentication**: None required (internal)

```bash
curl http://localhost:9090/metrics
```

## 🔌 WebSocket API

### Connection

Connect to WebSocket for real-time features:

```javascript
const ws = new WebSocket('ws://localhost:8082/canvas/canvas_123?token=your_jwt_token');

ws.onopen = function() {
    console.log('Connected to canvas');
};

ws.onmessage = function(event) {
    const message = JSON.parse(event.data);
    console.log('Received:', message);
};
```

### Message Types

#### Canvas Updates
```json
{
  "type": "canvas_update",
  "canvas_id": "canvas_123",
  "user_id": "user_456",
  "action": "element_added",
  "data": {
    "element": {
      "id": "elem_new",
      "type": "text",
      "content": "New text",
      "position": {"x": 150, "y": 250}
    }
  },
  "timestamp": "2025-07-30T12:35:00Z"
}
```

#### User Presence
```json
{
  "type": "user_presence",
  "canvas_id": "canvas_123",
  "user_id": "user_789",
  "status": "online",
  "cursor": {"x": 200, "y": 300},
  "timestamp": "2025-07-30T12:35:00Z"
}
```

#### Collaboration Events
```json
{
  "type": "collaboration",
  "canvas_id": "canvas_123",
  "user_id": "user_456",
  "action": "started_editing",
  "element_id": "elem_1",
  "timestamp": "2025-07-30T12:35:00Z"
}
```

## 🔒 Authentication & Security

### JWT Token Format

Tokens should be passed in the Authorization header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Rate Limiting

API endpoints are rate limited:
- **Default**: 1000 requests per hour per user
- **Premium**: 10000 requests per hour per user

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1690792800
```

### CORS

CORS is configured for cross-origin requests:
- **Development**: `*` (all origins)
- **Production**: Specific domains only

## 📝 Error Handling

### Error Response Format

All errors follow a consistent format:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request is invalid",
    "details": "Missing required field: title",
    "request_id": "req_abc123",
    "timestamp": "2025-07-30T12:00:00Z"
  }
}
```

### HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Rate Limited
- `500` - Internal Server Error
- `503` - Service Unavailable

### Common Error Codes

| Code | Description |
|------|-------------|
| `INVALID_REQUEST` | Request validation failed |
| `UNAUTHORIZED` | Invalid or missing authentication |
| `FORBIDDEN` | Insufficient permissions |
| `NOT_FOUND` | Resource not found |
| `RATE_LIMITED` | Rate limit exceeded |
| `INTERNAL_ERROR` | Internal server error |

## 📚 SDKs & Libraries

### Official SDKs

- **Go**: `github.com/yourusername/models-mcp-go`
- **JavaScript/TypeScript**: `@yourusername/models-mcp-js`
- **Python**: `models-mcp-python`

### Community SDKs

- **Rust**: `models-mcp-rust`
- **Java**: `models-mcp-java`
- **C#**: `ModelsMcp.NET`

## 🔧 Advanced Usage

### Streaming Responses

For long-running operations, use streaming:

```bash
curl -N -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Accept: text/event-stream" \
     http://localhost:8080/api/v1/models/gpt-4/chat/stream
```

### Batch Operations

Process multiple requests in a single call:

```bash
curl -X POST \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "requests": [
         {"method": "GET", "path": "/api/v1/models/gpt-4"},
         {"method": "GET", "path": "/api/v1/models/claude-3"}
       ]
     }' \
     http://localhost:8080/api/v1/batch
```

### Webhooks

Configure webhooks for real-time notifications:

```bash
curl -X POST \
     -H "Authorization: Bearer $GITHUB_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://your-app.com/webhook",
       "events": ["canvas_updated", "model_completion"],
       "secret": "webhook_secret"
     }' \
     http://localhost:8080/api/v1/webhooks
```

## 📚 Next Steps

- [OpenAPI Specification](openapi.yaml)
- [SDK Documentation](../sdk/)
- [WebSocket Examples](../examples/websocket/)
- [Authentication Guide](../security/authentication.md)
- [Rate Limiting Guide](../security/rate-limiting.md)

---

**Need help?** Check our [troubleshooting guide](../troubleshooting/api-issues.md) or open an issue on GitHub.
