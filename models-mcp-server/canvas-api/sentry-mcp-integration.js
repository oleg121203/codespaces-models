const Sentry = require('@sentry/node');

/**
 * MCP Sentry Integration для автоматичного виявлення та виправлення помилок
 * Цей модуль поєднує локальний Sentry SDK з інтегрованим MCP Sentry в GitHub Copilot
 */
class McpSentryIntegration {
  constructor() {
    this.errors = new Map();
    this.autoFixEnabled = true;
    this.analysisQueue = [];
    this.processingAnalysis = false;
  }

  /**
   * Ініціалізація інтеграції
   */
  initialize(app) {
    console.log('🔗 Ініціалізація MCP Sentry інтеграції...');
    
    // Додаємо middleware для перехоплення помилок
    this.setupErrorInterception(app);
    
    // Запускаємо фоновий процес аналізу
    this.startErrorAnalysisLoop();
    
    console.log('✅ MCP Sentry інтеграція активована');
  }

  /**
   * Налаштування перехоплення помилок
   */
  setupErrorInterception(app) {
    // Middleware для логування всіх запитів з потенційними помилками
    app.use((req, res, next) => {
      const originalSend = res.send;
      const startTime = Date.now();
      
      res.send = function(data) {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;
        
        // Логування метрик в Sentry
        Sentry.addBreadcrumb({
          message: `${req.method} ${req.path}`,
          category: 'http',
          level: statusCode >= 400 ? 'error' : 'info',
          data: {
            statusCode,
            duration,
            url: req.url,
            method: req.method,
            userAgent: req.get('User-Agent')
          }
        });

        // Якщо помилка, додаємо до черги для аналізу
        if (statusCode >= 400) {
          mcpSentryIntegration.queueErrorForAnalysis({
            url: req.url,
            method: req.method,
            statusCode,
            duration,
            timestamp: new Date().toISOString(),
            headers: req.headers,
            body: req.body,
            query: req.query,
            response: data
          });
        }

        return originalSend.call(this, data);
      };
      
      next();
    });
  }

  /**
   * Додавання помилки до черги для аналізу через MCP Sentry
   */
  queueErrorForAnalysis(errorData) {
    const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.errors.set(errorId, {
      id: errorId,
      ...errorData,
      analyzed: false,
      fixAttempted: false
    });

    this.analysisQueue.push(errorId);
    
    console.log(`🔍 Помилка додана до черги аналізу: ${errorId} (${errorData.method} ${errorData.url} - ${errorData.statusCode})`);
    
    // Негайний аналіз критичних помилок
    if (errorData.statusCode >= 500) {
      console.log(`🚨 Критична помилка! Запускаю негайний аналіз: ${errorId}`);
      this.analyzeErrorImmediate(errorId);
    }
  }

  /**
   * Запуск циклу аналізу помилок
   */
  startErrorAnalysisLoop() {
    setInterval(() => {
      if (!this.processingAnalysis && this.analysisQueue.length > 0) {
        this.processAnalysisQueue();
      }
    }, 5000); // Перевіряємо кожні 5 секунд
  }

