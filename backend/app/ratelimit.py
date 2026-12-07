"""Small in-memory limits so one visitor (or a bot) cannot use up the free Gemini quota."""
import threading
import time
from collections import defaultdict, deque


class RateLimiter:
    def __init__(self, per_minute: int, per_day: int, clock=time.monotonic):
        self.per_minute = per_minute
        self.per_day = per_day
        self._clock = clock
        self._lock = threading.Lock()
        self._by_key: dict[str, deque[float]] = defaultdict(deque)
        self._day: deque[float] = deque()

    @staticmethod
    def _trim(q: deque, now: float, window: float) -> None:
        while q and now - q[0] >= window:
            q.popleft()

    def allow(self, key: str) -> str | None:
        """Return None if the call is allowed (and count it), otherwise a short reason."""
        now = self._clock()
        with self._lock:
            self._trim(self._day, now, 86_400)
            if len(self._day) >= self.per_day:
                return "The AI has reached its daily limit. Please try again tomorrow."
            q = self._by_key[key]
            self._trim(q, now, 60)
            if len(q) >= self.per_minute:
                return "You are going too fast. Please wait a minute and try again."
            q.append(now)
            self._day.append(now)
            if len(self._by_key) > 5000:  # forget visitors that are long gone
                for k in [k for k, v in self._by_key.items() if not v]:
                    del self._by_key[k]
            return None
