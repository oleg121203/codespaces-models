const { spawn } = require("child_process");
const path = require("path");

class MCPClient {
  constructor() {
    this.child = null;
    this.currentId = 1;
    this.pendingRequests = new Map();
    this.isInitialized = false;
    this.responseBuffer = "";
  }

  async initialize() {
    if (this.isInitialized) {
      return true;
    }

    try {
      console.log("🔌 Ініціалізація MCP клієнта...");

      // Запускаємо MCP сервер
      const mcpPath = path.join(__dirname, "..", "models-mcp-server");
      console.log(`🚀 Запуск MCP сервера: ${mcpPath}`);

      this.child = spawn(mcpPath, ["stdio", "--toolsets", "models,rating"], {
        stdio: ["pipe", "pipe", "pipe"],
        cwd: path.join(__dirname, ".."),
        env: { ...process.env }, // Передаємо всі змінні середовища
      });

      // Обробка виходу
      this.child.stdout.on("data", (data) => {
        this.handleResponse(data.toString());
      });

      this.child.stderr.on("data", (data) => {
        const stderr = data.toString().trim();
        if (!stderr.includes("Models MCP Server running")) {
          console.log("📟 MCP Server:", stderr);
        }
      });

      this.child.on("close", (code) => {
        console.log(`❌ MCP сервер закрився з кодом: ${code}`);
        this.isInitialized = false;
        this.child = null;
      });

      this.child.on("error", (error) => {
        console.error("❌ Помилка MCP сервера:", error);
        this.isInitialized = false;
      });

      // Ініціалізуємо протокол
      await this.sendRequest("initialize", {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        clientInfo: { name: "canvas-api", version: "1.0.0" },
      });

      console.log("✅ MCP клієнт ініціалізовано");
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error("❌ Помилка ініціалізації MCP:", error);
      return false;
    }
  }

  handleResponse(data) {
    this.responseBuffer += data;

    // Розбираємо JSON відповіді
    const lines = this.responseBuffer.split("\n");
    this.responseBuffer = lines.pop() || ""; // Зберігаємо неповний рядок

    for (const line of lines) {
      if (line.trim()) {
        try {
          const response = JSON.parse(line.trim());
          const pending = this.pendingRequests.get(response.id);

          if (pending) {
            this.pendingRequests.delete(response.id);
            if (response.error) {
              pending.reject(
                new Error(
                  response.error.message || JSON.stringify(response.error)
                )
              );
            } else {
              pending.resolve(response.result);
            }
          }
        } catch (error) {
          console.error("❌ Помилка парсингу JSON:", error, "Data:", line);
        }
      }
    }
  }

  async sendRequest(method, params) {
    if (!this.child) {
      throw new Error("MCP сервер не запущений");
    }

    return new Promise((resolve, reject) => {
      const id = this.currentId++;
      const request = JSON.stringify({
        jsonrpc: "2.0",
        id,
        method,
        params,
      });

      this.pendingRequests.set(id, { resolve, reject });

      // Таймаут для запиту
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error("Таймаут запиту MCP"));
        }
      }, 30000); // 30 секунд

      this.child.stdin.write(request + "\n");
    });
  }

  async listModels() {
    try {
      const result = await this.sendRequest("tools/call", {
        name: "list_models",
        arguments: {},
      });

      // Парсимо текстовий результат якщо потрібно
      if (
        result &&
        result.content &&
        result.content[0] &&
        result.content[0].text
      ) {
        try {
          return JSON.parse(result.content[0].text);
        } catch (e) {
          // Якщо не JSON, повертаємо як є
          return { models: result.content[0].text };
        }
      }

      return result;
    } catch (error) {
      console.error("❌ Помилка отримання моделей:", error);
      throw error;
    }
  }

  async modelInference(model, messages, parameters = {}) {
    try {
      const result = await this.sendRequest("tools/call", {
        name: "model_inference",
        arguments: {
          model,
          messages,
          parameters: {
            max_tokens: 1000,
            temperature: 0.7,
            ...parameters,
          },
        },
      });

      return result;
    } catch (error) {
      console.error("❌ Помилка inference:", error);
      throw error;
    }
  }

  async getTopModels(criteria = "rating", limit = 10) {
    try {
      const result = await this.sendRequest("tools/call", {
        name: "get_top_models",
        arguments: {
          criteria,
          limit,
        },
      });

      return result;
    } catch (error) {
      console.error("❌ Помилка отримання топ моделей:", error);
      throw error;
    }
  }

  async rateModelResponse(
    modelId,
    rating,
    responseContent,
    prompt,
    feedback = ""
  ) {
    try {
      const result = await this.sendRequest("tools/call", {
        name: "rate_model_response",
        arguments: {
          model_id: modelId,
          rating,
          response_content: responseContent,
          prompt,
          feedback,
        },
      });

      return result;
    } catch (error) {
      console.error("❌ Помилка рейтингу:", error);
      throw error;
    }
  }

  async close() {
    if (this.child) {
      this.child.kill();
      this.child = null;
      this.isInitialized = false;
      console.log("🔌 MCP клієнт закрито");
    }
  }
}

module.exports = MCPClient;
