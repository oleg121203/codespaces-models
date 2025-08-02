// Initialize Sentry first - must be before any other imports
const Sentry = require("@sentry/node");

// Configure Sentry
Sentry.init({
  dsn: "https://7be29962d9d25c51fa2233553c92bf8c@o4508162421817344.ingest.de.sentry.io/4509774386167888",
  environment: process.env.NODE_ENV || "development",
  release: "canvas-api@1.0.0",

  // Performance monitoring
  tracesSampleRate: 1.0,

  // Additional context
  beforeSend(event) {
    // Add custom context
    if (event.request) {
      event.tags = {
        ...event.tags,
        endpoint: event.request.url,
        method: event.request.method,
      };
    }
    console.log(
      "🚨 Sending error to Sentry:",
      event.exception?.values?.[0]?.value || event.message
    );
    return event;
  },
});

const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const { v4: uuidv4 } = require("uuid");
const fs = require("fs-extra");
const path = require("path");

// Import MCP Sentry Integration
const mcpSentryIntegration = require("./sentry-mcp-integration");
// Import MCP Client
const MCPClient = require("./mcp-client.cjs");

const app = express();
const PORT = process.env.PORT || 3000;

// Configure middleware
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "50mb" }));

// Список доступних моделей (з GitHub Models API)
const AVAILABLE_MODELS = [
  // OpenAI GPT моделі
  {
    name: "gpt-4o",
    provider: "openai",
    type: "text",
    description: "GPT-4o - найновіша модель OpenAI",
    displayName: "GPT-4o",
  },
  {
    name: "gpt-4o-mini",
    provider: "openai",
    type: "text",
    description: "GPT-4o Mini - швидка версія GPT-4o",
    displayName: "GPT-4o Mini",
  },
  {
    name: "gpt-4-turbo",
    provider: "openai",
    type: "text",
    description: "GPT-4 Turbo - покращена версія GPT-4",
    displayName: "GPT-4 Turbo",
  },
  {
    name: "gpt-4",
    provider: "openai",
    type: "text",
    description: "GPT-4 - потужна модель OpenAI",
    displayName: "GPT-4",
  },
  {
    name: "gpt-3.5-turbo",
    provider: "openai",
    type: "text",
    description: "GPT-3.5 Turbo - швидка та ефективна",
    displayName: "GPT-3.5 Turbo",
  },

  // Anthropic Claude моделі
  {
    name: "claude-3-5-sonnet",
    provider: "anthropic",
    type: "text",
    description: "Claude 3.5 Sonnet - найновіша модель Anthropic",
    displayName: "Claude 3.5 Sonnet",
  },
  {
    name: "claude-3-sonnet",
    provider: "anthropic",
    type: "text",
    description: "Claude 3 Sonnet - збалансована модель",
    displayName: "Claude 3 Sonnet",
  },
  {
    name: "claude-3-haiku",
    provider: "anthropic",
    type: "text",
    description: "Claude 3 Haiku - швидка модель",
    displayName: "Claude 3 Haiku",
  },
  {
    name: "claude-3-opus",
    provider: "anthropic",
    type: "text",
    description: "Claude 3 Opus - найпотужніша модель Anthropic",
    displayName: "Claude 3 Opus",
  },

  // Meta Llama моделі
  {
    name: "llama-3.1-405b",
    provider: "meta",
    type: "text",
    description: "Llama 3.1 405B - найбільша модель Meta",
    displayName: "Llama 3.1 405B",
  },
  {
    name: "llama-3.1-70b",
    provider: "meta",
    type: "text",
    description: "Llama 3.1 70B - потужна модель Meta",
    displayName: "Llama 3.1 70B",
  },
  {
    name: "llama-3.1-8b",
    provider: "meta",
    type: "text",
    description: "Llama 3.1 8B - швидка модель Meta",
    displayName: "Llama 3.1 8B",
  },

  // Microsoft Phi моделі
  {
    name: "phi-3-5-mini",
    provider: "microsoft",
    type: "text",
    description: "Phi 3.5 Mini - компактна модель Microsoft",
    displayName: "Phi 3.5 Mini",
  },
  {
    name: "phi-3-medium",
    provider: "microsoft",
    type: "text",
    description: "Phi 3 Medium - середня модель Microsoft",
    displayName: "Phi 3 Medium",
  },
  {
    name: "phi-3-mini",
    provider: "microsoft",
    type: "text",
    description: "Phi 3 Mini - мала модель Microsoft",
    displayName: "Phi 3 Mini",
  },

  // Mistral AI моделі
  {
    name: "mistral-large",
    provider: "mistral",
    type: "text",
    description: "Mistral Large - велика модель Mistral AI",
    displayName: "Mistral Large",
  },
  {
    name: "mistral-7b",
    provider: "mistral",
    type: "text",
    description: "Mistral 7B - базова модель Mistral AI",
    displayName: "Mistral 7B",
  },
  {
    name: "mistral-nemo",
    provider: "mistral",
    type: "text",
    description: "Mistral Nemo - нова модель Mistral AI",
    displayName: "Mistral Nemo",
  },
  {
    name: "mixtral-8x7b",
    provider: "mistral",
    type: "text",
    description: "Mixtral 8x7B - mixture of experts модель",
    displayName: "Mixtral 8x7B",
  },

  // Cohere моделі
  {
    name: "cohere-command-r",
    provider: "cohere",
    type: "text",
    description: "Cohere Command R - командна модель",
    displayName: "Command R",
  },
  {
    name: "cohere-command-r-plus",
    provider: "cohere",
    type: "text",
    description: "Cohere Command R+ - покращена командна модель",
    displayName: "Command R+",
  },

  // Google/DeepMind моделі
  {
    name: "gemma-2-27b",
    provider: "google",
    type: "text",
    description: "Gemma 2 27B - велика модель Google",
    displayName: "Gemma 2 27B",
  },
  {
    name: "gemma-2-9b",
    provider: "google",
    type: "text",
    description: "Gemma 2 9B - середня модель Google",
    displayName: "Gemma 2 9B",
  },
];

