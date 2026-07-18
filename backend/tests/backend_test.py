"""backend_test.py — builderBRO API regression suite

Covers:
- Waitlist create + dedupe
- Waitlist count
- Chat SSE stream (chat + spot modes) — asserts frames and [DONE]
- Conversations list, chat history, delete
"""
import os
import re
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://bro-assistant-hub.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def http():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ----------------------------- Health -----------------------------
class TestHealth:
    def test_root(self, http):
        r = http.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert "message" in data
        assert "BRO" in data["message"].upper()


# ----------------------------- Waitlist -----------------------------
class TestWaitlist:
    email = f"test_{uuid.uuid4().hex[:10]}@example.com"

    def test_join_waitlist_creates_entry(self, http):
        r = http.post(f"{API}/waitlist", json={"email": self.email, "name": "Test BRO"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data and isinstance(data["id"], str) and len(data["id"]) > 0
        assert data["email"] == self.email.lower()
        assert data["name"] == "Test BRO"
        # stash for dedupe
        type(self).created_id = data["id"]

    def test_join_waitlist_dedupes_same_email(self, http):
        r = http.post(f"{API}/waitlist", json={"email": self.email, "name": "Test BRO 2"})
        assert r.status_code == 200, r.text
        data = r.json()
        # Same id as first insert — dedupe by email
        assert data["email"] == self.email.lower()
        assert data["id"] == type(self).created_id, "Duplicate email should NOT create a new entry"

    def test_waitlist_count_is_numeric(self, http):
        r = http.get(f"{API}/waitlist/count")
        assert r.status_code == 200
        data = r.json()
        assert "count" in data
        assert isinstance(data["count"], int)
        assert data["count"] >= 1  # at least our TEST_ entry

    def test_join_waitlist_rejects_invalid_email(self, http):
        r = http.post(f"{API}/waitlist", json={"email": "not-an-email"})
        assert r.status_code in (400, 422)


# ----------------------------- Chat stream -----------------------------
def _consume_sse(url, payload, timeout=90):
    """Consume SSE, returning (tokens, saw_done, raw_size)"""
    tokens = []
    saw_done = False
    raw_size = 0
    with requests.post(url, json=payload, stream=True, timeout=timeout) as r:
        assert r.status_code == 200, f"stream status {r.status_code}: {r.text[:500]}"
        assert "text/event-stream" in r.headers.get("Content-Type", ""), r.headers
        buffer = ""
        for chunk in r.iter_content(chunk_size=None, decode_unicode=True):
            if not chunk:
                continue
            raw_size += len(chunk)
            buffer += chunk
            while "\n\n" in buffer:
                frame, buffer = buffer.split("\n\n", 1)
                if not frame.startswith("data: "):
                    continue
                token = frame[6:]
                if token == "[DONE]":
                    saw_done = True
                    break
                tokens.append(token)
            if saw_done:
                break
    return tokens, saw_done, raw_size


class TestChatStream:
    session_id = f"test-session-{uuid.uuid4()}"
    spot_session_id = f"test-spot-{uuid.uuid4()}"

    def test_chat_mode_streams_tokens_and_done(self, http):
        tokens, done, size = _consume_sse(
            f"{API}/chat/stream",
            {"session_id": self.session_id, "message": "Yo bro, in one line what do you do?", "mode": "chat"},
        )
        assert done, "SSE should end with [DONE]"
        assert len(tokens) > 0, "Should stream at least one token frame"
        full = "".join(tokens)
        assert len(full.strip()) > 0
        # Persona sanity — loose match. Live LLM may vary, so we accept common bro cues.
        low = full.lower()
        assert any(k in low for k in ["bro", "launch", "build", "ship"]), f"persona weak: {full[:200]}"

    def test_spot_mode_streams_checklist(self, http):
        tokens, done, size = _consume_sse(
            f"{API}/chat/stream",
            {"session_id": self.spot_session_id, "message": "Spot me, I'm shipping a landing page today.", "mode": "spot"},
        )
        assert done
        full = "".join(tokens).lower()
        assert len(full) > 40
        # Should feel checklist-y (numbers/bullets or checklist keywords)
        checklist_signals = re.search(r"(\b1[.)]|\bchecklist|readme|env|demo|ship|launch)", full)
        assert checklist_signals, f"spot mode didn't feel like a launch checklist: {full[:300]}"


# ----------------------------- Conversations / History -----------------------------
class TestConversationsAndHistory:
    def test_conversation_and_history_created(self, http):
        # depends on previous chat call
        session_id = TestChatStream.session_id

        # Give backend a moment to finalize the assistant write in the finally block
        time.sleep(1.5)

        r = http.get(f"{API}/conversations")
        assert r.status_code == 200
        convs = r.json().get("conversations", [])
        matched = [c for c in convs if c.get("session_id") == session_id]
        assert matched, "Conversation for session should exist"
        conv = matched[0]
        assert conv.get("title"), "Conversation must have a title (derived from first message)"
        assert "yo bro" in conv["title"].lower() or "one line" in conv["title"].lower()

        h = http.get(f"{API}/chat/history/{session_id}")
        assert h.status_code == 200
        msgs = h.json().get("messages", [])
        roles = [m["role"] for m in msgs]
        assert "user" in roles, msgs
        assert "assistant" in roles, msgs
        # user message content preserved
        u = next(m for m in msgs if m["role"] == "user")
        assert "one line" in u["content"].lower()
        a = next(m for m in msgs if m["role"] == "assistant")
        assert len(a["content"].strip()) > 0

    def test_delete_conversation_removes_it_and_messages(self, http):
        session_id = TestChatStream.spot_session_id
        time.sleep(0.5)
        d = http.delete(f"{API}/conversations/{session_id}")
        assert d.status_code == 200
        assert d.json().get("ok") is True

        # Conversation gone from list
        r = http.get(f"{API}/conversations")
        assert r.status_code == 200
        remaining = [c for c in r.json().get("conversations", []) if c.get("session_id") == session_id]
        assert not remaining

        # History wiped
        h = http.get(f"{API}/chat/history/{session_id}")
        assert h.status_code == 200
        assert h.json().get("messages", []) == []
