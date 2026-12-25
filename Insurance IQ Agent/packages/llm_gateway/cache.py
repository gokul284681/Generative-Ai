import hashlib
from typing import Any


class LLMCache:
    def __init__(self, max_size: int = 1000):
        self._cache: dict[str, Any] = {}
        self.max_size = max_size
        self.hits = 0
        self.misses = 0

    def _hash_key(self, prompt: str, system: str | None = None, model: str = "") -> str:
        raw = f"{model}:{system or ''}:{prompt}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def get(self, prompt: str, system: str | None = None, model: str = "") -> Any | None:
        key = self._hash_key(prompt, system, model)
        if key in self._cache:
            self.hits += 1
            return self._cache[key]
        self.misses += 1
        return None

    def set(self, prompt: str, system: str | None, model: str, response: Any) -> None:
        key = self._hash_key(prompt, system, model)
        if len(self._cache) >= self.max_size:
            # Simple eviction of oldest item
            first_key = next(iter(self._cache))
            del self._cache[first_key]
        self._cache[key] = response

    @property
    def hit_rate(self) -> float:
        total = self.hits + self.misses
        return (self.hits / total) if total > 0 else 0.0

    def clear(self) -> None:
        self._cache.clear()
        self.hits = 0
        self.misses = 0
