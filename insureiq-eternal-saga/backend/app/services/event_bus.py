from __future__ import annotations

import asyncio
from collections import deque
from datetime import datetime, timezone
from typing import Any, AsyncGenerator, Deque, Dict, Set


class EventBus:
    def __init__(self, history_limit: int = 200) -> None:
        self._subscribers: Set[asyncio.Queue] = set()
        self._recent: Deque[Dict[str, Any]] = deque(maxlen=history_limit)

    def publish(self, event_type: str, tenant_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        event = {
            "event_type": event_type,
            "tenant_id": tenant_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "payload": payload,
        }
        self._recent.append(event)
        for queue in list(self._subscribers):
            try:
                queue.put_nowait(event)
            except asyncio.QueueFull:
                pass
        return event

    def recent_for_tenant(self, tenant_id: str, limit: int = 30) -> list[Dict[str, Any]]:
        matching = [e for e in self._recent if e["tenant_id"] == tenant_id]
        return matching[-limit:]

    async def subscribe(self, tenant_id: str) -> AsyncGenerator[Dict[str, Any], None]:
        queue: asyncio.Queue = asyncio.Queue(maxsize=100)
        self._subscribers.add(queue)
        try:
            while True:
                event = await queue.get()
                if event.get("tenant_id") == tenant_id:
                    yield event
        finally:
            self._subscribers.discard(queue)


event_bus = EventBus()
