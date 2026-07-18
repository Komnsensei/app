"""test_p1_p2.py — builderBRO P1/P2 feature tests

Covers new features:
- Upload endpoint (text + binary) + file download via /api/files/{path}
- Transcribe endpoint wiring (invalid/empty audio should NOT crash)
- Waitlist async email send does not error the response
- Chat client_id isolation (conversations filtered by client_id)
"""
import io
import os
import re
import time
import uuid
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def http():
    return requests.Session()


def _consume_sse(url, payload, timeout=90):
    tokens = []
    saw_done = False
    with requests.post(url, json=payload, stream=True, timeout=timeout) as r:
        assert r.status_code == 200, r.text[:500]
        buffer = ""
        for chunk in r.iter_content(chunk_size=None, decode_unicode=True):
            if not chunk:
                continue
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
    return tokens, saw_done


# ----------------------------- Upload -----------------------------
class TestUpload:
    def test_upload_text_file_returns_metadata_and_preview(self, http):
        content = b"console.log('hello from builderBRO');\n// TEST_upload text file\n"
        files = {"file": ("TEST_hello.js", io.BytesIO(content), "application/javascript")}
        r = http.post(f"{API}/upload", files=files, timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("id", "filename", "url", "content_type", "size", "text_preview"):
            assert k in data, f"missing key {k}"
        assert data["filename"] == "TEST_hello.js"
        assert data["size"] >= len(content)
        assert data["url"].startswith("/api/files/")
        assert "hello from builderBRO" in data["text_preview"], data["text_preview"]
        # Store for next test
        type(self).text_url = data["url"]
        type(self).text_bytes = content

    def test_download_text_file(self, http):
        url = type(self).text_url
        r = http.get(f"{BASE_URL}{url}", timeout=30)
        assert r.status_code == 200, r.text[:200]
        assert r.content == type(self).text_bytes

    def test_upload_binary_png_empty_preview(self, http):
        # Minimal 1x1 PNG
        png = bytes.fromhex(
            "89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4"
            "890000000A49444154789C6300010000000500010D0A2DB40000000049454E44AE426082"
        )
        files = {"file": ("TEST_dot.png", io.BytesIO(png), "image/png")}
        r = http.post(f"{API}/upload", files=files, timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["filename"] == "TEST_dot.png"
        assert data["content_type"].startswith("image/")
        assert data["text_preview"] == "" or data["text_preview"] is not None and len(data["text_preview"]) < 200
        # It's a binary — should NOT match decoded text with human-readable content
        # Text preview may be empty for image types (content_type doesn't start with text/)
        assert data["text_preview"] == ""
        assert data["url"].startswith("/api/files/")

        # Download roundtrip
        dl = http.get(f"{BASE_URL}{data['url']}", timeout=30)
        assert dl.status_code == 200
        assert dl.content == png


# ----------------------------- Transcribe -----------------------------
class TestTranscribe:
    def test_transcribe_endpoint_exists_and_handles_invalid_audio(self, http):
        # Send a tiny fake webm — endpoint should NOT 404 or 500 crash.
        # Whisper will likely 4xx/5xx internally -> we expect 502 Transcription failed.
        files = {"file": ("TEST_bad.webm", io.BytesIO(b"not-audio"), "audio/webm")}
        r = http.post(f"{API}/transcribe", files=files, timeout=60)
        # Endpoint should be wired (not 404). Accept 200 (silent transcript), 400, or 502.
        assert r.status_code in (200, 400, 502), f"unexpected status {r.status_code}: {r.text[:200]}"
        # Never a 404 (route mounted) or an unhandled 500
        assert r.status_code != 404
        assert r.status_code != 500


# ----------------------------- Waitlist async email -----------------------------
class TestWaitlistEmail:
    def test_join_waitlist_new_email_returns_200_no_email_crash(self, http):
        email = f"test_{uuid.uuid4().hex[:10]}@example.com"
        r = http.post(f"{API}/waitlist", json={"email": email, "name": "P2 BRO"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == email.lower()
        assert "id" in data
        # Give async task a moment to fire — endpoint returned success already so
        # we're really just verifying no error is raised in the request path.
        time.sleep(1.5)


# ----------------------------- Chat client_id isolation -----------------------------
class TestChatClientIdIsolation:
    def test_conversation_visible_to_matching_client_id_only(self, http):
        client_a = f"cid-a-{uuid.uuid4().hex[:8]}"
        client_b = f"cid-b-{uuid.uuid4().hex[:8]}"
        session_a = f"iso-a-{uuid.uuid4()}"

        # Post chat with client A
        tokens, done = _consume_sse(
            f"{API}/chat/stream",
            {"session_id": session_a, "message": "TEST_iso ping bro", "mode": "chat", "client_id": client_a},
        )
        assert done
        assert len(tokens) > 0

        time.sleep(1.0)

        # Client A should see the conversation
        ra = http.get(f"{API}/conversations", params={"client_id": client_a}, timeout=30)
        assert ra.status_code == 200
        conv_ids_a = [c["session_id"] for c in ra.json().get("conversations", [])]
        assert session_a in conv_ids_a, conv_ids_a

        # Client B (different) should NOT see it
        rb = http.get(f"{API}/conversations", params={"client_id": client_b}, timeout=30)
        assert rb.status_code == 200
        conv_ids_b = [c["session_id"] for c in rb.json().get("conversations", [])]
        assert session_a not in conv_ids_b, f"leaked across clients: {conv_ids_b}"

        # Cleanup
        http.delete(f"{API}/conversations/{session_a}", timeout=30)
