"""
Internal event bus for cross-module communication.
Simple pub/sub pattern for decoupling modules.

Usage:
    # Publishing
    event_bus.publish("employee.created", {"employee_id": 1, "name": "John"})

    # Subscribing
    @event_bus.subscribe("employee.created")
    async def handle_employee_created(data):
        await create_audit_log(data)
"""

import asyncio
from typing import Callable, Any
from collections import defaultdict
import logging

logger = logging.getLogger(__name__)


class EventBus:
    """Simple async event bus for internal module communication."""

    def __init__(self):
        self._subscribers: dict[str, list[Callable]] = defaultdict(list)

    def subscribe(self, event_type: str):
        """Decorator to subscribe a handler to an event type."""
        def decorator(func: Callable):
            self._subscribers[event_type].append(func)
            return func
        return decorator

    def on(self, event_type: str, handler: Callable):
        """Programmatically subscribe a handler to an event type."""
        self._subscribers[event_type].append(handler)

    async def publish(self, event_type: str, data: dict[str, Any] | None = None):
        """Publish an event to all subscribers."""
        handlers = self._subscribers.get(event_type, [])
        for handler in handlers:
            try:
                if asyncio.iscoroutinefunction(handler):
                    await handler(data or {})
                else:
                    handler(data or {})
            except Exception as e:
                logger.error(f"Error in event handler for '{event_type}': {e}")


# Global event bus instance
event_bus = EventBus()
