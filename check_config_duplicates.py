#!/usr/bin/env python3
"""
Скрипт для перевірки дублювань у конфігураційних файлах
"""

import json
import re
from pathlib import Path
from typing import Dict, List, Set, Any


def load_json_with_comments(file_path: Path) -> Dict[str, Any]:
    """Завантажує JSON файл з коментарями"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # Прибираємо коментарі
        content = re.sub(r'//.*', '', content)
        content = re.sub(r'/\*.*?\*/', '', content, flags=re.DOTALL)

        return json.loads(content)
    except Exception as e:
        print(f"❌ Помилка завантаження {file_path}: {e}")
        return {}


def find_config_files() -> Dict[str, Path]:
    """Знаходить всі конфігураційні файли"""
    workspace = Path("/workspaces/codespaces-models")

    config_files = {
        "devcontainer": workspace / ".devcontainer" / "devcontainer.json",
        "vscode_settings": workspace / ".vscode" / "settings.json",
        "vscode_extensions": workspace / ".vscode" / "extensions.json",
        "vscode_launch": workspace / ".vscode" / "launch.json",
        "vscode_tasks": workspace / ".vscode" / "tasks.json",
        "pyrightconfig": workspace / "pyrightconfig.json",
        "package": workspace / "package.json",
        "mcp_package": workspace / "github-models-mcp-server" / "package.json",
    }

    return {name: path for name, path in config_files.items() if path.exists()}


def extract_settings(configs: Dict[str, Dict]) -> Dict[str, Set[str]]:
    """Витягує налаштування з конфігурацій"""
    settings_by_file = {}

    for file_name, config in configs.items():
        settings = set()

        def extract_keys(obj, prefix=""):
            if isinstance(obj, dict):
                for key, value in obj.items():
                    full_key = f"{prefix}.{key}" if prefix else key
                    settings.add(full_key)
                    extract_keys(value, full_key)
            elif isinstance(obj, list):
                for i, item in enumerate(obj):
                    extract_keys(item, f"{prefix}[{i}]")

        extract_keys(config)
        settings_by_file[file_name] = settings

    return settings_by_file


def find_duplicates(settings_by_file: Dict[str, Set[str]]) -> Dict[str, List[str]]:
    """Знаходить дублікати налаштувань"""
    duplicates = {}

    # Створюємо мапу: налаштування -> файли
    setting_to_files = {}
    for file_name, settings in settings_by_file.items():
        for setting in settings:
            if setting not in setting_to_files:
                setting_to_files[setting] = []
            setting_to_files[setting].append(file_name)

    # Знаходимо дублікати
    for setting, files in setting_to_files.items():
        if len(files) > 1:
            duplicates[setting] = files

    return duplicates


def check_extension_duplicates(configs: Dict[str, Dict]) -> List[str]:
    """Перевіряє дублікати розширень"""
    extensions = {}

    # З devcontainer.json
    if "devcontainer" in configs:
        vscode_config = configs["devcontainer"].get(
            "customizations", {}).get("vscode", {})
        if "extensions" in vscode_config:
            extensions["devcontainer"] = set(vscode_config["extensions"])

    # З extensions.json
    if "vscode_extensions" in configs:
        ext_config = configs["vscode_extensions"]
        if "recommendations" in ext_config:
            extensions["vscode_extensions"] = set(
                ext_config["recommendations"])

    duplicates = []
    if len(extensions) > 1:
        all_extensions = set()
        for source, ext_set in extensions.items():
            for ext in ext_set:
                if ext in all_extensions:
                    duplicates.append(f"Extension '{ext}' дублюється")
                all_extensions.add(ext)

    return duplicates


def main():
    """Основна функція"""
    print("🔍 Перевірка дублювань у конфігураційних файлах")
    print("=" * 60)

    # Знаходимо файли
    config_files = find_config_files()
    print(f"📁 Знайдено файлів: {len(config_files)}")
    for name, path in config_files.items():
        print(f"   ✅ {name}: {path.name}")

    # Завантажуємо конфігурації
    configs = {}
    for name, path in config_files.items():
        config = load_json_with_comments(path)
        if config:
            configs[name] = config

    print(f"\n📋 Завантажено конфігурацій: {len(configs)}")

    # Аналізуємо налаштування
    settings_by_file = extract_settings(configs)

    # Знаходимо дублікати
    duplicates = find_duplicates(settings_by_file)
    extension_duplicates = check_extension_duplicates(configs)

    print("\n" + "=" * 60)
    print("📊 Результати аналізу дублювань:")

    if duplicates:
        print(f"\n⚠️  Знайдено дублікатів налаштувань: {len(duplicates)}")
        for setting, files in duplicates.items():
            print(f"   🔄 '{setting}' в файлах: {', '.join(files)}")
    else:
        print("\n✅ Дублікатів налаштувань не знайдено")

    if extension_duplicates:
        print(
            f"\n⚠️  Знайдено дублікатів розширень: {len(extension_duplicates)}")
        for duplicate in extension_duplicates:
            print(f"   🔄 {duplicate}")
    else:
        print("\n✅ Дублікатів розширень не знайдено")

    # Специфічні перевірки
    print("\n📋 Специфічні перевірки:")

    # Python interpreter
    python_paths = []
    for name, config in configs.items():
        if "python.defaultInterpreterPath" in str(config):
            python_paths.append(name)

    if len(python_paths) > 1:
        print(
            f"   ⚠️  Python interpreter налаштовано в: {', '.join(python_paths)}")
    else:
        print("   ✅ Python interpreter налаштовано без дублювань")

    # Environment files
    env_files = []
    for name, config in configs.items():
        if "envFile" in str(config) or ".env" in str(config):
            env_files.append(name)

    if env_files:
        print(
            f"   ✅ Environment файли використовуються в: {', '.join(env_files)}")

    print("\n" + "=" * 60)
    print("🎯 Рекомендації:")
    print("   • Тримайте основні налаштування в .vscode/settings.json")
    print("   • Використовуйте devcontainer.json тільки для базових налаштувань")
    print("   • Уникайте дублювання розширень")
    print("   • Всі debug конфігурації - в launch.json")
    print("   • Всі задачі - в tasks.json")


if __name__ == "__main__":
    main()
