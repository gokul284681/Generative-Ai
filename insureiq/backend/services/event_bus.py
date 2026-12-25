"""Real-time WebSocket event bus for Character Experience Engine reactions."""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Any

from fastapi import WebSocket


class EventBus:
    def __init__(self) -> None:
        self._connections: set[WebSocket] = set()
        self._recent_events: list[dict[str, Any]] = []

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self._connections.add(ws)

    def disconnect(self, ws: WebSocket) -> None:
        self._connections.discard(ws)

    async def publish(self, event_name: str, character: str, state: str, message: str, metadata: dict | None = None) -> dict[str, Any]:
        payload = {
            "event": event_name,
            "character": character,
            "state": state,
            "message": message,
            "metadata": metadata or {},
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        self._recent_events.insert(0, payload)
        self._recent_events = self._recent_events[:50]
        stale: list[WebSocket] = []
        for ws in list(self._connections):
            try:
                await ws.send_json(payload)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self._connections.discard(ws)
        return payload

    def publish_sync(self, event_name: str, character: str, state: str, message: str, metadata: dict | None = None) -> dict[str, Any]:
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(self.publish(event_name, character, state, message, metadata))
        except RuntimeError:
            pass
        payload = {
            "event": event_name,
            "character": character,
            "state": state,
            "message": message,
            "metadata": metadata or {},
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        self._recent_events.insert(0, payload)
        self._recent_events = self._recent_events[:50]
        return payload

    def recent(self) -> list[dict[str, Any]]:
        return self._recent_events


event_bus = EventBus()
