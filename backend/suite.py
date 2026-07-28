"""builderBRO Suite — backend for the full capability dashboard.
Ports real behaviour from bro-build.mjs, bromance.mjs and cli.mjs:
skills registry + broficiencies, build wizard templates, build-chain (streak/craft),
brofile DNA, memory + dream engine, autopilot task queue. All state keyed by client_id.
"""
import os
import uuid
import hashlib
import json
from datetime import datetime, timezone, date
from typing import Optional, List
from fastapi import APIRouter
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

_client = AsyncIOMotorClient(os.environ['MONGO_URL'])
sdb = _client[os.environ['DB_NAME']]
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

suite_router = APIRouter(prefix="/api")


def now_iso():
    return datetime.now(timezone.utc).isoformat()


# ---------------- Skills registry (ported from bromance.mjs REGISTRIES) ----------------
REGISTRY = [
    {"id": "mcp-filesystem", "name": "Filesystem MCP", "type": "mcp", "desc": "File ops", "category": "core", "free": True},
    {"id": "mcp-github", "name": "GitHub MCP", "type": "mcp", "desc": "Repos, issues, PRs", "category": "devops", "free": True, "needs": "GITHUB_TOKEN"},
    {"id": "mcp-postgres", "name": "Postgres MCP", "type": "mcp", "desc": "Postgres queries", "category": "data", "free": True},
    {"id": "mcp-sqlite", "name": "SQLite MCP", "type": "mcp", "desc": "SQLite", "category": "data", "free": True},
    {"id": "mcp-mongodb", "name": "MongoDB MCP", "type": "mcp", "desc": "MongoDB", "category": "data", "free": True},
    {"id": "mcp-redis", "name": "Redis MCP", "type": "mcp", "desc": "Redis", "category": "data", "free": True},
    {"id": "mcp-brave", "name": "Brave Search MCP", "type": "mcp", "desc": "Web search", "category": "search", "free": True, "needs": "BRAVE_KEY"},
    {"id": "mcp-puppeteer", "name": "Puppeteer MCP", "type": "mcp", "desc": "Browser auto", "category": "web", "free": True},
    {"id": "mcp-playwright", "name": "Playwright MCP", "type": "mcp", "desc": "Cross-browser", "category": "web", "free": True},
    {"id": "mcp-memory", "name": "Memory MCP", "type": "mcp", "desc": "Knowledge graph", "category": "cognitive", "free": True},
    {"id": "mcp-slack", "name": "Slack MCP", "type": "mcp", "desc": "Slack", "category": "social", "free": True, "needs": "SLACK_TOKEN"},
    {"id": "mcp-discord", "name": "Discord MCP", "type": "mcp", "desc": "Discord", "category": "social", "free": True, "needs": "DISCORD_TOKEN"},
    {"id": "mcp-notion", "name": "Notion MCP", "type": "mcp", "desc": "Notion", "category": "productivity", "free": True, "needs": "NOTION_TOKEN"},
    {"id": "mcp-linear", "name": "Linear MCP", "type": "mcp", "desc": "Linear", "category": "productivity", "free": True, "needs": "LINEAR_TOKEN"},
    {"id": "mcp-docker", "name": "Docker MCP", "type": "mcp", "desc": "Docker", "category": "devops", "free": True},
    {"id": "mcp-k8s", "name": "Kubernetes MCP", "type": "mcp", "desc": "K8s", "category": "devops", "free": True},
    {"id": "mcp-cloudflare", "name": "Cloudflare MCP", "type": "mcp", "desc": "Workers, KV, D1", "category": "cloud", "free": True, "needs": "CF_TOKEN"},
    {"id": "mcp-supabase", "name": "Supabase MCP", "type": "mcp", "desc": "DB, auth", "category": "data", "free": True, "needs": "SUPABASE_URL"},
    {"id": "mcp-stripe", "name": "Stripe MCP", "type": "mcp", "desc": "Payments", "category": "commerce", "free": True, "needs": "STRIPE_KEY"},
    {"id": "mcp-vercel", "name": "Vercel MCP", "type": "mcp", "desc": "Vercel", "category": "cloud", "free": True, "needs": "VERCEL_TOKEN"},
    {"id": "mcp-figma", "name": "Figma MCP", "type": "mcp", "desc": "Figma to code", "category": "design", "free": True, "needs": "FIGMA_TOKEN"},
    {"id": "mcp-firecrawl", "name": "Firecrawl MCP", "type": "mcp", "desc": "Scraping", "category": "web", "free": True, "needs": "FIRECRAWL_KEY"},
    {"id": "mcp-youtube", "name": "YouTube MCP", "type": "mcp", "desc": "Transcripts", "category": "media", "free": True},
    {"id": "mcp-git", "name": "Git MCP", "type": "mcp", "desc": "Git", "category": "devops", "free": True},
    {"id": "mcp-resend", "name": "Resend MCP", "type": "mcp", "desc": "Email", "category": "comms", "free": True, "needs": "RESEND_KEY"},
    {"id": "groq", "name": "Groq", "type": "llm", "desc": "Fastest inference", "category": "ai", "free": True},
    {"id": "cerebras", "name": "Cerebras", "type": "llm", "desc": "Fastest 70b", "category": "ai", "free": True},
    {"id": "sambanova", "name": "SambaNova", "type": "llm", "desc": "Llama 405b", "category": "ai", "free": True},
    {"id": "openrouter", "name": "OpenRouter", "type": "llm", "desc": "100+ models", "category": "ai", "free": True},
    {"id": "mistral", "name": "Mistral", "type": "llm", "desc": "Free tier", "category": "ai", "free": True},
    {"id": "deepseek", "name": "DeepSeek", "type": "llm", "desc": "V3, R1", "category": "ai", "free": True},
    {"id": "xai", "name": "xAI Grok", "type": "llm", "desc": "Grok 2", "category": "ai", "free": True},
    {"id": "ollama", "name": "Ollama", "type": "llm", "desc": "Local", "category": "ai", "free": True},
    {"id": "lmstudio", "name": "LM Studio", "type": "llm", "desc": "Local", "category": "ai", "free": True},
    {"id": "tavily", "name": "Tavily Search", "type": "api", "desc": "AI search", "category": "search", "free": True, "needs": "TAVILY_KEY"},
    {"id": "serper", "name": "Serper", "type": "api", "desc": "Google SERP", "category": "search", "free": True, "needs": "SERPER_KEY"},
    {"id": "jina", "name": "Jina Reader", "type": "api", "desc": "URL to MD", "category": "web", "free": True},
    {"id": "github_api", "name": "GitHub API", "type": "api", "desc": "Repos", "category": "devops", "free": True, "needs": "GH_TOKEN"},
    {"id": "vercel_api", "name": "Vercel API", "type": "api", "desc": "Deploys", "category": "devops", "free": True, "needs": "VERCEL_TOKEN"},
    {"id": "resend", "name": "Resend", "type": "api", "desc": "Email", "category": "comms", "free": True, "needs": "RESEND_KEY"},
    {"id": "twilio", "name": "Twilio", "type": "api", "desc": "SMS", "category": "comms", "free": True, "needs": "TWILIO_TOKEN"},
    {"id": "neon", "name": "Neon", "type": "api", "desc": "Serverless Postgres", "category": "data", "free": True, "needs": "NEON_KEY"},
    {"id": "telegram", "name": "Telegram Bot", "type": "api", "desc": "Bots", "category": "social", "free": True, "needs": "TELEGRAM_TOKEN"},
    {"id": "groq_compound", "name": "Groq Compound", "type": "agent", "desc": "Compound agentic system", "category": "ai", "free": True},
    {"id": "base44", "name": "Base44 Agent", "type": "agent", "desc": "Autonomous builder", "category": "ai", "free": True},
]


