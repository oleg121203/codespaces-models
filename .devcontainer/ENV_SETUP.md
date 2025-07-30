# Налаштування змінних середовища для Dev Container

## GitHub Codespaces

В GitHub Codespaces змінна `GITHUB_TOKEN` автоматично доступна і не потребує додаткового налаштування.

## Локальна розробка

Для локальної розробки створіть файл `.env` в корені проекту:

```bash
GITHUB_TOKEN=your_github_token_here
```

**ВАЖЛИВО**: Ніколи не додавайте `.env` файл до git! Він вже включений в `.gitignore`.

## Конфігурація devcontainer.json

```jsonc
{
  "containerEnv": {
    "GITHUB_TOKEN": "${localEnv:GITHUB_TOKEN}"
  }
}
```

Це дозволяє:
- В Codespaces: використовувати автоматично доступний токен
- Локально: завантажувати токен з локального середовища або .env файлу

## Перевірка налаштування

```bash
# Перевірте наявність токену
echo "Token available: $([ -n "$GITHUB_TOKEN" ] && echo "Yes" || echo "No")"

# Тест GitHub API
curl -H "Authorization: Bearer $GITHUB_TOKEN" https://api.github.com/user

# Тест GitHub Models API
curl -H "Authorization: Bearer $GITHUB_TOKEN" https://models.inference.ai.azure.com/models
```
