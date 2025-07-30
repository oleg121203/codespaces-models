# 🔄 Міграція з AWS на GitHub: Повна інструкція

## 📋 Огляд змін

Ваш проект успішно переведено з AWS-орієнтованого деплоймента на GitHub-орієнтований підхід. Ось основні зміни:

### ❌ Що було видалено/замінено:
- AWS EKS кластер → GitHub Actions + Docker
- AWS Terraform конфігурація → GitHub Container Registry
- AWS Load Balancer → Docker Compose networking
- AWS RDS → Локальні контейнери Redis/Qdrant
- Helm charts → Docker Compose файли
- kubectl конфігурація → Docker commands

### ✅ Що додано:
- **GitHub Actions Workflow** (`.github/workflows/deploy-production.yml`)
- **GitHub Container Registry** для Docker образів
- **GitHub Pages** для документації 
- **Docker Compose** конфігурації для dev/prod
- **Автоматичний CI/CD pipeline**
- **Comprehensive deployment guide**

---

## 🚀 Новий процес деплоймента

### 1. Автоматичний деплоймент (Рекомендовано)
```bash
# Будь-який push в main гілку автоматично запускає:
git push origin main
```

**Що відбувається:**
1. 🏗️ **Build**: Docker образ збирається та залівається в GitHub Container Registry
2. 🧪 **Test**: Запускаються автоматичні тести
3. 📖 **Deploy Docs**: Документація деплоїться в GitHub Pages
4. 🐳 **Container**: Готовий образ доступний для використання

### 2. Ручний деплоймент
```bash
# Запуск workflow вручну
gh workflow run "🚀 Production Deployment" --ref main
```

### 3. Локальна розробка
```bash
# Розробка з hot-reload
docker-compose -f docker-compose.dev.yml up -d

# Перегляд логів
docker-compose logs -f models-mcp-server
```

### 4. Production деплоймент на вашому сервері
```bash
# 1. Завантажити production конфігурацію
curl -o docker-compose.yml https://raw.githubusercontent.com/oleg121203/codespaces-models/main/docker-compose.prod.template.yml

# 2. Встановити змінні середовища (опціонально)
export REDIS_URL="redis://your-external-redis:6379"
export QDRANT_URL="http://your-external-qdrant:6333"

# 3. Запустити сервіси
docker-compose up -d

# 4. Перевірити статус
docker-compose ps
docker-compose logs -f models-mcp-server
```

---

## 📊 Порівняння: Було vs Стало

| Аспект | AWS (Було) | GitHub (Стало) |
|--------|------------|----------------|
| **Infra** | EKS кластер | Docker контейнери |
| **CI/CD** | Terraform + kubectl | GitHub Actions |
| **Образи** | ECR | GitHub Container Registry |
| **Docs** | S3 + CloudFront | GitHub Pages |
| **Scaling** | Kubernetes HPA | Docker Compose + Watchtower |
| **Monitoring** | Prometheus + Grafana | Health checks + Logs |
| **Вартість** | 💰💰💰 Висока | 💰 Безкоштовно/Низька |
| **Складність** | 🔥🔥🔥 Висока | 🔥 Низька |

---

## 🔗 Важливі посилання

### GitHub Resources:
- **📦 Repository**: https://github.com/oleg121203/codespaces-models
- **🐳 Container Registry**: https://github.com/oleg121203/codespaces-models/pkgs/container/models-mcp-server
- **📖 Documentation**: https://oleg121203.github.io/codespaces-models
- **🔄 Actions**: https://github.com/oleg121203/codespaces-models/actions

### Локальні endpoints:
- **API**: http://localhost:8080
- **Health Check**: http://localhost:8080/health
- **Metrics**: http://localhost:8080/metrics
- **Redis**: localhost:6379
- **Qdrant**: http://localhost:6333

---

## ⚙️ Конфігурація

### Environment Variables:
```bash
# Production
NODE_ENV=production
LOG_LEVEL=info
REDIS_URL=redis://redis:6379
QDRANT_URL=http://qdrant:6333

# Development  
NODE_ENV=development
LOG_LEVEL=debug
REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333
```

### Docker Commands:
```bash
# Запуск production
docker-compose -f docker-compose.prod.template.yml up -d

# Запуск development
docker-compose -f docker-compose.dev.yml up -d

# Перегляд логів
docker-compose logs -f

# Зупинка
docker-compose down

# Очищення
docker-compose down -v --remove-orphans
```

---