def search_registry(query: str, type_filter: str = ""):
    q = (query or "").lower().strip()
    items = REGISTRY if not type_filter else [r for r in REGISTRY if r["type"] == type_filter]
    if not q:
        return items
    scored = []
    for item in items:
        score = 0
        if q in item["name"].lower():
            score += 10
        if q in item["desc"].lower():
            score += 5
        if q in item["category"].lower():
            score += 8
        if item["type"] == q:
            score += 12
        if q in item["id"]:
            score += 7
        if score > 0:
            scored.append({**item, "score": score})
    return sorted(scored, key=lambda x: -x["score"])


# ---------------- Build wizard templates (ported from bro-build.mjs) ----------------
def _exe_index(name):
    return ('#!/usr/bin/env node\nimport readline from "readline";\n'
            'const Y="\\x1b[38;2;255;215;0m", R="\\x1b[0m";\n'
            'console.log(Y+"  ' + name + '  -  standalone BRO build"+R);\n'
            'const rl=readline.createInterface({input:process.stdin,output:process.stdout});\n'
            'function loop(){ rl.question(Y+"' + name + ' > "+R,(i)=>{\n'
            '  const c=i.trim();\n'
            '  if(c==="/exit")return rl.close();\n'
            '  if(c==="/help")console.log("  /help /about /echo X /exit");\n'
            '  else if(c==="/about")console.log("  ' + name + ' — built by BRO 🌹");\n'
            '  else if(c.startsWith("/echo "))console.log("  "+Y+c.slice(6)+R);\n'
            '  else console.log("  unknown. try /help");\n'
            '  loop();\n});}\nloop();\n')


