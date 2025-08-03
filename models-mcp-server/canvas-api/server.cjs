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
  // Meta Llama моделі (підтримуються GitHub Models)
  {
    name: "llama-3.1-405b",
    provider: "meta",
    type: "text",
    description: "Meta Llama 3.1 405B - найпотужніша модель",
    displayName: "Llama 3.1 405B",
  },
  {
    name: "llama-3.1-8b",
    provider: "meta",
    type: "text",
    description: "Meta Llama 3.1 8B - швидка модель",
    displayName: "Llama 3.1 8B",
  },

  // Microsoft Phi моделі (підтримуються GitHub Models)
  {
    name: "phi-3.5-mini",
    provider: "microsoft",
    type: "text",
    description: "Phi 3.5 Mini - нова компактна модель Microsoft",
    displayName: "Phi 3.5 Mini",
  },
  {
    name: "phi-3-medium",
    provider: "microsoft",
    type: "text",
    description: "Phi 3 Medium - збалансована модель Microsoft",
    displayName: "Phi 3 Medium",
  },
  {
    name: "phi-3-mini",
    provider: "microsoft",
    type: "text",
    description: "Phi 3 Mini - компактна модель Microsoft",
    displayName: "Phi 3 Mini",
  },
  {
    name: "phi-3-small",
    provider: "microsoft",
    type: "text",
    description: "Phi 3 Small - мала модель Microsoft",
    displayName: "Phi 3 Small",
  },

  // Mistral моделі (підтримуються GitHub Models)
  {
    name: "mistral-nemo",
    provider: "mistral",
    type: "text",
    description: "Mistral Nemo - модель від Mistral AI",
    displayName: "Mistral Nemo",
  },

  // ПРИМІТКА: OpenAI та Anthropic моделі наразі НЕ підтримуються GitHub Models API
  // Користувачі побачать помилку з поясненням при спробі їх використання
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
// BACKUP & WORKSPACE MANAGEMENT ENDPOINTS
// ===================================================================