## 🔧 Налаштування GitHub

### 1. Увімкнути GitHub Pages:
```bash
# Автоматично увімкнено через workflow
# Доступно на: https://oleg121203.github.io/codespaces-models
```

### 2. Налаштувати secrets (якщо потрібно):
```bash
# Додати в Settings → Secrets and variables → Actions
DOCKER_REGISTRY_TOKEN=ghp_xxxxxxxxxxxx
PRODUCTION_SERVER_HOST=your.server.com
PRODUCTION_SERVER_USER=deploy
```

### 3. Налаштувати custom domain (опціонально):
```bash
# В Settings → Pages → Custom domain
echo "your-domain.com" > models-mcp-server/docs/CNAME
git add . && git commit -m "Add custom domain" && git push
```

---

## 🐛 Troubleshooting

### Проблема: Workflow не запускається
```bash
# Перевірити статус
gh workflow list
gh run list --limit 5

# Запустити вручну
gh workflow run "🚀 Production Deployment"
```

### Проблема: Docker образ не завантажується
```bash
# Перевірити логи збірки
gh run view --log

# Перевірити доступність образу
docker pull ghcr.io/oleg121203/codespaces-models/models-mcp-server:latest
```

### Проблема: Контейнер не стартує
```bash
# Перевірити логи
docker-compose logs models-mcp-server

# Перевірити health checks
docker-compose ps
```

### Проблема: Порти зайняті
```bash
# Змінити порти в docker-compose.yml
ports:
  - "8081:8080"  # Змінити зовнішній порт
```

---

## 📈 Моніторинг та логи

### Health Checks:
```bash
# API health
curl http://localhost:8080/health

# Container health
docker-compose ps

# Service status
curl http://localhost:8080/status
```

### Логи:
```bash
# Всі сервіси
docker-compose logs -f

# Конкретний сервіс
docker-compose logs -f models-mcp-server

# З timestamp
docker-compose logs -f -t

# Останні N рядків
docker-compose logs --tail=100 -f
```

### Метрики:
```bash
# Prometheus метрики
curl http://localhost:8080/metrics

# Docker статистика
docker stats

# Compose статистика
docker-compose top
```

---

## 🎯 Переваги нового підходу

### ✅ Pros:
- **💰 Безкоштовно**: GitHub Actions та Container Registry безкоштовні для public repos
- **🚀 Простота**: Менше складних конфігурацій та залежностей  
- **⚡ Швидкість**: Швидший CI/CD без overhead Kubernetes
- **🔧 Портативність**: Легко розгорнути на будь-якому сервері з Docker
- **📖 Документація**: Автоматична генерація та хостинг документації
- **🔄 Автоматизація**: Повністю автоматизований pipeline
- **🐳 Стандартизація**: Використання Docker стандартів

### ⚠️ Considerations:
- **📊 Scaling**: Потребує ручного масштабування (або Docker Swarm/Kubernetes)
- **🔍 Monitoring**: Базовий моніторинг (можна додати Prometheus)
- **🌐 Load Balancing**: Потребує зовнішній load balancer для HA

---

## 🚀 Наступні кроки

1. **✅ Перевірити**: Workflow відпрацював успішно
2. **🧪 Протестувати**: Запустити локально з docker-compose
3. **🌐 Налаштувати**: Production сервер з вашими даними
4. **📊 Додати**: Додатковий моніторинг та алерти
5. **🔒 Забезпечити**: SSL сертифікати та security
6. **📈 Оптимізувати**: Performance tuning та caching

---

## 💡 Додаткові можливості

### Scaling з Docker Swarm:
```bash
# Ініціалізувати swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.prod.template.yml models-mcp

# Scale сервіс
docker service scale models-mcp_models-mcp-server=3
```

### Додати Prometheus моніторинг:
```yaml
# Додати в docker-compose.yml
prometheus:
  image: prom/prometheus
  ports:
    - "9090:9090"
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml

grafana:
  image: grafana/grafana
  ports:
    - "3000:3000"
```

### Автоматичні бекапи:
```bash
# Cron job для бекапів
0 2 * * * docker-compose exec redis redis-cli --rdb /backup/redis-$(date +%Y%m%d).rdb
0 2 * * * docker-compose exec qdrant tar -czf /backup/qdrant-$(date +%Y%m%d).tar.gz /qdrant/storage
```

---

**🎉 Вітаємо! Ваш проект тепер використовує сучасний GitHub-орієнтований workflow!**