def _exe_pkg(name):
    return json.dumps({
        "name": name, "version": "0.1.0", "description": name + " standalone terminal",
        "main": "index.js", "bin": {name: "./index.js"},
        "scripts": {"start": "node index.js", "build:exe": "pkg . --targets node18-win-x64 --output " + name + ".exe"},
        "pkg": {"targets": ["node18-win-x64"], "outputPath": "dist"},
        "devDependencies": {"pkg": "^5.8.1"},
    }, indent=2)


def _vanilla_html(idea, name):
    return ('<!doctype html><html><head><meta charset="utf-8"><title>' + name +
            '</title><link rel="stylesheet" href="style.css"></head><body><main><h1>' +
            name + '</h1><p>' + idea + '</p></main></body></html>')


def _vanilla_css():
    return ("body{font-family:system-ui;background:linear-gradient(135deg,#0a0a14,#1a0a2e);"
            "color:#fff;min-height:100vh;display:grid;place-items:center;margin:0}"
            "h1{font-size:4rem;background:linear-gradient(90deg,#ffd200,#ff9500);"
            "-webkit-background-clip:text;color:transparent}")


def build_plan(template, idea, name):
    if template == "exe-bro-clone":
        return {
            "summary": "Double-clickable .exe that launches a yellow BRO-style terminal",
            "stack": "exe",
            "features": ["Bundled with pkg", "Yellow gold theme", "ASCII banner", "Interactive prompt", "No Node install required"],
            "files": [
                {"path": "index.js", "desc": "Terminal app", "content": _exe_index(name)},
                {"path": "package.json", "desc": "Manifest", "content": _exe_pkg(name)},
                {"path": "build.bat", "desc": "Build script", "content": "@echo off\necho Building " + name + ".exe...\ncall npm install\ncall npx pkg . --targets node18-win-x64 --output " + name + ".exe\npause\n"},
                {"path": "README.md", "desc": "Readme", "content": "# " + name + "\n\nStandalone .exe terminal with yellow highlights.\n\n## Build\n```\nbuild.bat\n```\n🌹 Built by BRO\n"},
            ],
        }
    return {
        "summary": "Static site — no build step",
        "stack": "vanilla",
        "features": ["No build step", "Single HTML", "Modern CSS"],
        "files": [
            {"path": "index.html", "desc": "Page", "content": _vanilla_html(idea, name)},
            {"path": "style.css", "desc": "Styles", "content": _vanilla_css()},
        ],
    }


TEMPLATES = [
    {"id": "exe-bro-clone", "label": "Standalone .exe wrapper (yellow BRO terminal)", "stack": "exe"},
    {"id": "vanilla-site", "label": "Vanilla HTML site", "stack": "vanilla"},
]


# ---------------- Build chain (ported sealBlock logic) ----------------
async def get_chain(client_id):
    ch = await sdb.suite_chain.find_one({"client_id": client_id}, {"_id": 0})
    if not ch:
        ch = {"client_id": client_id, "blocks": [], "streak": 0, "lastBuildDate": None, "craftScore": 0}
        await sdb.suite_chain.insert_one(dict(ch))
    return ch