// Create MCP client instance
const mcpClient = new MCPClient();

// Storage paths
const CANVAS_STORAGE = path.join(__dirname, "../data/canvas");
const PROJECTS_STORAGE = path.join(__dirname, "../data/projects");
const TEMPLATES_STORAGE = path.join(__dirname, "../data/templates");

// Ensure directories exist
fs.ensureDirSync(CANVAS_STORAGE);
fs.ensureDirSync(PROJECTS_STORAGE);
fs.ensureDirSync(TEMPLATES_STORAGE);

// Initialize default templates
const initTemplates = async () => {
  const defaultTemplates = [
    {
      id: "react-component",
      name: "React Component",
      description: "A modern React functional component with TypeScript",
      category: "frontend",
      language: "typescript",
      framework: "react",
      template: `import React from 'react';

interface {{ComponentName}}Props {
  // Add your props here
}

const {{ComponentName}}: React.FC<{{ComponentName}}Props> = (props) => {
  return (
    <div className="{{component-name}}">
      <h1>{{ComponentName}}</h1>
      {/* Your component content */}
    </div>
  );
};

export default {{ComponentName}};`,
    },
    {
      id: "express-api",
      name: "Express API Endpoint",
      description: "RESTful API endpoint with Express.js",
      category: "backend",
      language: "javascript",
      framework: "express",
      template: `const express = require('express');
const router = express.Router();

// GET /api/{{endpoint}}
router.get('/', async (req, res) => {
  try {
    // Your logic here
    res.json({ message: 'Success', data: [] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/{{endpoint}}
router.post('/', async (req, res) => {
  try {
    const data = req.body;
    // Process data
    res.status(201).json({ message: 'Created', data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;`,
    },
    {
      id: "python-fastapi",
      name: "FastAPI Endpoint",
      description: "Modern Python API with FastAPI",
      category: "backend",
      language: "python",
      framework: "fastapi",
      template: `from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter()

class {{ModelName}}(BaseModel):
    id: Optional[int] = None
    name: str
    description: Optional[str] = None

@router.get("/{{endpoint}}", response_model=List[{{ModelName}}])
async def get_{{endpoint}}():
    """Get all {{endpoint}}"""
    try:
        # Your logic here
        return []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{{endpoint}}", response_model={{ModelName}})
async def create_{{endpoint_singular}}(item: {{ModelName}}):
    """Create a new {{endpoint_singular}}"""
    try:
        # Process and save item
        return item
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))`,
    },
  ];

  for (const template of defaultTemplates) {
    const templatePath = path.join(TEMPLATES_STORAGE, `${template.id}.json`);
    if (!(await fs.pathExists(templatePath))) {
      await fs.writeJson(templatePath, template, { spaces: 2 });
    }
  }
};

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    service: "Canvas API Server",
  });
});