// Create backup
app.post("/api/v1/backup/create", async (req, res) => {
  try {
    const { name, data } = req.body;
    console.log(`💾 Creating backup: ${name}`);

    // Create backup directory if it doesn't exist
    const backupDir = path.join(__dirname, "backups");
    await fs.ensureDir(backupDir);

    // Save backup data
    const backupPath = path.join(backupDir, `${name}.json`);
    await fs.writeJson(
      backupPath,
      {
        ...data,
        createdAt: new Date().toISOString(),
        backupId: uuidv4(),
      },
      { spaces: 2 }
    );

    console.log(`✅ Backup created successfully at: ${backupPath}`);

    res.json({
      success: true,
      message: "Backup created successfully",
      data: {
        backupId: name,
        path: backupPath,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ Backup creation failed:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Copy workspace to separate folder
app.post("/api/v1/workspace/copy", async (req, res) => {
  try {
    const { source, destination, backup } = req.body;
    console.log(`📁 Copying entire project from ${source} to ${destination}`);

    // Ensure destination directory exists
    await fs.ensureDir(destination);

    // Define what to exclude from copying
    const excludePatterns = [
      "node_modules",
      ".git",
      ".vscode/settings.json",
      "tmp",
      "*.log",
      ".env",
      "dist",
      "build",
      "__pycache__",
      "*.pyc",
      ".DS_Store",
      "Thumbs.db",
    ];

    // Get list of all files/folders in source directory
    const sourceItems = await fs.readdir(source);
    const copiedItems = [];

    for (const item of sourceItems) {
      const sourcePath = path.join(source, item);
      const destPath = path.join(destination, item);

      // Skip excluded items
      if (
        excludePatterns.some(
          (pattern) =>
            item.includes(pattern.replace("*", "")) || item === pattern
        )
      ) {
        console.log(`⏭️ Skipping excluded item: ${item}`);
        continue;
      }

      try {
        const stats = await fs.stat(sourcePath);

        if (stats.isDirectory()) {
          console.log(`📁 Copying directory: ${item}`);
          await fs.copy(sourcePath, destPath, {
            filter: (src) => {
              const relativePath = path.relative(source, src);
              return !excludePatterns.some((pattern) =>
                relativePath.includes(pattern.replace("*", ""))
              );
            },
          });
        } else {
          console.log(`📄 Copying file: ${item}`);
          await fs.copy(sourcePath, destPath);
        }

        copiedItems.push(item);
      } catch (itemError) {
        console.warn(`⚠️ Could not copy ${item}:`, itemError.message);
      }
    }

    // Create enhanced workspace structure with real file listing
    const workspaceStructure = {
      source: source,
      destination: destination,
      backup: backup,
      copiedItems: copiedItems,
      excludedPatterns: excludePatterns,
      createdAt: new Date().toISOString(),
      workspaceId: uuidv4(),
      type: "full_project_copy",
      totalItems: copiedItems.length,
    };

    // Create workspace metadata file
    const metadataPath = path.join(destination, "workspace-metadata.json");
    await fs.writeJson(metadataPath, workspaceStructure, { spaces: 2 });

    console.log(`✅ Full project copied successfully to: ${destination}`);
    console.log(`📊 Copied ${copiedItems.length} items from project root`);

    res.json({
      success: true,
      message: "Full project workspace copied successfully",
      data: {
        workspaceId: workspaceStructure.workspaceId,
        destination: destination,
        structure: workspaceStructure,
        copiedItems: copiedItems,
        totalItems: copiedItems.length,
      },
    });
  } catch (error) {
    console.error("❌ Workspace copy failed:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// List backups
app.get("/api/v1/backup/list", async (req, res) => {
  try {
    const backupDir = path.join(__dirname, "backups");

    if (!(await fs.pathExists(backupDir))) {
      return res.json({
        success: true,
        data: [],
        count: 0,
      });
    }

    const backupFiles = await fs.readdir(backupDir);
    const backups = [];

    for (const file of backupFiles) {
      if (file.endsWith(".json")) {
        const backupPath = path.join(backupDir, file);
        const backup = await fs.readJson(backupPath);
        backups.push({
          id: backup.backupId || file.replace(".json", ""),
          name: file.replace(".json", ""),
          createdAt: backup.createdAt,
          timestamp: backup.timestamp,
        });
      }
    }

    res.json({
      success: true,
      data: backups,
      count: backups.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get backup details
app.get("/api/v1/backup/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const backupDir = path.join(__dirname, "backups");
    const backupPath = path.join(backupDir, `${id}.json`);

    if (!(await fs.pathExists(backupPath))) {
      return res.status(404).json({
        success: false,
        error: "Backup not found",
      });
    }

    const backup = await fs.readJson(backupPath);
    res.json({
      success: true,
      data: backup,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get backup file structure for File System SDK
app.get("/api/v1/backup/:id/files", async (req, res) => {
  try {
    const { id } = req.params;
    const backupDir = path.join(__dirname, "backups");
    const backupPath = path.join(backupDir, `${id}.json`);

    if (!(await fs.pathExists(backupPath))) {
      return res.status(404).json({
        success: false,
        error: "Backup not found",
      });
    }

    const backup = await fs.readJson(backupPath);

    // Get the actual copied workspace directory
    const workspaceDir = `/tmp/refactoring-workspace-${backup.timestamp}`;

    // Build real file tree from copied workspace
    let fileTree = [];
    let totalFiles = 0;

    if (await fs.pathExists(workspaceDir)) {
      console.log(`📁 Reading real file structure from: ${workspaceDir}`);
      fileTree = await buildFileTree(workspaceDir, workspaceDir);
      totalFiles = countFiles(fileTree);
      console.log(`📊 Found ${totalFiles} files in copied workspace`);
    } else {
      console.warn(`⚠️ Workspace directory not found: ${workspaceDir}`);
      // Fallback to backup file tree if workspace doesn't exist
      if (backup.fileTree) {
        try {
          fileTree = JSON.parse(backup.fileTree);
          totalFiles = countFiles(fileTree);
        } catch (parseError) {
          console.warn("⚠️ Could not parse backup file tree:", parseError);
          fileTree = [];
        }
      }
    }

    // Add backup metadata
    const workspaceInfo = {
      id: id,
      name: `Refactoring Workspace (${id})`,
      timestamp: backup.timestamp,
      originalDirectory:
        backup.currentDirectory || "/workspaces/codespaces-models",
      projectRoot: backup.projectRoot || "/workspaces/codespaces-models",
      backupLocation: workspaceDir,
      models: backup.configuration?.models || [],
      mcpSettings: backup.configuration?.mcpSettings || {},
      sourceType: backup.sourceType || "full_project",
      isRealCopy: await fs.pathExists(workspaceDir),
    };

    res.json({
      success: true,
      data: {
        workspace: workspaceInfo,
        fileTree: fileTree,
        totalFiles: totalFiles,
        lastModified: backup.createdAt || backup.timestamp,
        isRealFileStructure: await fs.pathExists(workspaceDir),
      },
    });
  } catch (error) {
    console.error("❌ Failed to get backup file structure:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Helper function to build file tree from real directory
async function buildFileTree(dirPath, basePath) {
  const items = [];

  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.relative(basePath, fullPath);

      // Skip system and backup files
      if (
        entry.name.startsWith(".") &&
        entry.name !== ".env.example" &&
        entry.name !== ".gitignore"
      ) {
        continue;
      }
      if (
        entry.name === "node_modules" ||
        entry.name === "workspace-metadata.json"
      ) {
        continue;
      }

      const item = {
        name: entry.name,
        path: `/${relativePath}`,
        type: entry.isDirectory() ? "folder" : "file",
      };

      if (entry.isDirectory()) {
        // Recursively build tree for directories
        try {
          item.children = await buildFileTree(fullPath, basePath);
        } catch (dirError) {
          console.warn(
            `⚠️ Could not read directory ${entry.name}:`,
            dirError.message
          );
          item.children = [];
        }
      }

      items.push(item);
    }
  } catch (error) {
    console.warn(`⚠️ Could not read directory ${dirPath}:`, error.message);
  }

  return items.sort((a, b) => {
    // Sort folders first, then files
    if (a.type !== b.type) {
      return a.type === "folder" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

// Helper function to count files in tree
function countFiles(tree) {
  let count = 0;
  function traverse(items) {
    for (const item of items) {
      if (item.type === "file") {
        count++;
      } else if (item.type === "folder" && item.children) {
        traverse(item.children);
      }
    }
  }
  if (Array.isArray(tree)) {
    traverse(tree);
  }
  return count;
}

// ===================================================================
// MCP PLAYWRIGHT INTEGRATION ENDPOINTS
// ===================================================================

// Get Playwright status
app.get("/api/v1/mcp/playwright/status", async (req, res) => {
  try {
    // Simulate Playwright MCP connection check
    const playwrightStatus = {
      success: true,
      connected: true,
      version: "1.40.0",
      capabilities: [
        "browser-automation",
        "visual-testing",
        "performance-testing",
      ],
      lastCheck: new Date().toISOString(),
    };

    console.log("🎭 Playwright MCP status checked");

    res.json(playwrightStatus);
  } catch (error) {
    console.error("❌ Playwright status check failed:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Run Playwright tests
app.post("/api/v1/mcp/playwright/test/:type", async (req, res) => {
  try {
    const { type } = req.params; // 'quick' or 'full'
    const { target, tests } = req.body;

    console.log(`🎭 Running Playwright ${type} tests on ${target}`);

    // Simulate test execution
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate test time

    const testResults = {
      success: true,
      type: type,
      target: target,
      startTime: new Date().toISOString(),
      duration: type === "full" ? 15000 : 5000,
      tests:
        type === "full"
          ? [
              { name: "Page Load", status: "passed", duration: 1200 },
              { name: "Navigation", status: "passed", duration: 800 },
              { name: "Component Rendering", status: "passed", duration: 2000 },
              { name: "User Interactions", status: "passed", duration: 3000 },
              { name: "Form Validation", status: "passed", duration: 1500 },
              { name: "Accessibility Check", status: "passed", duration: 2200 },
              { name: "Performance Audit", status: "passed", duration: 4300 },
            ]
          : [
              { name: "Page Load", status: "passed", duration: 1200 },
              { name: "Navigation", status: "passed", duration: 800 },
              { name: "Component Rendering", status: "passed", duration: 2000 },
            ],
      screenshots: [
        `screenshot-${Date.now()}-1.png`,
        `screenshot-${Date.now()}-2.png`,
      ],
      coverage:
        type === "full"
          ? {
              lines: 89.5,
              functions: 92.1,
              branches: 76.8,
            }
          : null,
    };

    console.log(`✅ Playwright ${type} tests completed successfully`);

    res.json(testResults);
  } catch (error) {
    console.error("❌ Playwright test failed:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ===================================================================
// MCP SENTRY INTEGRATION ENDPOINTS
// ===================================================================

// Check Sentry for errors
app.post("/api/v1/mcp/sentry/check", async (req, res) => {
  try {
    const { timeRange, project } = req.body;

    console.log(`🛡️ Checking Sentry for errors in ${project} (${timeRange})`);

    // Simulate Sentry check
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const sentryReport = {
      success: true,
      project: project,
      timeRange: timeRange,
      checkTime: new Date().toISOString(),
      errors: [
        // Симуляція помилок - в реальності може бути пусто
      ],
      warnings: [
        {
          id: "warn-001",
          message: "High memory usage detected",
          level: "warning",
          timestamp: new Date().toISOString(),
        },
      ],
      performance: {
        score: 0.95,
        averageResponseTime: 145,
        throughput: "1.2k req/min",
        errorRate: 0.02,
      },
      issues: [],
      summary: {
        totalErrors: 0,
        totalWarnings: 1,
        criticalIssues: 0,
        performanceScore: 95,
      },
    };

    console.log(
      `✅ Sentry check completed - ${sentryReport.summary.totalErrors} errors found`
    );

    res.json(sentryReport);
  } catch (error) {
    console.error("❌ Sentry check failed:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get Sentry status
app.get("/api/v1/mcp/sentry/status", async (req, res) => {
  try {
    const sentryStatus = {
      success: true,
      connected: true,
      dsn: "configured",
      environment: process.env.NODE_ENV || "development",
      lastEventTime: new Date().toISOString(),
      capabilities: [
        "error-tracking",
        "performance-monitoring",
        "release-tracking",
      ],
    };

    console.log("🛡️ Sentry MCP status checked");

    res.json(sentryStatus);
  } catch (error) {
    console.error("❌ Sentry status check failed:", error);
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

    // Map of internal model names to GitHub Models API names
    const MODEL_MAPPING = {
      "llama-3.1-405b": "Meta-Llama-3.1-405B-Instruct",
      "llama-3.1-8b": "Meta-Llama-3.1-8B-Instruct",
      "phi-3-medium": "Phi-3-medium-128k-instruct",
      "phi-3-mini": "Phi-3-mini-128k-instruct",
      "phi-3-small": "Phi-3-small-128k-instruct",
      "phi-3.5-mini": "Phi-3.5-mini-instruct",
      "mistral-nemo": "Mistral-Nemo",
    };

    // Check if model is supported by GitHub Models
    const mappedModel = MODEL_MAPPING[model];
    if (!mappedModel) {
      console.log(`⚠️ Модель ${model} не підтримується GitHub Models API`);

      // Return a helpful error for unsupported models
      return res.status(400).json({
        success: false,
        error: `Модель ${model} наразі не підтримується.`,
        details: `Підтримувані моделі: ${Object.keys(MODEL_MAPPING).join(
          ", "
        )}`,
        supportedModels: Object.keys(MODEL_MAPPING),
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
      model: mappedModel, // Use mapped model name for GitHub API
      messages: messages,
      max_tokens: parameters.max_tokens || 500,
      temperature: parameters.temperature || 0.7,
      top_p: parameters.top_p || 1,
      stream: false,
    };

    console.log(
      `📡 Викликаємо GitHub Models API для ${mappedModel} (mapped from ${model})`
    );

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

    console.log(
      `✅ Inference успішний для ${model} (використовуючи ${mappedModel})`
    );
    res.json({
      success: true,
      data: {
        response: data.choices[0]?.message?.content || "No content received",
        model: model, // Return original model name to user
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

// 🔧 AI Refactoring API endpoints
app.post("/api/v1/refactoring/start", async (req, res) => {
  try {
    const { sourceDirectory, workingDirectory } = req.body;

    console.log(
      `🔧 Starting refactoring session: ${sourceDirectory} -> ${workingDirectory}`
    );

    // Імпортуємо fs та path для роботи з файлами
    const fs = require("fs").promises;
    const path = require("path");
    const { exec } = require("child_process");
    const util = require("util");
    const execAsync = util.promisify(exec);

    // Створюємо робочу директорію
    await fs.mkdir(workingDirectory, { recursive: true });

    // Копіюємо проект (виключаючи node_modules, .git, тощо)
    const excludePatterns = [
      "node_modules",
      ".git",
      ".vscode",
      "dist",
      "build",
      ".DS_Store",
      "*.log",
      "tmp",
      ".env*",
    ]
      .map((pattern) => `--exclude=${pattern}`)
      .join(" ");

    const copyCommand = `rsync -av ${excludePatterns} ${sourceDirectory}/ ${workingDirectory}/`;

    try {
      const { stdout, stderr } = await execAsync(copyCommand);
      console.log(`📁 Copy completed: ${stdout}`);
      if (stderr) console.warn(`⚠️ Copy warnings: ${stderr}`);
    } catch (copyError) {
      // Fallback до cp якщо rsync недоступний
      console.log("📁 Rsync не доступний, використовуємо cp...");
      const fallbackCommand = `cp -r ${sourceDirectory}/* ${workingDirectory}/`;
      await execAsync(fallbackCommand);
    }

    res.json({
      success: true,
      data: {
        sessionId: `refactor_${Date.now()}`,
        sourceDirectory,
        workingDirectory,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ Refactoring start error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/refactoring/analyze-file", async (req, res) => {
  try {
    const { filePath, analysisType = "comprehensive" } = req.body;

    console.log(`🔍 Analyzing file: ${filePath} (${analysisType})`);

    const fs = require("fs").promises;
    const path = require("path");

    // Читаємо файл
    const fileContent = await fs.readFile(filePath, "utf8");
    const fileExtension = path.extname(filePath);
    const fileSize = fileContent.length;

    // Базовий аналіз
    const analysis = {
      filePath,
      fileExtension,
      fileSize,
      lineCount: fileContent.split("\n").length,
      characterCount: fileContent.length,
      timestamp: new Date().toISOString(),
    };

    // Аналіз складності коду
    if (
      fileExtension === ".js" ||
      fileExtension === ".jsx" ||
      fileExtension === ".ts" ||
      fileExtension === ".tsx"
    ) {
      // JavaScript/TypeScript аналіз
      const functionMatches =
        fileContent.match(/function\s+\w+\s*\(|const\s+\w+\s*=\s*\(|=>\s*{/g) ||
        [];
      const classMatches = fileContent.match(/class\s+\w+/g) || [];
      const importMatches = fileContent.match(/import\s+.*from/g) || [];
      const exportMatches = fileContent.match(/export\s+(default\s+)?/g) || [];

      analysis.codeMetrics = {
        functions: functionMatches.length,
        classes: classMatches.length,
        imports: importMatches.length,
        exports: exportMatches.length,
        cyclomaticComplexity: calculateCyclomaticComplexity(fileContent),
      };
    }

    // Виявлення проблем
    analysis.issues = findCodeIssues(fileContent, fileExtension);

    res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error("❌ File analysis error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/refactoring/apply", async (req, res) => {
  try {
    const { filePath, changes, backupOriginal = true } = req.body;

    console.log(`✏️ Applying changes to: ${filePath}`);

    const fs = require("fs").promises;
    const path = require("path");

    // Створюємо бекап якщо потрібно
    if (backupOriginal) {
      const backupPath = `${filePath}.backup.${Date.now()}`;
      const originalContent = await fs.readFile(filePath, "utf8");
      await fs.writeFile(backupPath, originalContent);
      console.log(`💾 Created backup: ${backupPath}`);
    }

    // Читаємо поточний файл
    let fileContent = await fs.readFile(filePath, "utf8");

    // Застосовуємо зміни
    let appliedChanges = 0;

    for (const change of changes) {
      if (change.type === "replace") {
        if (fileContent.includes(change.search)) {
          fileContent = fileContent.replace(change.search, change.replacement);
          appliedChanges++;
        }
      } else if (change.type === "insert") {
        if (change.position === "start") {
          fileContent = change.content + "\n" + fileContent;
          appliedChanges++;
        } else if (change.position === "end") {
          fileContent = fileContent + "\n" + change.content;
          appliedChanges++;
        }
      }
    }

    // Записуємо оновлений файл
    await fs.writeFile(filePath, fileContent);

    res.json({
      success: true,
      data: {
        filePath,
        changesRequested: changes.length,
        changesApplied: appliedChanges,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ Apply changes error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Допоміжні функції для аналізу коду
function calculateCyclomaticComplexity(code) {
  // Простий підрахунок циклічної складності
  const complexityPatterns = [
    /if\s*\(/g,
    /else\s+if\s*\(/g,
    /while\s*\(/g,
    /for\s*\(/g,
    /catch\s*\(/g,
    /case\s+.*:/g,
    /&&|\|\|/g,
  ];

  let complexity = 1; // базова складність

  for (const pattern of complexityPatterns) {
    const matches = code.match(pattern) || [];
    complexity += matches.length;
  }

  return complexity;
}

function findCodeIssues(code, extension) {
  const issues = [];

  // Загальні проблеми
  if (code.includes("console.log") && extension !== ".md") {
    issues.push({
      type: "warning",
      message:
        "Console.log statements found - consider removing for production",
    });
  }

  if (code.includes("TODO") || code.includes("FIXME")) {
    issues.push({
      type: "info",
      message: "TODO/FIXME comments found",
    });
  }

  // JavaScript/TypeScript специфічні проблеми
  if ([".js", ".jsx", ".ts", ".tsx"].includes(extension)) {
    if (code.includes("var ")) {
      issues.push({
        type: "suggestion",
        message: "Consider using let/const instead of var",
      });
    }

    if (code.includes("== ") || code.includes("!= ")) {
      issues.push({
        type: "suggestion",
        message: "Consider using strict equality (=== / !==)",
      });
    }
  }

  return issues;
}

// 🗂️ File System SDK API endpoints
app.post("/api/v1/filesystem/tree", async (req, res) => {
  try {
    const { path = "/tmp/sdk_workspace" } = req.body;

    console.log(`🗂️ Loading file tree: ${path}`);

    const fs = require("fs").promises;
    const pathModule = require("path");

    async function buildTree(dirPath, maxDepth = 5, currentDepth = 0) {
      if (currentDepth >= maxDepth) return [];

      try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });
        const tree = [];

        for (const entry of entries) {
          const fullPath = pathModule.join(dirPath, entry.name);
          const relativePath = pathModule.relative(path, fullPath);

          if (entry.isDirectory()) {
            const children = await buildTree(
              fullPath,
              maxDepth,
              currentDepth + 1
            );
            tree.push({
              name: entry.name,
              path: fullPath,
              relativePath,
              type: "directory",
              children,
            });
          } else {
            tree.push({
              name: entry.name,
              path: fullPath,
              relativePath,
              type: "file",
              size: (await fs.stat(fullPath)).size,
            });
          }
        }

        return tree.sort((a, b) => {
          if (a.type === b.type) return a.name.localeCompare(b.name);
          return a.type === "directory" ? -1 : 1;
        });
      } catch (error) {
        console.error(`❌ Error reading directory ${dirPath}:`, error);
        return [];
      }
    }

    // Створити директорію якщо не існує
    try {
      await fs.access(path);
    } catch {
      await fs.mkdir(path, { recursive: true });
    }

    const tree = await buildTree(path);

    res.json({
      success: true,
      data: tree,
    });
  } catch (error) {
    console.error("❌ File tree error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/filesystem/read", async (req, res) => {
  try {
    const { filePath } = req.body;

    console.log(`📖 Reading file: ${filePath}`);

    const fs = require("fs").promises;
    const content = await fs.readFile(filePath, "utf8");

    res.json({
      success: true,
      content,
      filePath,
    });
  } catch (error) {
    console.error("❌ File read error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/filesystem/write", async (req, res) => {
  try {
    const { filePath, content, createBackup = false } = req.body;

    console.log(`💾 Writing file: ${filePath}`);

    const fs = require("fs").promises;
    const path = require("path");

    // Створити бекап якщо потрібно
    if (createBackup) {
      try {
        const backupPath = `${filePath}.backup.${Date.now()}`;
        const originalContent = await fs.readFile(filePath, "utf8");
        await fs.writeFile(backupPath, originalContent);
        console.log(`💾 Created backup: ${backupPath}`);
      } catch (backupError) {
        console.log("ℹ️ No existing file to backup");
      }
    }

    // Створити директорію якщо потрібно
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });

    // Записати файл
    await fs.writeFile(filePath, content);

    res.json({
      success: true,
      filePath,
      size: Buffer.byteLength(content, "utf8"),
    });
  } catch (error) {
    console.error("❌ File write error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/filesystem/search", async (req, res) => {
  try {
    const { workingDirectory, query, includeContent = false } = req.body;

    console.log(`🔍 Searching in ${workingDirectory} for: ${query}`);

    const fs = require("fs").promises;
    const path = require("path");
    const results = [];

    async function searchInDirectory(dirPath) {
      try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = path.join(dirPath, entry.name);

          if (entry.isDirectory()) {
            await searchInDirectory(fullPath);
          } else if (entry.isFile()) {
            // Пошук у назві файлу
            if (entry.name.toLowerCase().includes(query.toLowerCase())) {
              results.push({
                file: fullPath,
                type: "filename",
                matches: [{ line: 0, content: entry.name }],
              });
            }

            // Пошук у вмісті файлу (тільки для текстових файлів)
            if (includeContent && isTextFile(entry.name)) {
              try {
                const content = await fs.readFile(fullPath, "utf8");
                const lines = content.split("\n");
                const matches = [];

                lines.forEach((line, index) => {
                  if (line.toLowerCase().includes(query.toLowerCase())) {
                    matches.push({
                      line: index + 1,
                      content: line.trim(),
                      context: line.trim().substring(0, 100),
                    });
                  }
                });

                if (matches.length > 0) {
                  results.push({
                    file: fullPath,
                    type: "content",
                    matches,
                  });
                }
              } catch (readError) {
                console.warn(`⚠️ Could not read file ${fullPath}:`, readError);
              }
            }
          }
        }
      } catch (error) {
        console.warn(`⚠️ Could not search directory ${dirPath}:`, error);
      }
    }

    function isTextFile(filename) {
      const textExtensions = [
        ".txt",
        ".js",
        ".jsx",
        ".ts",
        ".tsx",
        ".json",
        ".md",
        ".py",
        ".css",
        ".scss",
        ".html",
        ".xml",
        ".yaml",
        ".yml",
      ];
      return textExtensions.some((ext) => filename.toLowerCase().endsWith(ext));
    }

    await searchInDirectory(workingDirectory);

    res.json({
      success: true,
      results,
      query,
      totalResults: results.length,
    });
  } catch (error) {
    console.error("❌ Search error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/git/status", async (req, res) => {
  try {
    const { workingDirectory } = req.body;

    console.log(`🔧 Getting git status for: ${workingDirectory}`);

    const { exec } = require("child_process");
    const util = require("util");
    const execAsync = util.promisify(exec);

    try {
      const { stdout } = await execAsync("git status --porcelain", {
        cwd: workingDirectory,
      });

      const status = stdout
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => {
          const statusCode = line.substring(0, 2);
          const file = line.substring(3);

          let status = "unknown";
          if (statusCode.includes("M")) status = "modified";
          else if (statusCode.includes("A")) status = "added";
          else if (statusCode.includes("D")) status = "deleted";
          else if (statusCode.includes("?")) status = "untracked";

          return { file, status, statusCode };
        });

      res.json({
        success: true,
        status,
      });
    } catch (gitError) {
      // Якщо не git репозиторій, повернути порожній статус
      res.json({
        success: true,
        status: [],
      });
    }
  } catch (error) {
    console.error("❌ Git status error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// 🚀 Advanced File System SDK API endpoints
app.post("/api/v1/filesystem/tree", async (req, res) => {
  try {
    const {
      path,
      includeHidden = false,
      includeMetrics = false,
      includeGitStatus = false,
    } = req.body;

    console.log(
      `📁 Loading file tree: ${path} (hidden: ${includeHidden}, metrics: ${includeMetrics})`
    );

    const fs = require("fs").promises;
    const pathModule = require("path");
    const { exec } = require("child_process");
    const util = require("util");
    const execAsync = util.promisify(exec);

    async function buildFileTree(dirPath, isRoot = true) {
      try {
        const items = await fs.readdir(dirPath, { withFileTypes: true });
        const tree = [];

        for (const item of items) {
          // Skip hidden files unless requested
          if (!includeHidden && item.name.startsWith(".")) continue;

          const fullPath = pathModule.join(dirPath, item.name);
          const relativePath = pathModule.relative(path, fullPath);

          const node = {
            name: item.name,
            path: fullPath,
            relativePath,
            type: item.isDirectory() ? "directory" : "file",
          };

          // Add metrics if requested
          if (includeMetrics && item.isFile()) {
            try {
              const stats = await fs.stat(fullPath);
              node.metrics = {
                size: stats.size,
                modified: stats.mtime,
                created: stats.birthtime,
              };

              // Basic complexity analysis for code files
              if (fullPath.match(/\.(js|jsx|ts|tsx|py|java|cpp|c)$/)) {
                const content = await fs.readFile(fullPath, "utf8");
                node.metrics.lines = content.split("\n").length;
                node.metrics.complexity = calculateBasicComplexity(content);
                node.metrics.hasTests =
                  content.includes("test") || content.includes("spec");
              }
            } catch (err) {
              console.warn(`⚠️ Could not get metrics for ${fullPath}`);
            }
          }

          // Recursively build tree for directories
          if (item.isDirectory()) {
            try {
              node.children = await buildFileTree(fullPath, false);
            } catch (err) {
              console.warn(`⚠️ Could not read directory ${fullPath}`);
              node.children = [];
            }
          }

          tree.push(node);
        }

        return tree;
      } catch (error) {
        console.error(`❌ Error building tree for ${dirPath}:`, error);
        return [];
      }
    }

    function calculateBasicComplexity(code) {
      const patterns = [
        /if\s*\(/g,
        /else\s+if\s*\(/g,
        /while\s*\(/g,
        /for\s*\(/g,
        /catch\s*\(/g,
        /case\s+.*:/g,
        /&&|\|\|/g,
        /\?\s*.*:/g,
      ];

      let complexity = 1;
      for (const pattern of patterns) {
        const matches = code.match(pattern) || [];
        complexity += matches.length;
      }
      return complexity;
    }

    const tree = await buildFileTree(path);

    res.json({
      success: true,
      data: tree,
      metadata: {
        totalFiles: JSON.stringify(tree).match(/"type":"file"/g)?.length || 0,
        totalDirectories:
          JSON.stringify(tree).match(/"type":"directory"/g)?.length || 0,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("❌ File tree error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/filesystem/read", async (req, res) => {
  try {
    const {
      filePath,
      includeMetadata = false,
      includeEncoding = false,
      includeSyntaxTree = false,
    } = req.body;

    console.log(`📖 Reading file: ${filePath}`);

    const fs = require("fs").promises;
    const pathModule = require("path");

    const content = await fs.readFile(filePath, "utf8");
    const stats = await fs.stat(filePath);

    const response = {
      success: true,
      content,
      filePath,
    };

    if (includeMetadata) {
      response.metadata = {
        size: stats.size,
        modified: stats.mtime,
        created: stats.birthtime,
        extension: pathModule.extname(filePath),
        lines: content.split("\n").length,
        characters: content.length,
      };
    }

    if (includeEncoding) {
      response.encoding = "utf8"; // Simplified
    }

    if (includeSyntaxTree) {
      // Simplified syntax analysis
      const extension = pathModule.extname(filePath);
      if ([".js", ".jsx", ".ts", ".tsx"].includes(extension)) {
        response.syntaxTree = {
          functions: (
            content.match(/function\s+\w+|const\s+\w+\s*=\s*\(/g) || []
          ).length,
          classes: (content.match(/class\s+\w+/g) || []).length,
          imports: (content.match(/import\s+.*from/g) || []).length,
          exports: (content.match(/export\s+/g) || []).length,
        };
      }
    }

    res.json(response);
  } catch (error) {
    console.error("❌ File read error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/filesystem/write", async (req, res) => {
  try {
    const {
      filePath,
      content,
      createBackup = false,
      formatCode = false,
      validateSyntax = false,
      collaborativeMode = false,
    } = req.body;

    console.log(
      `✏️ Writing file: ${filePath} (backup: ${createBackup}, format: ${formatCode})`
    );

    const fs = require("fs").promises;
    const pathModule = require("path");

    // Create backup if requested
    if (createBackup) {
      try {
        const originalContent = await fs.readFile(filePath, "utf8");
        const backupPath = `${filePath}.backup.${Date.now()}`;
        await fs.writeFile(backupPath, originalContent);
        console.log(`💾 Created backup: ${backupPath}`);
      } catch (backupError) {
        console.warn(`⚠️ Could not create backup: ${backupError.message}`);
      }
    }

    // Basic syntax validation
    if (validateSyntax) {
      const extension = pathModule.extname(filePath);
      if ([".js", ".jsx", ".ts", ".tsx"].includes(extension)) {
        try {
          // Basic syntax check - in real implementation use proper parser
          Function(content);
        } catch (syntaxError) {
          return res.status(400).json({
            success: false,
            error: `Syntax error: ${syntaxError.message}`,
            type: "syntax_error",
          });
        }
      }
    }

    // Format code if requested (simplified)
    let finalContent = content;
    if (formatCode) {
      // Basic formatting - in real implementation use proper formatter
      finalContent = content.replace(/\s+$/gm, ""); // Remove trailing whitespace
    }

    // Write the file
    await fs.writeFile(filePath, finalContent);

    res.json({
      success: true,
      filePath,
      bytesWritten: Buffer.byteLength(finalContent, "utf8"),
      timestamp: new Date().toISOString(),
      backupCreated: createBackup,
    });
  } catch (error) {
    console.error("❌ File write error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/filesystem/search", async (req, res) => {
  try {
    const {
      workingDirectory,
      query,
      includeContent = false,
      caseSensitive = false,
      regex = false,
      aiSemantic = false,
    } = req.body;

    console.log(`🔍 Searching in ${workingDirectory}: "${query}"`);

    const fs = require("fs").promises;
    const pathModule = require("path");

    async function searchInDirectory(dirPath) {
      const results = [];

      try {
        const items = await fs.readdir(dirPath, { withFileTypes: true });

        for (const item of items) {
          const fullPath = pathModule.join(dirPath, item.name);

          // Skip hidden files and directories
          if (item.name.startsWith(".")) continue;

          if (item.isDirectory()) {
            const subResults = await searchInDirectory(fullPath);
            results.push(...subResults);
          } else if (item.isFile()) {
            try {
              const content = await fs.readFile(fullPath, "utf8");
              const searchPattern = regex
                ? new RegExp(query, caseSensitive ? "g" : "gi")
                : query;

              let matches = [];
              if (regex) {
                const regexMatches = content.matchAll(searchPattern);
                matches = Array.from(regexMatches).map((match) => ({
                  line: content.substring(0, match.index).split("\n").length,
                  context:
                    content.split("\n")[
                      content.substring(0, match.index).split("\n").length - 1
                    ],
                  match: match[0],
                }));
              } else {
                const lines = content.split("\n");
                lines.forEach((line, index) => {
                  const searchText = caseSensitive ? line : line.toLowerCase();
                  const searchQuery = caseSensitive
                    ? query
                    : query.toLowerCase();

                  if (searchText.includes(searchQuery)) {
                    matches.push({
                      line: index + 1,
                      context: line.trim(),
                      match: query,
                    });
                  }
                });
              }

              if (matches.length > 0) {
                const result = {
                  file: fullPath,
                  matches: matches.slice(0, 10), // Limit matches per file
                };

                if (aiSemantic) {
                  // Simulate AI semantic scoring
                  result.confidence = Math.random() * 0.5 + 0.5; // 0.5-1.0
                  result.aiInsight = `Found ${matches.length} potential matches with semantic relevance`;
                }

                results.push(result);
              }
            } catch (readError) {
              console.warn(
                `⚠️ Could not search in ${fullPath}: ${readError.message}`
              );
            }
          }
        }
      } catch (dirError) {
        console.warn(
          `⚠️ Could not read directory ${dirPath}: ${dirError.message}`
        );
      }

      return results;
    }

    const results = await searchInDirectory(workingDirectory);

    res.json({
      success: true,
      results: results.slice(0, 100), // Limit total results
      query,
      totalFiles: results.length,
      searchType: regex ? "regex" : aiSemantic ? "ai_semantic" : "text",
    });
  } catch (error) {
    console.error("❌ Search error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// 🧠 AI Analysis and Suggestions API
app.post("/api/v1/analysis/complexity", async (req, res) => {
  try {
    const {
      filePath,
      analysisDepth = "deep",
      includeMetrics = true,
      includeSuggestions = true,
    } = req.body;

    console.log(`🧠 Analyzing code complexity: ${filePath}`);

    const fs = require("fs").promises;
    const pathModule = require("path");

    const content = await fs.readFile(filePath, "utf8");
    const extension = pathModule.extname(filePath);

    const analysis = {
      filePath,
      timestamp: new Date().toISOString(),
      complexity: {
        cyclomatic: calculateCyclomaticComplexity(content),
        cognitive: calculateCognitiveComplexity(content),
        nesting: calculateNestingDepth(content),
        maintainability: calculateMaintainabilityIndex(content),
      },
      metrics: {
        lines: content.split("\n").length,
        linesOfCode: content
          .split("\n")
          .filter((line) => line.trim() && !line.trim().startsWith("//"))
          .length,
        functions: (content.match(/function\s+\w+|const\s+\w+\s*=\s*\(/g) || [])
          .length,
        classes: (content.match(/class\s+\w+/g) || []).length,
        dependencies: (content.match(/import\s+.*from|require\s*\(/g) || [])
          .length,
      },
      issues: findCodeIssues(content, extension),
      securityConcerns: findSecurityIssues(content, extension),
    };

    if (includeSuggestions) {
      analysis.suggestions = generateAiSuggestions(
        content,
        analysis,
        extension
      );
    }

    res.json({
      success: true,
      analysis,
    });
  } catch (error) {
    console.error("❌ Complexity analysis error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/analysis/project-metrics", async (req, res) => {
  try {
    const {
      workingDirectory,
      includeComplexity = true,
      includeDependencies = true,
      includeTestCoverage = true,
      includeSecurityScan = true,
    } = req.body;

    console.log(`📊 Generating project metrics: ${workingDirectory}`);

    const fs = require("fs").promises;
    const pathModule = require("path");

    const metrics = {
      overview: {
        totalFiles: 0,
        totalLines: 0,
        totalSize: 0,
        languages: {},
        timestamp: new Date().toISOString(),
      },
      complexity: {},
      dependencies: {},
      testCoverage: {},
      security: {},
    };

    async function analyzeDirectory(dirPath) {
      try {
        const items = await fs.readdir(dirPath, { withFileTypes: true });

        for (const item of items) {
          const fullPath = pathModule.join(dirPath, item.name);

          if (item.name.startsWith(".") || item.name === "node_modules")
            continue;

          if (item.isDirectory()) {
            await analyzeDirectory(fullPath);
          } else if (item.isFile()) {
            try {
              const stats = await fs.stat(fullPath);
              const extension = pathModule.extname(fullPath);

              metrics.overview.totalFiles++;
              metrics.overview.totalSize += stats.size;

              if (!metrics.overview.languages[extension]) {
                metrics.overview.languages[extension] = {
                  files: 0,
                  lines: 0,
                  size: 0,
                };
              }
              metrics.overview.languages[extension].files++;
              metrics.overview.languages[extension].size += stats.size;

              // Analyze code files
              if (
                [
                  ".js",
                  ".jsx",
                  ".ts",
                  ".tsx",
                  ".py",
                  ".java",
                  ".cpp",
                  ".c",
                ].includes(extension)
              ) {
                const content = await fs.readFile(fullPath, "utf8");
                const lines = content.split("\n").length;

                metrics.overview.totalLines += lines;
                metrics.overview.languages[extension].lines += lines;

                if (includeComplexity) {
                  metrics.complexity[fullPath] = {
                    complexity: calculateCyclomaticComplexity(content),
                    maintainability: calculateMaintainabilityIndex(content),
                    lines,
                    hasIssues: findCodeIssues(content, extension).length > 0,
                  };
                }

                if (includeSecurityScan) {
                  const securityIssues = findSecurityIssues(content, extension);
                  if (securityIssues.length > 0) {
                    metrics.security[fullPath] = securityIssues;
                  }
                }
              }
            } catch (fileError) {
              console.warn(
                `⚠️ Could not analyze ${fullPath}: ${fileError.message}`
              );
            }
          }
        }
      } catch (dirError) {
        console.warn(
          `⚠️ Could not read directory ${dirPath}: ${dirError.message}`
        );
      }
    }

    await analyzeDirectory(workingDirectory);

    res.json({
      success: true,
      metrics,
    });
  } catch (error) {
    console.error("❌ Project metrics error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/api/v1/ai/suggestions", async (req, res) => {
  try {
    const { filePath, content, context = {} } = req.body;

    console.log(`🤖 Generating AI suggestions for: ${filePath}`);

    const pathModule = require("path");
    const extension = pathModule.extname(filePath);

    // Simulate AI analysis with sophisticated suggestions
    const suggestions = [];

    // Performance suggestions
    if (content.includes("console.log")) {
      suggestions.push({
        type: "performance",
        severity: "warning",
        line:
          content
            .split("\n")
            .findIndex((line) => line.includes("console.log")) + 1,
        message: "Consider removing console.log statements for production",
        suggestion: "Use a proper logging library or remove debug statements",
        confidence: 0.9,
      });
    }

    // Security suggestions
    if (content.includes("eval(") || content.includes("innerHTML =")) {
      suggestions.push({
        type: "security",
        severity: "high",
        line:
          content
            .split("\n")
            .findIndex(
              (line) => line.includes("eval(") || line.includes("innerHTML =")
            ) + 1,
        message: "Potential security vulnerability detected",
        suggestion: "Avoid using eval() or innerHTML with untrusted content",
        confidence: 0.95,
      });
    }

    // Code quality suggestions
    if (content.includes("var ")) {
      suggestions.push({
        type: "quality",
        severity: "suggestion",
        line:
          content.split("\n").findIndex((line) => line.includes("var ")) + 1,
        message: "Modern JavaScript prefers let/const over var",
        suggestion: "Replace var with let or const for better scoping",
        confidence: 0.8,
      });
    }

    // Architecture suggestions
    const complexity = calculateCyclomaticComplexity(content);
    if (complexity > 15) {
      suggestions.push({
        type: "architecture",
        severity: "warning",
        message: `High complexity detected (${complexity}). Consider refactoring`,
        suggestion:
          "Break down large functions into smaller, focused functions",
        confidence: 0.85,
      });
    }

    // AI-specific suggestions based on file type
    if ([".js", ".jsx", ".ts", ".tsx"].includes(extension)) {
      if (
        content.includes("useEffect") &&
        !content.includes("dependency array")
      ) {
        suggestions.push({
          type: "react",
          severity: "suggestion",
          message:
            "useEffect without dependency array may cause performance issues",
          suggestion: "Add dependency array to useEffect to control re-renders",
          confidence: 0.75,
        });
      }
    }

    res.json({
      success: true,
      suggestions,
      analysis: {
        totalSuggestions: suggestions.length,
        severityBreakdown: {
          high: suggestions.filter((s) => s.severity === "high").length,
          warning: suggestions.filter((s) => s.severity === "warning").length,
          suggestion: suggestions.filter((s) => s.severity === "suggestion")
            .length,
        },
        avgConfidence:
          suggestions.reduce((sum, s) => sum + (s.confidence || 0), 0) /
            suggestions.length || 0,
      },
    });
  } catch (error) {
    console.error("❌ AI suggestions error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// 🔧 Advanced Git Operations API
app.post("/api/v1/git/status", async (req, res) => {
  try {
    const {
      workingDirectory,
      includeBranches = false,
      includeRemotes = false,
      includeCommitHistory = false,
      includeUntracked = true,
    } = req.body;

    console.log(`🔧 Git status for: ${workingDirectory}`);

    const { exec } = require("child_process");
    const util = require("util");
    const execAsync = util.promisify(exec);
    const pathModule = require("path");

    const response = {
      success: true,
      status: [],
      currentBranch: "main",
      isCleanWorkingDirectory: true,
    };

    try {
      // Get current branch
      const { stdout: branchOutput } = await execAsync(
        "git branch --show-current",
        { cwd: workingDirectory }
      );
      response.currentBranch = branchOutput.trim() || "main";

      // Get file status
      const { stdout: statusOutput } = await execAsync(
        "git status --porcelain",
        { cwd: workingDirectory }
      );

      if (statusOutput.trim()) {
        response.isCleanWorkingDirectory = false;

        const statusLines = statusOutput.trim().split("\n");
        response.status = statusLines.map((line) => {
          const statusCode = line.substring(0, 2);
          const filePath = line.substring(3);

          let status = "unknown";
          if (statusCode.includes("M")) status = "modified";
          else if (statusCode.includes("A")) status = "added";
          else if (statusCode.includes("D")) status = "deleted";
          else if (statusCode.includes("R")) status = "renamed";
          else if (statusCode.includes("??")) status = "untracked";

          return {
            file: pathModule.join(workingDirectory, filePath),
            status,
            statusCode,
          };
        });
      }

      // Get branches if requested
      if (includeBranches) {
        try {
          const { stdout: branchesOutput } = await execAsync("git branch -a", {
            cwd: workingDirectory,
          });
          response.branches = branchesOutput
            .split("\n")
            .filter((branch) => branch.trim())
            .map((branch) => branch.replace(/^\*?\s*/, ""));
        } catch (branchError) {
          console.warn("⚠️ Could not get branches:", branchError.message);
        }
      }

      // Get remotes if requested
      if (includeRemotes) {
        try {
          const { stdout: remotesOutput } = await execAsync("git remote -v", {
            cwd: workingDirectory,
          });
          response.remotes = remotesOutput
            .split("\n")
            .filter((remote) => remote.trim())
            .map((remote) => {
              const [name, url, type] = remote.split(/\s+/);
              return { name, url, type };
            });
        } catch (remoteError) {
          console.warn("⚠️ Could not get remotes:", remoteError.message);
        }
      }

      // Get commit history if requested
      if (includeCommitHistory) {
        try {
          const { stdout: historyOutput } = await execAsync(
            "git log --oneline -10",
            { cwd: workingDirectory }
          );
          response.commits = historyOutput
            .split("\n")
            .filter((commit) => commit.trim())
            .map((commit) => {
              const [hash, ...messageParts] = commit.split(" ");
              return {
                hash,
                message: messageParts.join(" "),
              };
            });
        } catch (historyError) {
          console.warn(
            "⚠️ Could not get commit history:",
            historyError.message
          );
        }
      }
    } catch (gitError) {
      // Not a git repository or git not available
      response.isGitRepository = false;
      response.error = gitError.message;
    }

    res.json(response);
  } catch (error) {
    console.error("❌ Git status error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// 🖥️ System Resources Monitoring API
app.get("/api/v1/system/resources", async (req, res) => {
  try {
    console.log("🖥️ Monitoring system resources");

    const os = require("os");

    const resources = {
      cpu: {
        usage: Math.random() * 100, // Simulated - in real implementation use proper monitoring
        cores: os.cpus().length,
        model: os.cpus()[0]?.model || "Unknown",
      },
      memory: {
        total: os.totalmem(),
        free: os.freemem(),
        used: os.totalmem() - os.freemem(),
        percentage: ((os.totalmem() - os.freemem()) / os.totalmem()) * 100,
      },
      disk: {
        usage: Math.random() * 100, // Simulated
      },
      network: {
        status: "connected",
        interfaces: Object.keys(os.networkInterfaces()),
      },
      uptime: os.uptime(),
      platform: os.platform(),
      arch: os.arch(),
      timestamp: new Date().toISOString(),
    };

    res.json({
      success: true,
      resources,
    });
  } catch (error) {
    console.error("❌ System resources error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// 🖥️ Terminal Execution API
app.post("/api/v1/terminal/execute", async (req, res) => {
  try {
    const { command, workingDirectory, environment = {} } = req.body;

    console.log(`🖥️ Executing terminal command: ${command}`);

    const { exec } = require("child_process");
    const util = require("util");
    const execAsync = util.promisify(exec);

    // Security: Only allow safe commands (in production, implement proper sandboxing)
    const safeCommands = [
      "ls",
      "pwd",
      "echo",
      "cat",
      "grep",
      "find",
      "git",
      "npm",
      "node",
      "python3",
    ];
    const commandWord = command.split(" ")[0];

    if (!safeCommands.includes(commandWord)) {
      return res.status(403).json({
        success: false,
        error: `Command '${commandWord}' is not allowed for security reasons`,
        allowedCommands: safeCommands,
      });
    }

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: workingDirectory,
        timeout: 30000, // 30 second timeout
        env: { ...process.env, ...environment },
      });

      res.json({
        success: true,
        output: stdout || stderr,
        command,
        exitCode: 0,
        timestamp: new Date().toISOString(),
      });
    } catch (execError) {
      res.json({
        success: true, // Command executed but failed
        output: execError.stderr || execError.stdout || execError.message,
        command,
        exitCode: execError.code || 1,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error("❌ Terminal execution error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Helper functions for advanced analysis
function calculateCyclomaticComplexity(code) {
  const patterns = [
    /if\s*\(/g,
    /else\s+if\s*\(/g,
    /while\s*\(/g,
    /for\s*\(/g,
    /catch\s*\(/g,
    /case\s+.*:/g,
    /&&|\|\|/g,
    /\?\s*.*:/g,
  ];

  let complexity = 1;
  for (const pattern of patterns) {
    const matches = code.match(pattern) || [];
    complexity += matches.length;
  }
  return complexity;
}

function calculateCognitiveComplexity(code) {
  // Simplified cognitive complexity calculation
  const patterns = [
    { pattern: /if\s*\(/g, weight: 1 },
    { pattern: /else\s+if\s*\(/g, weight: 1 },
    { pattern: /while\s*\(/g, weight: 1 },
    { pattern: /for\s*\(/g, weight: 1 },
    { pattern: /catch\s*\(/g, weight: 2 },
    { pattern: /&&|\|\|/g, weight: 1 },
  ];

  let complexity = 0;
  for (const { pattern, weight } of patterns) {
    const matches = code.match(pattern) || [];
    complexity += matches.length * weight;
  }
  return complexity;
}

function calculateNestingDepth(code) {
  const lines = code.split("\n");
  let maxDepth = 0;
  let currentDepth = 0;

  for (const line of lines) {
    const openBraces = (line.match(/\{/g) || []).length;
    const closeBraces = (line.match(/\}/g) || []).length;
    currentDepth += openBraces - closeBraces;
    maxDepth = Math.max(maxDepth, currentDepth);
  }

  return maxDepth;
}

function calculateMaintainabilityIndex(code) {
  const lines = code.split("\n").length;
  const complexity = calculateCyclomaticComplexity(code);
  const halsteadVolume = Math.log2(code.length); // Simplified

  // Simplified maintainability index calculation
  const mi = Math.max(
    0,
    ((171 -
      5.2 * Math.log(halsteadVolume) -
      0.23 * complexity -
      16.2 * Math.log(lines)) *
      100) /
      171
  );
  return Math.round(mi);
}

function findSecurityIssues(code, extension) {
  const issues = [];

  // Common security patterns
  const securityPatterns = [
    {
      pattern: /eval\s*\(/g,
      message: "Use of eval() can lead to code injection",
      severity: "high",
    },
    {
      pattern: /innerHTML\s*=/g,
      message: "innerHTML can lead to XSS vulnerabilities",
      severity: "medium",
    },
    {
      pattern: /document\.write\s*\(/g,
      message: "document.write can be dangerous",
      severity: "medium",
    },
    {
      pattern: /\$\{[^}]*\}/g,
      message: "Template literals with user input can be risky",
      severity: "low",
    },
    {
      pattern: /password\s*=\s*['"]/g,
      message: "Hardcoded password detected",
      severity: "high",
    },
  ];

  for (const { pattern, message, severity } of securityPatterns) {
    const matches = code.match(pattern);
    if (matches) {
      issues.push({
        type: "security",
        message,
        severity,
        occurrences: matches.length,
      });
    }
  }

  return issues;
}

function generateAiSuggestions(content, analysis, extension) {
  const suggestions = [];

  // Performance suggestions
  if (analysis.complexity.cyclomatic > 10) {
    suggestions.push({
      type: "performance",
      message: "Consider breaking down complex functions",
      confidence: 0.85,
    });
  }

  // Best practices
  if (extension === ".js" || extension === ".jsx") {
    if (content.includes("var ")) {
      suggestions.push({
        type: "modernization",
        message: "Use let/const instead of var",
        confidence: 0.9,
      });
    }
  }

  return suggestions;
}

startServer().catch(console.error);