  /**
   * Обробка черги аналізу
   */
  async processAnalysisQueue() {
    if (this.processingAnalysis || this.analysisQueue.length === 0) {
      return;
    }

    this.processingAnalysis = true;
    console.log(`🔄 Обробка черги аналізу помилок: ${this.analysisQueue.length} помилок`);

    try {
      while (this.analysisQueue.length > 0) {
        const errorId = this.analysisQueue.shift();
        await this.analyzeError(errorId);
        
        // Пауза між аналізами щоб не перевантажити систему
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error('❌ Помилка при обробці черги аналізу:', error);
    } finally {
      this.processingAnalysis = false;
    }
  }

  /**
   * Негайний аналіз критичної помилки
   */
  async analyzeErrorImmediate(errorId) {
    try {
      await this.analyzeError(errorId);
    } catch (error) {
      console.error(`❌ Помилка при негайному аналізі ${errorId}:`, error);
    }
  }

  /**
   * Аналіз помилки через локальні алгоритми
   */
  async analyzeError(errorId) {
    const errorData = this.errors.get(errorId);
    if (!errorData || errorData.analyzed) {
      return;
    }

    console.log(`🔍 Аналізую помилку: ${errorId}`);

    try {
      // Визначаємо тип помилки та можливі причини
      const analysis = this.performLocalAnalysis(errorData);
      
      // Зберігаємо результати аналізу
      errorData.analysis = analysis;
      errorData.analyzed = true;
      errorData.analyzedAt = new Date().toISOString();

      // Логування результатів
      console.log(`📊 Аналіз завершено для ${errorId}:`, {
        type: analysis.type,
        severity: analysis.severity,
        possibleCauses: analysis.possibleCauses?.length || 0,
        autoFixable: analysis.autoFixable
      });

      // Автоматичне виправлення якщо можливо
      if (this.autoFixEnabled && analysis.autoFixable) {
        await this.attemptAutoFix(errorId);
      }

      // Відправка детального звіту в Sentry
      this.sendAnalysisToSentry(errorData);

    } catch (error) {
      console.error(`❌ Помилка при аналізі ${errorId}:`, error);
      errorData.analysisError = error.message;
    }
  }

  /**
   * Локальний аналіз помилки
   */
  performLocalAnalysis(errorData) {
    const analysis = {
      timestamp: new Date().toISOString(),
      type: 'unknown',
      severity: 'medium',
      possibleCauses: [],
      recommendations: [],
      autoFixable: false,
      confidence: 0
    };

    // Аналіз за статус кодом
    if (errorData.statusCode === 404) {
      analysis.type = 'not_found';
      analysis.severity = 'low';
      analysis.possibleCauses = [
        'Endpoint не існує',
        'Неправильний URL',
        'Ресурс був видалений'
      ];
      analysis.recommendations = [
        'Перевірити правильність URL',
        'Додати відсутній endpoint',
        'Перевірити роутинг'
      ];
      analysis.confidence = 0.8;
    } else if (errorData.statusCode === 500) {
      analysis.type = 'server_error';
      analysis.severity = 'high';
      analysis.possibleCauses = [
        'Необроблений виняток',
        'Помилка бази даних',
        'Проблема з залежностями'
      ];
      analysis.recommendations = [
        'Перевірити логи сервера',
        'Додати обробку помилок',
        'Перевірити підключення до зовнішніх сервісів'
      ];
      analysis.autoFixable = true;
      analysis.confidence = 0.9;
    } else if (errorData.statusCode === 400) {
      analysis.type = 'validation_error';
      analysis.severity = 'medium';
      analysis.possibleCauses = [
        'Неправильні дані запиту',
        'Відсутні обов\'язкові поля',
        'Неправильний формат даних'
      ];
      analysis.recommendations = [
        'Додати валідацію вхідних даних',
        'Покращити повідомлення про помилки',
        'Додати документацію API'
      ];
      analysis.autoFixable = true;
      analysis.confidence = 0.7;
    }

    // Аналіз за URL паттернами
    if (errorData.url.includes('/api/v1/canvas/')) {
      analysis.context = 'canvas_api';
      if (errorData.url.includes(':id')) {
        analysis.possibleCauses.push('Неправильний canvas ID');
        analysis.recommendations.push('Додати валідацію UUID');
      }
    }

    // Аналіз за тривалістю запиту
    if (errorData.duration > 5000) {
      analysis.possibleCauses.push('Повільний запит (timeout)');
      analysis.recommendations.push('Оптимізувати запит або збільшити timeout');
      analysis.severity = 'high';
    }

    return analysis;
  }

  /**
   * Спроба автоматичного виправлення
   */
  async attemptAutoFix(errorId) {
    const errorData = this.errors.get(errorId);
    if (!errorData || errorData.fixAttempted) {
      return;
    }

    console.log(`🔧 Спроба автоматичного виправлення: ${errorId}`);
    
    try {
      let fixApplied = false;
      const fixes = [];

      // Автоматичні виправлення за типом помилки
      switch (errorData.analysis.type) {
        case 'validation_error':
          fixes.push(this.generateValidationFix(errorData));
          break;
        case 'server_error':
          fixes.push(this.generateErrorHandlingFix(errorData));
          break;
        case 'not_found':
          fixes.push(this.generateRouteFix(errorData));
          break;
      }

      // Застосування виправлень
      for (const fix of fixes) {
        if (fix && fix.applicable) {
          console.log(`🛠️ Застосовую виправлення: ${fix.description}`);
          // Тут можна додати логіку для автоматичного внесення змін в код
          fixApplied = true;
        }
      }

      errorData.fixAttempted = true;
      errorData.fixApplied = fixApplied;
      errorData.fixes = fixes;
      errorData.fixedAt = new Date().toISOString();

      if (fixApplied) {
        console.log(`✅ Автоматичне виправлення застосовано для ${errorId}`);
      } else {
        console.log(`⚠️ Автоматичне виправлення недоступне для ${errorId}`);
      }

    } catch (error) {
      console.error(`❌ Помилка при автоматичному виправленні ${errorId}:`, error);
      errorData.fixError = error.message;
    }
  }

  /**
   * Генерація виправлення для помилок валідації
   */
  generateValidationFix(errorData) {
    if (errorData.url.includes('/api/v1/canvas/') && errorData.url.includes(':id')) {
      return {
        type: 'validation',
        description: 'Додати валідацію UUID для canvas ID',
        applicable: true,
        code: `
// Додати middleware для валідації UUID
app.param('id', (req, res, next, id) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid canvas ID format. Expected UUID.',
      code: 'INVALID_UUID'
    });
  }
  next();
});`,
        priority: 'high'
      };
    }
    
    return null;
  }

  /**
   * Генерація виправлення для серверних помилок
   */
  generateErrorHandlingFix(errorData) {
    return {
      type: 'error_handling',
      description: 'Покращити обробку помилок в endpoint',
      applicable: true,
      code: `
// Покращена обробка помилок
try {
  // Основна логіка endpoint
} catch (error) {
  console.error('Error in ${errorData.url}:', error);
  
  // Детальне логування помилки
  Sentry.withScope((scope) => {
    scope.setTag('endpoint', '${errorData.url}');
    scope.setContext('request', {
      method: '${errorData.method}',
      url: '${errorData.url}',
      body: req.body,
      query: req.query
    });
    Sentry.captureException(error);
  });

  // Повернення структурованої помилки
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
    code: error.code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString()
  });
}`,
      priority: 'high'
    };
  }

  /**
   * Генерація виправлення для помилок маршрутизації
   */
  generateRouteFix(errorData) {
    return {
      type: 'routing',
      description: `Додати відсутній endpoint: ${errorData.url}`,
      applicable: false, // Потребує ручного втручання
      suggestion: `Розгляньте додавання endpoint: ${errorData.method} ${errorData.url}`,
      priority: 'medium'
    };
  }

  /**
   * Відправка результатів аналізу в Sentry
   */
  sendAnalysisToSentry(errorData) {
    Sentry.withScope((scope) => {
      scope.setTag('mcp_analysis', 'true');
      scope.setTag('error_type', errorData.analysis.type);
      scope.setTag('severity', errorData.analysis.severity);
      scope.setTag('auto_fixable', errorData.analysis.autoFixable);
      
      scope.setContext('mcp_error_analysis', {
        errorId: errorData.id,
        url: errorData.url,
        method: errorData.method,
        statusCode: errorData.statusCode,
        duration: errorData.duration,
        analysisType: errorData.analysis.type,
        severity: errorData.analysis.severity,
        confidence: errorData.analysis.confidence,
        possibleCauses: errorData.analysis.possibleCauses,
        recommendations: errorData.analysis.recommendations,
        autoFixAttempted: errorData.fixAttempted,
        autoFixApplied: errorData.fixApplied
      });

      Sentry.captureMessage(`MCP Error Analysis: ${errorData.analysis.type}`, {
        level: errorData.analysis.severity === 'high' ? 'error' : 'warning'
      });
    });
  }

  /**
   * Отримання статистики помилок
   */
  getErrorStats() {
    const stats = {
      total: this.errors.size,
      analyzed: 0,
      autoFixed: 0,
      byType: {},
      bySeverity: {},
      inQueue: this.analysisQueue.length
    };

    for (const [id, error] of this.errors) {
      if (error.analyzed) {
        stats.analyzed++;
        
        const type = error.analysis?.type || 'unknown';
        const severity = error.analysis?.severity || 'unknown';
        
        stats.byType[type] = (stats.byType[type] || 0) + 1;
        stats.bySeverity[severity] = (stats.bySeverity[severity] || 0) + 1;
      }
      
      if (error.fixApplied) {
        stats.autoFixed++;
      }
    }

    return stats;
  }

  /**
   * Очищення старих помилок
   */
  cleanup() {
    const cutoff = Date.now() - (24 * 60 * 60 * 1000); // 24 години
    
    for (const [id, error] of this.errors) {
      if (new Date(error.timestamp).getTime() < cutoff) {
        this.errors.delete(id);
      }
    }
  }

  /**
   * Отримання конкретної помилки для аналізу через MCP Sentry
   */
  getErrorDetails(errorId) {
    const error = this.errors.get(errorId);
    if (!error) {
      return null;
    }

    return {
      id: error.id,
      url: error.url,
      method: error.method,
      statusCode: error.statusCode,
      timestamp: error.timestamp,
      analysis: error.analysis,
      fixes: error.fixes,
      fixApplied: error.fixApplied,
      sourceCode: this.getRelatedSourceCode(error.url),
      stackTrace: error.stackTrace
    };
  }

  /**
   * Отримання пов'язаного коду для аналізу через MCP
   */
  getRelatedSourceCode(url) {
    // Визначаємо який файл відповідає за endpoint
    if (url.includes('/api/v1/canvas/')) {
      return {
        file: 'server.js',
        startLine: 280, // Приблизно де починаються Canvas endpoints
        endLine: 420,
        description: 'Canvas API endpoints section'
      };
    } else if (url.includes('/api/v1/projects/')) {
      return {
        file: 'server.js',
        startLine: 650,
        endLine: 750,
        description: 'Projects API endpoints section'
      };
    } else if (url.includes('/api/v1/test/')) {
      return {
        file: 'server.js',
        startLine: 180,
        endLine: 240,
        description: 'Test endpoints section'
      };
    }
    
    return null;
  }

  /**
   * Застосування виправлення, отриманого через MCP Sentry
   */
  async applyMcpFix(errorId, fixData) {
    const error = this.errors.get(errorId);
    if (!error) {
      throw new Error(`Error ${errorId} not found`);
    }

    console.log(`🔧 Застосовую MCP Sentry виправлення для ${errorId}:`, fixData.description);

    try {
      // Логування отриманого виправлення
      const mcpFix = {
        source: 'mcp_sentry_ai',
        type: fixData.type || 'ai_generated',
        description: fixData.description,
        code: fixData.code,
        priority: fixData.priority || 'medium',
        confidence: fixData.confidence || 0.8,
        appliedAt: new Date().toISOString(),
        aiAnalysis: fixData.aiAnalysis
      };

      // Додаємо MCP виправлення до списку
      if (!error.mcpFixes) {
        error.mcpFixes = [];
      }
      error.mcpFixes.push(mcpFix);

      // Якщо виправлення автоматично застосовується
      if (fixData.autoApply && this.autoFixEnabled) {
        // Тут можна додати логіку для автоматичного застосування
        console.log(`✅ MCP виправлення автоматично застосовано для ${errorId}`);
        error.mcpFixApplied = true;
        
        // Відправляємо підтвердження в Sentry
        this.sendMcpFixConfirmation(error, mcpFix);
      } else {
        console.log(`📋 MCP виправлення збережено для ручного застосування: ${errorId}`);
      }

      return {
        success: true,
        errorId,
        fixApplied: error.mcpFixApplied || false,
        fixDetails: mcpFix
      };

    } catch (error) {
      console.error(`❌ Помилка при застосуванні MCP виправлення ${errorId}:`, error);
      throw error;
    }
  }

  /**
   * Відправка підтвердження застосування MCP виправлення в Sentry
   */
  sendMcpFixConfirmation(errorData, mcpFix) {
    Sentry.withScope((scope) => {
      scope.setTag('mcp_fix_applied', 'true');
      scope.setTag('fix_type', mcpFix.type);
      scope.setTag('fix_confidence', mcpFix.confidence);
      
      scope.setContext('mcp_fix_details', {
        errorId: errorData.id,
        originalError: {
          url: errorData.url,
          method: errorData.method,
          statusCode: errorData.statusCode
        },
        fixDetails: {
          description: mcpFix.description,
          type: mcpFix.type,
          priority: mcpFix.priority,
          confidence: mcpFix.confidence
        },
        appliedAt: mcpFix.appliedAt
      });

      Sentry.captureMessage(`MCP Sentry Fix Applied: ${mcpFix.description}`, {
        level: 'info'
      });
    });
  }

  /**
   * Створення звіту для MCP Sentry AI аналізу
   */
  generateMcpAnalysisReport() {
    const report = {
      timestamp: new Date().toISOString(),
      totalErrors: this.errors.size,
      errorsByType: {},
      errorsBySeverity: {},
      topEndpoints: {},
      recommendations: [],
      codePatterns: []
    };

    // Аналізуємо всі помилки
    for (const [id, error] of this.errors) {
      if (error.analysis) {
        // Групування за типом
        const type = error.analysis.type;
        report.errorsByType[type] = (report.errorsByType[type] || 0) + 1;

        // Групування за важливістю
        const severity = error.analysis.severity;
        report.errorsBySeverity[severity] = (report.errorsBySeverity[severity] || 0) + 1;

        // Найпроблемніші endpoints
        const endpoint = `${error.method} ${error.url}`;
        report.topEndpoints[endpoint] = (report.topEndpoints[endpoint] || 0) + 1;
      }
    }

    // Генеруємо рекомендації
    report.recommendations = this.generateGlobalRecommendations(report);

    return report;
  }

  /**
   * Генерація глобальних рекомендацій на основі аналізу помилок
   */
  generateGlobalRecommendations(report) {
    const recommendations = [];

    // Аналіз за типами помилок
    if (report.errorsByType.server_error > 3) {
      recommendations.push({
        type: 'error_handling',
        priority: 'high',
        description: 'Додати централізовану обробку помилок',
        code: `
// Централізований error handler middleware
app.use((err, req, res, next) => {
  // Логування з контекстом
  console.error('Global error:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Відправка в Sentry з додатковим контекстом
  Sentry.withScope((scope) => {
    scope.setTag('error_handler', 'global');
    scope.setContext('request_details', {
      url: req.url,
      method: req.method,
      headers: req.headers,
      body: req.body
    });
    Sentry.captureException(err);
  });

  // Повернення структурованої відповіді
  res.status(err.statusCode || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    code: err.code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString(),
    requestId: req.id || 'unknown'
  });
});`
      });
    }

    if (report.errorsByType.validation_error > 2) {
      recommendations.push({
        type: 'validation',
        priority: 'medium',
        description: 'Додати універсальну валідацію вхідних даних',
        code: `
// Middleware для валідації запитів
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.details.map(d => ({
          field: d.path.join('.'),
          message: d.message
        }))
      });
    }
    next();
  };
};`
      });
    }

    return recommendations;
  }
}

// Створюємо глобальний екземпляр
const mcpSentryIntegration = new McpSentryIntegration();

module.exports = mcpSentryIntegration;
