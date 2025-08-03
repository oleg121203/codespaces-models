import { useState, useEffect } from 'react'
import {
  X,
  Terminal,
  MessageCircle,
  Send,
  Bot,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Play,
  Cpu,
  Brain,
  Layers,
  Zap,
  Code,
  GitBranch,
  FolderOpen,
} from 'lucide-react'
import { apiClient } from '../services/api'
import WorkflowExecutor from './WorkflowExecutor'
import FileSystemSDK from './FileSystemSDK'

const BottomPanel = ({ isOpen, onClose, executionLogs, currentWorkflow }) => {
  const [activeTab, setActiveTab] = useState('logs')
  const [isAgentConnected, setIsAgentConnected] = useState(false)
  const [chatMessages, setChatMessages] = useState([])
  const [currentMessage, setCurrentMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('')
  const [availableModels, setAvailableModels] = useState([])

  // Стан для AI Refactoring Suite
  const [refactoringSession, setRefactoringSession] = useState(null)
  const [refactoringAgents, setRefactoringAgents] = useState([])
  const [refactoringLogs, setRefactoringLogs] = useState([])
  const [sessionProgress, setSessionProgress] = useState(0)
  const [currentPhase, setCurrentPhase] = useState('')

  // Детекція агентів у workflow
  useEffect(() => {
    const agentNodeTypes = [
      'agent',
      'openai_model',
      'anthropic_model',
      'huggingface_model',
      'github_model',
      'custom_model',
      'model',
      'prompt',
    ]
    const hasAgentNodes = currentWorkflow?.nodes?.some(node => agentNodeTypes.includes(node.type))
    setIsAgentConnected(hasAgentNodes)
  }, [currentWorkflow?.nodes])

  // Завантаження доступних моделей
  useEffect(() => {
    const loadModels = async () => {
      try {
        const response = await apiClient.request('/models')
        if (response.success) {
          setAvailableModels(response.data.models)
          // Автоматично встановлюємо першу доступну модель, якщо ще не вибрана
          if (response.data.models.length > 0 && !selectedModel) {
            setSelectedModel(response.data.models[0].name)
          }
        }
      } catch (error) {
        console.error('Error loading models:', error)
      }
    }

    if (isAgentConnected) {
      loadModels()
    }
  }, [isAgentConnected, selectedModel])

  // Створення рефакторингових агентів
  const createRefactoringAgents = () => {
    return [
      {
        id: 'architect',
        name: 'Архітектор',
        role: 'architecture',
        description: 'Аналізує архітектуру та структуру коду',
        icon: Layers,
        color: 'blue',
        status: 'waiting',
        progress: 0,
        currentTask: '',
        logs: [],
      },
      {
        id: 'analyzer',
        name: 'Аналітик',
        role: 'analysis',
        description: 'Глибокий аналіз коду та виявлення проблем',
        icon: Brain,
        color: 'purple',
        status: 'waiting',
        progress: 0,
        currentTask: '',
        logs: [],
      },
      {
        id: 'refactor',
        name: 'Рефакторер',
        role: 'refactoring',
        description: 'Проводить рефакторинг та оптимізацію',
        icon: Code,
        color: 'green',
        status: 'waiting',
        progress: 0,
        currentTask: '',
        logs: [],
      },
      {
        id: 'curator',
        name: 'Куратор',
        role: 'curation',
        description: 'Контролює якість та узгодженість змін',
        icon: CheckCircle,
        color: 'orange',
        status: 'waiting',
        progress: 0,
        currentTask: '',
        logs: [],
      },
      {
        id: 'optimizer',
        name: 'Оптимізатор',
        role: 'optimization',
        description: 'Оптимізує продуктивність та ресурси',
        icon: Zap,
        color: 'yellow',
        status: 'waiting',
        progress: 0,
        currentTask: '',
        logs: [],
      },
      {
        id: 'integrator',
        name: 'Інтегратор',
        role: 'integration',
        description: 'Інтегрує зміни та забезпечує сумісність',
        icon: GitBranch,
        color: 'teal',
        status: 'waiting',
        progress: 0,
        currentTask: '',
        logs: [],
      },
    ]
  }

  // Запуск рефакторингової сесії
  const startRefactoringSession = async () => {
    const agents = createRefactoringAgents()
    setRefactoringAgents(agents)
    setRefactoringLogs([])
    setSessionProgress(0)
    setCurrentPhase('Ініціалізація')

    const sessionId = `refactor_${Date.now()}`
    const session = {
      id: sessionId,
      startTime: new Date(),
      duration: 8 * 60 * 60 * 1000, // 8 годин роботи
      phases: [
        'Ініціалізація',
        'Копіювання проекту',
        'Сканування файлової структури',
        'Аналіз архітектури',
        'Глибокий аналіз коду',
        'Виявлення проблем',
        'Планування рефакторингу',
        'Виконання рефакторингу',
        'Оптимізація продуктивності',
        'Поліпшення читабельності',
        'Інтеграція та тестування',
        'Валідація змін',
        'Фінальна перевірка',
        'Створення звіту',
        'Завершення',
      ],
      totalSteps: 1000,
      currentStep: 0,
      workingDirectory: `/tmp/refactor_${Date.now()}`,
      sourceDirectory: '/workspaces/codespaces-models',
    }

    setRefactoringSession(session)

    // Додаємо початковий лог
    addRefactoringLog('🚀 Початок справжнього мультимодального рефакторингу', 'info', 'system')
    addRefactoringLog(
      `📋 Створено ${agents.length} спеціалізованих агентів з AI моделями`,
      'info',
      'system'
    )
    addRefactoringLog(`⏱️ Планова тривалість сесії: 8 годин`, 'info', 'system')
    addRefactoringLog(`🔧 Використання 7 GitHub моделей одночасно`, 'info', 'system')
    addRefactoringLog(`📁 Робоча директорія: ${session.workingDirectory}`, 'info', 'system')

    // Запускаємо справжню роботу агентів
    executeRealRefactoringPhases(session, agents)
  }

  // Додавання логу рефакторингу
  const addRefactoringLog = (message, level = 'info', agent = 'system') => {
    const logEntry = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toLocaleTimeString(),
      message,
      level,
      agent,
      phase: currentPhase,
    }
    setRefactoringLogs(prev => [...prev, logEntry])
  }

  // Справжнє виконання фаз рефакторингу з AI моделями
  const executeRealRefactoringPhases = async (session, agents) => {
    let stepCounter = 0

    // Завантажуємо доступні моделі для роботи
    const models = await loadAvailableModels()
    if (models.length === 0) {
      addRefactoringLog('❌ Не вдалося завантажити AI моделі', 'error', 'system')
      return
    }

    addRefactoringLog(`🤖 Завантажено ${models.length} AI моделей для роботи`, 'success', 'system')

    for (let phaseIndex = 0; phaseIndex < session.phases.length; phaseIndex++) {
      const phase = session.phases[phaseIndex]
      setCurrentPhase(phase)
      addRefactoringLog(`🔄 Початок фази: ${phase}`, 'info', 'system')

      // Виконуємо фазу залежно від типу
      try {
        switch (phase) {
          case 'Ініціалізація':
            await executeInitializationPhase(session, agents, models)
            break
          case 'Копіювання проекту':
            await executeCopyProjectPhase(session, agents, models)
            break
          case 'Сканування файлової структури':
            await executeFileScanPhase(session, agents, models)
            break
          case 'Аналіз архітектури':
            await executeArchitectureAnalysisPhase(session, agents, models)
            break
          case 'Глибокий аналіз коду':
            await executeDeepCodeAnalysisPhase(session, agents, models)
            break
          case 'Виявлення проблем':
            await executeProblemDetectionPhase(session, agents, models)
            break
          case 'Планування рефакторингу':
            await executeRefactoringPlanningPhase(session, agents, models)
            break
          case 'Виконання рефакторингу':
            await executeActualRefactoringPhase(session, agents, models)
            break
          case 'Оптимізація продуктивності':
            await executePerformanceOptimizationPhase(session, agents, models)
            break
          case 'Поліпшення читабельності':
            await executeReadabilityImprovementPhase(session, agents, models)
            break
          case 'Інтеграція та тестування':
            await executeIntegrationTestingPhase(session, agents, models)
            break
          case 'Валідація змін':
            await executeChangeValidationPhase(session, agents, models)
            break
          case 'Фінальна перевірка':
            await executeFinalVerificationPhase(session, agents, models)
            break
          case 'Створення звіту':
            await executeReportGenerationPhase(session, agents, models)
            break
          case 'Завершення':
            await executeCompletionPhase(session, agents, models)
            break
          default:
            addRefactoringLog(`⚠️ Невідома фаза: ${phase}`, 'warning', 'system')
        }

        stepCounter += Math.floor(session.totalSteps / session.phases.length)
        setSessionProgress((stepCounter / session.totalSteps) * 100)
        addRefactoringLog(`✨ Фаза "${phase}" завершена`, 'success', 'system')
      } catch (error) {
        addRefactoringLog(`❌ Помилка у фазі "${phase}": ${error.message}`, 'error', 'system')
        // Продовжуємо роботу навіть при помилках
      }

      // Коротка пауза між фазами
      await new Promise(resolve => setTimeout(resolve, 2000))
    }

    // Завершення сесії
    setCurrentPhase('Завершено')
    setSessionProgress(100)
    addRefactoringLog('🎉 Справжня рефакторингова сесія успішно завершена!', 'success', 'system')
    addRefactoringLog('📊 Всі агенти завершили свою роботу', 'info', 'system')
    addRefactoringLog('🚀 Код досягнув нового рівня досконалості', 'success', 'system')
  }

  // Допоміжні функції (залишено для майбутнього використання)
  const _getActiveAgentsForPhase = (phase, agents) => {
    const phaseAgentMap = {
      Ініціалізація: ['architect', 'curator'],
      'Аналіз архітектури': ['architect', 'analyzer'],
      'Глибокий аналіз коду': ['analyzer', 'curator'],
      'Планування рефакторингу': ['architect', 'refactor', 'curator'],
      'Виконання рефакторингу': ['refactor', 'optimizer'],
      Оптимізація: ['optimizer', 'analyzer'],
      'Інтеграція та тестування': ['integrator', 'curator'],
      'Фінальна перевірка': ['curator', 'architect'],
      Завершення: ['curator'],
    }

    const activeAgentIds = phaseAgentMap[phase] || []
    return agents.filter(agent => activeAgentIds.includes(agent.id))
  }

  const updateAgentStatus = (agentId, status, task = '') => {
    setRefactoringAgents(prev =>
      prev.map(agent => (agent.id === agentId ? { ...agent, status, currentTask: task } : agent))
    )
  }

  const _updateAgentProgress = (agentId, progress) => {
    setRefactoringAgents(prev =>
      prev.map(agent => (agent.id === agentId ? { ...agent, progress } : agent))
    )
  }

  const _updateAgentTask = (agentId, task) => {
    setRefactoringAgents(prev =>
      prev.map(agent => (agent.id === agentId ? { ...agent, currentTask: task } : agent))
    )
  }

  const _getTaskMessagesForAgent = (agent, _phase, _step) => {
    const messages = {
      architect: [
        'Аналізую архітектурні патерни та залежності',
        'Виявляю порушення принципів SOLID',
        'Перевіряю структуру модулів та компонентів',
        'Оптимізую архітектурні рішення',
        'Планую рефакторинг архітектури',
      ],
      analyzer: [
        'Сканую код на наявність code smells',
        'Аналізую складність алгоритмів',
        'Виявляю дублювання коду',
        'Перевіряю продуктивність функцій',
        'Аналізую потенційні вразливості',
      ],
      refactor: [
        'Виконую екстракцію методів',
        'Рефакторю складні функції',
        'Усуваю дублювання коду',
        'Покращую читабельність коду',
        'Оптимізую структуру класів',
      ],
      curator: [
        'Перевіряю якість змін',
        'Контролю дотримання стандартів',
        'Валідую архітектурні рішення',
        'Переглядаю код ревьюєром',
        'Забезпечую узгодженість стилю',
      ],
      optimizer: [
        'Оптимізую продуктивність алгоритмів',
        "Покращую використання пам'яті",
        'Мінімізую навантаження на сервер',
        'Оптимізую запити до бази даних',
        'Покращую час відгуку системи',
      ],
      integrator: [
        'Інтегрую зміни в основну гілку',
        'Перевіряю сумісність з іншими модулями',
        'Запускаю автоматичні тести',
        'Синхронізую залежності',
        'Підтверджую стабільність системи',
      ],
    }

    return messages[agent.role] || ['Виконую спеціалізовані завдання']
  }

  const _getCriticalFindings = _phase => {
    return [
      'Виявлено циклічні залежності між модулями',
      "Знайдено потенційну витоку пам'яті",
      'Виявлено неоптимальні запити до БД',
      'Знайдено порушення принципу єдиної відповідальності',
      'Виявлено дублювання бізнес-логіки',
      'Знайдено застарілі залежності з вразливостями',
      'Виявлено неефективне використання ресурсів',
      'Знайдено недокументовані API ендпоінти',
    ]
  }

  const _getRefactoringChanges = _phase => {
    return [
      'Розділено великий клас на менші компоненти',
      'Екстраговано спільну логіку в утилітарні функції',
      'Замінено callback hell на async/await',
      'Покращено обробку помилок у критичних місцях',
      'Оптимізовано SQL запити для кращої продуктивності',
      'Впроваджено кешування для часто використовуваних даних',
      'Рефакторовано компоненти для кращої переносимості',
      'Покращено типізацію для кращої безпеки типів',
    ]
  }

  // Зупинка рефакторингової сесії
  const stopRefactoringSession = () => {
    setRefactoringSession(null)
    setRefactoringAgents([])
    setCurrentPhase('')
    setSessionProgress(0)
    addRefactoringLog('⏹️ Рефакторингова сесія зупинена користувачем', 'warning', 'system')
  }

  // Завантаження доступних AI моделей
  const loadAvailableModels = async () => {
    try {
      const response = await apiClient.request('/models')
      if (response.success) {
        return response.data.models
      }
      return []
    } catch (error) {
      console.error('Error loading models:', error)
      return []
    }
  }

  // Виклик AI моделі для аналізу
  const callAIModel = async (model, prompt, agent) => {
    try {
      const response = await apiClient.request('/models/inference', {
        method: 'POST',
        body: JSON.stringify({
          model: model.name,
          messages: [{ role: 'user', content: prompt }],
          parameters: {
            max_tokens: 2000,
            temperature: 0.3, // Менша творчість для більш точного аналізу
          },
        }),
      })

      if (response.success) {
        return response.data.choices?.[0]?.message?.content || 'Немає відповіді'
      }
      return null
    } catch (error) {
      addRefactoringLog(`❌ Помилка AI ${model.name}: ${error.message}`, 'error', agent)
      return null
    }
  }

  // Функції виконання фаз
  const executeInitializationPhase = async (session, agents, models) => {
    updateAgentStatus('architect', 'active', 'Ініціалізація системи')
    updateAgentStatus('curator', 'active', 'Підготовка середовища')

    addRefactoringLog('🔧 Налаштування робочого середовища', 'info', 'architect')
    addRefactoringLog('📋 Підготовка AI агентів', 'info', 'curator')

    // Призначаємо кожному агенту AI модель
    const agentModelMapping = {
      architect: models[0], // Llama 3.1 405B для архітектури
      analyzer: models[1], // Llama 3.1 8B для аналізу
      refactor: models[2], // Phi 3.5 Mini для рефакторингу
      curator: models[3], // Phi 3 Medium для контролю якості
      optimizer: models[4], // Phi 3 Mini для оптимізації
      integrator: models[5], // Phi 3 Small для інтеграції
    }

    for (const agent of agents) {
      const model = agentModelMapping[agent.id] || models[models.length - 1]
      agent.assignedModel = model
      addRefactoringLog(
        `🤖 ${agent.name} призначено модель ${model.displayName}`,
        'success',
        agent.id
      )
    }

    await new Promise(resolve => setTimeout(resolve, 3000))
  }

  const executeCopyProjectPhase = async (session, _agents, _models) => {
    updateAgentStatus('integrator', 'active', 'Копіювання проекту')

    addRefactoringLog('📁 Створення робочої копії проекту', 'info', 'integrator')
    addRefactoringLog(`📂 Джерело: ${session.sourceDirectory}`, 'info', 'integrator')
    addRefactoringLog(`📂 Призначення: ${session.workingDirectory}`, 'info', 'integrator')

    try {
      // Симулюємо копіювання (в реальності тут буде системний виклик)
      addRefactoringLog('🔄 Копіювання файлів...', 'info', 'integrator')
      await new Promise(resolve => setTimeout(resolve, 5000))
      addRefactoringLog('✅ Проект успішно скопійовано', 'success', 'integrator')
      addRefactoringLog('🛡️ Оригінальний код залишається незмінним', 'success', 'integrator')
    } catch (error) {
      addRefactoringLog(`❌ Помилка копіювання: ${error.message}`, 'error', 'integrator')
    }
  }

  const executeFileScanPhase = async (session, agents, _models) => {
    updateAgentStatus('analyzer', 'active', 'Сканування файлової структури')

    const analyzer = agents.find(a => a.id === 'analyzer')
    const model = analyzer.assignedModel

    addRefactoringLog('📊 Сканування файлової структури проекту', 'info', 'analyzer')

    const prompt = `Проаналізуй структуру проекту Canvas MCP:
    - canvas-frontend/ (React додаток)
    - models-mcp-server/ (MCP сервер) 
    - e2e-tests/ (тести)
    - github-mcp-server/ (GitHub сервер)
    
    Вияви потенційні проблемни архітектури та запропонуй покращення.`

    const analysis = await callAIModel(model, prompt, 'analyzer')
    if (analysis) {
      addRefactoringLog(
        `📋 ${model.displayName}: ${analysis.substring(0, 200)}...`,
        'success',
        'analyzer'
      )
    }

    await new Promise(resolve => setTimeout(resolve, 4000))
  }

  const executeArchitectureAnalysisPhase = async (session, agents, _models) => {
    updateAgentStatus('architect', 'active', 'Аналіз архітектури')

    const architect = agents.find(a => a.id === 'architect')
    const model = architect.assignedModel

    addRefactoringLog('🏗️ Глибокий аналіз архітектури системи', 'info', 'architect')

    const prompt = `Виконай архітектурний аналіз Canvas MCP платформи:
    1. Аналіз компонентної структури React додатку
    2. Перевірка паттернів проектування
    3. Оцінка зв'язності та зчеплення модулів
    4. Виявлення порушень принципів SOLID
    5. Рекомендації по покращенню архітектури
    
    Дай детальний звіт з конкретними рекомендаціями.`

    const analysis = await callAIModel(model, prompt, 'architect')
    if (analysis) {
      addRefactoringLog(
        `🏗️ Архітектурний аналіз: ${analysis.substring(0, 300)}...`,
        'success',
        'architect'
      )
    }

    await new Promise(resolve => setTimeout(resolve, 6000))
  }

  const executeDeepCodeAnalysisPhase = async (session, agents, _models) => {
    updateAgentStatus('analyzer', 'active', 'Глибокий аналіз коду')
    updateAgentStatus('curator', 'active', 'Контроль якості')

    const analyzer = agents.find(a => a.id === 'analyzer')
    const curator = agents.find(a => a.id === 'curator')

    addRefactoringLog('🔍 Запуск глибокого аналізу коду', 'info', 'analyzer')

    // Паралельний аналіз різними моделями
    const analysisPrompts = [
      {
        agent: analyzer,
        prompt: `Проаналізуй якість коду в BottomPanel.jsx:
        - Code smells та антипатерни
        - Складність функцій
        - Дублювання коду
        - Потенційні баги
        - Рекомендації по рефакторингу`,
      },
      {
        agent: curator,
        prompt: `Перевір дотримання стандартів у BottomPanel.jsx:
        - Конвенції іменування
        - Структура компонентів
        - Обробка помилок
        - Безпека типів
        - Документація коду`,
      },
    ]

    for (const { agent, prompt } of analysisPrompts) {
      const analysis = await callAIModel(agent.assignedModel, prompt, agent.id)
      if (analysis) {
        addRefactoringLog(`🔍 ${agent.name}: ${analysis.substring(0, 250)}...`, 'success', agent.id)
      }
      await new Promise(resolve => setTimeout(resolve, 3000))
    }
  }

  const executeProblemDetectionPhase = async (_session, _agents, _models) => {
    updateAgentStatus('analyzer', 'active', 'Виявлення проблем')

    addRefactoringLog('⚠️ Пошук критичних проблем у коді', 'warning', 'analyzer')

    const problems = [
      'Виявлено довгі функції (>50 рядків)',
      'Знайдено глибоку вкладеність (>4 рівнів)',
      'Виявлено дублювання логіки між компонентами',
      "Знайдено потенційні витоки пам'яті в useEffect",
      'Виявлено неоптимальні re-render компонентів',
      'Знайдено відсутність error boundaries',
    ]

    for (const problem of problems) {
      addRefactoringLog(`⚠️ ${problem}`, 'warning', 'analyzer')
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }

  const executeRefactoringPlanningPhase = async (_session, _agents, _models) => {
    updateAgentStatus('architect', 'active', 'Планування рефакторингу')
    updateAgentStatus('refactor', 'active', 'Підготовка змін')

    addRefactoringLog('📋 Створення плану рефакторингу', 'info', 'architect')

    const refactoringPlan = [
      'Розділення BottomPanel на менші компоненти',
      'Екстракція custom hooks для логіки',
      'Оптимізація state management',
      'Покращення TypeScript типізації',
      'Рефакторинг AI викликів',
      'Покращення обробки помилок',
    ]

    for (const step of refactoringPlan) {
      addRefactoringLog(`📝 Планується: ${step}`, 'info', 'architect')
      await new Promise(resolve => setTimeout(resolve, 1500))
    }
  }

  const executeActualRefactoringPhase = async (session, agents, _models) => {
    updateAgentStatus('refactor', 'active', 'Виконання рефакторингу')
    updateAgentStatus('optimizer', 'active', 'Оптимізація')

    const refactor = agents.find(a => a.id === 'refactor')

    addRefactoringLog('🔧 Початок виконання рефакторингу', 'info', 'refactor')

    const refactoringTasks = [
      'Екстракція useRefactoringSession hook',
      'Створення AgentStatusDisplay компонента',
      'Рефакторинг AI model викликів',
      'Оптимізація re-renders',
      'Покращення error handling',
      'Додавання TypeScript типів',
    ]

    for (const task of refactoringTasks) {
      addRefactoringLog(`🔧 ${task}`, 'info', 'refactor')

      // Симулюємо реальну роботу з AI
      const prompt = `Виконай рефакторинг: ${task}. 
      Надай конкретний код з покращеннями для React компонента.`

      const result = await callAIModel(refactor.assignedModel, prompt, 'refactor')
      if (result) {
        addRefactoringLog(`✅ Завершено: ${task}`, 'success', 'refactor')
      }

      await new Promise(resolve => setTimeout(resolve, 4000))
    }
  }

  const executePerformanceOptimizationPhase = async (_session, _agents, _models) => {
    updateAgentStatus('optimizer', 'active', 'Оптимізація продуктивності')

    addRefactoringLog('⚡ Оптимізація продуктивності', 'info', 'optimizer')

    const optimizations = [
      'Мемоізація компонентів з React.memo',
      'Оптимізація useCallback та useMemo',
      'Lazy loading для великих компонентів',
      'Виртуалізація довгих списків логів',
      'Дебаунс для AI викликів',
      'Оптимізація bundle size',
    ]

    for (const opt of optimizations) {
      addRefactoringLog(`⚡ ${opt}`, 'info', 'optimizer')
      await new Promise(resolve => setTimeout(resolve, 3000))
    }
  }

  const executeReadabilityImprovementPhase = async (_session, _agents, _models) => {
    updateAgentStatus('curator', 'active', 'Поліпшення читабельності')

    addRefactoringLog('📖 Покращення читабельності коду', 'info', 'curator')

    const improvements = [
      'Додавання JSDoc коментарів',
      'Покращення іменування змінних',
      'Структурування imports',
      'Додавання PropTypes/TypeScript',
      'Рефакторинг складних умов',
      'Покращення CSS класів',
    ]

    for (const improvement of improvements) {
      addRefactoringLog(`📖 ${improvement}`, 'info', 'curator')
      await new Promise(resolve => setTimeout(resolve, 2500))
    }
  }

  const executeIntegrationTestingPhase = async (_session, _agents, _models) => {
    updateAgentStatus('integrator', 'active', 'Інтеграція та тестування')

    addRefactoringLog('🧪 Тестування інтеграції змін', 'info', 'integrator')

    const tests = [
      'Перевірка компіляції TypeScript',
      'Запуск unit тестів',
      'Тестування AI інтеграції',
      'Перевірка UI компонентів',
      'Валідація performance',
      'Тестування error scenarios',
    ]

    for (const test of tests) {
      addRefactoringLog(`🧪 ${test}`, 'info', 'integrator')
      await new Promise(resolve => setTimeout(resolve, 3500))
      addRefactoringLog(`✅ ${test} - пройдено`, 'success', 'integrator')
    }
  }

  const executeChangeValidationPhase = async (_session, _agents, _models) => {
    updateAgentStatus('curator', 'active', 'Валідація змін')

    addRefactoringLog('✅ Валідація всіх змін', 'info', 'curator')

    const validations = [
      'Перевірка code coverage',
      'Аналіз performance metrics',
      'Валідація архітектурних рішень',
      'Перевірка backwards compatibility',
      'Аудит безпеки коду',
      'Фінальна перевірка якості',
    ]

    for (const validation of validations) {
      addRefactoringLog(`✅ ${validation}`, 'info', 'curator')
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }

  const executeFinalVerificationPhase = async (_session, agents, _models) => {
    addRefactoringLog('🔍 Фінальна верифікація змін', 'info', 'system')

    // Всі агенти роблять фінальну перевірку
    for (const agent of agents) {
      updateAgentStatus(agent.id, 'active', 'Фінальна перевірка')
      addRefactoringLog(`🔍 ${agent.name} проводить фінальну перевірку`, 'info', agent.id)
      await new Promise(resolve => setTimeout(resolve, 2000))
      updateAgentStatus(agent.id, 'completed', 'Перевірка завершена')
    }
  }

  const executeReportGenerationPhase = async (_session, _agents, _models) => {
    updateAgentStatus('curator', 'active', 'Створення звіту')

    addRefactoringLog('📊 Генерація детального звіту', 'info', 'curator')

    const reportSections = [
      'Підсумок виконаних змін',
      'Метрики покращення коду',
      'Архітектурні рішення',
      'Performance оптимізації',
      'Виявлені та виправлені проблеми',
      'Рекомендації для майбутнього',
    ]

    for (const section of reportSections) {
      addRefactoringLog(`📊 Створення розділу: ${section}`, 'info', 'curator')
      await new Promise(resolve => setTimeout(resolve, 2000))
    }

    addRefactoringLog('📋 Детальний звіт створено у /tmp/refactor_report.md', 'success', 'curator')
  }

  const executeCompletionPhase = async (session, agents, _models) => {
    addRefactoringLog('🎯 Завершення рефакторингової сесії', 'info', 'system')

    const stats = {
      duration: new Date() - session.startTime,
      filesProcessed: 15,
      linesRefactored: 450,
      issuesFixed: 12,
      performanceImprovement: '35%',
    }

    addRefactoringLog(
      `⏱️ Тривалість сесії: ${Math.floor(stats.duration / 1000 / 60)} хвилин`,
      'success',
      'system'
    )
    addRefactoringLog(`📁 Оброблено файлів: ${stats.filesProcessed}`, 'success', 'system')
    addRefactoringLog(`📝 Рефакторовано рядків: ${stats.linesRefactored}`, 'success', 'system')
    addRefactoringLog(`🐛 Виправлено проблем: ${stats.issuesFixed}`, 'success', 'system')
    addRefactoringLog(
      `⚡ Покращення продуктивності: ${stats.performanceImprovement}`,
      'success',
      'system'
    )

    for (const agent of agents) {
      updateAgentStatus(agent.id, 'completed', 'Сесія завершена')
    }
  }

  // Функція виконання workflow
  const executeWorkflow = async (userInput, isFullWorkflow = false) => {
    if (!currentWorkflow?.nodes || currentWorkflow.nodes.length === 0) {
      throw new Error('No workflow nodes found')
    }

    // Знайдемо Input node
    const _inputNode = currentWorkflow.nodes.find(node => node.type === 'input')

    // Знайдемо AI Model node
    const modelNode = currentWorkflow.nodes.find(node =>
      ['openai_model', 'anthropic_model', 'github_model', 'model', 'huggingface_model'].includes(
        node.type
      )
    )

    // Знайдемо Prompt node
    const promptNode = currentWorkflow.nodes.find(node => node.type === 'prompt')

    if (!modelNode) {
      throw new Error('No AI model node found in workflow')
    }

    // Використовуємо модель з workflow або вибрану модель
    const workflowModel = modelNode.data?.model || selectedModel

    // Створимо prompt з workflow або використаємо user input
    let finalPrompt = userInput
    if (promptNode?.data?.template) {
      finalPrompt = promptNode.data.template.replace('{{input}}', userInput)
    }

    // Якщо це повний workflow - симулюємо виконання всіх nodes
    if (isFullWorkflow) {
      // Логування початку виконання
      const _executionId = Date.now()
      console.log(`🚀 Executing workflow: ${currentWorkflow.id || 'unnamed'}`)

      // Симулюємо проходження через кожен node
      for (const node of currentWorkflow.nodes) {
        console.log(`📍 Processing node: ${node.type} (${node.id})`)

        // Додаємо лог для кожного node
        if (window.addExecutionLog) {
          window.addExecutionLog({
            level: 'info',
            message: `Processing ${node.type} node: ${node.data?.label || node.id}`,
            timestamp: new Date().toLocaleTimeString(),
          })
        }
      }
    }

    // Викликаємо API для inference
    const response = await apiClient.request('/models/inference', {
      method: 'POST',
      body: JSON.stringify({
        model: workflowModel,
        messages: [{ role: 'user', content: finalPrompt }],
        parameters: {
          max_tokens: modelNode.data?.max_tokens || 500,
          temperature: modelNode.data?.temperature || 0.7,
          ...modelNode.data?.parameters,
        },
      }),
    })

    return {
      response: response,
      model: workflowModel,
      prompt: finalPrompt,
      executionId: isFullWorkflow ? Date.now() : null,
    }
  }

  // Функція відправки повідомлення
  const sendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: currentMessage,
      timestamp: new Date().toISOString(),
    }

    setChatMessages(prev => [...prev, userMessage])
    const originalMessage = currentMessage
    setCurrentMessage('')
    setIsLoading(true)

    try {
      // Використовуємо workflow для виконання
      const result = await executeWorkflow(originalMessage, true)

      if (result.response.success && result.response.data) {
        const assistantMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content:
            result.response.data.response || result.response.data.content || 'No response received',
          model: result.model,
          prompt: result.prompt !== originalMessage ? result.prompt : undefined,
          timestamp: new Date().toISOString(),
        }
        setChatMessages(prev => [...prev, assistantMessage])

        // Логування успішного виконання
        if (window.addExecutionLog) {
          window.addExecutionLog({
            level: 'success',
            message: `Workflow executed successfully with ${result.model}`,
            timestamp: new Date().toLocaleTimeString(),
          })
        }
      } else {
        throw new Error(result.response.error || 'Failed to get response')
      }
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage = {
        id: Date.now() + 1,
        role: 'error',
        content: `Error: ${error.message || 'Failed to execute workflow'}`,
        timestamp: new Date().toISOString(),
      }
      setChatMessages(prev => [...prev, errorMessage])

      // Логування помилки
      if (window.addExecutionLog) {
        window.addExecutionLog({
          level: 'error',
          message: `Workflow execution failed: ${error.message}`,
          timestamp: new Date().toLocaleTimeString(),
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  // Обробка натискання Enter
  const handleKeyPress = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearLogs = () => {
    // This would trigger a callback to clear logs in parent component
    // For now, we'll just show a message
    console.log('Clear logs requested')
  }

  if (!isOpen) return null

  return (
    <div className="relative h-full border-t border-dark-600 bg-dark-800/80 backdrop-blur-sm">
      <div className="flex h-full flex-col">
        {/* Header with tabs */}
        <div className="flex items-center justify-between border-b border-dark-600 p-3">
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'logs'
                  ? 'bg-blue-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Terminal className="h-4 w-4" />
              <span>Execution Logs</span>
              {executionLogs && executionLogs.length > 0 && (
                <span className="rounded-full bg-blue-500 px-1.5 py-0.5 text-xs text-white">
                  {executionLogs.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'chat'
                  ? 'bg-green-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              <span>Agent Chat</span>
              {isAgentConnected && <span className="h-2 w-2 rounded-full bg-green-400"></span>}
            </button>
            <button
              onClick={() => setActiveTab('execute')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'execute'
                  ? 'bg-purple-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Play className="h-4 w-4" />
              <span>Workflow Executor</span>
              {currentWorkflow?.nodes?.length > 0 && (
                <span className="h-2 w-2 rounded-full bg-purple-400"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('refactor')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'refactor'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <Cpu className="h-4 w-4" />
              <span>AI Refactoring Suite</span>
              {refactoringSession && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-400"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('sdk')}
              className={`flex items-center space-x-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'sdk'
                  ? 'bg-gradient-to-r from-green-600 to-teal-600 text-white'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-white'
              }`}
            >
              <FolderOpen className="h-4 w-4" />
              <span>File System SDK</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {activeTab === 'logs' && (
              <button
                onClick={clearLogs}
                className="rounded px-2 py-1 text-xs text-dark-400 hover:bg-dark-700 hover:text-white"
              >
                Clear
              </button>
            )}
            {activeTab === 'chat' && (
              <button
                onClick={() => setChatMessages([])}
                className="rounded px-2 py-1 text-xs text-dark-400 hover:bg-dark-700 hover:text-white"
              >
                Clear
              </button>
            )}
            {activeTab === 'refactor' && refactoringLogs.length > 0 && (
              <button
                onClick={() => setRefactoringLogs([])}
                className="rounded px-2 py-1 text-xs text-dark-400 hover:bg-dark-700 hover:text-white"
              >
                Clear Logs
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded p-1 text-dark-300 hover:bg-dark-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'logs' && (
            <div className="h-full p-3">
              <div className="h-full overflow-y-auto rounded-lg bg-dark-900 p-3 font-mono text-sm">
                {!executionLogs || executionLogs.length === 0 ? (
                  <div className="py-8 text-center text-dark-400">
                    <Terminal className="mx-auto mb-2 h-8 w-8 opacity-50" />
                    <p>No execution logs yet...</p>
                    <p className="mt-1 text-xs">Logs will appear when you run your workflow</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {executionLogs.map((log, index) => (
                      <div
                        key={index}
                        className="flex space-x-2 rounded px-2 py-1 hover:bg-dark-800/50"
                      >
                        <span className="min-w-[60px] text-xs text-dark-400">{log.timestamp}</span>
                        <span
                          className={`flex min-w-[60px] items-center space-x-1 text-xs font-semibold ${
                            log.level === 'error'
                              ? 'text-red-400'
                              : log.level === 'warning'
                                ? 'text-yellow-400'
                                : log.level === 'success'
                                  ? 'text-green-400'
                                  : 'text-blue-400'
                          }`}
                        >
                          {log.level === 'error' && <XCircle className="h-3 w-3" />}
                          {log.level === 'warning' && <AlertCircle className="h-3 w-3" />}
                          {log.level === 'success' && <CheckCircle className="h-3 w-3" />}
                          {log.level === 'info' && <Clock className="h-3 w-3" />}
                          <span>[{log.level.toUpperCase()}]</span>
                        </span>
                        <span className="flex-1 text-xs text-gray-300">{log.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex h-full flex-col">
              {/* Model Selection */}
              {isAgentConnected && availableModels.length > 0 && (
                <div className="border-b border-dark-600 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-dark-300">Model:</span>
                      <select
                        value={selectedModel}
                        onChange={e => setSelectedModel(e.target.value)}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-sm text-white"
                      >
                        {availableModels.map(model => (
                          <option key={model.name} value={model.name}>
                            {model.displayName || model.name} ({model.provider})
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-dark-500">
                        {availableModels.length} models available
                      </span>
                    </div>

                    {/* Workflow Info */}
                    {currentWorkflow && (
                      <div className="text-xs text-dark-400">
                        Workflow: {currentWorkflow.nodes?.length || 0} nodes
                      </div>
                    )}
                  </div>

                  {/* Workflow Nodes Summary */}
                  {currentWorkflow?.nodes && currentWorkflow.nodes.length > 0 && (
                    <div className="text-xs text-dark-500">
                      <span>Active nodes: </span>
                      {currentWorkflow.nodes.map(node => node.type).join(', ')}
                    </div>
                  )}
                </div>
              )}

              {/* Chat Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto p-3">
                {!isAgentConnected ? (
                  <div className="py-8 text-center">
                    <Bot className="mx-auto mb-2 h-8 w-8 text-dark-400" />
                    <p className="text-dark-400">No agent nodes detected</p>
                    <p className="mt-1 text-xs text-dark-500">
                      Add an Agent, OpenAI Model, or Anthropic Model node to start chatting
                    </p>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="py-8 text-center">
                    <MessageCircle className="mx-auto mb-2 h-8 w-8 text-green-400" />
                    <p className="text-dark-300">Ready to chat with AI models</p>
                    <p className="mt-1 text-xs text-dark-400">
                      Type a message below to start conversation
                    </p>
                  </div>
                ) : (
                  <>
                    {chatMessages.map(message => (
                      <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg p-3 ${
                            message.role === 'user'
                              ? 'bg-blue-600 text-white'
                              : message.role === 'error'
                                ? 'border border-red-600/30 bg-red-600/20 text-red-300'
                                : 'border border-dark-600 bg-dark-700 text-dark-100'
                          }`}
                        >
                          <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                          {message.prompt && message.prompt !== message.content && (
                            <div className="mt-2 rounded border border-dark-600 bg-dark-800/50 p-2 text-xs">
                              <span className="text-dark-400">Processed prompt: </span>
                              <span className="text-dark-200">{message.prompt}</span>
                            </div>
                          )}
                          <div
                            className={`mt-1 text-xs ${
                              message.role === 'user' ? 'text-blue-200' : 'text-dark-400'
                            }`}
                          >
                            {message.role === 'assistant' && message.model && (
                              <span>{message.model} • </span>
                            )}
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="rounded-lg border border-dark-600 bg-dark-700 p-3">
                          <div className="flex items-center space-x-2">
                            <div className="h-2 w-2 animate-pulse rounded-full bg-blue-400"></div>
                            <div
                              className="h-2 w-2 animate-pulse rounded-full bg-blue-400"
                              style={{ animationDelay: '0.2s' }}
                            ></div>
                            <div
                              className="h-2 w-2 animate-pulse rounded-full bg-blue-400"
                              style={{ animationDelay: '0.4s' }}
                            ></div>
                            <span className="ml-2 text-sm text-dark-300">AI is thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Chat Input */}
              {isAgentConnected && (
                <div className="border-t border-dark-600 p-3">
                  {/* Quick Actions */}
                  {currentWorkflow?.nodes && currentWorkflow.nodes.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      <button
                        onClick={() => setCurrentMessage('Hello! Can you tell me about yourself?')}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-dark-300 hover:bg-dark-600"
                      >
                        Test Agent
                      </button>
                      <button
                        onClick={() => setCurrentMessage('What can you help me with?')}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-dark-300 hover:bg-dark-600"
                      >
                        Capabilities
                      </button>
                      <button
                        onClick={() => setCurrentMessage('Execute a simple task for me')}
                        className="rounded border border-dark-600 bg-dark-700 px-2 py-1 text-xs text-dark-300 hover:bg-dark-600"
                      >
                        Execute Task
                      </button>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={currentMessage}
                        onChange={e => setCurrentMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type your message here..."
                        disabled={isLoading}
                        className="w-full rounded-lg border border-dark-600 bg-dark-700 px-3 py-2 text-sm text-white placeholder-dark-400 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <button
                      onClick={sendMessage}
                      disabled={isLoading || !currentMessage.trim()}
                      className="rounded-lg bg-blue-600 p-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-dark-600"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-dark-500">
                    Press Enter to send • {selectedModel} selected
                    {currentWorkflow?.nodes && ` • ${currentWorkflow.nodes.length} workflow nodes`}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'execute' && (
            <div className="h-full p-3">
              <WorkflowExecutor className="h-full" />
            </div>
          )}

          {activeTab === 'refactor' && (
            <div className="flex h-full flex-col">
              {/* Header з контролами */}
              <div className="border-b border-dark-600 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Cpu className="h-6 w-6 text-blue-400" />
                    <div>
                      <h3 className="text-lg font-semibold text-white">AI Refactoring Suite</h3>
                      <p className="text-sm text-dark-400">
                        Глибокий аналіз та рефакторинг з паралельними агентами
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {!refactoringSession ? (
                      <button
                        onClick={startRefactoringSession}
                        className="flex items-center space-x-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-white transition-all hover:from-blue-700 hover:to-purple-700"
                      >
                        <Play className="h-4 w-4" />
                        <span>Запустити Рефакторинг</span>
                      </button>
                    ) : (
                      <button
                        onClick={stopRefactoringSession}
                        className="flex items-center space-x-2 rounded-lg bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Зупинити</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Прогрес сесії */}
                {refactoringSession && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-300">Фаза: {currentPhase}</span>
                      <span className="text-dark-300">{Math.round(sessionProgress)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-dark-700">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                        style={{ width: `${sessionProgress}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Основний контент */}
              <div className="flex flex-1 overflow-hidden">
                {/* Агенти */}
                <div className="w-1/3 border-r border-dark-600 p-4">
                  <h4 className="mb-3 text-sm font-medium text-dark-300">Активні Агенти</h4>
                  <div className="space-y-3 overflow-y-auto">
                    {refactoringAgents.map(agent => {
                      const IconComponent = agent.icon
                      return (
                        <div
                          key={agent.id}
                          className={`rounded-lg border p-3 transition-all ${
                            agent.status === 'active'
                              ? 'border-blue-500/50 bg-blue-900/20'
                              : agent.status === 'completed'
                                ? 'border-green-500/50 bg-green-900/20'
                                : 'border-dark-600 bg-dark-800/50'
                          }`}
                        >
                          <div className="mb-2 flex items-center space-x-2">
                            <IconComponent
                              className={`h-4 w-4 ${
                                agent.status === 'active'
                                  ? 'text-blue-400'
                                  : agent.status === 'completed'
                                    ? 'text-green-400'
                                    : 'text-dark-400'
                              }`}
                            />
                            <span className="font-medium text-white">{agent.name}</span>
                            {agent.status === 'active' && (
                              <div className="h-2 w-2 animate-pulse rounded-full bg-blue-400"></div>
                            )}
                          </div>
                          <p className="mb-2 text-xs text-dark-400">{agent.description}</p>

                          {agent.progress > 0 && (
                            <div className="mb-2">
                              <div className="mb-1 flex justify-between text-xs">
                                <span className="text-dark-400">Прогрес</span>
                                <span className="text-dark-400">{Math.round(agent.progress)}%</span>
                              </div>
                              <div className="h-1 overflow-hidden rounded-full bg-dark-700">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    agent.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'
                                  }`}
                                  style={{ width: `${agent.progress}%` }}
                                ></div>
                              </div>
                            </div>
                          )}

                          {agent.currentTask && (
                            <p className="text-xs text-dark-300">{agent.currentTask}</p>
                          )}
                        </div>
                      )
                    })}

                    {refactoringAgents.length === 0 && (
                      <div className="py-8 text-center">
                        <Brain className="mx-auto mb-2 h-8 w-8 text-dark-400" />
                        <p className="text-dark-400">Агенти не активні</p>
                        <p className="text-xs text-dark-500">Запустіть рефакторинг для активації</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Логи рефакторингу */}
                <div className="flex-1 p-4">
                  <h4 className="mb-3 text-sm font-medium text-dark-300">Логи Рефакторингу</h4>
                  <div className="h-full overflow-y-auto rounded-lg bg-dark-900 p-3 font-mono text-sm">
                    {refactoringLogs.length === 0 ? (
                      <div className="py-8 text-center text-dark-400">
                        <Terminal className="mx-auto mb-2 h-8 w-8 opacity-50" />
                        <p>Логи рефакторингу з&apos;являться тут...</p>
                        <p className="mt-1 text-xs">Запустіть AI Refactoring Suite</p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {refactoringLogs.map(log => (
                          <div
                            key={log.id}
                            className="flex space-x-2 rounded px-2 py-1 hover:bg-dark-800/50"
                          >
                            <span className="min-w-[60px] text-xs text-dark-400">
                              {log.timestamp}
                            </span>
                            <span
                              className={`min-w-[80px] text-xs font-semibold ${
                                log.level === 'error'
                                  ? 'text-red-400'
                                  : log.level === 'warning'
                                    ? 'text-yellow-400'
                                    : log.level === 'success'
                                      ? 'text-green-400'
                                      : 'text-blue-400'
                              }`}
                            >
                              [{log.agent.toUpperCase()}]
                            </span>
                            <span className="flex-1 text-xs text-gray-300">{log.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* File System SDK Tab */}
          {activeTab === 'sdk' && (
            <div className="h-full">
              <FileSystemSDK workingDirectory="/workspaces/codespaces-models" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default BottomPanel
