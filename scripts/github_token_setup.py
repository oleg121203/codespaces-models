#!/usr/bin/env python3
"""Setup GitHub Personal Access Token for full repositories access."""

import os
import sys
import json
import webbrowser
import time
from pathlib import Path
from getpass import getpass
from typing import Dict, List, Optional, Set, Tuple, Union, Any

try:
    import requests
    from dotenv import load_dotenv
except ImportError:
    print("❌ Необходимые зависимости не установлены")
    print("📦 Установите их командой: pip install requests python-dotenv")
    sys.exit(1)

# Загружаем существующие переменные окружения
load_dotenv()

# Определяем необходимые разрешения
REQUIRED_SCOPES = {
    "repo": "Полный доступ к репозиториям (приватным и публичным)",
    "workflow": "Доступ к GitHub Actions workflows",
    "admin:org": "Полный доступ к управлению организацией",
    "delete_repo": "Разрешение на удаление репозиториев",
    "user": "Доступ к данным пользователя",
}


def verify_token(token: str) -> Tuple[bool, Dict[str, Any], Set[str]]:
    """
    Проверяет работоспособность токена и его разрешения.

    Args:
        token: GitHub Personal Access Token

    Returns:
        Tuple содержащий:
        - булево значение успешности проверки
        - словарь с данными пользователя
        - множество доступных разрешений
    """
    url = "https://api.github.com/user"
    headers = {
        "Authorization": f"token {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    try:
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()

        user_data = response.json()
        print(f"✅ Токен подтвержден для пользователя: {user_data['login']}")

        # Проверяем разрешения
        scopes_str = response.headers.get("X-OAuth-Scopes", "")
        scopes = set(s.strip() for s in scopes_str.split(",") if s.strip())

        print(
            f"📋 Разрешения токена: {', '.join(scopes) if scopes else 'Нет разрешений'}")

        # Проверяем обязательные разрешения
        missing_scopes = []
        for scope in ["repo"]:
            if scope not in scopes:
                missing_scopes.append(scope)

        if missing_scopes:
            print(
                f"⚠️ Внимание! Токен не имеет следующих необходимых разрешений: {', '.join(missing_scopes)}")

        return len(missing_scopes) == 0, user_data, scopes

    except requests.exceptions.RequestException as e:
        print(f"❌ Ошибка при проверке токена: {str(e)}")
        return False, {}, set()


def check_repo_access(token: str, repos: List[str]) -> Dict[str, bool]:
    """
    Проверяет доступ к указанным репозиториям.

    Args:
        token: GitHub Personal Access Token
        repos: Список репозиториев в формате "owner/repo"

    Returns:
        Словарь с результатами проверки для каждого репозитория
    """
    headers = {
        "Authorization": f"token {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    results = {}

    for repo in repos:
        url = f"https://api.github.com/repos/{repo}"
        try:
            response = requests.get(url, headers=headers, timeout=10)
            has_access = response.status_code == 200
            results[repo] = has_access

            if has_access:
                print(f"✅ Доступ к репозиторию {repo} подтвержден")
            else:
                print(
                    f"❌ Нет доступа к репозиторию {repo}: {response.status_code}")

        except requests.exceptions.RequestException as e:
            print(f"❌ Ошибка при проверке доступа к {repo}: {str(e)}")
            results[repo] = False

    return results


def get_user_repos(token: str, max_pages: int = 3) -> List[Dict[str, Any]]:
    """
    Получает список репозиториев пользователя.

    Args:
        token: GitHub Personal Access Token
        max_pages: Максимальное количество страниц для загрузки (по 30 репозиториев на страницу)

    Returns:
        Список репозиториев
    """
    url = "https://api.github.com/user/repos"
    headers = {
        "Authorization": f"token {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }
    params = {
        "per_page": 30,
        "sort": "updated",
        "affiliation": "owner,collaborator,organization_member"
    }

    all_repos = []

    try:
        for page in range(1, max_pages + 1):
            params["page"] = page
            response = requests.get(
                url, headers=headers, params=params, timeout=10)
            response.raise_for_status()

            repos = response.json()
            all_repos.extend(repos)

            # Если это последняя страница, выходим из цикла
            if len(repos) < params["per_page"]:
                break

        print(f"📊 Получено {len(all_repos)} репозиториев")
        return all_repos

    except requests.exceptions.RequestException as e:
        print(f"❌ Ошибка при получении списка репозиториев: {str(e)}")
        return []


def update_env_file(token: str, env_path: Optional[Path] = None) -> None:
    """
    Обновляет .env файл с GitHub токеном.

    Args:
        token: GitHub Personal Access Token
        env_path: Путь к .env файлу (по умолчанию - корень проекта)
    """
    if env_path is None:
        env_path = Path(__file__).parent / ".env"

    # Читаем существующий .env файл
    env_vars = {}
    if env_path.exists():
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, value = line.split("=", 1)
                    env_vars[key.strip()] = value.strip()

    # Обновляем токен
    env_vars["GITHUB_TOKEN"] = token

    # Записываем обратно
    with open(env_path, "w", encoding="utf-8") as f:
        f.write("# GitHub Personal Access Token for repository access\n")
        f.write(f"GITHUB_TOKEN={token}\n")

        # Сохраняем другие переменные
        for key, value in env_vars.items():
            if key != "GITHUB_TOKEN":
                f.write(f"{key}={value}\n")

    print(f"✅ Обновлен файл {env_path}")


def setup_gitignore(gitignore_path: Optional[Path] = None) -> None:
    """
    Обеспечивает добавление .env в .gitignore.

    Args:
        gitignore_path: Путь к .gitignore файлу (по умолчанию - корень проекта)
    """
    if gitignore_path is None:
        gitignore_path = Path(__file__).parent / ".gitignore"

    env_entry = ".env"

    if gitignore_path.exists():
        content = gitignore_path.read_text(encoding="utf-8")
        if env_entry not in content.split('\n'):
            with open(gitignore_path, "a", encoding="utf-8") as f:
                f.write("\n# Environment variables\n.env\n")
            print("✅ Добавлен .env в .gitignore")
    else:
        with open(gitignore_path, "w", encoding="utf-8") as f:
            f.write("# Environment variables\n.env\n")
        print("✅ Создан .gitignore с записью .env")


def encrypt_token(token: str, password: str) -> str:
    """
    Простое шифрование токена (для демонстрации).
    В реальном проекте используйте более надежные методы шифрования.

    Args:
        token: токен для шифрования
        password: пароль для шифрования

    Returns:
        Зашифрованный токен (в base64)
    """
    import base64
    from hashlib import sha256
    import hmac

    key = sha256(password.encode()).digest()
    encrypted = hmac.new(key, token.encode(), sha256).digest()
    return base64.b64encode(encrypted).decode()


def open_token_page() -> None:
    """Открывает страницу создания токена GitHub в браузере."""
    token_url = "https://github.com/settings/tokens/new"

    print(f"\n🌐 Открываю страницу создания токена в браузере: {token_url}")
    try:
        webbrowser.open(token_url)
    except Exception as e:
        print(f"⚠️ Не удалось открыть браузер: {str(e)}")
        print(f"Пожалуйста, откройте вручную: {token_url}")

    print("\n📝 На странице GitHub:")
    print("1️⃣ Введите название токена: 'Full Repository Access'")
    print("2️⃣ Установите срок действия токена (рекомендуется: 90 дней)")
    print("3️⃣ Выберите необходимые разрешения:")

    for scope, description in REQUIRED_SCOPES.items():
        print(f"   ✓ {scope} - {description}")

    print("4️⃣ Нажмите 'Generate token'")
    print("5️⃣ Скопируйте сгенерированный токен (он больше не будет показан!)")


def test_repo_operations(token: str, test_repo: str) -> bool:
    """
    Тестирует основные операции с репозиторием.

    Args:
        token: GitHub Personal Access Token
        test_repo: Репозиторий для тестирования в формате "owner/repo"

    Returns:
        True если все тесты прошли успешно, иначе False
    """
    headers = {
        "Authorization": f"token {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    print(f"\n🧪 Тестирование операций с репозиторием {test_repo}...")

    # 1. Получение информации о репозитории
    try:
        repo_url = f"https://api.github.com/repos/{test_repo}"
        response = requests.get(repo_url, headers=headers, timeout=10)
        response.raise_for_status()
        print(f"✅ Получение информации о репозитории: успешно")
    except Exception as e:
        print(f"❌ Получение информации о репозитории: ошибка - {str(e)}")
        return False

    # 2. Получение списка issues
    try:
        issues_url = f"https://api.github.com/repos/{test_repo}/issues"
        response = requests.get(issues_url, headers=headers, timeout=10)
        response.raise_for_status()
        print(f"✅ Получение списка issues: успешно")
    except Exception as e:
        print(f"❌ Получение списка issues: ошибка - {str(e)}")
        return False

    # 3. Получение списка branches
    try:
        branches_url = f"https://api.github.com/repos/{test_repo}/branches"
        response = requests.get(branches_url, headers=headers, timeout=10)
        response.raise_for_status()
        print(f"✅ Получение списка веток: успешно")
    except Exception as e:
        print(f"❌ Получение списка веток: ошибка - {str(e)}")
        return False

    return True


def main() -> None:
    """Основная функция программы."""
    print("🔐 Настройка GitHub токена для полного доступа к репозиториям")
    print("=" * 60)

    # Проверяем, есть ли уже токен в окружении
    existing_token = os.environ.get("GITHUB_TOKEN")
    use_existing = False

    if existing_token:
        print("ℹ️  Найден существующий GITHUB_TOKEN в окружении")
        success, user_data, scopes = verify_token(existing_token)

        if success:
            use_existing = input(
                "Использовать существующий токен? [Y/n]: ").lower() != "n"
            if use_existing:
                token = existing_token
                print(
                    f"ℹ️  Используем существующий токен для пользователя {user_data.get('login')}")

    if not use_existing:
        print("\n📝 Создание нового GitHub Personal Access Token")
        print("Токен требует следующих разрешений:")

        for scope, description in REQUIRED_SCOPES.items():
            print(f"  ✓ {scope} - {description}")

        # Открываем страницу создания токена
        open_token_page()

        # Запрашиваем токен
        token = getpass("\n🔑 Введите сгенерированный токен: ")

        if not token:
            print("❌ Токен не введен. Завершение работы.")
            sys.exit(1)

    # Верифицируем токен
    success, user_data, scopes = verify_token(token)

    if not success:
        print(
            "⚠️ Токен имеет не все необходимые разрешения. Продолжить? [y/N]:", end=" ")
        if input().lower() != "y":
            print("❌ Настройка прервана пользователем.")
            sys.exit(1)

    # Получаем список репозиториев пользователя
    print("\n🔍 Получение списка доступных репозиториев...")
    repos = get_user_repos(token)

    if repos:
        sample_repos = [repo["full_name"] for repo in repos[:3]]
        print(f"📋 Примеры доступных репозиториев: {', '.join(sample_repos)}")

        # Тестируем операции с первым репозиторием
        if sample_repos:
            test_repo = sample_repos[0]
            test_repo_operations(token, test_repo)

    # Обновляем .env файл
    update_env_file(token)

    # Добавляем .env в .gitignore
    setup_gitignore()

    print("\n✅ Настройка завершена!")
    print("Теперь вы можете использовать токен в ваших скриптах:")
    print("  - Через переменную окружения: $GITHUB_TOKEN")
    print("  - Через файл .env: автоматически загружается")

    # Показываем пример использования
    print("\n📚 Пример использования:")
    print("# Клонирование приватного репозитория")
    print(
        "git clone https://${GITHUB_TOKEN}@github.com/username/private-repo.git")
    print("\n# Использование в Python")
    print("import os")
    print("import requests")
    print("from dotenv import load_dotenv")
    print("\nload_dotenv()")
    print("token = os.getenv('GITHUB_TOKEN')")
    print("headers = {'Authorization': f'token {token}'}")
    print("response = requests.get('https://api.github.com/user/repos', headers=headers)")


if __name__ == "__main__":
    main()
