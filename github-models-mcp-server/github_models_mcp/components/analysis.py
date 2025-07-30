"""
Компонент аналізу для різних типів аналітичних завдань.

Підтримує:
- Аналіз коду
- Аналіз тексту
- Аналіз структури
- Аналіз продуктивності
- Аналіз безпеки
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any

from .base import BaseComponent, ComponentResult, ComponentType


class AnalysisType(Enum):
    """Типи аналізу."""
    CODE = "code"                    # Аналіз коду
    TEXT = "text"                    # Аналіз тексту
    STRUCTURE = "structure"          # Структурний аналіз
    PERFORMANCE = "performance"      # Аналіз продуктивності
    SECURITY = "security"            # Аналіз безпеки
    QUALITY = "quality"              # Аналіз якості
    DEPENDENCY = "dependency"        # Аналіз залежностей
    PATTERN = "pattern"              # Аналіз патернів
    COMPLEXITY = "complexity"        # Аналіз складності


@dataclass
class AnalysisRequest:
    """Запит для аналізу."""
    content: str
    analysis_type: AnalysisType
    target_language: str | None = None
    analysis_depth: str = "medium"  # shallow, medium, deep
    focus_areas: list[str] = field(default_factory=list)
    exclude_patterns: list[str] = field(default_factory=list)
    custom_rules: dict[str, Any] = field(default_factory=dict)
    model_preference: str | None = None
    parameters: dict[str, Any] = field(default_factory=dict)


@dataclass
class AnalysisIssue:
    """Проблема знайдена під час аналізу."""
    severity: str  # critical, major, minor, info
    category: str
    description: str
    location: str | None = None
    line_number: int | None = None
    suggestion: str | None = None
    confidence: float = 0.8


@dataclass
class AnalysisMetrics:
    """Метрики аналізу."""
    lines_of_code: int = 0
    complexity_score: float = 0.0
    maintainability_index: float = 0.0
    test_coverage: float = 0.0
    custom_metrics: dict[str, float] = field(default_factory=dict)


@dataclass
class AnalysisResult:
    """Результат аналізу."""
    summary: str
    issues: list[AnalysisIssue]
    metrics: AnalysisMetrics
    recommendations: list[str]
    analysis_type: AnalysisType
    confidence: float = 0.8


class AnalysisComponent(BaseComponent):
    """
    Компонент аналізу для різних типів аналітичних завдань.

    Може бути підключений до агентів для додавання спеціалізованих
    аналітичних можливостей.
    """

    def __init__(self, **kwargs):
        super().__init__(
            name="analysis",
            component_type=ComponentType.ANALYSIS,
            **kwargs
        )

        # Шаблони для різних типів аналізу
        self.analysis_templates = {
            AnalysisType.CODE: self._code_analysis_template,
            AnalysisType.TEXT: self._text_analysis_template,
            AnalysisType.STRUCTURE: self._structure_analysis_template,
            AnalysisType.PERFORMANCE: self._performance_analysis_template,
            AnalysisType.SECURITY: self._security_analysis_template,
            AnalysisType.QUALITY: self._quality_analysis_template,
            AnalysisType.DEPENDENCY: self._dependency_analysis_template,
            AnalysisType.PATTERN: self._pattern_analysis_template,
            AnalysisType.COMPLEXITY: self._complexity_analysis_template,
        }

    async def _initialize_impl(self) -> None:
        """Ініціалізація компонента аналізу."""
        if self.logger:
            self.logger.info("Ініціалізація компонента аналізу")

    async def _execute_impl(self, request: AnalysisRequest) -> ComponentResult:
        """Виконання аналізу."""
        try:
            # Підготовка промпту
            prompt = await self._prepare_analysis_prompt(request)

            # Вибір моделі
            model = self._select_analysis_model(request)

            # Виконання запиту
            if self.client:
                response = await self.client.chat_completion(
                    messages=[{"role": "user", "content": prompt}],
                    model=model,
                    **(request.parameters or {})
                )

                # Парсинг результату
                analysis_result = await self._parse_analysis_response(
                    response["choices"][0]["message"]["content"],
                    request.analysis_type
                )

                return ComponentResult(
                    success=True,
                    data=analysis_result,
                    metadata={
                        "analysis_type": request.analysis_type.value,
                        "model_used": model,
                        "issues_found": len(analysis_result.issues),
                        "analysis_depth": request.analysis_depth
                    },
                    tokens_used=getattr(response, 'usage', {}).get(
                        'total_tokens', 0)
                )
            else:
                return ComponentResult(
                    success=False,
                    error="GitHub Models клієнт не налаштовано"
                )

        except Exception as e:
            return ComponentResult(
                success=False,
                error=f"Помилка аналізу: {str(e)}"
            )

    async def _prepare_analysis_prompt(self, request: AnalysisRequest) -> str:
        """Підготовка промпту для аналізу."""
        template_func = self.analysis_templates.get(request.analysis_type)
        if template_func:
            return template_func(request)
        else:
            return self._default_analysis_template(request)

    def _code_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу коду."""
        depth_instructions = {
            "shallow": "Виконай швидкий аналіз основних проблем",
            "medium": "Виконай детальний аналіз коду з перевіркою якості",
            "deep": "Виконай повний аналіз включаючи архітектуру, патерни та оптимізацію"
        }

        prompt = f"""
Виконай {depth_instructions.get(request.analysis_depth, 'детальний')} аналіз коду:

```{request.target_language or 'unknown'}
{request.content}
```

Проаналізуй наступні аспекти:

1. СИНТАКСИС ТА СТИЛЬ:
   - Відповідність стандартам кодування
   - Читабельність та форматування
   - Найменування змінних та функцій

2. ЛОГІКА ТА АЛГОРИТМИ:
   - Правильність логіки
   - Ефективність алгоритмів
   - Обробка крайніх випадків

3. СТРУКТУРА ТА АРХІТЕКТУРА:
   - Організація коду
   - Принципи SOLID
   - Патерни проектування

4. БЕЗПЕКА:
   - Вразливості безпеки
   - Валідація введення
   - Обробка помилок

5. ПРОДУКТИВНІСТЬ:
   - Потенційні вузькі місця
   - Використання пам'яті
   - Складність алгоритмів

6. ТЕСТУВАННЯ:
   - Покриття тестами
   - Тестованість коду
   - Якість тестів
"""

        if request.focus_areas:
            prompt += f"\nОСОБЛИВА УВАГА: {', '.join(request.focus_areas)}"

        if request.exclude_patterns:
            prompt += f"\nІГНОРУВАТИ: {', '.join(request.exclude_patterns)}"

        prompt += """

Формат відповіді:
SUMMARY: [загальний висновок про код]

ISSUES:
- SEVERITY: [critical/major/minor/info] | CATEGORY: [категорія] | LINE: [номер рядка] | DESCRIPTION: [опис проблеми] | SUGGESTION: [як виправити]

METRICS:
- LINES_OF_CODE: [кількість рядків]
- COMPLEXITY_SCORE: [0-10]
- MAINTAINABILITY_INDEX: [0-100]

RECOMMENDATIONS:
- [рекомендація 1]
- [рекомендація 2]
"""
        return prompt

    def _text_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу тексту."""
        prompt = f"""