async def seal_block(client_id, summary, files_changed=0, tools_used=0, tokens_spent=0):
    ch = await get_chain(client_id)
    today = date.today().isoformat()
    last = ch.get("lastBuildDate")
    streak = ch.get("streak", 0)
    if last and last != today:
        diff = (date.fromisoformat(today) - date.fromisoformat(last)).days
        streak = streak + 1 if diff == 1 else (1 if diff > 1 else streak)
    elif not last:
        streak = 1
    prev_hash = ch["blocks"][-1]["hash"] if ch["blocks"] else "genesis"
    block = {
        "id": len(ch["blocks"]), "time": now_iso(), "date": today, "summary": summary,
        "filesChanged": files_changed, "toolsUsed": tools_used, "tokensSpent": tokens_spent, "streak": streak,
        "hash": hashlib.sha256(json.dumps({"s": summary, "t": now_iso(), "p": prev_hash}).encode()).hexdigest()[:16],
    }
    craft = ch.get("craftScore", 0) + 10 + files_changed * 2 + tools_used * 3
    ch["blocks"].append(block)
    await sdb.suite_chain.update_one(
        {"client_id": client_id},
        {"$set": {"blocks": ch["blocks"], "streak": streak, "lastBuildDate": today, "craftScore": craft}},
    )
    return {"block": block, "streak": streak, "craftScore": craft}


# ---------------- Models ----------------
class SkillInstall(BaseModel):
    client_id: str
    id: str


class BuildReq(BaseModel):
    client_id: str
    idea: str
    template: str = "vanilla-site"
    name: Optional[str] = ""


class SealReq(BaseModel):
    client_id: str
    summary: str
    filesChanged: int = 0
    toolsUsed: int = 0
    tokensSpent: int = 0


class MemoryReq(BaseModel):
    client_id: str
    kind: str = "observation"
    content: str


class TaskReq(BaseModel):
    client_id: str
    name: str
    type: str = "task"


class DreamReq(BaseModel):
    client_id: str


# ---------------- Endpoints ----------------
@suite_router.get("/registry")
async def registry(q: str = "", type: str = ""):
    return {"items": search_registry(q, type), "total": len(REGISTRY)}


@suite_router.get("/skills")
async def skills(client_id: str):
    docs = await sdb.suite_skills.find({"client_id": client_id}, {"_id": 0}).to_list(200)
    return {"installed": docs}


@suite_router.post("/skills/install")
async def install_skill(req: SkillInstall):
    item = next((r for r in REGISTRY if r["id"] == req.id), None)
    if not item:
        return {"ok": False, "error": "unknown skill"}
    existing = await sdb.suite_skills.find_one({"client_id": req.client_id, "id": req.id})
    if existing:
        return {"ok": True, "already": True}
    skill = {**item, "client_id": req.client_id, "active": True, "level": 1, "installed_at": now_iso()}
    await sdb.suite_skills.insert_one(skill)
    return {"ok": True, "skill": {k: v for k, v in skill.items() if k != "_id"}}


@suite_router.post("/skills/toggle")
async def toggle_skill(req: SkillInstall):
    doc = await sdb.suite_skills.find_one({"client_id": req.client_id, "id": req.id})
    if not doc:
        return {"ok": False}
    await sdb.suite_skills.update_one({"_id": doc["_id"]}, {"$set": {"active": not doc.get("active", True)}})
    return {"ok": True, "active": not doc.get("active", True)}


@suite_router.delete("/skills/{skill_id}")
async def uninstall_skill(skill_id: str, client_id: str):
    await sdb.suite_skills.delete_one({"client_id": client_id, "id": skill_id})
    return {"ok": True}


@suite_router.get("/templates")
async def templates():
    return {"templates": TEMPLATES}


@suite_router.post("/build")
async def build(req: BuildReq):
    name = (req.name or req.idea).lower()
    name = "".join(ch if ch.isalnum() or ch in "-_" else "-" for ch in name).strip("-")[:30] or "bro-app"
    plan = build_plan(req.template, req.idea, name)
    plan["name"] = name
    ch = await seal_block(req.client_id, f"Built {name} ({req.template})", files_changed=len(plan["files"]), tools_used=1)
    build_doc = {
        "id": str(uuid.uuid4()), "client_id": req.client_id, "idea": req.idea,
        "template": req.template, "name": name, "files": len(plan["files"]), "ts": now_iso(),
    }
    await sdb.suite_builds.insert_one(dict(build_doc))
    return {"plan": plan, "chain": ch, "build": build_doc}


@suite_router.get("/builds")
async def builds(client_id: str):
    docs = await sdb.suite_builds.find({"client_id": client_id}, {"_id": 0}).sort("ts", -1).to_list(50)
    return {"builds": docs}


