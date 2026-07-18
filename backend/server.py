from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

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
    mode: Optional[str] = "chat"  # "chat" or "spot"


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


async def build_chat(session_id: str, mode: str) -> LlmChat:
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
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=persona,
    ).with_model("openai", "gpt-5.4")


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
            {"session_id": req.session_id, "title": title, "created_at": now, "updated_at": now}
        )
    else:
        await db.conversations.update_one(
            {"session_id": req.session_id}, {"$set": {"updated_at": now}}
        )
    chat = await build_chat(req.session_id, req.mode or "chat")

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
async def list_conversations():
    convs = await db.conversations.find({}, {"_id": 0}).sort("updated_at", -1).to_list(200)
    return {"conversations": convs}


@api_router.delete("/conversations/{session_id}")
async def delete_conversation(session_id: str):
    await db.conversations.delete_one({"session_id": session_id})
    await db.chat_messages.delete_many({"session_id": session_id})
    return {"ok": True}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