Виконай аналіз тексту:

{request.content}

Проаналізуй наступні аспекти:

1. СТРУКТУРА:
   - Організація тексту
   - Логічна послідовність
   - Зв'язність абзаців

2. СТИЛЬ ТА ТОНАЛЬНІСТЬ:
   - Стиль написання
   - Тональність
   - Цільова аудиторія

3. МОВА ТА ГРАМАТИКА:
   - Граматичні помилки
   - Стилістичні недоліки
   - Лексичне різноманіття

4. ЗМІСТ:
   - Ясність викладу
   - Повнота інформації
   - Фактична точність

5. ЧИТАБЕЛЬНІСТЬ:
   - Складність речень
   - Використання термінів
   - Доступність для розуміння

Формат відповіді:
SUMMARY: [загальна оцінка тексту]

ISSUES:
- SEVERITY: [major/minor/info] | CATEGORY: [граматика/стиль/зміст] | DESCRIPTION: [опис] | SUGGESTION: [покращення]

METRICS:
- READABILITY_SCORE: [0-100]
- COMPLEXITY_LEVEL: [простий/середній/складний]

RECOMMENDATIONS:
- [рекомендація для покращення]
"""
        return prompt

    def _structure_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для структурного аналізу."""
        prompt = f"""
Виконай структурний аналіз:

{request.content}

Проаналізуй:

1. АРХІТЕКТУРУ:
   - Загальна структура
   - Розділення відповідальності
   - Модульність

2. ЗАВИСИМОСТІ:
   - Зв'язки між компонентами
   - Циклічні залежності
   - Coupling та cohesion

3. ІЄРАРХІЮ:
   - Організаційна структура
   - Рівні абстракції
   - Інкапсуляція

4. ПАТЕРНИ:
   - Використані патерни проектування
   - Антипатерни
   - Консистентність

Формат відповіді:
SUMMARY: [оцінка структури]

ISSUES:
- SEVERITY: [рівень] | CATEGORY: [архітектура/залежності/ієрархія] | DESCRIPTION: [проблема] | SUGGESTION: [рішення]

RECOMMENDATIONS:
- [структурні покращення]
"""
        return prompt

    def _performance_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу продуктивності."""
        prompt = f"""
