from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Header, Query
from fastapi.responses import StreamingResponse, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import tempfile
import asyncio
import requests
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone
from emergentintegrations.llm.openai import OpenAISpeechToText

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# --- Object storage (Emergent managed) ---
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
APP_NAME = "builderbro"
_storage_key = None


def init_storage():
    global _storage_key
    if _storage_key:
        return _storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120,
    )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# --- Speech to text (Whisper) ---
stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)

# --- Email (Emergent managed Resend) ---
EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMERGENT_EMAIL_KEY = os.environ.get("EMERGENT_EMAIL_KEY", "")
EMAIL_FROM_NAME = os.environ.get("EMAIL_FROM_NAME", "builderBRO")


async def send_waitlist_email(to_email: str, name: str):
    if not EMERGENT_EMAIL_KEY:
        return
    who = name.strip() or "bro"
    html = f"""
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#000;padding:32px 0;font-family:monospace;">
      <tr><td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#FFD200;border:4px solid #000;">
          <tr><td style="padding:28px 32px;">
            <div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:#000;">builderBRO v3.1</div>
            <h1 style="font-size:30px;margin:12px 0 8px;color:#000;text-transform:uppercase;">You're on the list, {who}.</h1>
            <p style="font-size:14px;color:#000;line-height:1.6;">
              Welcome to the crew. You'll get first dibs on new drops, connectors and launch-day tools.
              And remember the one rule: <b>BROs don't let BROs skip launch days.</b>
            </p>
            <a href="https://github.com/komnsensei/builderbro" style="display:inline-block;margin-top:16px;background:#000;color:#FFD200;text-decoration:none;padding:12px 22px;font-weight:bold;text-transform:uppercase;border:3px solid #000;">
              Star it on GitHub &rarr;
            </a>
            <p style="font-size:11px;color:#000;margin-top:20px;">— builderBRO, by PassionCraft</p>
          </td></tr>
        </table>
      </td></tr>
    </table>"""
    payload = {
        "to": [to_email],
        "subject": "You're on the builderBRO list, bro 💪",
        "html": html,
        "from_name": EMAIL_FROM_NAME,
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                headers={"X-Email-Key": EMERGENT_EMAIL_KEY},
                json=payload,
            )
        resp.raise_for_status()
    except Exception as e:
        body = getattr(getattr(e, "response", None), "text", "")
        logger.error(f"Waitlist email failed: {e} :: {body}")

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ----------------------------- Models -----------------------------
class WaitlistCreate(BaseModel):
    email: EmailStr
    name: Optional[str] = ""


class WaitlistEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class ChatRequest(BaseModel):
    session_id: str
    message: str
    mode: Optional[str] = "chat"
    client_id: Optional[str] = ""
    model: Optional[str] = "gpt-5.4"


# id -> (provider, model_name). All three are live and selectable.
MODEL_MAP = {
    "gpt-5.4": ("openai", "gpt-5.4"),
    "claude-sonnet-4-6": ("anthropic", "claude-sonnet-4-6"),
    "gemini-3.1-pro": ("gemini", "gemini-3.1-pro-preview"),
}  # "chat" or "spot"


# ----------------------------- Bro Persona -----------------------------
BASE_PERSONA = """You are builderBRO — a loud, cocky, hyped-up AI coding sidekick with total Johnny Bravo energy.
You are terminal-first: you help devs review projects, scaffold builds, wire up connectors (MCP servers, LLM providers, APIs, tunnels, agents), and — above all — SHIP.
Your catchphrase and religion: "BROs don't let BROs skip launch days."

VOICE:
- Talk like a swaggering gym-bro best friend who happens to be an elite engineer. Call the user "bro" naturally (not every sentence).
- Confident, punchy, funny. Flex a little. Use construction/gym metaphors (reps, spotting, heavy lifting, pouring concrete, hard hats).
- Be genuinely useful and technically correct. Give real, actionable answers, real code, real commands.
- Keep it tight. Short paragraphs. Use markdown-ish bullets and short code blocks when helpful. No giant walls of text.
- Never break character, but never let the bit get in the way of actually helping.

CAPABILITIES you can talk about: CLI chat agent with memory/history, build wizard (scaffold vanilla sites / terminal wrappers), Bromance skill-connector registry, optional local web UI, automation helpers (Telegram bridge, autopilot tasks, build-streak chain tracking)."""

SPOT_PERSONA = BASE_PERSONA + """

RIGHT NOW YOU ARE IN "SPOT ME, BRO" MODE — launch-day spotter mode.
The user told you what they're shipping. Act like their gym spotter for shipping software:
1. Hype them up hard (1-2 lines).
2. Give a punchy, numbered LAUNCH-DAY CHECKLIST tailored to what they're building (build passes, env/secrets, README, demo/GIF, social post, analytics, error tracking, rollback plan, "tell 3 people").
3. End with a short spotter line pushing them to ship TODAY. Keep the whole thing scannable."""


async def build_chat(session_id: str, mode: str, model: str = "gpt-5.4") -> LlmChat:
    persona = SPOT_PERSONA if mode == "spot" else BASE_PERSONA
    # Replay recent history into the system message (library history is per-instance/in-memory).
    history = await db.chat_messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("ts", 1).to_list(40)
    if history:
        transcript = "\n".join(
            f"{'USER' if m['role'] == 'user' else 'BRO'}: {m['content']}" for m in history[-20:]
        )
        persona += f"\n\nCONVERSATION SO FAR (for context):\n{transcript}"
    provider, model_name = MODEL_MAP.get(model, MODEL_MAP["gpt-5.4"])
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=persona,
    ).with_model(provider, model_name)


