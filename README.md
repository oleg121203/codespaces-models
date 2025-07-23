# 🧠 GitHub Models MCP Server

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.8+](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/downloads/)
[![Node.js 18+](https://img.shields.io/badge/node-18+-green.svg)](https://nodejs.org/)
[![Version](https://img.shields.io/badge/version-1.0.0-brightgreen.svg)](https://github.com/oleg121203/codespaces-models)

> **🎯 Model Context Protocol (MCP) сервер для інтеграції GitHub Models з VS Code**

## 📖 Опис

Проект GitHub Models MCP Server забезпечує інтеграцію різних моделей GitHub через Model Context Protocol (MCP), що дозволяє використовувати їх у VS Code та інших середовищах розробки. Цей проект розширює можливості Copilot, надаючи доступ до більшої кількості моделей та функціональності.

## ✨ Особливості

- **🔌 MCP сервер** - Надає стандартизований API для взаємодії з різними моделями ШІ
- **🤖 Підтримка різних моделей** - GPT-4o, Llama 3.1, Claude та інші
- **🌐 Веб-інтерфейс** - Для зручного керування та моніторингу
- **🖥️ Графічний інтерфейс** - Для налаштування та використання моделей
- **💻 CLI** - Для швидкого доступу та автоматизації

## 🛠️ Швидкий старт

### Встановлення

```bash
# Клонування репозиторію
git clone https://github.com/oleg121203/codespaces-models.git
cd codespaces-models

# Швидке налаштування (встановлює залежності та налаштовує середовище)
./setup_dev_environment.sh

# АБО виконайте ці кроки вручну
make install        # Встановлення основних залежностей
make install-dev    # Встановлення залежностей для розробки
make setup-vscode   # Налаштування VS Code
```

### Запуск

```bash
# Використовуйте скрипт run.sh для зручного запуску:
./run.sh server    # Запуск MCP сервера
./run.sh web       # Запуск веб-інтерфейсу
./run.sh gui       # Запуск графічного інтерфейсу
./run.sh cli       # Запуск CLI
./run.sh demo      # Запуск демонстрації
./run.sh models    # Показати доступні моделі
./run.sh help      # Показати довідку

# АБО використовуйте команди make:
make run-server    # Запуск MCP сервера
make run-web       # Запуск веб-інтерфейсу
```

### Налаштування VS Code

Для найкращого досвіду розробки, налаштуйте VS Code:

```bash
make setup-vscode
```

Це створить файл `.vscode/settings.json` з оптимальними налаштуваннями для цього проекту.

## 📊 Структура проєкту

```
codespaces-models/
├── .venv/                      # Віртуальне середовище Python
├── .vscode/                    # Налаштування VS Code
├── github-models-mcp-server/   # Основний код MCP сервера
│   ├── github_models_mcp/      # Пакет MCP сервера
│   │   ├── cli/                # CLI-інтерфейс
│   │   ├── config/             # Конфігурація
│   │   ├── core/               # Ядро сервера
│   │   ├── gui/                # Графічний інтерфейс
│   │   └── utils/              # Утиліти
├── docs/                       # Документація
├── samples/                    # Приклади використання
├── scripts/                    # Допоміжні скрипти
├── tests/                      # Тести
├── Makefile                    # Автоматизація задач
├── pyproject.toml              # Конфігурація Python проекту
├── run.sh                      # Єдиний скрипт для запуску компонентів
└── setup_dev_environment.sh    # Налаштування середовища розробки
```

## 🧪 Розробка та тестування

```bash
# Форматування коду
make format

# Перевірка коду (linting)
make lint

# Запуск тестів
make test

# Статус проекту
make status

# Діагностика проблем
make diagnose
```

## 📝 Налаштування

Налаштування GITHUB_TOKEN:

```bash
export GITHUB_TOKEN=your_token_here
```

Або використовуйте GitHub CLI:

```bash
gh auth login
```

## 🛡️ Ліцензія

Цей проект розповсюджується під ліцензією MIT. Докладніше дивіться файл [LICENSE](LICENSE).

## 🙏 Учасники

Дякуємо всім, хто зробив внесок у цей проект! Особлива подяка команді GitHub Models MCP Team.

---

Створено з ❤️ командою GitHub Models MCP
