export const GITHUB_URL = "https://github.com/komnsensei/builderbro";

export const QUIPS = [
  "Spotting you, bro. Don't drop the weight...",
  "Pouring the concrete...",
  "Curling some tokens real quick...",
  "Racking the plates...",
  "Warming up the compiler, bro...",
  "Flexing the neural nets...",
  "Reading your project like a pre-workout label...",
  "Hard hat on. Thinking hard...",
];

export const FEATURES = [
  {
    n: "01",
    title: "CLI CHAT AGENT",
    desc: "Chat straight from your terminal. Inspect local files, run project helpers, and lean on built-in memory + history. Your bro never forgets a rep.",
    tag: "terminal-first",
  },
  {
    n: "02",
    title: "BUILD WIZARD",
    desc: "Scaffold starter projects in seconds — vanilla sites, standalone terminal wrappers, whatever you're benching today.",
    tag: "npm start",
  },
  {
    n: "03",
    title: "BROMANCE CONNECTORS",
    desc: "Browse + install connector metadata for MCP servers, LLM providers, APIs, tunnels and agents. Plug in your whole gym.",
    tag: "skills",
  },
  {
    n: "04",
    title: "OPTIONAL WEB UI",
    desc: "Spin up a local HTTP server for chat, queues, uploads, generated files and streaming task updates. Same bro, bigger screen.",
    tag: "localhost:4200",
  },
  {
    n: "05",
    title: "AUTOMATION HELPERS",
    desc: "Telegram bridge, autopilot task records, dream/memory logs, chain summaries and full project scans. Set it, forget it, ship it.",
    tag: "autopilot",
  },
  {
    n: "06",
    title: "BUILD-STREAK CHAIN",
    desc: "Every ship seals a block in your build chain. Track streaks, files changed and tools used. BROs don't let BROs break the streak.",
    tag: "streak++",
  },
];

export const CONNECTORS = [
  { name: "Filesystem", type: "MCP" },
  { name: "GitHub", type: "MCP" },
  { name: "Postgres", type: "MCP" },
  { name: "SQLite", type: "MCP" },
  { name: "MongoDB", type: "MCP" },
  { name: "Redis", type: "MCP" },
  { name: "Puppeteer", type: "MCP" },
  { name: "Playwright", type: "MCP" },
  { name: "Slack", type: "MCP" },
  { name: "Discord", type: "MCP" },
  { name: "Notion", type: "MCP" },
  { name: "Linear", type: "MCP" },
  { name: "Docker", type: "MCP" },
  { name: "Cloudflare", type: "MCP" },
  { name: "Supabase", type: "MCP" },
  { name: "Groq", type: "LLM" },
  { name: "Cerebras", type: "LLM" },
  { name: "SambaNova", type: "LLM" },
  { name: "OpenRouter", type: "LLM" },
  { name: "Mistral", type: "LLM" },
  { name: "Ollama", type: "LLM" },
  { name: "LM Studio", type: "LLM" },
  { name: "Tavily", type: "API" },
  { name: "Serper", type: "API" },
  { name: "Firecrawl", type: "API" },
  { name: "Resend", type: "API" },
  { name: "Twilio", type: "API" },
  { name: "Replicate", type: "API" },
  { name: "ngrok", type: "TUNNEL" },
  { name: "cloudflared", type: "TUNNEL" },
  { name: "Serveo", type: "TUNNEL" },
  { name: "Base44", type: "AGENT" },
];

export const ABILITIES = [
  { label: "Scaffold a project", prompt: "Scaffold me a starter project. Ask me what kind if you need to, then give me the exact commands." },
  { label: "Find a connector", prompt: "Help me find the right Bromance connector for talking to a Postgres database." },
  { label: "Explain the build wizard", prompt: "Explain how the builderBRO build wizard works and what it can scaffold." },
  { label: "Review my repo", prompt: "How do I get you to scan and review my local project? Walk me through it." },
];