@suite_router.get("/chain")
async def chain(client_id: str):
    ch = await get_chain(client_id)
    return ch


@suite_router.post("/chain/seal")
async def chain_seal(req: SealReq):
    res = await seal_block(req.client_id, req.summary, req.filesChanged, req.toolsUsed, req.tokensSpent)
    return res


@suite_router.get("/brofile")
async def brofile(client_id: str):
    skills_docs = await sdb.suite_skills.find({"client_id": client_id, "active": True}, {"_id": 0}).to_list(200)
    ch = await get_chain(client_id)
    builds_count = await sdb.suite_builds.count_documents({"client_id": client_id})
    stack = sorted({s["category"] for s in skills_docs})
    return {
        "name": "builderBRO-main",
        "stack": stack,
        "files": builds_count,
        "build_streak": ch.get("streak", 0),
        "craft_score": ch.get("craftScore", 0),
        "blocks": len(ch.get("blocks", [])),
        "broficiencies": [{"id": s["id"], "name": s["name"], "type": s["type"]} for s in skills_docs],
        "last_session": now_iso(),
    }


@suite_router.get("/memory")
async def memory(client_id: str):
    docs = await sdb.suite_memory.find({"client_id": client_id}, {"_id": 0}).sort("ts", -1).to_list(100)
    return {"entries": docs}


@suite_router.post("/memory")
async def add_memory(req: MemoryReq):
    doc = {"id": str(uuid.uuid4()), "client_id": req.client_id, "kind": req.kind, "content": req.content, "ts": now_iso()}
    await sdb.suite_memory.insert_one(dict(doc))
    return {"ok": True, "entry": doc}


@suite_router.post("/dream")
async def dream(req: DreamReq):
    mems = await sdb.suite_memory.find({"client_id": req.client_id}, {"_id": 0}).sort("ts", -1).to_list(30)
    if not mems:
        return {"ok": False, "insight": "No memories yet, bro. Log a few things first and I'll dream on 'em."}
    joined = "\n".join(f"- [{m['kind']}] {m['content']}" for m in mems)
    prompt = (
        "You are builderBRO's dream engine. Below are recent memory entries. In your cocky, hyped 'bro' voice, "
        "produce ONE short dream insight (2-4 sentences) spotting a pattern, risk, or next move. Start with a punchy title line.\n\n"
        + joined
    )
    try:
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"dream-{req.client_id}",
                       system_message="You are builderBRO's subconscious. Be insightful, brief, and full of bro energy.").with_model("openai", "gpt-5.4")
        insight = await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        insight = "Bro, the dream machine glitched. Try again."
    doc = {"id": str(uuid.uuid4()), "client_id": req.client_id, "insight": insight, "ts": now_iso(), "resolved": False}
    await sdb.suite_dreams.insert_one(dict(doc))
    return {"ok": True, "dream": doc}


@suite_router.get("/dreams")
async def dreams(client_id: str):
    docs = await sdb.suite_dreams.find({"client_id": client_id}, {"_id": 0}).sort("ts", -1).to_list(50)
    return {"dreams": docs}


@suite_router.get("/tasks")
async def tasks(client_id: str):
    docs = await sdb.suite_tasks.find({"client_id": client_id}, {"_id": 0}).sort("ts", -1).to_list(100)
    return {"tasks": docs}


@suite_router.post("/tasks")
async def add_task(req: TaskReq):
    doc = {"id": str(uuid.uuid4()), "client_id": req.client_id, "name": req.name, "type": req.type,
           "status": "queued", "ts": now_iso()}
    await sdb.suite_tasks.insert_one(dict(doc))
    return {"ok": True, "task": doc}


@suite_router.post("/tasks/{task_id}/advance")
async def advance_task(task_id: str, client_id: str):
    doc = await sdb.suite_tasks.find_one({"client_id": client_id, "id": task_id})
    if not doc:
        return {"ok": False}
    order = {"queued": "running", "running": "done", "done": "done"}
    new_status = order[doc.get("status", "queued")]
    await sdb.suite_tasks.update_one({"_id": doc["_id"]}, {"$set": {"status": new_status}})
    return {"ok": True, "status": new_status}


@suite_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, client_id: str):
    await sdb.suite_tasks.delete_one({"client_id": client_id, "id": task_id})
    return {"ok": True}
