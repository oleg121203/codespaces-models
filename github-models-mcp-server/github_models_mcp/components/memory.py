"""
Компонент пам'яті для збереження та отримання контексту.

Підтримує:
- Короткочасна пам'ять (робочий контекст)
- Довгочасна пам'ять (знання)
- Семантичний пошук
- Контекстне збереження
"""

import hashlib
import json
import sqlite3
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

from .base import BaseComponent, ComponentResult, ComponentType


@dataclass
class MemoryItem:
    """Елемент пам'яті."""
    id: str
    content: str
    metadata: dict[str, Any]
    timestamp: datetime
    expiry: datetime | None = None
    access_count: int = 0
    importance: float = 0.5
    tags: list[str] = field(default_factory=list)


@dataclass
class MemoryQuery:
    """Запит до пам'яті."""
    query: str
    memory_type: str = "all"  # short_term, long_term, all
    limit: int = 10
    min_relevance: float = 0.3
    tags: list[str] = field(default_factory=list)
    time_range: tuple[datetime, datetime] | None = None


@dataclass
class MemorySearchResult:
    """Результат пошуку в пам'яті."""
    items: list[MemoryItem]
    relevance_scores: list[float]
    total_found: int
    search_time: float


class MemoryComponent(BaseComponent):
    """
    Компонент пам'яті для збереження та отримання контексту.

    Забезпечує персистентне збереження інформації між сесіями
    та семантичний пошук по збереженому контенту.
    """

    def __init__(self, memory_db_path: str | None = None, **kwargs):
        super().__init__(
            name="memory",
            component_type=ComponentType.MEMORY,
            **kwargs
        )

        # Налаштування бази даних
        self.db_path = memory_db_path or "memory.db"
        self.connection: sqlite3.Connection | None = None

        # Короткочасна пам'ять (в оперативній пам'яті)
        self.short_term_memory: dict[str, MemoryItem] = {}
        self.short_term_limit = 100
        self.short_term_ttl = timedelta(hours=1)

        # Кеш для пошуку
        self.search_cache: dict[str, MemorySearchResult] = {}
        self.cache_ttl = timedelta(minutes=10)

    async def _initialize_impl(self) -> None:
        """Ініціалізація компонента пам'яті."""
        await self._init_database()
        await self._cleanup_expired_memories()

        if self.logger:
            self.logger.info(
                f"Компонент пам'яті ініціалізовано з БД: {self.db_path}")

    async def _init_database(self) -> None:
        """Ініціалізація бази даних."""
        self.connection = sqlite3.connect(
            self.db_path, check_same_thread=False)

        # Створення таблиць
        self.connection.execute("""
            CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY,
                content TEXT NOT NULL,
                metadata TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                expiry TEXT,
                access_count INTEGER DEFAULT 0,
                importance REAL DEFAULT 0.5,
                tags TEXT,
                memory_type TEXT DEFAULT 'long_term'
            )
        """)

        # Індекси для швидкого пошуку
        self.connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_timestamp ON memories(timestamp)
        """)
        self.connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_importance ON memories(importance)
        """)
        self.connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_memory_type ON memories(memory_type)
        """)

        self.connection.commit()

    async def _execute_impl(self, action: str, **kwargs) -> ComponentResult:
        """Виконання операцій з пам'яттю."""
        try:
            if action == "store":
                return await self._store_memory(**kwargs)
            elif action == "retrieve":
                return await self._retrieve_memory(**kwargs)
            elif action == "search":
                return await self._search_memory(**kwargs)
            elif action == "update":
                return await self._update_memory(**kwargs)
            elif action == "delete":
                return await self._delete_memory(**kwargs)
            elif action == "clear":
                return await self._clear_memory(**kwargs)
            elif action == "stats":
                return await self._get_memory_stats()
            else:
                return ComponentResult(
                    success=False,
                    error=f"Невідома дія: {action}"
                )

        except Exception as e:
            return ComponentResult(
                success=False,
                error=f"Помилка операції з пам'яттю: {str(e)}"
            )

    async def _store_memory(
        self,
        content: str,
        metadata: dict[str, Any] | None = None,
        memory_type: str = "long_term",
        importance: float = 0.5,
        tags: list[str] | None = None,
        ttl: timedelta | None = None
    ) -> ComponentResult:
        """Збереження в пам'ять."""
        # Створення ID на основі контенту
        content_hash = hashlib.md5(content.encode()).hexdigest()
        memory_id = f"mem_{content_hash}_{int(datetime.now().timestamp())}"

        # Створення елемента пам'яті
        timestamp = datetime.now()
        expiry = timestamp + ttl if ttl else None

        memory_item = MemoryItem(
            id=memory_id,
            content=content,
            metadata=metadata or {},
            timestamp=timestamp,
            expiry=expiry,
            importance=importance,
            tags=tags or []
        )

        if memory_type == "short_term":
            # Збереження в короткочасну пам'ять
            await self._store_short_term(memory_item)
        else:
            # Збереження в довгочасну пам'ять (БД)
            await self._store_long_term(memory_item)

        return ComponentResult(
            success=True,
            data={
                "memory_id": memory_id,
                "stored_at": timestamp.isoformat(),
                "memory_type": memory_type
            },
            metadata={"action": "store"}
        )

    async def _store_short_term(self, memory_item: MemoryItem) -> None:
        """Збереження в короткочасну пам'ять."""
        # Очистка старих записів якщо досягли ліміту
        if len(self.short_term_memory) >= self.short_term_limit:
            await self._cleanup_short_term()

        self.short_term_memory[memory_item.id] = memory_item

    async def _store_long_term(self, memory_item: MemoryItem) -> None:
        """Збереження в довгочасну пам'ять."""
        if self.connection is None:
            raise RuntimeError("Database connection not initialized")

        self.connection.execute("""
            INSERT OR REPLACE INTO memories
            (id, content, metadata, timestamp, expiry, importance, tags, memory_type)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            memory_item.id,
            memory_item.content,
            json.dumps(memory_item.metadata),
            memory_item.timestamp.isoformat(),
            memory_item.expiry.isoformat() if memory_item.expiry else None,
            memory_item.importance,
            json.dumps(memory_item.tags),
            "long_term"
        ))
        self.connection.commit()

    async def _retrieve_memory(self, memory_id: str) -> ComponentResult:
        """Отримання конкретного спогаду."""
        # Спочатку шукаємо в короткочасній пам'яті
        if memory_id in self.short_term_memory:
            memory_item = self.short_term_memory[memory_id]
            memory_item.access_count += 1

            return ComponentResult(
                success=True,
                data=memory_item,
                metadata={"source": "short_term", "action": "retrieve"}
            )

        # Потім в довгочасній пам'яті
        if self.connection is None:
            return ComponentResult(
                success=False,
                error="Database connection not initialized"
            )

        cursor = self.connection.execute("""
            SELECT id, content, metadata, timestamp, expiry, access_count, importance, tags
            FROM memories WHERE id = ?
        """, (memory_id,))

        row = cursor.fetchone()
        if row:
            # Оновлення лічильника доступу
            self.connection.execute("""
                UPDATE memories SET access_count = access_count + 1 WHERE id = ?
            """, (memory_id,))
            self.connection.commit()

            memory_item = self._row_to_memory_item(row)

            return ComponentResult(
                success=True,
                data=memory_item,
                metadata={"source": "long_term", "action": "retrieve"}
            )

        return ComponentResult(
            success=False,
            error=f"Спогад з ID {memory_id} не знайдено"
        )

    async def _search_memory(self, query: MemoryQuery) -> ComponentResult:
        """Пошук в пам'яті."""
        start_time = datetime.now()

        # Перевірка кешу
        cache_key = self._get_cache_key(query)
        if cache_key in self.search_cache:
            cached_result = self.search_cache[cache_key]
            # Перевірка чи не застарілий кеш
            cache_age = start_time - \
                (cached_result.items[0].timestamp if cached_result.items else start_time)
            if isinstance(cache_age, timedelta) and cache_age < self.cache_ttl:
                return ComponentResult(
                    success=True,
                    data=cached_result,
                    metadata={"source": "cache", "action": "search"}
                )

        results = []
        relevance_scores = []

        # Пошук в короткочасній пам'яті
        if query.memory_type in ["short_term", "all"]:
            for memory_item in self.short_term_memory.values():
                if self._is_memory_expired(memory_item):
                    continue

                relevance = self._calculate_relevance(query.query, memory_item)
                if relevance >= query.min_relevance:
                    results.append(memory_item)
                    relevance_scores.append(relevance)

        # Пошук в довгочасній пам'яті
        if query.memory_type in ["long_term", "all"] and self.connection is not None:
            sql_query = """
                SELECT id, content, metadata, timestamp, expiry, access_count, importance, tags
                FROM memories
                WHERE 1=1
            """
            params = []

            # Додавання фільтрів
            if query.tags:
                sql_query += " AND tags LIKE ?"
                # Простий пошук по першому тегу
                params.append(f"%{query.tags[0]}%")

            if query.time_range:
                sql_query += " AND timestamp BETWEEN ? AND ?"
                params.extend([
                    query.time_range[0].isoformat(),
                    query.time_range[1].isoformat()
                ])

            sql_query += " ORDER BY importance DESC, timestamp DESC"

            cursor = self.connection.execute(sql_query, params)
            rows = cursor.fetchall()

            for row in rows:
                memory_item = self._row_to_memory_item(row)
                if self._is_memory_expired(memory_item):
                    continue

                relevance = self._calculate_relevance(query.query, memory_item)
                if relevance >= query.min_relevance:
                    results.append(memory_item)
                    relevance_scores.append(relevance)

        # Сортування за релевантністю
        if results:
            sorted_results = sorted(
                zip(results, relevance_scores, strict=False),
                key=lambda x: x[1],
                reverse=True
            )
            results, relevance_scores = zip(
                *sorted_results[:query.limit], strict=False)
            results = list(results)
            relevance_scores = list(relevance_scores)

        search_time = (datetime.now() - start_time).total_seconds()

        search_result = MemorySearchResult(
            items=results,
            relevance_scores=relevance_scores,
            total_found=len(results),
            search_time=search_time
        )

        # Кешування результату
        self.search_cache[cache_key] = search_result

        return ComponentResult(
            success=True,
            data=search_result,
            metadata={
                "query": query.query,
                "total_found": len(results),
                "search_time": search_time,
                "action": "search"
            }
        )

    async def _update_memory(
        self,
        memory_id: str,
        content: str | None = None,
        metadata: dict[str, Any] | None = None,
        importance: float | None = None,
        tags: list[str] | None = None
    ) -> ComponentResult:
        """Оновлення спогаду."""
        # Спочатку шукаємо в короткочасній пам'яті
        if memory_id in self.short_term_memory:
            memory_item = self.short_term_memory[memory_id]

            if content is not None:
                memory_item.content = content
            if metadata is not None:
                memory_item.metadata.update(metadata)
            if importance is not None:
                memory_item.importance = importance
            if tags is not None:
                memory_item.tags = tags

            return ComponentResult(
                success=True,
                data={"updated": "short_term"},
                metadata={"action": "update"}
            )

        # Оновлення в довгочасній пам'яті
        updates = []
        params = []

        if content is not None:
            updates.append("content = ?")
            params.append(content)
        if metadata is not None:
            updates.append("metadata = ?")
            params.append(json.dumps(metadata))
        if importance is not None:
            updates.append("importance = ?")
            params.append(importance)
        if tags is not None:
            updates.append("tags = ?")
            params.append(json.dumps(tags))

        if updates and self.connection is not None:
            params.append(memory_id)
            sql = f"UPDATE memories SET {', '.join(updates)} WHERE id = ?"

            cursor = self.connection.execute(sql, params)
            self.connection.commit()

            if cursor.rowcount > 0:
                return ComponentResult(
                    success=True,
                    data={"updated": "long_term",
                          "rows_affected": cursor.rowcount},
                    metadata={"action": "update"}
                )

        return ComponentResult(
            success=False,
            error=f"Спогад з ID {memory_id} не знайдено або не оновлено"
        )

    async def _delete_memory(self, memory_id: str) -> ComponentResult:
        """Видалення спогаду."""
        deleted_from = []

        # Видалення з короткочасної пам'яті
        if memory_id in self.short_term_memory:
            del self.short_term_memory[memory_id]
            deleted_from.append("short_term")

        # Видалення з довгочасної пам'яті
        if self.connection is not None:
            cursor = self.connection.execute(
                "DELETE FROM memories WHERE id = ?", (memory_id,))
            self.connection.commit()

            if cursor.rowcount > 0:
                deleted_from.append("long_term")

        if deleted_from:
            return ComponentResult(
                success=True,
                data={"deleted_from": deleted_from},
                metadata={"action": "delete"}
            )

        return ComponentResult(
            success=False,
            error=f"Спогад з ID {memory_id} не знайдено"
        )

    async def _clear_memory(self, memory_type: str = "all") -> ComponentResult:
        """Очищення пам'яті."""
        cleared = []

        if memory_type in ["short_term", "all"]:
            count = len(self.short_term_memory)
            self.short_term_memory.clear()
            cleared.append(f"short_term: {count} items")

        if memory_type in ["long_term", "all"] and self.connection is not None:
            cursor = self.connection.execute("DELETE FROM memories")
            self.connection.commit()
            cleared.append(f"long_term: {cursor.rowcount} items")

        # Очищення кешу
        self.search_cache.clear()

        return ComponentResult(
            success=True,
            data={"cleared": cleared},
            metadata={"action": "clear"}
        )

    async def _get_memory_stats(self) -> ComponentResult:
        """Статистика пам'яті."""
        # Статистика короткочасної пам'яті
        short_term_count = len(self.short_term_memory)

        # Статистика довгочасної пам'яті
        long_term_count = 0
        avg_importance = 0.0
        max_access = 0
        unique_tags = 0

        if self.connection is not None:
            cursor = self.connection.execute("SELECT COUNT(*) FROM memories")
            long_term_count = cursor.fetchone()[0]

            cursor = self.connection.execute("""
                SELECT AVG(importance), MAX(access_count), COUNT(DISTINCT tags)
                FROM memories
            """)
            result = cursor.fetchone()
            if result:
                avg_importance, max_access, unique_tags = result

        return ComponentResult(
            success=True,
            data={
                "short_term_memories": short_term_count,
                "long_term_memories": long_term_count,
                "total_memories": short_term_count + long_term_count,
                "average_importance": avg_importance or 0,
                "max_access_count": max_access or 0,
                "unique_tags": unique_tags or 0,
                "cache_entries": len(self.search_cache)
            },
            metadata={"action": "stats"}
        )

    def _calculate_relevance(self, query: str, memory_item: MemoryItem) -> float:
        """Обчислення релевантності спогаду до запиту."""
        query_lower = query.lower()
        content_lower = memory_item.content.lower()

        # Простий алгоритм релевантності
        relevance = 0.0

        # Точне входження
        if query_lower in content_lower:
            relevance += 0.5

        # Кількість спільних слів
        query_words = set(query_lower.split())
        content_words = set(content_lower.split())
        common_words = query_words.intersection(content_words)

        if len(query_words) > 0:
            word_relevance = len(common_words) / len(query_words)
            relevance += word_relevance * 0.3

        # Бонус за важливість
        relevance += memory_item.importance * 0.2

        # Бонус за недавність (менше 24 годин)
        hours_old = (datetime.now() -
                     memory_item.timestamp).total_seconds() / 3600
        if hours_old < 24:
            relevance += (24 - hours_old) / 24 * 0.1

        return min(relevance, 1.0)

    def _is_memory_expired(self, memory_item: MemoryItem) -> bool:
        """Перевірка чи не застарілий спогад."""
        if memory_item.expiry is None:
            return False
        return datetime.now() > memory_item.expiry

    def _get_cache_key(self, query: MemoryQuery) -> str:
        """Генерація ключа для кешу."""
        query_data = {
            "query": query.query,
            "memory_type": query.memory_type,
            "limit": query.limit,
            "min_relevance": query.min_relevance,
            "tags": sorted(query.tags),
        }
        return hashlib.md5(json.dumps(query_data, sort_keys=True).encode()).hexdigest()

    def _row_to_memory_item(self, row) -> MemoryItem:
        """Конвертація рядка БД в MemoryItem."""
        return MemoryItem(
            id=row[0],
            content=row[1],
            metadata=json.loads(row[2]) if row[2] else {},
            timestamp=datetime.fromisoformat(row[3]),
            expiry=datetime.fromisoformat(row[4]) if row[4] else None,
            access_count=row[5],
            importance=row[6],
            tags=json.loads(row[7]) if row[7] else []
        )

    async def _cleanup_short_term(self) -> None:
        """Очищення застарілих записів з короткочасної пам'яті."""
        current_time = datetime.now()
        expired_ids = []

        for memory_id, memory_item in self.short_term_memory.items():
            if (current_time - memory_item.timestamp) > self.short_term_ttl:
                expired_ids.append(memory_id)

        for memory_id in expired_ids:
            del self.short_term_memory[memory_id]

        # Якщо все ще забагато, видаляємо найменш важливі
        if len(self.short_term_memory) >= self.short_term_limit:
            sorted_items = sorted(
                self.short_term_memory.items(),
                key=lambda x: (x[1].importance, x[1].access_count),
                reverse=False
            )

            items_to_remove = len(self.short_term_memory) - \
                self.short_term_limit + 10
            for i in range(items_to_remove):
                if i < len(sorted_items):
                    memory_id = sorted_items[i][0]
                    del self.short_term_memory[memory_id]

    async def _cleanup_expired_memories(self) -> None:
        """Очищення застарілих записів з БД."""
        if self.connection is None:
            return

        current_time = datetime.now().isoformat()
        cursor = self.connection.execute("""
            DELETE FROM memories WHERE expiry IS NOT NULL AND expiry < ?
        """, (current_time,))
        self.connection.commit()

        if cursor.rowcount > 0 and self.logger:
            self.logger.info(f"Очищено {cursor.rowcount} застарілих спогадів")

    async def _cleanup_impl(self) -> None:
        """Очищення ресурсів компонента."""
        if self.connection:
            self.connection.close()

        self.short_term_memory.clear()
        self.search_cache.clear()
