#!/bin/bash

# 🔬 Load Testing Script for Models MCP Server
# Tests API endpoints, WebSocket connections, and overall system performance

set -euo pipefail

# Configuration
API_BASE_URL="${API_BASE_URL:-https://api.models-mcp.com}"
WS_BASE_URL="${WS_BASE_URL:-wss://ws.models-mcp.com}"
CONCURRENT_USERS="${CONCURRENT_USERS:-100}"
TEST_DURATION="${TEST_DURATION:-300}"  # 5 minutes
RAMP_UP_TIME="${RAMP_UP_TIME:-60}"     # 1 minute

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[ERROR] $1${NC}" >&2
}

info() {
    echo -e "${BLUE}[INFO] $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    log "🔍 Checking prerequisites..."
    
    command -v k6 >/dev/null 2>&1 || { 
        error "k6 is required but not installed. Install with: curl https://github.com/loadimpact/k6/releases/download/v0.45.0/k6-v0.45.0-linux-amd64.tar.gz | tar -xz --strip-components 1"
        exit 1
    }
    
    command -v curl >/dev/null 2>&1 || { error "curl is required but not installed."; exit 1; }
    command -v jq >/dev/null 2>&1 || { error "jq is required but not installed."; exit 1; }
    
    log "✅ Prerequisites check passed"
}

