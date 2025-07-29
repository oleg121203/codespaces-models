# Basic Inference Examples

This document shows how to use the Models MCP Server for basic AI model inference.

## Simple Text Generation

```javascript
// Basic text generation
const response = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Write a haiku about programming" }
  ]
});

console.log(response.content);
// Output:
// Code flows like streams,
// Logic branches through the mind—
// Bugs teach us patience.
```

## Code Generation

```javascript
// Generate Python code
const codeResponse = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "Write a Python function to calculate the factorial of a number"
    }
  ],
  parameters: {
    temperature: 0.1, // Lower temperature for more deterministic code
    max_tokens: 300
  }
});

console.log(codeResponse.content);
```

## Structured Data Generation

```javascript
// Generate JSON data
const structuredResponse = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: [
    {
      role: "system",
      content: "You are a helpful assistant that always responds with valid JSON."
    },
    {
      role: "user",
      content: "Create a user profile for a software developer named Alex with skills, experience, and contact info"
    }
  ],
  parameters: {
    temperature: 0.3,
    response_format: { type: "json_object" }
  }
});

const userProfile = JSON.parse(structuredResponse.content);
console.log(userProfile);
```

## Function Calling

```javascript
// Using function calling capabilities
const functionResponse = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: [
    {
      role: "user",
      content: "What's the weather like in New York and what should I wear?"
    }
  ],
  tools: [
    {
      type: "function",
      function: {
        name: "get_weather",
        description: "Get current weather for a location",
        parameters: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description: "The city and state, e.g. San Francisco, CA"
            },
            unit: {
              type: "string",
              enum: ["celsius", "fahrenheit"],
              description: "Temperature unit"
            }
          },
          required: ["location"]
        }
      }
    }
  ],
  tool_choice: "auto"
});
```

## Conversation with History

```javascript
// Multi-turn conversation
const conversation = [
  { role: "user", content: "Explain quantum computing" },
  { role: "assistant", content: "Quantum computing is a revolutionary computing paradigm..." },
  { role: "user", content: "How does it differ from classical computing?" }
];

const conversationResponse = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: conversation,
  parameters: {
    temperature: 0.7,
    max_tokens: 400
  }
});
```

## Different Model Providers

```javascript
// Using different models
const models = [
  "gpt-4o-mini",           // OpenAI
  "gpt-4o",                // OpenAI
  "claude-3.5-sonnet",     // Anthropic
  "mistral-large",         // Mistral
  "phi-3.5-mini-instruct" // GitHub Models
];

for (const model of models) {
  try {
    const response = await mcpClient.callTool("model_inference", {
      model: model,
      messages: [
        { role: "user", content: "Explain machine learning in one paragraph" }
      ],
      parameters: {
        max_tokens: 150
      }
    });
    
    console.log(`\n=== ${model} ===`);
    console.log(response.content);
    console.log(`Tokens: ${response.usage?.total_tokens || 'N/A'}`);
  } catch (error) {
    console.error(`Error with ${model}: ${error.message}`);
  }
}
```

## Streaming Responses

```javascript
// Streaming response (if supported by the model)
const streamResponse = await mcpClient.callTool("model_inference", {
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Write a short story about a robot learning to paint" }
  ],
  parameters: {
    temperature: 0.8,
    max_tokens: 500,
    stream: true
  }
});

// Handle streaming chunks
if (streamResponse.stream) {
  for await (const chunk of streamResponse.stream) {
    process.stdout.write(chunk.delta?.content || '');
  }
}
```

## Error Handling