Виконай аналіз продуктивності:

{request.content}

Проаналізуй:

1. АЛГОРИТМІЧНА СКЛАДНІСТЬ:
   - Часова складність (Big O)
   - Просторова складність
   - Оптимальність алгоритмів

2. ВИКОРИСТАННЯ РЕСУРСІВ:
   - Споживання пам'яті
   - CPU навантаження
   - I/O операції

3. ВУЗЬКІ МІСЦЯ:
   - Потенційні bottlenecks
   - Неефективні операції
   - Зайві обчислення

4. ОПТИМІЗАЦІЯ:
   - Можливості покращення
   - Кешування
   - Паралелізація

Формат відповіді:
SUMMARY: [оцінка продуктивності]

ISSUES:
- SEVERITY: [рівень] | CATEGORY: [алгоритм/пам'ять/I/O] | DESCRIPTION: [проблема] | SUGGESTION: [оптимізація]

METRICS:
- COMPLEXITY_SCORE: [1-10]
- EFFICIENCY_RATING: [низька/середня/висока]

RECOMMENDATIONS:
- [рекомендації для оптимізації]
"""
        return prompt

    def _security_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу безпеки."""
        prompt = f"""
Виконай аналіз безпеки:

{request.content}

Проаналізуй вразливості:

1. INPUT VALIDATION:
   - Валідація введення
   - Санітизація даних
   - SQL injection

2. AUTHENTICATION/AUTHORIZATION:
   - Автентифікація
   - Авторизація
   - Управління сесіями

3. DATA PROTECTION:
   - Шифрування даних
   - Захист паролів
   - Sensitive data exposure

4. ERROR HANDLING:
   - Обробка помилок
   - Information disclosure
   - Логування

5. CONFIGURATION:
   - Безпечні налаштування
   - Default credentials
   - Security headers

Формат відповіді:
SUMMARY: [загальна оцінка безпеки]

ISSUES:
- SEVERITY: [critical/high/medium/low] | CATEGORY: [тип вразливості] | DESCRIPTION: [деталі] | SUGGESTION: [як виправити]

RECOMMENDATIONS:
- [рекомендації для покращення безпеки]
"""
        return prompt

    def _quality_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу якості."""
        prompt = f"""
Виконай аналіз якості коду:

{request.content}

Оціни якість за критеріями:

1. MAINTAINABILITY (Підтримуваність):
   - Читабельність коду
   - Простота модифікації
   - Документованість

2. RELIABILITY (Надійність):
   - Обробка помилок
   - Стабільність роботи
   - Тестованість

3. EFFICIENCY (Ефективність):
   - Продуктивність
   - Використання ресурсів
   - Масштабованість

4. USABILITY (Зручність):
   - API design
   - Простота використання
   - Інтуїтивність

5. PORTABILITY (Переносимість):
   - Платформенезалежність
   - Стандарти
   - Сумісність

Формат відповіді:
SUMMARY: [загальна оцінка якості]

QUALITY_SCORES:
- MAINTAINABILITY: [0-10]
- RELIABILITY: [0-10]
- EFFICIENCY: [0-10]
- USABILITY: [0-10]
- PORTABILITY: [0-10]

ISSUES:
- [проблеми якості]

RECOMMENDATIONS:
- [як покращити якість]
"""
        return prompt

    def _dependency_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу залежностей."""
        return f"""
Виконай аналіз залежностей:

{request.content}

Проаналізуй:
- Зовнішні залежності
- Версії бібліотек
- Вразливості безпеки
- Конфлікти версій
- Неіспользуемые залежності

Формат відповіді:
SUMMARY: [стан залежностей]
ISSUES: [проблеми]
RECOMMENDATIONS: [рекомендації]
"""

    def _pattern_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу патернів."""
        return f"""
Виконай аналіз патернів проектування:

{request.content}

Знайди:
- Використані патерни
- Антипатерни
- Можливості застосування нових патернів
- Порушення принципів SOLID

Формат відповіді:
PATTERNS_FOUND: [знайдені патерни]
ANTIPATTERNS: [антипатерни]
SUGGESTIONS: [рекомендовані патерни]
"""

    def _complexity_analysis_template(self, request: AnalysisRequest) -> str:
        """Шаблон для аналізу складності."""
        return f"""
Виконай аналіз складності:

{request.content}

Оціни:
- Цикломатичну складність
- Когнітивну складність
- Глибину вкладеності
- Кількість параметрів

Формат відповіді:
COMPLEXITY_METRICS: [метрики складності]
HIGH_COMPLEXITY_AREAS: [складні ділянки]
RECOMMENDATIONS: [як спростити]
"""

    def _default_analysis_template(self, request: AnalysisRequest) -> str:
        """Базовий шаблон аналізу."""
        return f"""
Виконай загальний аналіз:

{request.content}

Тип аналізу: {request.analysis_type.value}

Надай детальний аналіз з висновками та рекомендаціями.
"""

    def _select_analysis_model(self, request: AnalysisRequest) -> str:
        """Вибір моделі для аналізу."""
        if request.model_preference:
            return request.model_preference

        # Для аналізу коду та безпеки використовуємо кращі моделі
        complex_analysis = {
            AnalysisType.CODE,
            AnalysisType.SECURITY,
            AnalysisType.PERFORMANCE
        }

        if request.analysis_type in complex_analysis:
            return "gpt-4o"
        else:
            return "gpt-4o-mini"

    async def _parse_analysis_response(
        self,
        response_text: str,
        analysis_type: AnalysisType
    ) -> AnalysisResult:
        """Парсинг відповіді аналізу."""
        lines = response_text.strip().split('\n')

        summary = ""
        issues = []
        metrics = AnalysisMetrics()
        recommendations = []
        confidence = 0.8

        current_section = None

        for line in lines:
            line = line.strip()

            if line.startswith('SUMMARY:'):
                summary = line.replace('SUMMARY:', '').strip()
                current_section = 'summary'

            elif line.startswith('ISSUES:'):
                current_section = 'issues'
                continue

            elif line.startswith('METRICS:'):
                current_section = 'metrics'
                continue

            elif line.startswith('RECOMMENDATIONS:'):
                current_section = 'recommendations'
                continue

            elif current_section == 'issues' and line.startswith('-'):
                # Парсинг проблеми
                issue = self._parse_issue_line(line)
                if issue:
                    issues.append(issue)

            elif current_section == 'metrics' and ':' in line:
                # Парсинг метрик
                self._parse_metric_line(line, metrics)

            elif current_section == 'recommendations' and line.startswith('-'):
                recommendation = line.replace('-', '').strip()
                if recommendation:
                    recommendations.append(recommendation)

        return AnalysisResult(
            summary=summary or "Аналіз завершено",
            issues=issues,
            metrics=metrics,
            recommendations=recommendations,
            analysis_type=analysis_type,
            confidence=confidence
        )

    def _parse_issue_line(self, line: str) -> AnalysisIssue | None:
        """Парсинг рядка з проблемою."""
        try:
            # Формат: - SEVERITY: ... | CATEGORY: ... | DESCRIPTION: ... | SUGGESTION: ...
            parts = line.replace('-', '').split('|')

            severity = "info"
            category = "general"
            description = ""
            suggestion = None
            line_number = None

            for part in parts:
                part = part.strip()
                if part.startswith('SEVERITY:'):
                    severity = part.replace('SEVERITY:', '').strip().lower()
                elif part.startswith('CATEGORY:'):
                    category = part.replace('CATEGORY:', '').strip()
                elif part.startswith('DESCRIPTION:'):
                    description = part.replace('DESCRIPTION:', '').strip()
                elif part.startswith('SUGGESTION:'):
                    suggestion = part.replace('SUGGESTION:', '').strip()
                elif part.startswith('LINE:'):
                    try:
                        line_number = int(part.replace('LINE:', '').strip())
                    except (ValueError, IndexError):
                        pass

            if description:
                return AnalysisIssue(
                    severity=severity,
                    category=category,
                    description=description,
                    suggestion=suggestion,
                    line_number=line_number
                )
        except Exception as e:
            if self.logger:
                self.logger.warning(f"Помилка парсингу звіту: {e}")

        return None

    def _parse_metric_line(self, line: str, metrics: AnalysisMetrics) -> None:
        """Парсинг рядка з метрикою."""
        try:
            if ':' in line:
                key, value = line.split(':', 1)
                key = key.replace('-', '').strip().upper()
                value = value.strip()

                if key == 'LINES_OF_CODE':
                    metrics.lines_of_code = int(value)
                elif key == 'COMPLEXITY_SCORE':
                    metrics.complexity_score = float(value)
                elif key == 'MAINTAINABILITY_INDEX':
                    metrics.maintainability_index = float(value)
                elif key == 'TEST_COVERAGE':
                    metrics.test_coverage = float(value)
                else:
                    # Додаткові метрики
                    try:
                        metrics.custom_metrics[key.lower()] = float(value)
                    except (ValueError, TypeError):
                        # Зберігаємо як строку, якщо не можна конвертувати в float
                        pass
        except Exception as e:
            if self.logger:
                self.logger.warning(f"Помилка обробки метрик: {e}")

    async def _cleanup_impl(self) -> None:
        """Очищення ресурсів компонента аналізу."""
        if self.logger:
            self.logger.info("Очищення ресурсів компонента аналізу")