# Create k6 test scripts
create_k6_scripts() {
    log "📝 Creating k6 test scripts..."
    
    mkdir -p tests/load
    
    # API Load Test Script
    cat > tests/load/api-load-test.js << 'EOF'
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');

export let options = {
  stages: [
    { duration: '1m', target: 20 },   // Ramp up
    { duration: '3m', target: 100 }, // Stay at 100 users
    { duration: '1m', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.01'],   // Error rate under 1%
    errors: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'https://api.models-mcp.com';

export default function() {
  // Health check
  let healthResponse = http.get(`${BASE_URL}/health`);
  check(healthResponse, {
    'health check status is 200': (r) => r.status === 200,
  }) || errorRate.add(1);
  
  sleep(1);
  
  // List models
  let modelsResponse = http.get(`${BASE_URL}/api/v1/models`, {
    headers: {
      'Authorization': 'Bearer test-token',
    },
  });
  check(modelsResponse, {
    'models list status is 200': (r) => r.status === 200,
    'models response time < 200ms': (r) => r.timings.duration < 200,
  }) || errorRate.add(1);
  
  sleep(1);
  
  // Get model details
  if (modelsResponse.status === 200) {
    let models = JSON.parse(modelsResponse.body);
    if (models.data && models.data.length > 0) {
      let modelId = models.data[0].id;
      let modelResponse = http.get(`${BASE_URL}/api/v1/models/${modelId}`, {
        headers: {
          'Authorization': 'Bearer test-token',
        },
      });
      check(modelResponse, {
        'model details status is 200': (r) => r.status === 200,
      }) || errorRate.add(1);
    }
  }
  
  sleep(1);
  
  // Canvas operations
  let canvasPayload = {
    title: `Test Canvas ${Math.random()}`,
    content: 'Test content for load testing',
    type: 'markdown',
  };
  
  let canvasResponse = http.post(`${BASE_URL}/api/v1/canvas`, JSON.stringify(canvasPayload), {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token',
    },
  });
  check(canvasResponse, {
    'canvas creation status is 201': (r) => r.status === 201,
    'canvas response time < 500ms': (r) => r.timings.duration < 500,
  }) || errorRate.add(1);
  
  sleep(2);
}
EOF

    # WebSocket Load Test Script
    cat > tests/load/websocket-load-test.js << 'EOF'
import ws from 'k6/ws';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

let messagesSent = new Counter('messages_sent');
let messagesReceived = new Counter('messages_received');
let connectionErrors = new Rate('connection_errors');

export let options = {
  stages: [
    { duration: '30s', target: 50 },  // Ramp up to 50 connections
    { duration: '2m', target: 200 },  // Scale to 200 connections
    { duration: '30s', target: 0 },   // Ramp down
  ],
  thresholds: {
    connection_errors: ['rate<0.05'], // Less than 5% connection errors
  },
};

const WS_BASE_URL = __ENV.WS_BASE_URL || 'wss://ws.models-mcp.com';

export default function() {
  let url = `${WS_BASE_URL}/ws/v1/canvas`;
  let params = { tags: { name: 'CanvasWS' } };

  let response = ws.connect(url, params, function(socket) {
    socket.on('open', function open() {
      console.log('WebSocket connection established');
      
      // Send initial message
      let message = {
        type: 'canvas_join',
        canvas_id: 'test-canvas-' + Math.random(),
        user_id: 'test-user-' + __VU,
      };
      socket.send(JSON.stringify(message));
      messagesSent.add(1);
      
      // Send periodic updates
      socket.setInterval(function timeout() {
        let updateMessage = {
          type: 'canvas_update',
          canvas_id: 'test-canvas-' + Math.random(),
          content: 'Test update at ' + new Date().toISOString(),
          position: { x: Math.random() * 100, y: Math.random() * 100 },
        };
        socket.send(JSON.stringify(updateMessage));
        messagesSent.add(1);
      }, 2000);
    });

    socket.on('message', function(message) {
      messagesReceived.add(1);
      let data = JSON.parse(message);
      check(data, {
        'message has type': (d) => d.type !== undefined,
      });
    });

    socket.on('close', function() {
      console.log('WebSocket connection closed');
    });

    socket.on('error', function(e) {
      console.log('WebSocket error:', e.error());
      connectionErrors.add(1);
    });

    // Keep connection open for 30 seconds
    socket.setTimeout(function() {
      socket.close();
    }, 30000);
  });

  check(response, {
    'WebSocket connection successful': (r) => r && r.status === 101,
  }) || connectionErrors.add(1);
}
EOF

    # Model Inference Load Test
    cat > tests/load/inference-load-test.js << 'EOF'
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

let errorRate = new Rate('errors');
let inferenceTime = new Trend('inference_time');

export let options = {
  stages: [
    { duration: '1m', target: 10 },   // Ramp up slowly for inference
    { duration: '3m', target: 50 },   // Maintain load
    { duration: '1m', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% under 2s for inference
    errors: ['rate<0.02'],
    inference_time: ['p(95)<1500'],
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'https://api.models-mcp.com';

export default function() {
  let payload = {
    model: 'gpt-4',
    messages: [
      {
        role: 'user',
        content: 'Write a short poem about load testing.'
      }
    ],
    max_tokens: 100,
    temperature: 0.7,
  };

  let startTime = Date.now();
  let response = http.post(`${BASE_URL}/api/v1/chat/completions`, JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token',
    },
    timeout: '30s',
  });
  
  let endTime = Date.now();
  inferenceTime.add(endTime - startTime);

  check(response, {
    'inference status is 200': (r) => r.status === 200,
    'has choices': (r) => {
      try {
        let body = JSON.parse(r.body);
        return body.choices && body.choices.length > 0;
      } catch (e) {
        return false;
      }
    },
  }) || errorRate.add(1);

  sleep(5); // Wait between inference requests
}
EOF

    log "✅ k6 test scripts created"
}

# Run health check
run_health_check() {
    log "🏥 Running health check..."
    
    # API Health
    API_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "${API_BASE_URL}/health" || echo "000")
    if [ "$API_HEALTH" = "200" ]; then
        log "✅ API health check passed"
    else
        error "❌ API health check failed (HTTP $API_HEALTH)"
        return 1
    fi
    
    # Metrics endpoint
    METRICS_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "${API_BASE_URL}/metrics" || echo "000")
    if [ "$METRICS_HEALTH" = "200" ]; then
        log "✅ Metrics endpoint accessible"
    else
        error "❌ Metrics endpoint failed (HTTP $METRICS_HEALTH)"
        return 1
    fi
}

# Run API load tests
run_api_load_test() {
    log "🚀 Running API load tests..."
    
    k6 run tests/load/api-load-test.js \
        --env API_BASE_URL="${API_BASE_URL}" \
        --out json=results/api-load-test-results.json \
        --summary-trend-stats="avg,min,med,max,p(90),p(95),p(99)" \
        || error "API load test failed"
}

# Run WebSocket load tests
run_websocket_load_test() {
    log "🔌 Running WebSocket load tests..."
    
    k6 run tests/load/websocket-load-test.js \
        --env WS_BASE_URL="${WS_BASE_URL}" \
        --out json=results/websocket-load-test-results.json \
        --summary-trend-stats="avg,min,med,max,p(90),p(95),p(99)" \
        || error "WebSocket load test failed"
}

# Run inference load tests
run_inference_load_test() {
    log "🧠 Running model inference load tests..."
    
    k6 run tests/load/inference-load-test.js \
        --env API_BASE_URL="${API_BASE_URL}" \
        --out json=results/inference-load-test-results.json \
        --summary-trend-stats="avg,min,med,max,p(90),p(95),p(99)" \
        || error "Inference load test failed"
}

# Generate load test report
generate_report() {
    log "📊 Generating load test report..."
    
    mkdir -p results
    
    cat > results/load-test-summary.md << EOF
# Load Test Results - $(date)

## Test Configuration
- Base URL: ${API_BASE_URL}
- WebSocket URL: ${WS_BASE_URL}
- Concurrent Users: ${CONCURRENT_USERS}
- Test Duration: ${TEST_DURATION}s
- Ramp Up Time: ${RAMP_UP_TIME}s

## Test Results

### API Load Test
$(cat results/api-load-test-results.json | jq -r '.metrics | to_entries[] | select(.key | contains("http_req")) | "\(.key): \(.value.avg // .value.rate)"' | head -10)

### WebSocket Load Test
$(cat results/websocket-load-test-results.json | jq -r '.metrics | to_entries[] | select(.key | contains("connection") or .key | contains("message")) | "\(.key): \(.value.count // .value.rate)"' | head -10)

### Inference Load Test
$(cat results/inference-load-test-results.json | jq -r '.metrics | to_entries[] | select(.key | contains("inference") or .key | contains("http_req_duration")) | "\(.key): \(.value.avg // .value.rate)"' | head -10)

## Recommendations
- Monitor response times during peak load
- Check error rates and investigate failures
- Scale resources if thresholds are exceeded
- Review monitoring dashboards for detailed analysis

Generated at: $(date)
EOF

    log "✅ Load test report generated: results/load-test-summary.md"
}

# Main function
main() {
    log "🔬 Starting Load Testing for Models MCP Server"
    
    mkdir -p tests/load results
    
    check_prerequisites
    create_k6_scripts
    run_health_check
    run_api_load_test
    run_websocket_load_test
    run_inference_load_test
    generate_report
    
    log "🎉 Load testing completed successfully!"
    log "📊 Check results/load-test-summary.md for detailed results"
}

# Run main function
main "$@"