```javascript
async function safeInference(prompt, options = {}) {
  try {
    const response = await mcpClient.callTool("model_inference", {
      model: options.model || "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      parameters: {
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 500,
        ...options.parameters
      }
    });
    
    return {
      success: true,
      content: response.content,
      usage: response.usage,
      model: response.model
    };
  } catch (error) {
    console.error("Inference failed:", error.message);
    
    return {
      success: false,
      error: error.message,
      fallback: await tryFallbackModel(prompt, options)
    };
  }
}

async function tryFallbackModel(prompt, options) {
  const fallbackModels = ["gpt-4o-mini", "claude-3.5-sonnet", "phi-3.5-mini-instruct"];
  
  for (const fallbackModel of fallbackModels) {
    if (fallbackModel === options.model) continue;
    
    try {
      return await mcpClient.callTool("model_inference", {
        model: fallbackModel,
        messages: [{ role: "user", content: prompt }],
        parameters: { max_tokens: 300 }
      });
    } catch (fallbackError) {
      console.error(`Fallback ${fallbackModel} failed:`, fallbackError.message);
    }
  }
  
  return null;
}
```

## Model Listing and Selection

```javascript
// List available models
const models = await mcpClient.callTool("list_models", {
  provider: "github", // Optional: filter by provider
  capabilities: ["text_generation"], // Optional: filter by capability
  sort_by: "name"
});

console.log("Available models:");
models.forEach(model => {
  console.log(`- ${model.id}: ${model.description}`);
  console.log(`  Capabilities: ${model.capabilities.join(", ")}`);
  console.log(`  Context Length: ${model.context_length}`);
});

// Auto-select model for task
const recommendation = await mcpClient.callTool("auto_select_model", {
  messages: [
    { role: "user", content: "Generate a complex algorithm in Python" }
  ],
  criteria: {
    priority: "quality",
    max_cost_per_request: 0.01,
    required_capabilities: ["code_generation"]
  }
});

console.log(`Recommended model: ${recommendation.model}`);
console.log(`Confidence: ${recommendation.confidence}`);
console.log(`Reason: ${recommendation.reason}`);
```

## Rate Limiting and Quotas

```javascript
// Check model availability and limits
async function checkModelStatus(modelId) {
  try {
    const analytics = await mcpClient.callTool("get_model_analytics", {
      model_id: modelId,
      time_period: "1h"
    });
    
    console.log(`Model: ${modelId}`);
    console.log(`Requests this hour: ${analytics.request_count}`);
    console.log(`Average latency: ${analytics.average_latency}ms`);
    console.log(`Success rate: ${analytics.success_rate}%`);
    
    return analytics.available;
  } catch (error) {
    console.error(`Could not check status for ${modelId}:`, error.message);
    return false;
  }
}

// Wait for rate limit reset
async function waitForRateLimit(delayMs = 60000) {
  console.log(`Rate limit hit. Waiting ${delayMs/1000} seconds...`);
  await new Promise(resolve => setTimeout(resolve, delayMs));
}
```

## Performance Monitoring

```javascript
// Monitor performance
async function monitoredInference(prompt, model = "gpt-4o-mini") {
  const startTime = Date.now();
  
  try {
    const response = await mcpClient.callTool("model_inference", {
      model: model,
      messages: [{ role: "user", content: prompt }]
    });
    
    const endTime = Date.now();
    const latency = endTime - startTime;
    
    // Log performance metrics
    console.log(`Performance Metrics:`);
    console.log(`- Model: ${model}`);
    console.log(`- Latency: ${latency}ms`);
    console.log(`- Input tokens: ${response.usage?.prompt_tokens || 'N/A'}`);
    console.log(`- Output tokens: ${response.usage?.completion_tokens || 'N/A'}`);
    console.log(`- Total tokens: ${response.usage?.total_tokens || 'N/A'}`);
    
    // Rate the response (optional)
    await mcpClient.callTool("rate_model_response", {
      model_id: model,
      rating: 4.0, // You can implement automatic rating logic
      response_content: response.content,
      prompt: prompt,
      metadata: {
        latency: latency,
        tokens_used: response.usage?.total_tokens
      }
    });
    
    return response;
  } catch (error) {
    console.error(`Inference failed after ${Date.now() - startTime}ms:`, error.message);
    throw error;
  }
}
```
