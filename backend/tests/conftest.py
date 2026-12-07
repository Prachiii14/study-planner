import os
import tempfile

# Use a throwaway database and a fixed secret. This must happen before the app is imported.
_dir = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_dir}/test.db"
os.environ["SECRET_KEY"] = "test-secret-key-for-tests-only-0123456789"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.deps import get_ai_limiter, get_auth_limiter, get_generator  # noqa: E402
from app.main import app  # noqa: E402
from app.ratelimit import RateLimiter  # noqa: E402


class FakeAI:
    def __init__(self):
        self.reply = "{}"

    def complete(self, prompt):
        if isinstance(self.reply, Exception):
            raise self.reply
        return self.reply


@pytest.fixture()
def fake_ai():
    return FakeAI()


@pytest.fixture()
def client(fake_ai):
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    app.dependency_overrides[get_generator] = lambda: fake_ai
    app.dependency_overrides[get_ai_limiter] = lambda: RateLimiter(per_minute=100, per_day=1000)
    app.dependency_overrides[get_auth_limiter] = lambda: RateLimiter(per_minute=100, per_day=1000)
    yield TestClient(app)
    app.dependency_overrides.clear()