// Test error endpoint for Sentry monitoring
app.get("/api/v1/test/error", (req, res) => {
  console.log(
    "🔥 Test error endpoint called - generating intentional error for Sentry monitoring"
  );

  // Generate different types of errors for testing
  const errorType = req.query.type || "generic";

  // Add Sentry context
  Sentry.setContext("errorTest", {
    type: errorType,
    timestamp: new Date().toISOString(),
    userAgent: req.get("User-Agent"),
  });

  switch (errorType) {
    case "database":
      const dbError = new Error("Database connection failed");
      dbError.code = "DB_CONNECTION_ERROR";
      dbError.details = {
        host: "localhost",
        port: 5432,
        database: "canvas_db",
      };
      Sentry.setTag("errorCategory", "database");
      throw dbError;

    case "validation":
      const validationError = new Error("Invalid request payload");
      validationError.code = "VALIDATION_ERROR";
      validationError.field = "canvas_id";
      validationError.value = "invalid-uuid";
      Sentry.setTag("errorCategory", "validation");
      throw validationError;

    case "permission":
      const permError = new Error("Insufficient permissions");
      permError.code = "PERMISSION_DENIED";
      permError.userId = req.query.userId || "anonymous";
      permError.action = "canvas.modify";
      Sentry.setTag("errorCategory", "permission");
      throw permError;

    default:
      Sentry.setTag("errorCategory", "generic");
      throw new Error("Test error for Sentry monitoring - Canvas API");
  }
});

// Sentry test endpoint
app.get("/api/v1/test/sentry", (req, res) => {
  console.log("🎯 Sentry test endpoint called");

  // Add custom context
  Sentry.setContext("sentryTest", {
    action: "manual_test",
    timestamp: new Date().toISOString(),
    requestId: res.getHeader("x-request-id"),
  });

  // Add breadcrumb
  Sentry.addBreadcrumb({
    message: "Sentry test endpoint accessed",
    category: "test",
    level: "info",
  });

  // Send a custom event
  Sentry.captureMessage("Canvas API Sentry integration test", "info");

  res.json({
    success: true,
    message: "Sentry test successful",
    timestamp: new Date().toISOString(),
    sentryEnabled: true,
    requestId: res.getHeader("x-request-id"),
  });
});

