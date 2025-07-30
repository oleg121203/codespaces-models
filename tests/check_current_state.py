#!/usr/bin/env python3
"""
Перевірка поточного стану VS Code та MCP конфігурації
"""

import subprocess
import json
import os
from pathlib import Path


def check_vscode_extensions():
    """Перевірка встановлених VS Code розширень"""
    print("🔍 Перевірка VS Code розширень...")

    try:
        result = subprocess.run(['code', '--list-extensions', '--show-versions'],
                                capture_output=True, text=True)
        extensions = result.stdout.strip().split('\n') if result.stdout.strip() else []

        copilot_extensions = [
            ext for ext in extensions if 'copilot' in ext.lower()]
        mcp_extensions = [ext for ext in extensions if 'mcp' in ext.lower()]
        github_models_extensions = [ext for ext in extensions if 'github-models' in ext.lower()]

        print(f"📦 Загалом розширень: {len(extensions)}")
        print(f"🤖 Copilot розширення:")
        for ext in copilot_extensions:
            print(f"   • {ext}")

        print(f"🔌 MCP розширення:")
        if mcp_extensions:
            for ext in mcp_extensions:
                print(f"   • {ext}")
        else:
            print("   • Жодного не знайдено")

        print(f"🏗️ GitHub Models розширення:")
        if github_models_extensions:
            for ext in github_models_extensions:
                print(f"   • {ext}")
        else:
            print("   • Жодного не знайдено")

        return copilot_extensions, mcp_extensions, github_models_extensions

    except Exception as e:
        print(f"❌ Помилка перевірки розширень: {e}")
        return [], [], []


def check_vscode_settings():
    """Перевірка налаштувань VS Code"""
    print("\n🔍 Перевірка налаштувань VS Code...")

    settings_path = Path("/workspaces/codespaces-models/.vscode/settings.json")
    if not settings_path.exists():
        print("❌ settings.json не знайдено")
        return False

    try:
        with open(settings_path) as f:
            content = f.read()

        # Видаляємо коментарі для аналізу
        lines = []
        for line in content.split('\n'):
            if not line.strip().startswith('//'):
                lines.append(line)
        clean_content = '\n'.join(lines)

        config = json.loads(clean_content)

        # Перевірка налаштувань Copilot
        copilot_disabled = (
            config.get("github.copilot.enable", {}).get("*") == False and
            config.get("github.copilot.editor.enableAutoCompletions") == False and
            config.get("github.copilot-chat.enable") == False
        )

        # Перевірка MCP налаштувань
        mcp_configured = (
            "mcp.servers" in config or
            "copilot-mcp.mcpServers" in config
        )

        print(
            f"🤖 Оригінальний Copilot відключений: {'✅' if copilot_disabled else '❌'}")
        print(f"🔌 MCP сервери налаштовані: {'✅' if mcp_configured else '❌'}")

        if "copilot-mcp.interceptMode" in config:
            print(
                f"🔄 MCP режим перехоплення: {config['copilot-mcp.interceptMode']}")

        return True

    except Exception as e:
        print(f"❌ Помилка аналізу settings.json: {e}")
        return False


def check_devcontainer_config():
    """Перевірка devcontainer конфігурації"""
    print("\n🔍 Перевірка devcontainer конфігурації...")

    devcontainer_path = Path(
        "/workspaces/codespaces-models/.devcontainer/devcontainer.json")
    if not devcontainer_path.exists():
        print("❌ devcontainer.json не знайдено")
        return False

    try:
        with open(devcontainer_path) as f:
            config = json.load(f)

        # Перевірка автоматичних команд
        has_post_create = "postCreateCommand" in config
        post_create_cmd = config.get("postCreateCommand", "")

        print(f"📦 postCreateCommand: {'✅' if has_post_create else '❌'}")
        if has_post_create:
            print(f"   Command: {post_create_cmd}")

        # Перевірка розширень
        vscode_extensions = config.get("customizations", {}).get(
            "vscode", {}).get("extensions", [])
        print(f"🔌 Автоматичні розширення: {len(vscode_extensions)}")
        for ext in vscode_extensions:
            print(f"   • {ext}")

        return True

    except Exception as e:
        print(f"❌ Помилка аналізу devcontainer.json: {e}")
        return False


def check_setup_script():
    """Перевірка setup скрипту"""
    print("\n🔍 Перевірка setup скрипту...")

    setup_path = Path("/workspaces/codespaces-models/setup_mcp_enhanced.sh")
    if not setup_path.exists():
        print("❌ setup_mcp_enhanced.sh не знайдено")
        return False

    print(f"✅ Setup скрипт існує: {setup_path}")

    # Перевірка executable права
    is_executable = os.access(setup_path, os.X_OK)
    print(f"🔧 Executable права: {'✅' if is_executable else '❌'}")

    if not is_executable:
        print("💡 Виконайте: chmod +x setup_mcp_enhanced.sh")

    return True


def main():
    """Головна функція"""
    print("🔍 Перевірка стану MCP конфігурації після rebuild\n")

    # Перевірки
    copilot_exts, mcp_exts, github_models_exts = check_vscode_extensions()
    vscode_ok = check_vscode_settings()
    devcontainer_ok = check_devcontainer_config()
    setup_ok = check_setup_script()

    print("\n" + "="*60)
    print("📊 ПІДСУМОК")
    print("="*60)

    # Аналіз поточного стану
    original_copilot_active = len(copilot_exts) > 0
    mcp_extension_active = len(mcp_exts) > 0
    github_models_active = len(github_models_exts) > 0

    print(
        f"🤖 Оригінальний Copilot активний: {'✅ ТАК' if original_copilot_active else '❌ НІ'}")
    print(
        f"🔌 MCP розширення активне: {'✅ ТАК' if mcp_extension_active else '❌ НІ'}")
    print(
        f"🏗️ GitHub Models розширення активне: {'✅ ТАК' if github_models_active else '❌ НІ'}")

    print(f"\n🔄 ПРИ REBUILD:")
    print(f"   • Автоматично виконається: setup_mcp_enhanced.sh")
    print(f"   • Оригінальний Copilot буде відключений через settings.json")
    print(f"   • MCP Enhanced розширення автоматично встановиться")
    print(f"   • GitHub токен збережеться в .env")

    print(f"\n🎯 ПОТОЧНИЙ СТАН:")
    if mcp_extension_active and github_models_active:
        print("   📍 Зараз працюють обидва MCP розширення:")
        print("   🔹 MCP Enhanced (copilot-mcp-enhanced)")
        print("   � GitHub Models MCP (github-models-mcp-extension)")
    elif mcp_extension_active:
        print("   📍 Зараз працює MCP Enhanced розширення")
    elif github_models_active:
        print("   📍 Зараз працює GitHub Models MCP розширення")
    elif original_copilot_active:
        print("   📍 Зараз працює оригінальний GitHub Copilot")
        print("   💡 Для активації MCP виконайте: ./setup_mcp_enhanced.sh")
    else:
        print("   📍 Жодне Copilot розширення не активне")

    return True


if __name__ == "__main__":
    main()
