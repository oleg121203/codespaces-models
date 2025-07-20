#!/usr/bin/env python3
"""
Тест для перевірки нової модульної структури GitHub Models MCP Server
"""

import sys
import os
from pathlib import Path

# Додаємо шлях до пакету
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))


def test_module_imports():
    """Тестує імпорт основних модулів."""
    print("🧪 Тестування імпортів модулів...")

    try:
        # Тест основного пакету
        import github_models_mcp
        print("✅ github_models_mcp package imported successfully")

        # Тест core модуля
        from github_models_mcp.core.server import MCPServer
        print("✅ MCPServer imported successfully")

        # Тест models модуля
        from github_models_mcp.models.github_models import GitHubModelsClient
        print("✅ GitHubModelsClient imported successfully")

        # Тест agents модуля
        from github_models_mcp.agents.reasoning_agent import ReasoningAgent
        print("✅ ReasoningAgent imported successfully")

        # Тест config модуля
        from github_models_mcp.config.settings import config
        print("✅ Config imported successfully")

        # Тест utils модуля
        from github_models_mcp.utils.helpers import setup_logging
        print("✅ Helpers imported successfully")

        # Тест CLI модуля
        from github_models_mcp.cli.client import MCPCLIClient
        print("✅ CLI Client imported successfully")

        return True

    except ImportError as e:
        print(f"❌ Import error: {e}")
        return False


def test_package_structure():
    """Тестує структуру пакету."""
    print("\n📁 Тестування структури пакету...")

    expected_structure = [
        "github_models_mcp/__init__.py",
        "github_models_mcp/core/__init__.py",
        "github_models_mcp/core/server.py",
        "github_models_mcp/models/__init__.py",
        "github_models_mcp/models/github_models.py",
        "github_models_mcp/agents/__init__.py",
        "github_models_mcp/agents/reasoning_agent.py",
        "github_models_mcp/cli/__init__.py",
        "github_models_mcp/cli/client.py",
        "github_models_mcp/config/__init__.py",
        "github_models_mcp/config/settings.py",
        "github_models_mcp/utils/__init__.py",
        "github_models_mcp/utils/helpers.py",
        "scripts/start_server.py",
        "scripts/start_cli.py",
        "tests/simple_test.py",
        "tests/test_server.py",
        "examples/demo.py",
        "setup.py",
        "requirements.txt",
    ]

    missing_files = []
    for file_path in expected_structure:
        full_path = project_root / file_path
        if not full_path.exists():
            missing_files.append(file_path)
        else:
            print(f"✅ {file_path}")

    if missing_files:
        print(f"\n❌ Missing files:")
        for file_path in missing_files:
            print(f"   - {file_path}")
        return False

    print("✅ All expected files are present")
    return True


def test_config_functionality():
    """Тестує функціональність конфігурації."""
    print("\n⚙️ Тестування конфігурації...")

    try:
        from github_models_mcp.config.settings import Config

        # Створюємо тестову конфігурацію
        config = Config()

        # Тестуємо базові методи
        config.set("test_key", "test_value")
        value = config.get("test_key")

        if value == "test_value":
            print("✅ Config set/get works")
        else:
            print("❌ Config set/get failed")
            return False

        # Тестуємо default values
        default_model = config.default_model
        if default_model:
            print(f"✅ Default model: {default_model}")
        else:
            print("❌ Default model not found")
            return False

        return True

    except Exception as e:
        print(f"❌ Config test error: {e}")
        return False


def test_utilities():
    """Тестує утиліти."""
    print("\n🔧 Тестування утиліт...")

    try:
        from github_models_mcp.utils.helpers import (
            get_project_root,
            is_code_file,
            get_language_from_extension,
            validate_github_token
        )

        # Тест get_project_root
        root = get_project_root()
        if root.exists():
            print("✅ get_project_root works")
        else:
            print("❌ get_project_root failed")
            return False

        # Тест is_code_file
        if is_code_file("test.py") and not is_code_file("test.xyz"):
            print("✅ is_code_file works")
        else:
            print("❌ is_code_file failed")
            return False

        # Тест get_language_from_extension
        lang = get_language_from_extension("test.py")
        if lang == "python":
            print("✅ get_language_from_extension works")
        else:
            print("❌ get_language_from_extension failed")
            return False

        # Тест validate_github_token
        if not validate_github_token("invalid") and not validate_github_token(""):
            print("✅ validate_github_token works")
        else:
            print("❌ validate_github_token failed")
            return False

        return True

    except Exception as e:
        print(f"❌ Utilities test error: {e}")
        return False


def test_entry_points():
    """Тестує точки входу."""
    print("\n🚀 Тестування точок входу...")

    entry_points = [
        "scripts/start_server.py",
        "scripts/start_cli.py"
    ]

    for script in entry_points:
        script_path = project_root / script
        if script_path.exists():
            print(f"✅ {script} exists")
        else:
            print(f"❌ {script} missing")
            return False

    return True


def main():
    """Основна функція тестування."""
    print("🎯 GitHub Models MCP Server - Structure Validation")
    print("=" * 60)

    tests = [
        ("Module Imports", test_module_imports),
        ("Package Structure", test_package_structure),
        ("Config Functionality", test_config_functionality),
        ("Utilities", test_utilities),
        ("Entry Points", test_entry_points),
    ]

    passed = 0
    total = len(tests)

    for test_name, test_func in tests:
        print(f"\n📋 Running: {test_name}")
        print("-" * 40)

        if test_func():
            passed += 1
            print(f"✅ {test_name} PASSED")
        else:
            print(f"❌ {test_name} FAILED")

    print("\n" + "=" * 60)
    print(f"📊 Test Results: {passed}/{total} passed")

    if passed == total:
        print("🎉 All tests passed! Refactoring successful!")
        return 0
    else:
        print("⚠️ Some tests failed. Please check the issues above.")
        return 1


if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
