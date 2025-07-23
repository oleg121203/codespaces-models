#!/bin/bash
# setup_dev_environment.sh - Налаштування середовища розробки
# Автор: GitHub Models MCP Team
# Дата: 23 липня 2025 року

# Кольори для виводу
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}🛠️ Налаштування середовища розробки GitHub Models MCP Server${NC}"
echo ""

# Перевірка VS Code
if ! command -v code &> /dev/null; then
    echo -e "${RED}❌ VS Code не знайдено. Встановіть VS Code для кращого досвіду розробки.${NC}"
else
    echo -e "${GREEN}✅ VS Code знайдено${NC}"

    # Встановлення рекомендованих розширень
    echo -e "${YELLOW}📦 Встановлення рекомендованих розширень VS Code...${NC}"
    
    # Python
    code --install-extension ms-python.python
    code --install-extension ms-python.vscode-pylance
    
    # Linting and formatting
    code --install-extension charliermarsh.ruff
    code --install-extension matangover.mypy
    
    # Git
    code --install-extension eamodio.gitlens
    
    # Markdown
    code --install-extension yzhang.markdown-all-in-one
    
    # TOML, JSON, YAML support
    code --install-extension tamasfe.even-better-toml
    code --install-extension redhat.vscode-yaml
    
    # Theme and icons
    code --install-extension pkief.material-icon-theme
    
    echo -e "${GREEN}✅ Розширення VS Code встановлено${NC}"
    
    # Створення директорії .vscode, якщо її немає
    mkdir -p .vscode
    
    # Створення рекомендованих розширень
    echo -e "${YELLOW}📝 Створення файлу extensions.json...${NC}"
    cat > .vscode/extensions.json << EOL
{
  "recommendations": [
    "ms-python.python",
    "ms-python.vscode-pylance",
    "charliermarsh.ruff",
    "matangover.mypy",
    "eamodio.gitlens",
    "yzhang.markdown-all-in-one",
    "tamasfe.even-better-toml",
    "redhat.vscode-yaml",
    "pkief.material-icon-theme"
  ]
}
EOL
    echo -e "${GREEN}✅ Файл extensions.json створено${NC}"
fi

# Встановлення pre-commit
echo -e "${YELLOW}📦 Встановлення pre-commit...${NC}"
pip install pre-commit
echo -e "${GREEN}✅ pre-commit встановлено${NC}"

# Створення .pre-commit-config.yaml, якщо його немає
if [ ! -f ".pre-commit-config.yaml" ]; then
    echo -e "${YELLOW}📝 Створення файлу .pre-commit-config.yaml...${NC}"
    cat > .pre-commit-config.yaml << EOL
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.5.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-toml
      - id: check-added-large-files

  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.1.9
    hooks:
      - id: ruff
        args: [ --fix ]
      - id: ruff-format

  - repo: https://github.com/pre-commit/mirrors-mypy
    rev: v1.8.0
    hooks:
      - id: mypy
        additional_dependencies: [types-requests]
EOL
    echo -e "${GREEN}✅ Файл .pre-commit-config.yaml створено${NC}"
fi

# Встановлення pre-commit hooks
echo -e "${YELLOW}📦 Встановлення pre-commit hooks...${NC}"
pre-commit install
echo -e "${GREEN}✅ pre-commit hooks встановлено${NC}"

# Встановлення проекту та залежностей
echo -e "${YELLOW}📦 Встановлення проекту та залежностей...${NC}"
make install-dev
echo -e "${GREEN}✅ Проект та залежності встановлено${NC}"

# Запуск форматування коду
echo -e "${YELLOW}🧹 Форматування коду...${NC}"
make format
echo -e "${GREEN}✅ Код відформатовано${NC}"

echo ""
echo -e "${CYAN}✨ Середовище розробки успішно налаштовано!${NC}"
echo -e "${BLUE}📋 Наступні кроки:${NC}"
echo -e "  1. ${YELLOW}Налаштуйте GITHUB_TOKEN:${NC} export GITHUB_TOKEN=your_token_here"
echo -e "  2. ${YELLOW}Запустіть сервер:${NC} ./run.sh server"
echo -e "  3. ${YELLOW}Або скористайтесь іншими командами:${NC} ./run.sh help"
echo ""
