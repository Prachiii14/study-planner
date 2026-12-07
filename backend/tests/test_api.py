import json


def register(client, email="riya@example.com", password="longenough1", name="Riya"):
    r = client.post("/auth/register", json={"email": email, "password": password, "name": name})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


# ---------- auth ----------

def test_register_login_me(client):
    headers = register(client)
    me = client.get("/auth/me", headers=headers)
    assert me.status_code == 200 and me.json()["email"] == "riya@example.com"

    ok = client.post("/auth/login", json={"email": "RIYA@example.com ", "password": "longenough1"})
    assert ok.status_code == 200 and ok.json()["user"]["name"] == "Riya"
    assert "password" not in ok.text


def test_register_rules(client):
    register(client)
    assert client.post("/auth/register", json={"email": "riya@example.com", "password": "longenough1", "name": "X"}).status_code == 409
    assert client.post("/auth/register", json={"email": "bad", "password": "longenough1", "name": "X"}).status_code == 422
    assert client.post("/auth/register", json={"email": "a@b.co", "password": "short", "name": "X"}).status_code == 422


def test_login_failures_look_the_same(client):
    register(client)
    wrong_pw = client.post("/auth/login", json={"email": "riya@example.com", "password": "nope-nope"})
    no_user = client.post("/auth/login", json={"email": "who@example.com", "password": "nope-nope"})
    assert wrong_pw.status_code == no_user.status_code == 401
    assert wrong_pw.json() == no_user.json()


def test_protected_routes_need_a_valid_token(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/data", headers={"Authorization": "Bearer nonsense"}).status_code == 401
    assert client.put("/data", json={"data": {"subjects": []}}).status_code == 401


# ---------- saved data ----------

def test_data_is_saved_per_user(client):
    a = register(client, "a@example.com")
    b = register(client, "b@example.com", name="Bee")
    assert client.get("/data", headers=a).json() == {"data": None}

    planner = {"subjects": [{"id": "1", "name": "Java"}], "settings": {"hoursPerDay": 2}, "focusDays": []}
    assert client.put("/data", json={"data": planner}, headers=a).status_code == 200
    assert client.get("/data", headers=a).json() == {"data": planner}
    assert client.get("/data", headers=b).json() == {"data": None}  # other users never see it

    planner["subjects"].append({"id": "2", "name": "SQL"})
    assert client.put("/data", json={"data": planner}, headers=a).status_code == 200
    assert len(client.get("/data", headers=a).json()["data"]["subjects"]) == 2


def test_data_validation(client):
    a = register(client)
    assert client.put("/data", json={"data": {"nope": 1}}, headers=a).status_code == 422
    assert client.put("/data", json={"data": "text"}, headers=a).status_code == 422
    big = {"subjects": [], "pad": "x" * 1_100_000}
    assert client.put("/data", json={"data": big}, headers=a).status_code == 413


# ---------- AI ----------

def test_health(client):
    assert client.get("/health").status_code == 200


def test_teachers_and_questions(client, fake_ai):
    fake_ai.reply = json.dumps({"suggestions": [{"name": "Alpha", "platform": "YouTube", "cost": "free", "good_for": "Basics"}]})
    r = client.post("/ai/teachers", json={"subject": "Java", "level": "beginner"})
    assert r.status_code == 200 and r.json()["suggestions"][0]["name"] == "Alpha"

    fake_ai.reply = json.dumps({"questions": [{"question": "Q?", "answer": "A."}]})
    r = client.post("/ai/questions", json={"subject": "Java", "topic": "OOP"})
    assert r.status_code == 200 and r.json()["questions"] == [{"question": "Q?", "answer": "A."}]


def test_topics(client, fake_ai):
    fake_ai.reply = json.dumps({"topics": [{"title": "Variables", "minutes": 20}, {"title": "variables", "minutes": 30}, {"title": "Loops"}]})
    r = client.post("/ai/topics", json={"subject": "Java", "count": 5})
    assert r.status_code == 200
    assert r.json()["topics"] == [{"title": "Variables", "minutes": 15}, {"title": "Loops", "minutes": 45}]
    assert client.post("/ai/topics", json={"subject": "Java", "count": 99}).status_code == 422


def test_check_answer(client, fake_ai):
    body = {"subject": "Java", "topic": "OOP", "question": "What is a class?", "answer": "A blueprint.", "student_answer": "A template for objects"}
    fake_ai.reply = json.dumps({"verdict": "correct", "feedback": "Good, that matches."})
    r = client.post("/ai/check", json=body)
    assert r.status_code == 200 and r.json() == {"verdict": "correct", "feedback": "Good, that matches."}

    fake_ai.reply = json.dumps({"verdict": "amazing", "feedback": "Nice try."})
    assert client.post("/ai/check", json=body).json()["verdict"] == "partly"  # unknown verdicts are softened

    assert client.post("/ai/check", json={**body, "student_answer": "   "}).status_code == 422


def test_ai_errors_are_friendly(client, fake_ai):
    from app import ai

    fake_ai.reply = ai.NotConfigured("GEMINI_API_KEY is not set on the server.")
    assert client.post("/ai/teachers", json={"subject": "Java"}).status_code == 503
    fake_ai.reply = RuntimeError("secret internal detail")
    r = client.post("/ai/teachers", json={"subject": "Java"})
    assert r.status_code == 502 and "secret" not in r.text
    fake_ai.reply = "garbage"
    assert client.post("/ai/questions", json={"subject": "Java", "topic": "OOP"}).status_code == 502


def test_ai_rate_limit(client, fake_ai):
    from app.deps import get_ai_limiter
    from app.main import app
    from app.ratelimit import RateLimiter

    limiter = RateLimiter(per_minute=1, per_day=100)
    app.dependency_overrides[get_ai_limiter] = lambda: limiter
    fake_ai.reply = json.dumps({"suggestions": [{"name": "A"}]})
    assert client.post("/ai/teachers", json={"subject": "Java"}).status_code == 200
    assert client.post("/ai/teachers", json={"subject": "Java"}).status_code == 429