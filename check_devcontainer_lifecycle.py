#!/usr/bin/env python3
"""
Перевірка lifecycle команд devcontainer.json
"""

import json
import subprocess
import sys
from pathlib import Path
import re


def load_devcontainer_config():
    """Завантажує devcontainer.json"""
    config_path = Path(
        "/workspaces/codespaces-models/.devcontainer/devcontainer.json")

    try:
        with open(config_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # Прибираємо коментарі
        content = re.sub(r'//.*', '', content)
        content = re.sub(r'/\*.*?\*/', '', content, flags=re.DOTALL)

        return json.loads(content)
    except Exception as e:
        print(f"❌ Помилка завантаження devcontainer.json: {e}")
        return {}


def check_lifecycle_commands(config):
    """Перевіряє lifecycle команди"""
    print("🔧 Перевірка lifecycle команд:")

    commands = {
        "onCreateCommand": "Виконується при створенні контейнера",
        "postCreateCommand": "Виконується після створення контейнера",
        "postStartCommand": "Виконується при кожному старті контейнера"
    }

    issues = []

    for cmd_name, description in commands.items():
        if cmd_name in config:
            cmd = config[cmd_name]
            print(f"\n📋 {cmd_name}: {description}")
            print(f"   Команда: {cmd}")

            # Перевірка існування файлів для onCreateCommand та postCreateCommand
            if cmd_name in ["onCreateCommand", "postCreateCommand"]:
                # Витягуємо шлях до скрипта
                if "${containerWorkspaceFolder}" in cmd:
                    script_path = cmd.replace(
                        "${containerWorkspaceFolder}", "/workspaces/codespaces-models")

                    if Path(script_path).exists():
                        print(f"   ✅ Скрипт існує: {script_path}")
                        # Перевіряємо права виконання
                        if Path(script_path).stat().st_mode & 0o111:
                            print(f"   ✅ Має права виконання")
                        else:
                            print(f"   ⚠️  Немає прав виконання")
                            issues.append(f"{cmd_name}: немає прав виконання")
                    else:
                        print(f"   ❌ Скрипт не існує: {script_path}")
                        issues.append(f"{cmd_name}: скрипт не існує")

            # Специфічна перевірка для postStartCommand
            if cmd_name == "postStartCommand":
                # Тестуємо команду
                try:
                    test_cmd = cmd.replace(
                        "${containerWorkspaceFolder}", "/workspaces/codespaces-models")
                    result = subprocess.run(
                        test_cmd,
                        shell=True,
                        capture_output=True,
                        text=True,
                        timeout=10
                    )

                    if result.returncode == 0:
                        print(f"   ✅ Команда виконується успішно")
                        print(f"      Вивід: {result.stdout.strip()}")
                    else:
                        print(
                            f"   ❌ Команда завершилася з помилкою: {result.stderr}")
                        issues.append(f"{cmd_name}: помилка виконання")

                except subprocess.TimeoutExpired:
                    print(f"   ⚠️  Команда перевищила таймаут")
                    issues.append(f"{cmd_name}: таймаут")
                except Exception as e:
                    print(f"   ❌ Помилка тестування: {e}")
                    issues.append(f"{cmd_name}: помилка тестування")
        else:
            print(f"\n📋 {cmd_name}: Не налаштовано")

    return issues


def analyze_command_structure(config):
    """Аналізує структуру команд на оптимальність"""
    print("\n🔍 Аналіз структури команд:")

    suggestions = []

    # Перевіряємо postStartCommand на складність
    if "postStartCommand" in config:
        cmd = config["postStartCommand"]

        # Перевіряємо довжину команди
        if len(cmd) > 200:
            print("   ⚠️  postStartCommand дуже довга")
            suggestions.append("Розгляньте винесення логіки в окремий скрипт")

        # Перевіряємо кількість операцій
        operations = cmd.count("&&") + cmd.count("||") + cmd.count(";")
        if operations > 3:
            print(
                f"   ⚠️  postStartCommand містить багато операцій: {operations}")
            suggestions.append("Розділіть складну логіку на кілька команд")

        # Перевіряємо наявність source команди
        if "source" in cmd:
            print("   ✅ Використовується source для завантаження .env")

        # Перевіряємо error handling
        if "2>/dev/null" in cmd or "|| true" in cmd:
            print("   ✅ Є обробка помилок")
        else:
            suggestions.append("Додайте обробку помилок (|| true)")

    return suggestions


def check_environment_setup(config):
    """Перевіряє налаштування середовища"""
    print("\n🌍 Перевірка налаштування середовища:")

    issues = []

    # Перевіряємо користувачів
    if "remoteUser" in config and "containerUser" in config:
        if config["remoteUser"] == config["containerUser"]:
            print(f"   ✅ Користувачі співпадають: {config['remoteUser']}")
        else:
            print(
                f"   ⚠️  Користувачі не співпадають: {config['remoteUser']} vs {config['containerUser']}")
            issues.append("Користувачі remote та container не співпадають")

    # Перевіряємо customizations
    if "customizations" in config:
        customizations = config["customizations"]

        if "codespaces" in customizations:
            codespaces_config = customizations["codespaces"]

            if "disableAutomaticConfiguration" in codespaces_config:
                disabled = codespaces_config["disableAutomaticConfiguration"]
                print(
                    f"   {'✅' if disabled else '⚠️ '} Автоматична конфігурація: {'вимкнена' if disabled else 'увімкнена'}")

            if "openFiles" in codespaces_config:
                files = codespaces_config["openFiles"]
                print(f"   ✅ Файли для автовідкриття: {', '.join(files)}")

        if "vscode" in customizations:
            vscode_config = customizations["vscode"]

            if "settings" in vscode_config:
                settings_count = len(vscode_config["settings"])
                print(f"   ✅ VS Code налаштувань: {settings_count}")

                if settings_count > 5:
                    issues.append(
                        "Багато налаштувань у devcontainer - розгляньте перенесення в .vscode/settings.json")

    return issues


def main():
    """Основна функція"""
    print("🔍 Детальна перевірка devcontainer.json lifecycle")
    print("=" * 60)

    # Завантажуємо конфігурацію
    config = load_devcontainer_config()
    if not config:
        return 1

    # Перевіряємо lifecycle команди
    lifecycle_issues = check_lifecycle_commands(config)

    # Аналізуємо структуру команд
    suggestions = analyze_command_structure(config)

    # Перевіряємо налаштування середовища
    env_issues = check_environment_setup(config)

    # Підсумок
    print("\n" + "=" * 60)
    print("📊 Підсумок перевірки:")

    all_issues = lifecycle_issues + env_issues

    if all_issues:
        print(f"\n⚠️  Знайдено проблем: {len(all_issues)}")
        for issue in all_issues:
            print(f"   • {issue}")
    else:
        print("\n✅ Критичних проблем не знайдено")

    if suggestions:
        print(f"\n💡 Рекомендації для покращення: {len(suggestions)}")
        for suggestion in suggestions:
            print(f"   • {suggestion}")

    print("\n🎯 Загальна оцінка:")
    if not all_issues and len(suggestions) <= 2:
        print("   ✅ Конфігурація в хорошому стані")
        return 0
    elif len(all_issues) <= 2:
        print("   ⚠️  Конфігурація потребує незначних покращень")
        return 0
    else:
        print("   ❌ Конфігурація потребує серйозних виправлень")
        return 1


if __name__ == "__main__":
    sys.exit(main())