// MCP Sentry Integration Endpoints
app.get("/api/v1/mcp/sentry/stats", (req, res) => {
  console.log("📊 MCP Sentry stats endpoint called");

  try {
    const stats = mcpSentryIntegration.getErrorStats();

    res.json({
      success: true,
      data: {
        ...stats,
        integrationStatus: "active",
        autoFixEnabled: mcpSentryIntegration.autoFixEnabled,
        lastUpdate: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ Error getting MCP Sentry stats:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/mcp/sentry/analyze/:errorId", async (req, res) => {
  console.log("🔍 Manual error analysis requested");

  try {
    const { errorId } = req.params;

    // Trigger immediate analysis
    await mcpSentryIntegration.analyzeErrorImmediate(errorId);

    res.json({
      success: true,
      message: "Analysis initiated",
      errorId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error analyzing:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/mcp/sentry/toggle-autofix", (req, res) => {
  console.log("🔧 Toggle auto-fix requested");

  try {
    mcpSentryIntegration.autoFixEnabled = !mcpSentryIntegration.autoFixEnabled;

    res.json({
      success: true,
      autoFixEnabled: mcpSentryIntegration.autoFixEnabled,
      message: `Auto-fix ${
        mcpSentryIntegration.autoFixEnabled ? "enabled" : "disabled"
      }`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error toggling auto-fix:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/mcp/sentry/cleanup", (req, res) => {
  console.log("🧹 Error cleanup requested");

  try {
    mcpSentryIntegration.cleanup();

    res.json({
      success: true,
      message: "Error cleanup completed",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error during cleanup:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// MCP Sentry Integration - Advanced Endpoints
app.get("/api/v1/mcp/sentry/error/:errorId", (req, res) => {
  console.log("🔍 MCP Sentry error details requested");

  try {
    const { errorId } = req.params;
    const errorDetails = mcpSentryIntegration.getErrorDetails(errorId);

    if (!errorDetails) {
      return res.status(404).json({
        success: false,
        error: "Error not found",
      });
    }

    res.json({
      success: true,
      data: errorDetails,
    });
  } catch (error) {
    console.error("❌ Error getting error details:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/mcp/sentry/apply-fix/:errorId", async (req, res) => {
  console.log("🛠️ MCP Sentry fix application requested");

  try {
    const { errorId } = req.params;
    const fixData = req.body;

    // Валідація вхідних даних
    if (!fixData.description || !fixData.type) {
      return res.status(400).json({
        success: false,
        error: "Missing required fix data (description, type)",
      });
    }

    const result = await mcpSentryIntegration.applyMcpFix(errorId, fixData);

    res.json({
      success: true,
      data: result,
      message: "MCP fix processed successfully",
    });
  } catch (error) {
    console.error("❌ Error applying MCP fix:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.get("/api/v1/mcp/sentry/analysis-report", (req, res) => {
  console.log("📊 MCP Sentry analysis report requested");

  try {
    const report = mcpSentryIntegration.generateMcpAnalysisReport();

    res.json({
      success: true,
      data: report,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Error generating analysis report:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Webhook endpoint для отримання виправлень від MCP Sentry AI
app.post("/api/v1/mcp/sentry/webhook/ai-fix", async (req, res) => {
  console.log("🤖 MCP Sentry AI fix webhook received");

  try {
    const { errorId, aiAnalysis, recommendedFix, confidence } = req.body;

    // Валідація webhook даних
    if (!errorId || !recommendedFix) {
      return res.status(400).json({
        success: false,
        error: "Missing required webhook data",
      });
    }

    // Застосовуємо AI виправлення
    const fixData = {
      type: "ai_generated",
      description: `AI Recommended Fix: ${recommendedFix.description}`,
      code: recommendedFix.code,
      priority: recommendedFix.priority || "medium",
      confidence: confidence || 0.8,
      autoApply: confidence > 0.9, // Автоматично застосовуємо тільки високоточні виправлення
      aiAnalysis: aiAnalysis,
    };

    const result = await mcpSentryIntegration.applyMcpFix(errorId, fixData);

    res.json({
      success: true,
      data: result,
      message: "AI fix processed via webhook",
    });
  } catch (error) {
    console.error("❌ Error processing AI fix webhook:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Canvas API endpoints
app.get("/api/v1/canvas/templates", async (req, res) => {
  try {
    const templateFiles = await fs.readdir(TEMPLATES_STORAGE);
    const templates = [];

    for (const file of templateFiles) {
      if (file.endsWith(".json")) {
        const templatePath = path.join(TEMPLATES_STORAGE, file);
        const template = await fs.readJson(templatePath);
        templates.push(template);
      }
    }

    res.json({
      success: true,
      data: templates,
      count: templates.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get canvas state
app.get("/api/v1/canvas/:id/state", async (req, res) => {
  try {
    const { id } = req.params;
    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);

    if (!(await fs.pathExists(canvasPath))) {
      return res.status(404).json({
        success: false,
        error: "Canvas not found",
      });
    }

    const canvas = await fs.readJson(canvasPath);
    res.json({
      success: true,
      data: canvas,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get available node types for canvas type
app.get("/api/v1/canvas/node-types/:canvasType", async (req, res) => {
  try {
    const { canvasType } = req.params;

    const nodeTypes = {
      agent_builder: {
        categories: [
          {
            name: "Agent Core",
            nodes: ["input", "output", "model", "prompt"],
          },
          {
            name: "AI Models",
            nodes: [
              "openai_model",
              "anthropic_model",
              "huggingface_model",
              "github_model",
              "custom_model",
            ],
          },
          {
            name: "Agent Logic",
            nodes: ["function", "condition", "loop", "memory"],
          },
          {
            name: "Tools",
            nodes: ["tool"],
          },
          {
            name: "Analytics Tools",
            nodes: [
              "data_source",
              "data_processor",
              "visualizer",
              "aggregator",
              "filter",
              "insight_generator",
              "report_builder",
            ],
          },
        ],
      },
      workflow_builder: {
        categories: [
          {
            name: "Flow",
            nodes: ["start", "end", "parallel", "merge"],
          },
          {
            name: "Execution",
            nodes: ["agent", "action"],
          },
          {
            name: "Integration",
            nodes: ["api_call"],
          },
          {
            name: "Data",
            nodes: ["data_transform"],
          },
          {
            name: "Logic",
            nodes: ["decision"],
          },
          {
            name: "Events",
            nodes: ["trigger"],
          },
          {
            name: "Advanced",
            nodes: ["scheduler", "webhook"],
          },
          {
            name: "Communication",
            nodes: ["email_send", "notification"],
          },
          {
            name: "Storage",
            nodes: ["file_storage", "database_query"],
          },
          {
            name: "Infrastructure",
            nodes: ["queue", "cache"],
          },
        ],
      },
    };

    const result = nodeTypes[canvasType];
    if (!result) {
      return res.status(400).json({
        success: false,
        error: "Invalid canvas type",
      });
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Update canvas state
app.put("/api/v1/canvas/:id/state", async (req, res) => {
  try {
    const { id } = req.params;
    const canvasData = req.body;

    const canvas = {
      id,
      ...canvasData,
      updatedAt: new Date().toISOString(),
      version: (canvasData.version || 0) + 1,
    };

    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);
    await fs.writeJson(canvasPath, canvas, { spaces: 2 });

    res.json({
      success: true,
      data: canvas,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Apply canvas operations
app.post("/api/v1/canvas/:id/operations", async (req, res) => {
  try {
    const { id } = req.params;
    const operations = req.body.operations || [];

    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);
    let canvas = {};

    if (await fs.pathExists(canvasPath)) {
      canvas = await fs.readJson(canvasPath);
      // Ensure elements/nodes compatibility
      if (!canvas.elements && canvas.nodes) {
        canvas.elements = canvas.nodes;
      }
      if (!canvas.elements) {
        canvas.elements = [];
      }
      if (!canvas.connections) {
        canvas.connections = [];
      }
    } else {
      canvas = {
        id,
        elements: [],
        connections: [],
        metadata: {},
        createdAt: new Date().toISOString(),
      };
    }

    // Apply operations
    for (const operation of operations) {
      switch (operation.type) {
        case "add_element":
          canvas.elements.push({
            id: operation.elementId || uuidv4(),
            ...operation.data,
            createdAt: new Date().toISOString(),
          });
          break;
        case "update_element":
          const elementIndex = canvas.elements.findIndex(
            (el) => el.id === operation.elementId
          );
          if (elementIndex !== -1) {
            canvas.elements[elementIndex] = {
              ...canvas.elements[elementIndex],
              ...operation.data,
              updatedAt: new Date().toISOString(),
            };
          }
          break;
        case "remove_element":
          canvas.elements = canvas.elements.filter(
            (el) => el.id !== operation.elementId
          );
          break;
        case "add_connection":
          canvas.connections.push({
            id: operation.connectionId || uuidv4(),
            ...operation.data,
            createdAt: new Date().toISOString(),
          });
          break;
        case "remove_connection":
          canvas.connections = canvas.connections.filter(
            (conn) => conn.id !== operation.connectionId
          );
          break;
      }
    }

    canvas.updatedAt = new Date().toISOString();
    canvas.version = (canvas.version || 0) + 1;

    await fs.writeJson(canvasPath, canvas, { spaces: 2 });

    res.json({
      success: true,
      data: canvas,
      operationsApplied: operations.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Generate code from canvas
app.post("/api/v1/canvas/:id/generate", async (req, res) => {
  try {
    const { id } = req.params;
    const { target = "javascript", framework = "react" } = req.body;

    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);
    if (!(await fs.pathExists(canvasPath))) {
      return res.status(404).json({
        success: false,
        error: "Canvas not found",
      });
    }

    const canvas = await fs.readJson(canvasPath);

    // Simple code generation based on canvas elements
    let generatedCode = "";

    if (target === "javascript" && framework === "react") {
      generatedCode = generateReactCode(canvas);
    } else if (target === "python" && framework === "fastapi") {
      generatedCode = generateFastAPICode(canvas);
    } else {
      generatedCode = generateGenericCode(canvas, target);
    }

    res.json({
      success: true,
      data: {
        canvasId: id,
        target,
        framework,
        code: generatedCode,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ===================================================================
// MODELS MCP INTEGRATION ENDPOINTS
// ===================================================================

// Get all available models
app.get("/api/v1/models", async (req, res) => {
  try {
    console.log("📊 Запит списку моделей...");

    // Використовуємо наш заздалегідь визначений список моделей
    const formattedModels = {
      success: true,
      data: {
        models: AVAILABLE_MODELS,
        count: AVAILABLE_MODELS.length,
        timestamp: new Date().toISOString(),
      },
    };

    console.log(`✅ Повернуто моделей: ${formattedModels.data.count}`);
    res.json(formattedModels);
  } catch (error) {
    console.error("❌ Помилка отримання моделей:", error);
    Sentry.captureException(error);
    res.status(500).json({
      success: false,
      error: error.message || "Помилка отримання моделей",
      details: "Перевірте статус MCP сервера",
    });
  }
});

// Model inference endpoint
app.post("/api/v1/models/inference", async (req, res) => {
  try {
    const { model, messages, parameters = {} } = req.body;

    console.log(`🧠 Запит inference для моделі: ${model}`);

    if (!model || !messages) {
      return res.status(400).json({
        success: false,
        error: "Потрібні параметри: model, messages",
      });
    }

    // GitHub Models API integration
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    if (!GITHUB_TOKEN) {
      console.log(
        "⚠️ GITHUB_TOKEN не налаштований, використовуємо мок відповідь"
      );

      // Mock response for testing
      const mockResponse = {
        id: `mock_${Date.now()}`,
        model: model,
        choices: [
          {
            message: {
              role: "assistant",
              content: `Привіт! Я ${model} модель. Ваше повідомлення: "${
                messages[messages.length - 1]?.content
              }"\n\nЦе тестова відповідь, оскільки GitHub API ключ не налаштований. Для реальної роботи потрібно додати GITHUB_TOKEN до змінних середовища.`,
            },
          },
        ],
        usage: {
          prompt_tokens: 50,
          completion_tokens: 100,
          total_tokens: 150,
        },
      };

      return res.json({
        success: true,
        data: {
          response: mockResponse.choices[0].message.content,
          model: model,
          usage: mockResponse.usage,
          timestamp: new Date().toISOString(),
        },
        mock: true,
      });
    }

    // Real GitHub Models API call
    const githubApiUrl = `https://models.inference.ai.azure.com/chat/completions`;

    const requestPayload = {
      model: model,
      messages: messages,
      max_tokens: parameters.max_tokens || 500,
      temperature: parameters.temperature || 0.7,
      top_p: parameters.top_p || 1,
      stream: false,
    };

    console.log(`📡 Викликаємо GitHub Models API для ${model}`);

    const response = await fetch(githubApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GITHUB_TOKEN}`,
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      throw new Error(
        `GitHub API error: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();

    console.log(`✅ Inference успішний для ${model}`);
    res.json({
      success: true,
      data: {
        response: data.choices[0]?.message?.content || "No content received",
        model: model,
        usage: data.usage,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ Помилка inference:", error);
    Sentry.captureException(error);
    res.status(500).json({
      success: false,
      error: error.message || "Помилка виконання inference",
      model: req.body.model,
    });
  }
});

// Test model connection
app.post("/api/v1/models/test", async (req, res) => {
  try {
    const { model } = req.body;

    if (!model) {
      return res.status(400).json({
        success: false,
        error: "Потрібен параметр: model",
      });
    }

    console.log(`🧪 Тестування моделі: ${model}`);

    const testMessages = [
      {
        role: "user",
        content:
          'Hello! Please respond with "Test successful" if you can hear me.',
      },
    ];

    const result = await mcpClient.modelInference(model, testMessages, {
      max_tokens: 20,
      temperature: 0.1,
    });

    console.log(`✅ Тест моделі ${model} успішний`);
    res.json({
      success: true,
      data: {
        model: model,
        status: "working",
        response: result,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error(`❌ Тест моделі ${req.body.model} невдалий:`, error);
    res.status(500).json({
      success: false,
      error: error.message,
      model: req.body.model,
      status: "failed",
    });
  }
});

// Get top models
app.get("/api/v1/models/top", async (req, res) => {
  try {
    const { criteria = "rating", limit = 10 } = req.query;

    console.log(`📈 Запит топ моделей: ${criteria}, ліміт: ${limit}`);

    if (!mcpClient.isInitialized) {
      const initialized = await mcpClient.initialize();
      if (!initialized) {
        throw new Error("Не вдалося ініціалізувати MCP клієнт");
      }
    }

    const topModels = await mcpClient.getTopModels(criteria, parseInt(limit));

    res.json({
      success: true,
      data: {
        models: topModels,
        criteria: criteria,
        limit: parseInt(limit),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ Помилка отримання топ моделей:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Rate model response
app.post("/api/v1/models/rate", async (req, res) => {
  try {
    const {
      model_id,
      rating,
      response_content,
      prompt,
      feedback = "",
    } = req.body;

    if (!model_id || !rating || !response_content || !prompt) {
      return res.status(400).json({
        success: false,
        error: "Потрібні параметри: model_id, rating, response_content, prompt",
      });
    }

    console.log(`⭐ Рейтинг для моделі ${model_id}: ${rating}/5`);

    const result = await mcpClient.rateModelResponse(
      model_id,
      rating,
      response_content,
      prompt,
      feedback
    );

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ Помилка рейтингу:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// MCP status endpoint
app.get("/api/v1/mcp/status", (req, res) => {
  res.json({
    success: true,
    data: {
      initialized: mcpClient.isInitialized,
      connected: mcpClient.child !== null,
      timestamp: new Date().toISOString(),
    },
  });
});

// ===================================================================
// END MODELS MCP INTEGRATION
// ===================================================================

// Projects API
app.get("/api/v1/projects", async (req, res) => {
  try {
    const projectFiles = await fs.readdir(PROJECTS_STORAGE);
    const projects = [];

    for (const file of projectFiles) {
      if (file.endsWith(".json")) {
        const projectPath = path.join(PROJECTS_STORAGE, file);
        const project = await fs.readJson(projectPath);
        projects.push(project);
      }
    }

    res.json({
      success: true,
      data: projects,
      count: projects.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/projects", async (req, res) => {
  try {
    const projectData = req.body;
    const projectId = projectData.id || uuidv4();

    const project = {
      id: projectId,
      ...projectData,
      canvasId: projectData.canvasId || uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const projectPath = path.join(PROJECTS_STORAGE, `${projectId}.json`);
    await fs.writeJson(projectPath, project, { spaces: 2 });

    // Create associated canvas
    const canvasPath = path.join(CANVAS_STORAGE, `${project.canvasId}.json`);
    if (!(await fs.pathExists(canvasPath))) {
      const canvas = {
        id: project.canvasId,
        projectId: projectId,
        elements: [],
        connections: [],
        metadata: {
          title: project.name || "Untitled Canvas",
          description: project.description || "",
        },
        createdAt: new Date().toISOString(),
      };
      await fs.writeJson(canvasPath, canvas, { spaces: 2 });
    }

    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.get("/api/v1/projects/:id/canvas", async (req, res) => {
  try {
    const { id } = req.params;
    const projectPath = path.join(PROJECTS_STORAGE, `${id}.json`);

    if (!(await fs.pathExists(projectPath))) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    const project = await fs.readJson(projectPath);
    const canvasPath = path.join(CANVAS_STORAGE, `${project.canvasId}.json`);

    if (!(await fs.pathExists(canvasPath))) {
      return res.status(404).json({
        success: false,
        error: "Canvas not found",
      });
    }

    const canvas = await fs.readJson(canvasPath);
    res.json({
      success: true,
      data: canvas,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Code generation helpers
function generateReactCode(canvas) {
  const elements = canvas.elements || [];
  const componentName =
    canvas.metadata?.title?.replace(/\s+/g, "") || "GeneratedComponent";

  let imports = "import React from 'react';\n\n";
  let componentBody = "";

  elements.forEach((element) => {
    if (element.type === "component") {
      componentBody += `      <div className="${
        element.className || "element"
      }">\n`;
      componentBody += `        <h3>${element.title || "Element"}</h3>\n`;
      if (element.content) {
        componentBody += `        <p>${element.content}</p>\n`;
      }
      componentBody += `      </div>\n`;
    }
  });

  return `${imports}const ${componentName} = () => {
  return (
    <div className="${componentName.toLowerCase()}">
      <h1>${canvas.metadata?.title || "Generated Component"}</h1>
${componentBody}    </div>
  );
};

export default ${componentName};`;
}

function generateFastAPICode(canvas) {
  const elements = canvas.elements || [];
  const apiName =
    canvas.metadata?.title?.toLowerCase().replace(/\s+/g, "_") ||
    "generated_api";

  let code = `from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any

router = APIRouter()

`;

  elements.forEach((element) => {
    if (element.type === "endpoint") {
      const method = element.method || "GET";
      const path = element.path || "/example";

      code += `@router.${method.toLowerCase()}("${path}")
async def ${element.name || "example_endpoint"}():
    """${element.description || "Generated endpoint"}"""
    try:
        # TODO: Implement logic
        return {"message": "Success", "data": []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

`;
    }
  });

  return code;
}

function generateGenericCode(canvas, target) {
  const elements = canvas.elements || [];

  if (target === "python") {
    return `# Generated Python code from canvas
# Canvas: ${canvas.metadata?.title || "Untitled"}

def main():
    """Main function"""
    ${elements
      .map((el) => `# ${el.type}: ${el.title || "Untitled"}`)
      .join("\n    ")}
    pass

if __name__ == "__main__":
    main()`;
  }

  return `// Generated ${target} code from canvas
// Canvas: ${canvas.metadata?.title || "Untitled"}

function main() {
    ${elements
      .map((el) => `// ${el.type}: ${el.title || "Untitled"}`)
      .join("\n    ")}
}

main();`;
}

// Custom error handler
app.use((err, req, res, next) => {
  console.error("🚨 Error caught by error handler:", {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Send to Sentry manually
  Sentry.captureException(err);

  // Send error response
  res.status(err.status || 500).json({
    success: false,
    error:
      process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message,
    timestamp: new Date().toISOString(),
    requestId: res.getHeader("x-request-id") || "unknown",
  });
});

// Start server
const startServer = async () => {
  try {
    await initTemplates();

    // Initialize MCP client
    console.log("🔄 Initializing MCP client...");
    await mcpClient.initialize();
    console.log("✅ MCP client connected successfully");

    // Log server startup to Sentry
    Sentry.addBreadcrumb({
      message: "Canvas API Server starting",
      category: "startup",
      level: "info",
    });

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🎨 Canvas API Server running on http://0.0.0.0:${PORT}`);
      console.log(`📁 Canvas storage: ${CANVAS_STORAGE}`);
      console.log(`📋 Projects storage: ${PROJECTS_STORAGE}`);
      console.log(`🔧 Templates storage: ${TEMPLATES_STORAGE}`);
      console.log(`🔍 Sentry monitoring: ENABLED`);
      console.log("");
      console.log("Available endpoints:");
      console.log("  GET  /health - Health check");
      console.log("  GET  /api/v1/test/error - Test error endpoint");
      console.log("  GET  /api/v1/test/sentry - Test Sentry integration");
      console.log("");
      console.log("  🤖 AI Models API:");
      console.log("  GET  /api/v1/models - List available models");
      console.log("  POST /api/v1/models/inference - Run model inference");
      console.log("  POST /api/v1/models/test - Test model connection");
      console.log("  GET  /api/v1/models/top - Get top models");
      console.log("  POST /api/v1/models/rate - Rate model response");
      console.log("  GET  /api/v1/mcp/status - MCP connection status");
      console.log("");
      console.log("  🔗 MCP Sentry Integration:");
      console.log("  GET  /api/v1/mcp/sentry/stats - MCP Sentry statistics");
      console.log(
        "  GET  /api/v1/mcp/sentry/error/:errorId - Get error details"
      );
      console.log(
        "  GET  /api/v1/mcp/sentry/analysis-report - Generate analysis report"
      );
      console.log(
        "  POST /api/v1/mcp/sentry/analyze/:errorId - Manual error analysis"
      );
      console.log(
        "  POST /api/v1/mcp/sentry/apply-fix/:errorId - Apply MCP fix"
      );
      console.log("  POST /api/v1/mcp/sentry/toggle-autofix - Toggle auto-fix");
      console.log("  POST /api/v1/mcp/sentry/cleanup - Cleanup old errors");
      console.log("  POST /api/v1/mcp/sentry/webhook/ai-fix - AI fix webhook");
      console.log("");
      console.log("  📋 Canvas API:");
      console.log("  GET  /api/v1/canvas/templates - Get canvas templates");
      console.log("  GET  /api/v1/canvas/:id/state - Get canvas state");
      console.log("  PUT  /api/v1/canvas/:id/state - Update canvas state");
      console.log(
        "  POST /api/v1/canvas/:id/operations - Apply canvas operations"
      );
      console.log(
        "  POST /api/v1/canvas/:id/generate - Generate code from canvas"
      );
      console.log("  GET  /api/v1/projects - Get all projects");
      console.log("  POST /api/v1/projects - Create new project");
      console.log("  GET  /api/v1/projects/:id/canvas - Get project canvas");

      // Notify Sentry of successful startup
      Sentry.captureMessage("Canvas API Server started successfully", {
        level: "info",
        tags: {
          environment: process.env.NODE_ENV || "development",
          port: PORT,
          version: "1.0.0",
        },
        extra: {
          storage: {
            canvas: CANVAS_STORAGE,
            projects: PROJECTS_STORAGE,
            templates: TEMPLATES_STORAGE,
          },
        },
      });
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    Sentry.captureException(error);
    process.exit(1);
  }
};

startServer().catch(console.error);
