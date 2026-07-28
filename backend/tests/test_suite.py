"""Backend tests for builderBRO Suite endpoints (/api/registry, /skills, /build, /chain, /brofile, /memory, /dream, /tasks)."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://bro-assistant-hub.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def client_id():
    return f"TEST_suite_{uuid.uuid4().hex[:8]}"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


# ---------------- Registry & Templates ----------------
class TestRegistry:
    def test_registry_search_github(self, s):
        r = s.get(f"{API}/registry", params={"q": "github"})
        assert r.status_code == 200
        data = r.json()
        assert "items" in data and "total" in data
        assert len(data["items"]) > 0
        # scored
        assert all("score" in it for it in data["items"])
        assert any("github" in it["id"] for it in data["items"])

    def test_registry_filter_type_llm(self, s):
        r = s.get(f"{API}/registry", params={"type": "llm"})
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) > 0
        assert all(it["type"] == "llm" for it in items)

    def test_templates(self, s):
        r = s.get(f"{API}/templates")
        assert r.status_code == 200
        tpls = r.json()["templates"]
        ids = {t["id"] for t in tpls}
        assert "exe-bro-clone" in ids and "vanilla-site" in ids


# ---------------- Skills ----------------
class TestSkills:
    def test_install_list_toggle_delete(self, s, client_id):
        # install
        r = s.post(f"{API}/skills/install", json={"client_id": client_id, "id": "mcp-github"})
        assert r.status_code == 200
        assert r.json().get("ok") is True

        # list
        r = s.get(f"{API}/skills", params={"client_id": client_id})
        assert r.status_code == 200
        installed = r.json()["installed"]
        assert any(sk["id"] == "mcp-github" and sk.get("active") is True for sk in installed)

        # toggle
        r = s.post(f"{API}/skills/toggle", json={"client_id": client_id, "id": "mcp-github"})
        assert r.status_code == 200
        assert r.json().get("ok") is True
        assert r.json().get("active") is False

        r = s.get(f"{API}/skills", params={"client_id": client_id})
        assert any(sk["id"] == "mcp-github" and sk.get("active") is False for sk in r.json()["installed"])

        # delete
        r = s.delete(f"{API}/skills/mcp-github", params={"client_id": client_id})
        assert r.status_code == 200
        r = s.get(f"{API}/skills", params={"client_id": client_id})
        assert not any(sk["id"] == "mcp-github" for sk in r.json()["installed"])


# ---------------- Build + Chain ----------------
class TestBuildChain:
    def test_build_vanilla_and_chain(self, s, client_id):
        cid = client_id + "_build"
        r = s.post(f"{API}/build", json={"client_id": cid, "idea": "cool test site", "template": "vanilla-site"})
        assert r.status_code == 200
        data = r.json()
        assert "plan" in data and "chain" in data and "build" in data
        files = data["plan"]["files"]
        paths = {f["path"] for f in files}
        assert "index.html" in paths and "style.css" in paths
        # Real content
        html = next(f for f in files if f["path"] == "index.html")["content"]
        assert "<html>" in html.lower() or "<!doctype" in html.lower()
        assert "cool test site" in html

        # chain has streak/craft
        ch = data["chain"]
        assert ch["streak"] >= 1
        assert ch["craftScore"] > 0

        # builds listed
        r = s.get(f"{API}/builds", params={"client_id": cid})
        assert r.status_code == 200
        assert any(b["template"] == "vanilla-site" for b in r.json()["builds"])

    def test_chain_seal_appends(self, s, client_id):
        cid = client_id + "_chain"
        r0 = s.get(f"{API}/chain", params={"client_id": cid})
        assert r0.status_code == 200
        before = len(r0.json()["blocks"])

        r = s.post(f"{API}/chain/seal", json={"client_id": cid, "summary": "test seal"})
        assert r.status_code == 200
        d = r.json()
        assert "block" in d and "streak" in d and "craftScore" in d
        assert d["block"]["summary"] == "test seal"
        assert len(d["block"]["hash"]) == 16

        r1 = s.get(f"{API}/chain", params={"client_id": cid})
        assert len(r1.json()["blocks"]) == before + 1


# ---------------- Brofile ----------------
class TestBrofile:
    def test_brofile_composes(self, s, client_id):
        cid = client_id + "_bro"
        s.post(f"{API}/skills/install", json={"client_id": cid, "id": "mcp-github"})
        s.post(f"{API}/skills/install", json={"client_id": cid, "id": "groq"})
        s.post(f"{API}/build", json={"client_id": cid, "idea": "brofile app", "template": "vanilla-site"})
        r = s.get(f"{API}/brofile", params={"client_id": cid})
        assert r.status_code == 200
        d = r.json()
        assert d["name"] == "builderBRO-main"
        assert isinstance(d["stack"], list) and len(d["stack"]) > 0
        assert d["build_streak"] >= 1
        assert d["craft_score"] > 0
        assert d["blocks"] >= 1
        bro_ids = {b["id"] for b in d["broficiencies"]}
        assert "mcp-github" in bro_ids and "groq" in bro_ids


# ---------------- Memory + Dream ----------------
class TestMemoryDream:
    def test_memory_add_and_list(self, s, client_id):
        cid = client_id + "_mem"
        r = s.post(f"{API}/memory", json={"client_id": cid, "kind": "observation", "content": "bro built stuff"})
        assert r.status_code == 200 and r.json()["ok"]
        r = s.get(f"{API}/memory", params={"client_id": cid})
        assert any("bro built stuff" in m["content"] for m in r.json()["entries"])

    def test_dream_empty_returns_ok_false(self, s):
        cid = f"TEST_empty_dream_{uuid.uuid4().hex[:6]}"
        r = s.post(f"{API}/dream", json={"client_id": cid})
        assert r.status_code == 200
        d = r.json()
        assert d["ok"] is False
        assert "insight" in d and isinstance(d["insight"], str)

    def test_dream_live_llm(self, s, client_id):
        cid = client_id + "_dream"
        for i, txt in enumerate([
            "shipped a landing page today",
            "installed 3 mcp connectors",
            "fixed a bug in chat streaming",
        ]):
            s.post(f"{API}/memory", json={"client_id": cid, "kind": "observation", "content": txt})
        r = s.post(f"{API}/dream", json={"client_id": cid}, timeout=90)
        assert r.status_code == 200
        d = r.json()
        assert d["ok"] is True
        assert "dream" in d
        insight = d["dream"]["insight"]
        assert isinstance(insight, str) and len(insight.strip()) > 10
        # listed
        r = s.get(f"{API}/dreams", params={"client_id": cid})
        assert r.status_code == 200
        assert len(r.json()["dreams"]) >= 1


# ---------------- Autopilot Tasks ----------------
class TestTasks:
    def test_task_lifecycle(self, s, client_id):
        cid = client_id + "_task"
        r = s.post(f"{API}/tasks", json={"client_id": cid, "name": "TEST_task"})
        assert r.status_code == 200
        task = r.json()["task"]
        assert task["status"] == "queued"
        tid = task["id"]

        r = s.post(f"{API}/tasks/{tid}/advance", params={"client_id": cid})
        assert r.status_code == 200 and r.json()["status"] == "running"
        r = s.post(f"{API}/tasks/{tid}/advance", params={"client_id": cid})
        assert r.json()["status"] == "done"
        r = s.post(f"{API}/tasks/{tid}/advance", params={"client_id": cid})
        assert r.json()["status"] == "done"  # stays

        r = s.delete(f"{API}/tasks/{tid}", params={"client_id": cid})
        assert r.status_code == 200
        r = s.get(f"{API}/tasks", params={"client_id": cid})
        assert not any(t["id"] == tid for t in r.json()["tasks"])
