"""test_models.py — verify all 3 selectable models stream via /api/chat/stream."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://bro-assistant-hub.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

MODELS = ["gpt-5.4", "claude-sonnet-4-6", "gemini-3.1-pro"]


def _consume_sse(url, payload, timeout=90):
    tokens, saw_done = [], False
    with requests.post(url, json=payload, stream=True, timeout=timeout) as r:
        assert r.status_code == 200, f"{r.status_code}: {r.text[:300]}"
        assert "text/event-stream" in r.headers.get("Content-Type", "")
        buf = ""
        for chunk in r.iter_content(chunk_size=None, decode_unicode=True):
            if not chunk:
                continue
            buf += chunk
            while "\n\n" in buf:
                frame, buf = buf.split("\n\n", 1)
                if not frame.startswith("data: "):
                    continue
                tok = frame[6:]
                if tok == "[DONE]":
                    saw_done = True
                    break
                tokens.append(tok)
            if saw_done:
                break
    return tokens, saw_done


@pytest.mark.parametrize("model_id", MODELS)
def test_model_streams(model_id):
    session_id = f"test-model-{model_id}-{uuid.uuid4()}"
    tokens, done = _consume_sse(
        f"{API}/chat/stream",
        {
            "session_id": session_id,
            "message": "Reply with a single short sentence, bro.",
            "mode": "chat",
            "model": model_id,
            "client_id": "test-model-client",
        },
    )
    assert done, f"[{model_id}] SSE should end with [DONE]"
    assert len(tokens) > 0, f"[{model_id}] should stream at least one token"
    full = "".join(tokens).strip()
    assert len(full) > 0, f"[{model_id}] non-empty response"
    # Cleanup
    requests.delete(f"{API}/conversations/{session_id}", timeout=15)