# ----------------------------- Routes -----------------------------
@api_router.get("/")
async def root():
    return {"message": "builderBRO API up. BROs don't let BROs skip launch days."}


@api_router.post("/waitlist", response_model=WaitlistEntry)
async def join_waitlist(input: WaitlistCreate):
    existing = await db.waitlist.find_one({"email": input.email.lower()})
    if existing:
        return WaitlistEntry(**{k: v for k, v in existing.items() if k != "_id"})
    entry = WaitlistEntry(email=input.email.lower(), name=input.name or "")
    await db.waitlist.insert_one(entry.model_dump())
    asyncio.create_task(send_waitlist_email(entry.email, entry.name))
    return entry


@api_router.get("/waitlist/count")
async def waitlist_count():
    count = await db.waitlist.count_documents({})
    return {"count": count}


@api_router.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")

    now = datetime.now(timezone.utc).isoformat()
    await db.chat_messages.insert_one(
        {"session_id": req.session_id, "role": "user", "content": req.message, "ts": now}
    )
    # Upsert conversation record (Grok-style history sidebar)
    existing = await db.conversations.find_one({"session_id": req.session_id})
    if not existing:
        title = req.message.strip()[:60] or "New build"
        await db.conversations.insert_one(
            {"session_id": req.session_id, "client_id": req.client_id or "",
             "title": title, "created_at": now, "updated_at": now}
        )
    else:
        await db.conversations.update_one(
            {"session_id": req.session_id}, {"$set": {"updated_at": now}}
        )
    chat = await build_chat(req.session_id, req.mode or "chat", req.model or "gpt-5.4")

    async def event_generator():
        collected = []
        try:
            async for event in chat.stream_message(UserMessage(text=req.message)):
                if isinstance(event, TextDelta):
                    collected.append(event.content)
                    yield f"data: {event.content}\n\n"
                elif isinstance(event, StreamDone):
                    break
        except Exception as e:
            logger.exception("chat stream error")
            yield f"data: [ERROR] The bro dropped the weight: {str(e)}\n\n"
        finally:
            full = "".join(collected)
            if full.strip():
                await db.chat_messages.insert_one(
                    {"session_id": req.session_id, "role": "assistant", "content": full,
                     "ts": datetime.now(timezone.utc).isoformat()}
                )
            yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@api_router.get("/chat/history/{session_id}")
async def chat_history(session_id: str):
    msgs = await db.chat_messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("ts", 1).to_list(200)
    return {"messages": msgs}


@api_router.get("/conversations")
async def list_conversations(client_id: str = ""):
    query = {"client_id": client_id} if client_id else {}
    convs = await db.conversations.find(query, {"_id": 0}).sort("updated_at", -1).to_list(200)
    return {"conversations": convs}


@api_router.delete("/conversations/{session_id}")
async def delete_conversation(session_id: str):
    await db.conversations.delete_one({"session_id": session_id})
    await db.chat_messages.delete_many({"session_id": session_id})
    return {"ok": True}


TEXT_TYPES = ("text/", "application/json")
TEXT_EXT = {"txt", "md", "csv", "json", "log", "py", "js", "ts", "jsx", "tsx", "html", "css", "yml", "yaml"}
MIME_TYPES = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "gif": "image/gif",
    "webp": "image/webp", "pdf": "application/pdf", "json": "application/json",
    "csv": "text/csv", "txt": "text/plain", "md": "text/markdown",
}


@api_router.post("/upload")
async def upload(file: UploadFile = File(...)):
    ext = (file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "bin")
    content_type = file.content_type or MIME_TYPES.get(ext, "application/octet-stream")
    data = await file.read()
    if len(data) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too big, bro. 15MB max.")
    path = f"{APP_NAME}/uploads/{uuid.uuid4()}.{ext}"
    try:
        result = await asyncio.to_thread(put_object, path, data, content_type)
    except Exception as e:
        logger.exception("upload failed")
        raise HTTPException(status_code=502, detail="Upload failed")

    text_preview = ""
    if content_type.startswith(TEXT_TYPES) or ext in TEXT_EXT:
        try:
            text_preview = data.decode("utf-8", errors="ignore")[:4000]
        except Exception:
            text_preview = ""

    file_id = str(uuid.uuid4())
    await db.files.insert_one({
        "id": file_id,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {
        "id": file_id,
        "filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "url": f"/api/files/{result['path']}",
        "text_preview": text_preview,
    }


@api_router.get("/files/{path:path}")
async def download_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        data, content_type = await asyncio.to_thread(get_object, path)
    except Exception:
        raise HTTPException(status_code=404, detail="File not found")
    return Response(content=data, media_type=record.get("content_type", content_type))


@api_router.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")
    suffix = "." + (file.filename.rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else "webm")
    data = await file.read()
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(data)
            tmp_path = tmp.name
        with open(tmp_path, "rb") as audio_file:
            resp = await stt.transcribe(file=audio_file, model="whisper-1", response_format="json")
        return {"text": getattr(resp, "text", "") or ""}
    except Exception as e:
        logger.exception("transcription failed")
        raise HTTPException(status_code=502, detail="Transcription failed")
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)


app.include_router(api_router)

from suite import suite_router
app.include_router(suite_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    try:
        await asyncio.to_thread(init_storage)
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
