const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true
}));

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Storage paths
const CANVAS_STORAGE = path.join(__dirname, '../data/canvas');
const PROJECTS_STORAGE = path.join(__dirname, '../data/projects');
const TEMPLATES_STORAGE = path.join(__dirname, '../data/templates');

// Ensure directories exist
fs.ensureDirSync(CANVAS_STORAGE);
fs.ensureDirSync(PROJECTS_STORAGE);
fs.ensureDirSync(TEMPLATES_STORAGE);

// Initialize default templates
const initTemplates = async () => {
  const defaultTemplates = [
    {
      id: 'react-component',
      name: 'React Component',
      description: 'A modern React functional component with TypeScript',
      category: 'frontend',
      language: 'typescript',
      framework: 'react',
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

export default {{ComponentName}};`
    },
    {
      id: 'express-api',
      name: 'Express API Endpoint',
      description: 'RESTful API endpoint with Express.js',
      category: 'backend',
      language: 'javascript',
      framework: 'express',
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

module.exports = router;`
    },
    {
      id: 'python-fastapi',
      name: 'FastAPI Endpoint',
      description: 'Modern Python API with FastAPI',
      category: 'backend',
      language: 'python',
      framework: 'fastapi',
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
        raise HTTPException(status_code=500, detail=str(e))`
    }
  ];

  for (const template of defaultTemplates) {
    const templatePath = path.join(TEMPLATES_STORAGE, `${template.id}.json`);
    if (!await fs.pathExists(templatePath)) {
      await fs.writeJson(templatePath, template, { spaces: 2 });
    }
  }
};

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    service: 'Canvas API Server'
  });
});

// Canvas API endpoints
app.get('/api/v1/canvas/templates', async (req, res) => {
  try {
    const templateFiles = await fs.readdir(TEMPLATES_STORAGE);
    const templates = [];

    for (const file of templateFiles) {
      if (file.endsWith('.json')) {
        const templatePath = path.join(TEMPLATES_STORAGE, file);
        const template = await fs.readJson(templatePath);
        templates.push(template);
      }
    }

    res.json({
      success: true,
      data: templates,
      count: templates.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get canvas state
app.get('/api/v1/canvas/:id/state', async (req, res) => {
  try {
    const { id } = req.params;
    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);

    if (!await fs.pathExists(canvasPath)) {
      return res.status(404).json({
        success: false,
        error: 'Canvas not found'
      });
    }

    const canvas = await fs.readJson(canvasPath);
    res.json({
      success: true,
      data: canvas
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get available node types for canvas type
app.get('/api/v1/canvas/node-types/:canvasType', async (req, res) => {
  try {
    const { canvasType } = req.params;

    const nodeTypes = {
      agent_builder: {
        categories: [
          {
            name: 'Agent Core',
            nodes: ['input', 'output', 'model', 'prompt']
          },
          {
            name: 'AI Models',
            nodes: ['openai_model', 'anthropic_model', 'huggingface_model', 'github_model', 'custom_model']
          },
          {
            name: 'Agent Logic',
            nodes: ['function', 'condition', 'loop', 'memory']
          },
          {
            name: 'Tools',
            nodes: ['tool']
          },
          {
            name: 'Analytics Tools',
            nodes: ['data_source', 'data_processor', 'visualizer', 'aggregator', 'filter', 'insight_generator', 'report_builder']
          }
        ]
      },
      workflow_builder: {
        categories: [
          {
            name: 'Flow',
            nodes: ['start', 'end', 'parallel', 'merge']
          },
          {
            name: 'Execution',
            nodes: ['agent', 'action']
          },
          {
            name: 'Integration',
            nodes: ['api_call']
          },
          {
            name: 'Data',
            nodes: ['data_transform']
          },
          {
            name: 'Logic',
            nodes: ['decision']
          },
          {
            name: 'Events',
            nodes: ['trigger']
          },
          {
            name: 'Advanced',
            nodes: ['scheduler', 'webhook']
          },
          {
            name: 'Communication',
            nodes: ['email_send', 'notification']
          },
          {
            name: 'Storage',
            nodes: ['file_storage', 'database_query']
          },
          {
            name: 'Infrastructure',
            nodes: ['queue', 'cache']
          }
        ]
      }
    };

    const result = nodeTypes[canvasType];
    if (!result) {
      return res.status(400).json({
        success: false,
        error: 'Invalid canvas type'
      });
    }

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Update canvas state
app.put('/api/v1/canvas/:id/state', async (req, res) => {
  try {
    const { id } = req.params;
    const canvasData = req.body;

    const canvas = {
      id,
      ...canvasData,
      updatedAt: new Date().toISOString(),
      version: (canvasData.version || 0) + 1
    };

    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);
    await fs.writeJson(canvasPath, canvas, { spaces: 2 });

    res.json({
      success: true,
      data: canvas
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Apply canvas operations
app.post('/api/v1/canvas/:id/operations', async (req, res) => {
  try {
    const { id } = req.params;
    const operations = req.body.operations || [];

    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);
    let canvas = {};

    if (await fs.pathExists(canvasPath)) {
      canvas = await fs.readJson(canvasPath);
    } else {
      canvas = {
        id,
        elements: [],
        connections: [],
        metadata: {},
        createdAt: new Date().toISOString()
      };
    }

    // Apply operations
    for (const operation of operations) {
      switch (operation.type) {
        case 'add_element':
          canvas.elements.push({
            id: operation.elementId || uuidv4(),
            ...operation.data,
            createdAt: new Date().toISOString()
          });
          break;
        case 'update_element':
          const elementIndex = canvas.elements.findIndex(el => el.id === operation.elementId);
          if (elementIndex !== -1) {
            canvas.elements[elementIndex] = {
              ...canvas.elements[elementIndex],
              ...operation.data,
              updatedAt: new Date().toISOString()
            };
          }
          break;
        case 'remove_element':
          canvas.elements = canvas.elements.filter(el => el.id !== operation.elementId);
          break;
        case 'add_connection':
          canvas.connections.push({
            id: operation.connectionId || uuidv4(),
            ...operation.data,
            createdAt: new Date().toISOString()
          });
          break;
        case 'remove_connection':
          canvas.connections = canvas.connections.filter(conn => conn.id !== operation.connectionId);
          break;
      }
    }

    canvas.updatedAt = new Date().toISOString();
    canvas.version = (canvas.version || 0) + 1;

    await fs.writeJson(canvasPath, canvas, { spaces: 2 });

    res.json({
      success: true,
      data: canvas,
      operationsApplied: operations.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generate code from canvas
app.post('/api/v1/canvas/:id/generate', async (req, res) => {
  try {
    const { id } = req.params;
    const { target = 'javascript', framework = 'react' } = req.body;

    const canvasPath = path.join(CANVAS_STORAGE, `${id}.json`);
    if (!await fs.pathExists(canvasPath)) {
      return res.status(404).json({
        success: false,
        error: 'Canvas not found'
      });
    }

    const canvas = await fs.readJson(canvasPath);

    // Simple code generation based on canvas elements
    let generatedCode = '';

    if (target === 'javascript' && framework === 'react') {
      generatedCode = generateReactCode(canvas);
    } else if (target === 'python' && framework === 'fastapi') {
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
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Projects API
app.get('/api/v1/projects', async (req, res) => {
  try {
    const projectFiles = await fs.readdir(PROJECTS_STORAGE);
    const projects = [];

    for (const file of projectFiles) {
      if (file.endsWith('.json')) {
        const projectPath = path.join(PROJECTS_STORAGE, file);
        const project = await fs.readJson(projectPath);
        projects.push(project);
      }
    }

    res.json({
      success: true,
      data: projects,
      count: projects.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/v1/projects', async (req, res) => {
  try {
    const projectData = req.body;
    const projectId = projectData.id || uuidv4();

    const project = {
      id: projectId,
      ...projectData,
      canvasId: projectData.canvasId || uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const projectPath = path.join(PROJECTS_STORAGE, `${projectId}.json`);
    await fs.writeJson(projectPath, project, { spaces: 2 });

    // Create associated canvas
    const canvasPath = path.join(CANVAS_STORAGE, `${project.canvasId}.json`);
    if (!await fs.pathExists(canvasPath)) {
      const canvas = {
        id: project.canvasId,
        projectId: projectId,
        elements: [],
        connections: [],
        metadata: {
          title: project.name || 'Untitled Canvas',
          description: project.description || ''
        },
        createdAt: new Date().toISOString()
      };
      await fs.writeJson(canvasPath, canvas, { spaces: 2 });
    }

    res.status(201).json({
      success: true,
      data: project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/v1/projects/:id/canvas', async (req, res) => {
  try {
    const { id } = req.params;
    const projectPath = path.join(PROJECTS_STORAGE, `${id}.json`);

    if (!await fs.pathExists(projectPath)) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    const project = await fs.readJson(projectPath);
    const canvasPath = path.join(CANVAS_STORAGE, `${project.canvasId}.json`);

    if (!await fs.pathExists(canvasPath)) {
      return res.status(404).json({
        success: false,
        error: 'Canvas not found'
      });
    }

    const canvas = await fs.readJson(canvasPath);
    res.json({
      success: true,
      data: canvas
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Code generation helpers
function generateReactCode(canvas) {
  const elements = canvas.elements || [];
  const componentName = canvas.metadata?.title?.replace(/\s+/g, '') || 'GeneratedComponent';

  let imports = "import React from 'react';\n\n";
  let componentBody = '';

  elements.forEach(element => {
    if (element.type === 'component') {
      componentBody += `      <div className="${element.className || 'element'}">\n`;
      componentBody += `        <h3>${element.title || 'Element'}</h3>\n`;
      if (element.content) {
        componentBody += `        <p>${element.content}</p>\n`;
      }
      componentBody += `      </div>\n`;
    }
  });

  return `${imports}const ${componentName} = () => {
  return (
    <div className="${componentName.toLowerCase()}">
      <h1>${canvas.metadata?.title || 'Generated Component'}</h1>
${componentBody}    </div>
  );
};

export default ${componentName};`;
}

function generateFastAPICode(canvas) {
  const elements = canvas.elements || [];
  const apiName = canvas.metadata?.title?.toLowerCase().replace(/\s+/g, '_') || 'generated_api';

  let code = `from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any

router = APIRouter()

`;

  elements.forEach(element => {
    if (element.type === 'endpoint') {
      const method = element.method || 'GET';
      const path = element.path || '/example';

      code += `@router.${method.toLowerCase()}("${path}")
async def ${element.name || 'example_endpoint'}():
    """${element.description || 'Generated endpoint'}"""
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

  if (target === 'python') {
    return `# Generated Python code from canvas
# Canvas: ${canvas.metadata?.title || 'Untitled'}

def main():
    """Main function"""
    ${elements.map(el => `# ${el.type}: ${el.title || 'Untitled'}`).join('\n    ')}
    pass

if __name__ == "__main__":
    main()`;
  }

  return `// Generated ${target} code from canvas
// Canvas: ${canvas.metadata?.title || 'Untitled'}

function main() {
    ${elements.map(el => `// ${el.type}: ${el.title || 'Untitled'}`).join('\n    ')}
}

main();`;
}

// Start server
const startServer = async () => {
  await initTemplates();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🎨 Canvas API Server running on http://0.0.0.0:${PORT}`);
    console.log(`📁 Canvas storage: ${CANVAS_STORAGE}`);
    console.log(`📋 Projects storage: ${PROJECTS_STORAGE}`);
    console.log(`🔧 Templates storage: ${TEMPLATES_STORAGE}`);
    console.log('');
    console.log('Available endpoints:');
    console.log('  GET  /health - Health check');
    console.log('  GET  /api/v1/canvas/templates - Get canvas templates');
    console.log('  GET  /api/v1/canvas/:id/state - Get canvas state');
    console.log('  PUT  /api/v1/canvas/:id/state - Update canvas state');
    console.log('  POST /api/v1/canvas/:id/operations - Apply canvas operations');
    console.log('  POST /api/v1/canvas/:id/generate - Generate code from canvas');
    console.log('  GET  /api/v1/projects - Get all projects');
    console.log('  POST /api/v1/projects - Create new project');
    console.log('  GET  /api/v1/projects/:id/canvas - Get project canvas');
  });
};

startServer().catch(console.error);
