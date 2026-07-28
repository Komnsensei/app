import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import {
  LayoutDashboard, Hammer, Zap, Link2, Brain, Moon, ListChecks, Fingerprint,
  ArrowLeft, MessageSquare, Plus, Check, X, Power, Trash2, Play, Copy, Loader2,
  Flame, Trophy, Search, Terminal,
} from "lucide-react";
import { getClientId } from "@/lib/client";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const AVATAR = "https://static.prod-images.emergentagent.com/jobs/fe8ce98f-bafc-4389-b796-59bcff35d66c/images/91e954e8082e643d55a54060125b068adc55848cf23b389bb5aad7daa0a97951.png";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "build", label: "Build Wizard", icon: Hammer },
  { id: "skills", label: "Bromance Skills", icon: Zap },
  { id: "chain", label: "Build Chain", icon: Link2 },
  { id: "memory", label: "Memory", icon: Brain },
  { id: "dream", label: "Dream Engine", icon: Moon },
  { id: "autopilot", label: "Autopilot", icon: ListChecks },
  { id: "brofile", label: "Brofile DNA", icon: Fingerprint },
];

const Panel = ({ title, sub, children, action }) => (
  <div>
    <div className="flex items-end justify-between flex-wrap gap-3 mb-6">
      <div>
        <h1 className="font-display uppercase text-3xl sm:text-4xl">{title}</h1>
        {sub && <p className="font-mono2 text-sm text-neutral-400 mt-1">{sub}</p>}
      </div>
      {action}
    </div>
    {children}
  </div>
);

const Btn = ({ children, className = "", ...p }) => (
  <button {...p} className={`font-mono2 font-bold uppercase text-sm px-4 py-2.5 border-3 border-[#FFD200] bg-[#FFD200] text-black hover:bg-white transition-colors disabled:opacity-40 ${className}`}>
    {children}
  </button>
);

const Card = ({ children, className = "" }) => (
  <div className={`bg-[#141414] border-3 border-[#FFD200] p-5 ${className}`}>{children}</div>
);

export default function Suite() {
  const [tab, setTab] = useState("overview");
  const cid = useRef(getClientId());
  const [brof, setBrof] = useState(null);

  const loadBrofile = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/brofile`, { params: { client_id: cid.current } });
      setBrof(data);
    } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => { loadBrofile(); }, [loadBrofile, tab]);

  return (
    <div className="pixel-grid min-h-screen w-full flex text-white font-mono2">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-[#0a0a0a] border-r-4 border-[#FFD200] flex flex-col sticky top-0 h-screen" data-testid="suite-sidebar">
        <div className="flex items-center gap-2 px-4 py-4 border-b-4 border-[#FFD200]">
          <img src={AVATAR} alt="bro" className="pixelated w-8 h-8 border-2 border-[#FFD200]" />
          <span className="font-pixel text-[9px] leading-tight">builder<span className="text-[#FFD200]">BRO</span><br />suite</span>
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          {NAV.map((n) => (
            <button
              key={n.id}
              data-testid={`suite-nav-${n.id}`}
              onClick={() => setTab(n.id)}
              className={`w-full flex items-center gap-2.5 text-left text-xs font-bold uppercase px-3 py-2.5 mb-1 border-2 transition-colors ${tab === n.id ? "border-[#FFD200] bg-[#FFD200]/10 text-[#FFD200]" : "border-transparent text-neutral-300 hover:border-neutral-700"}`}
            >
              <n.icon className="w-4 h-4 shrink-0" /> {n.label}
            </button>
          ))}
        </nav>
        <div className="border-t-4 border-[#FFD200] p-2 space-y-1">
          <Link to="/chat" data-testid="suite-to-chat" className="flex items-center gap-2 text-xs px-3 py-2 hover:text-[#FFD200]"><MessageSquare className="w-4 h-4" /> Chat console</Link>
          <Link to="/" data-testid="suite-to-home" className="flex items-center gap-2 text-xs px-3 py-2 hover:text-[#FFD200]"><ArrowLeft className="w-4 h-4" /> Back to site</Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 p-6 sm:p-10 overflow-y-auto h-screen">
        {tab === "overview" && <Overview brof={brof} setTab={setTab} />}
        {tab === "build" && <BuildWizard cid={cid.current} onDone={loadBrofile} />}
        {tab === "skills" && <Skills cid={cid.current} onChange={loadBrofile} />}
        {tab === "chain" && <Chain cid={cid.current} onChange={loadBrofile} />}
        {tab === "memory" && <Memory cid={cid.current} />}
        {tab === "dream" && <Dream cid={cid.current} />}
        {tab === "autopilot" && <Autopilot cid={cid.current} />}
        {tab === "brofile" && <Brofile brof={brof} reload={loadBrofile} />}
      </main>
    </div>
  );
}

/* ---------------- Overview ---------------- */
function Overview({ brof, setTab }) {
  const stats = [
    { icon: Flame, label: "Build streak", value: brof?.build_streak ?? 0, hint: "days shipping" },
    { icon: Trophy, label: "Craft score", value: brof?.craft_score ?? 0, hint: "XP earned" },
    { icon: Link2, label: "Chain blocks", value: brof?.blocks ?? 0, hint: "ships sealed" },
    { icon: Zap, label: "Broficiencies", value: brof?.broficiencies?.length ?? 0, hint: "skills active" },
  ];
  return (
    <Panel title="Command Center" sub="Everything builderBRO can do — one clickable suite, bro.">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <Card key={s.label} className="!p-4">
            <s.icon className="w-6 h-6 text-[#FFD200]" />
            <div className="font-display text-4xl mt-2" data-testid={`stat-${s.label.replace(/\s+/g, "-").toLowerCase()}`}>{s.value}</div>
            <div className="text-xs uppercase font-bold mt-1">{s.label}</div>
            <div className="text-[11px] text-neutral-500">{s.hint}</div>
          </Card>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {NAV.filter((n) => n.id !== "overview").map((n) => (
          <button key={n.id} data-testid={`overview-tile-${n.id}`} onClick={() => setTab(n.id)}
            className="text-left bg-[#141414] border-3 border-[#FFD200] p-5 hover:-translate-y-1 transition-transform">
            <n.icon className="w-7 h-7 text-[#FFD200]" />
            <div className="font-display uppercase text-xl mt-3">{n.label}</div>
          </button>
        ))}
      </div>
    </Panel>
  );
}

/* ---------------- Build Wizard ---------------- */
function BuildWizard({ cid, onDone }) {
  const [idea, setIdea] = useState("");
  const [template, setTemplate] = useState("vanilla-site");
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [active, setActive] = useState(0);
  const [builds, setBuilds] = useState([]);

  const loadBuilds = useCallback(async () => {
    const { data } = await axios.get(`${API}/builds`, { params: { client_id: cid } });
    setBuilds(data.builds || []);
  }, [cid]);

  useEffect(() => {
    axios.get(`${API}/templates`).then(({ data }) => setTemplates(data.templates || []));
    loadBuilds();
  }, [loadBuilds]);

  const run = async () => {
    if (!idea.trim()) return;
    setLoading(true); setPlan(null);
    try {
      const { data } = await axios.post(`${API}/build`, { client_id: cid, idea: idea.trim(), template });
      setPlan(data.plan); setActive(0);
      toast.success(`Shipped ${data.plan.name} · streak ${data.chain.streak} 🔨`);
      loadBuilds(); onDone?.();
    } catch (e) { toast.error("Build flopped, bro."); }
    finally { setLoading(false); }
  };

  return (
    <Panel title="Build Wizard" sub="Kraft-01 plans it, templates ship it. No LLM round-trip — real files, instantly.">
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <label className="text-xs uppercase font-bold text-neutral-400">What are we building?</label>
          <input data-testid="build-idea" value={idea} onChange={(e) => setIdea(e.target.value)}
            placeholder="a neon landing page" className="w-full mt-2 bg-black border-2 border-[#FFD200] px-3 py-2.5 text-sm outline-none" />
          <label className="text-xs uppercase font-bold text-neutral-400 block mt-4 mb-2">Template</label>
          <div className="space-y-2">
            {templates.map((t) => (
              <button key={t.id} data-testid={`build-template-${t.id}`} onClick={() => setTemplate(t.id)}
                className={`w-full text-left border-2 p-3 text-sm flex items-center justify-between ${template === t.id ? "border-[#FFD200] bg-[#FFD200]/10" : "border-neutral-700 hover:border-[#FFD200]"}`}>
                <span><b>{t.id}</b><span className="block text-xs text-neutral-400">{t.label}</span></span>
                {template === t.id && <Check className="w-5 h-5 text-[#FFD200]" />}
              </button>
            ))}
          </div>
          <Btn data-testid="build-run" onClick={run} disabled={loading || !idea.trim()} className="mt-4 w-full">
            {loading ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Approve & build →"}
          </Btn>
        </Card>

        <Card>
          {!plan ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-neutral-500 text-sm py-10">
              <Hammer className="w-10 h-10 mb-3" /> Your generated files land here, bro.
            </div>
          ) : (
            <div>
              <div className="font-display uppercase text-2xl text-[#FFD200]">🚀 {plan.name}</div>
              <p className="text-xs text-neutral-400 mb-3">{plan.summary}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {plan.files.map((f, i) => (
                  <button key={f.path} data-testid={`build-file-${f.path}`} onClick={() => setActive(i)}
                    className={`text-xs px-2 py-1 border-2 ${active === i ? "border-[#FFD200] bg-[#FFD200] text-black" : "border-neutral-700"}`}>{f.path}</button>
                ))}
              </div>
              <div className="relative">
                <button onClick={() => { navigator.clipboard.writeText(plan.files[active].content); toast.success("Copied, bro."); }}
                  className="absolute top-2 right-2 p-1.5 bg-[#FFD200] text-black border-2 border-black" data-testid="build-copy"><Copy className="w-3.5 h-3.5" /></button>
                <pre className="bg-black border-2 border-[#FFD200] p-3 text-[11px] text-[#7CFC00] overflow-auto max-h-72 whitespace-pre-wrap">{plan.files[active].content}</pre>
              </div>
            </div>
          )}
        </Card>
      </div>

      {builds.length > 0 && (
        <div className="mt-6">
          <h2 className="font-pixel text-[10px] uppercase text-neutral-400 mb-3">Build history</h2>
          <div className="space-y-2">
            {builds.map((b) => (
              <div key={b.id} className="flex items-center gap-3 text-sm bg-[#141414] border-2 border-neutral-800 px-3 py-2">
                <Hammer className="w-4 h-4 text-[#FFD200]" />
                <b>{b.name}</b><span className="text-neutral-500 text-xs">{b.template} · {b.files} files</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

/* ---------------- Skills / Bromance ---------------- */
function Skills({ cid, onChange }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [items, setItems] = useState([]);
  const [installed, setInstalled] = useState([]);

  const load = useCallback(async () => {
    const [reg, ins] = await Promise.all([
      axios.get(`${API}/registry`, { params: { q, type } }),
      axios.get(`${API}/skills`, { params: { client_id: cid } }),
    ]);
    setItems(reg.data.items || []);
    setInstalled(ins.data.installed || []);
  }, [q, type, cid]);

  useEffect(() => { load(); }, [load]);
  const isInstalled = (id) => installed.find((s) => s.id === id);

  const install = async (id) => { await axios.post(`${API}/skills/install`, { client_id: cid, id }); toast.success("Installed, bro 💪"); load(); onChange?.(); };
  const toggle = async (id) => { await axios.post(`${API}/skills/toggle`, { client_id: cid, id }); load(); onChange?.(); };
  const uninstall = async (id) => { await axios.delete(`${API}/skills/${id}`, { params: { client_id: cid } }); load(); onChange?.(); };

  const TYPES = ["", "mcp", "llm", "api", "agent"];
  return (
    <Panel title="Bromance Skills" sub="Search the connector registry, install broficiencies, toggle 'em on and off.">
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-2 bg-[#141414] border-2 border-[#FFD200] px-3 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#FFD200]" />
          <input data-testid="skill-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="search connectors..." className="bg-transparent py-2.5 text-sm outline-none flex-1" />
        </div>
        {TYPES.map((t) => (
          <button key={t || "all"} data-testid={`skill-type-${t || "all"}`} onClick={() => setType(t)}
            className={`text-xs font-bold uppercase px-3 py-2 border-2 ${type === t ? "border-[#FFD200] bg-[#FFD200] text-black" : "border-neutral-700"}`}>{t || "all"}</button>
        ))}
      </div>

      {installed.length > 0 && (
        <div className="mb-6">
          <h2 className="font-pixel text-[10px] uppercase text-neutral-400 mb-2">Installed ({installed.length})</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {installed.map((s) => (
              <div key={s.id} data-testid={`installed-${s.id}`} className={`border-2 p-3 text-sm ${s.active ? "border-[#FFD200] bg-[#FFD200]/10" : "border-neutral-700 opacity-60"}`}>
                <div className="flex items-center justify-between">
                  <b>{s.name}</b>
                  <div className="flex gap-1">
                    <button data-testid={`skill-toggle-${s.id}`} onClick={() => toggle(s.id)} title="toggle" className="p-1 hover:text-[#7CFC00]"><Power className="w-4 h-4" /></button>
                    <button data-testid={`skill-uninstall-${s.id}`} onClick={() => uninstall(s.id)} title="uninstall" className="p-1 hover:text-[#FF3366]"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <span className="text-[10px] uppercase text-neutral-500">{s.type} · {s.active ? "active" : "off"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {items.map((r) => (
          <div key={r.id} data-testid={`registry-${r.id}`} className="border-2 border-neutral-800 p-3 text-sm flex items-start justify-between gap-2 hover:border-[#FFD200] transition-colors">
            <div className="min-w-0">
              <div className="flex items-center gap-2"><b className="truncate">{r.name}</b><span className="text-[9px] uppercase border border-[#FFD200] text-[#FFD200] px-1">{r.type}</span></div>
              <div className="text-xs text-neutral-500 truncate">{r.desc}</div>
              {r.needs && <div className="text-[10px] text-[#FF9500] mt-0.5">needs {r.needs}</div>}
            </div>
            {isInstalled(r.id) ? (
              <span className="text-[#7CFC00] shrink-0"><Check className="w-5 h-5" /></span>
            ) : (
              <button data-testid={`skill-install-${r.id}`} onClick={() => install(r.id)} className="shrink-0 p-1.5 bg-[#FFD200] text-black border-2 border-black"><Plus className="w-4 h-4" /></button>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------------- Build Chain ---------------- */
function Chain({ cid, onChange }) {
  const [chain, setChain] = useState(null);
  const [summary, setSummary] = useState("");
  const load = useCallback(async () => {
    const { data } = await axios.get(`${API}/chain`, { params: { client_id: cid } });
    setChain(data);
  }, [cid]);
  useEffect(() => { load(); }, [load]);

  const seal = async () => {
    if (!summary.trim()) return;
    const { data } = await axios.post(`${API}/chain/seal`, { client_id: cid, summary: summary.trim(), filesChanged: 1, toolsUsed: 1 });
    toast.success(`Block sealed · streak ${data.streak} 🔥`);
    setSummary(""); load(); onChange?.();
  };

  return (
    <Panel title="Build Chain" sub="Every ship seals a hash-linked block. Don't break the streak, bro.">
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="!p-4"><Flame className="w-6 h-6 text-[#FF9500]" /><div className="font-display text-4xl mt-1" data-testid="chain-streak">{chain?.streak ?? 0}</div><div className="text-xs uppercase">day streak</div></Card>
        <Card className="!p-4"><Trophy className="w-6 h-6 text-[#FFD200]" /><div className="font-display text-4xl mt-1" data-testid="chain-craft">{chain?.craftScore ?? 0}</div><div className="text-xs uppercase">craft score</div></Card>
        <Card className="!p-4"><Link2 className="w-6 h-6 text-[#7CFC00]" /><div className="font-display text-4xl mt-1">{chain?.blocks?.length ?? 0}</div><div className="text-xs uppercase">blocks</div></Card>
      </div>

      <Card className="mb-6">
        <label className="text-xs uppercase font-bold text-neutral-400">Seal a block (log a ship)</label>
        <div className="flex gap-2 mt-2">
          <input data-testid="chain-seal-summary" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="what did you ship, bro?" className="flex-1 bg-black border-2 border-[#FFD200] px-3 py-2.5 text-sm outline-none" />
          <Btn data-testid="chain-seal-btn" onClick={seal} disabled={!summary.trim()}>Seal 🔨</Btn>
        </div>
      </Card>

      <div className="space-y-2">
        {(chain?.blocks || []).slice().reverse().map((b) => (
          <div key={b.id} data-testid={`chain-block-${b.id}`} className="flex items-center gap-3 bg-[#141414] border-2 border-neutral-800 px-3 py-2.5 text-sm">
            <Link2 className="w-4 h-4 text-[#FFD200] shrink-0" />
            <div className="flex-1 min-w-0"><b className="truncate block">{b.summary}</b><span className="text-[10px] text-neutral-500 font-mono2">#{b.id} · {b.hash} · streak {b.streak}</span></div>
            <span className="text-[10px] text-neutral-500">{b.date}</span>
          </div>
        ))}
        {chain?.blocks?.length === 0 && <p className="text-sm text-neutral-500">No blocks yet. Seal your first ship above.</p>}
      </div>
    </Panel>
  );
}

/* ---------------- Memory ---------------- */
function Memory({ cid }) {
  const [entries, setEntries] = useState([]);
  const [content, setContent] = useState("");
  const [kind, setKind] = useState("observation");
  const load = useCallback(async () => {
    const { data } = await axios.get(`${API}/memory`, { params: { client_id: cid } });
    setEntries(data.entries || []);
  }, [cid]);
  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!content.trim()) return;
    await axios.post(`${API}/memory`, { client_id: cid, kind, content: content.trim() });
    setContent(""); load(); toast.success("Memorized, bro.");
  };
  const KINDS = ["observation", "goal", "fact", "idea"];
  return (
    <Panel title="Memory" sub="What the bro remembers. Feed it — the Dream Engine chews on this.">
      <Card className="mb-6">
        <div className="flex flex-wrap gap-2 mb-2">
          {KINDS.map((k) => (
            <button key={k} data-testid={`memory-kind-${k}`} onClick={() => setKind(k)} className={`text-xs uppercase font-bold px-3 py-1.5 border-2 ${kind === k ? "border-[#FFD200] bg-[#FFD200] text-black" : "border-neutral-700"}`}>{k}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <input data-testid="memory-input" value={content} onChange={(e) => setContent(e.target.value)} placeholder="log something for the bro to remember..." className="flex-1 bg-black border-2 border-[#FFD200] px-3 py-2.5 text-sm outline-none" />
          <Btn data-testid="memory-add" onClick={add} disabled={!content.trim()}>Memorize</Btn>
        </div>
      </Card>
      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.id} className="flex items-start gap-3 bg-[#141414] border-2 border-neutral-800 px-3 py-2.5 text-sm">
            <span className="text-[9px] uppercase border border-[#FFD200] text-[#FFD200] px-1 mt-0.5">{e.kind}</span>
            <span className="flex-1">{e.content}</span>
          </div>
        ))}
        {entries.length === 0 && <p className="text-sm text-neutral-500">Empty mind, bro. Log something.</p>}
      </div>
    </Panel>
  );
}

/* ---------------- Dream ---------------- */
function Dream({ cid }) {
  const [dreams, setDreams] = useState([]);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    const { data } = await axios.get(`${API}/dreams`, { params: { client_id: cid } });
    setDreams(data.dreams || []);
  }, [cid]);
  useEffect(() => { load(); }, [load]);

  const run = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/dream`, { client_id: cid });
      if (!data.ok) toast(data.insight);
      else { toast.success("The bro dreamed 💭"); load(); }
    } catch (e) { toast.error("Dream glitched, bro."); }
    finally { setLoading(false); }
  };
  return (
    <Panel title="Dream Engine" sub="The bro's subconscious. It reads your memory and spits insight." action={
      <Btn data-testid="dream-run" onClick={run} disabled={loading}>{loading ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Dream now 💭"}</Btn>
    }>
      <div className="space-y-3">
        {dreams.map((d) => (
          <Card key={d.id} data-testid={`dream-${d.id}`}>
            <div className="flex items-center gap-2 text-[#FFD200] text-xs uppercase font-bold mb-2"><Moon className="w-4 h-4" /> {new Date(d.ts).toLocaleString()}</div>
            <div className="text-sm whitespace-pre-wrap text-[#e8ffe8]">{d.insight}</div>
          </Card>
        ))}
        {dreams.length === 0 && <p className="text-sm text-neutral-500">No dreams yet. Log some memories, then hit Dream now.</p>}
      </div>
    </Panel>
  );
}

/* ---------------- Autopilot ---------------- */
function Autopilot({ cid }) {
  const [tasks, setTasks] = useState([]);
  const [name, setName] = useState("");
  const load = useCallback(async () => {
    const { data } = await axios.get(`${API}/tasks`, { params: { client_id: cid } });
    setTasks(data.tasks || []);
  }, [cid]);
  useEffect(() => { load(); }, [load]);

  const add = async () => { if (!name.trim()) return; await axios.post(`${API}/tasks`, { client_id: cid, name: name.trim() }); setName(""); load(); };
  const advance = async (id) => { await axios.post(`${API}/tasks/${id}/advance`, null, { params: { client_id: cid } }); load(); };
  const del = async (id) => { await axios.delete(`${API}/tasks/${id}`, { params: { client_id: cid } }); load(); };

  const COLOR = { queued: "text-neutral-400 border-neutral-600", running: "text-[#FFD200] border-[#FFD200]", done: "text-[#7CFC00] border-[#7CFC00]" };
  return (
    <Panel title="Autopilot" sub="Queue tasks and watch the bro grind through 'em.">
      <Card className="mb-6">
        <div className="flex gap-2">
          <input data-testid="task-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="queue a task (e.g. scan repo for secrets)" className="flex-1 bg-black border-2 border-[#FFD200] px-3 py-2.5 text-sm outline-none" />
          <Btn data-testid="task-add" onClick={add} disabled={!name.trim()}>Queue</Btn>
        </div>
      </Card>
      <div className="space-y-2">
        {tasks.map((t) => (
          <div key={t.id} data-testid={`task-${t.id}`} className="flex items-center gap-3 bg-[#141414] border-2 border-neutral-800 px-3 py-2.5 text-sm">
            <span className={`text-[10px] uppercase font-bold border px-1.5 py-0.5 ${COLOR[t.status]}`}>{t.status}</span>
            <span className="flex-1 truncate">{t.name}</span>
            {t.status !== "done" && <button data-testid={`task-advance-${t.id}`} onClick={() => advance(t.id)} title="advance" className="p-1 hover:text-[#FFD200]"><Play className="w-4 h-4" /></button>}
            <button data-testid={`task-delete-${t.id}`} onClick={() => del(t.id)} className="p-1 hover:text-[#FF3366]"><X className="w-4 h-4" /></button>
          </div>
        ))}
        {tasks.length === 0 && <p className="text-sm text-neutral-500">Queue's empty, bro. Add a task.</p>}
      </div>
    </Panel>
  );
}

/* ---------------- Brofile ---------------- */
function Brofile({ brof, reload }) {
  useEffect(() => { reload?.(); }, [reload]);
  const pretty = brof ? JSON.stringify(brof, null, 2) : "loading...";
  return (
    <Panel title="Brofile DNA" sub="The .brofile — your project's identity, live from everything you've done here." action={
      <Btn data-testid="brofile-copy" onClick={() => { navigator.clipboard.writeText(pretty); toast.success("Copied .brofile, bro."); }}><Copy className="w-4 h-4 inline mr-1" /> Copy</Btn>
    }>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="space-y-3 text-sm">
            <Row k="name" v={brof?.name} />
            <Row k="build streak" v={brof?.build_streak} />
            <Row k="craft score" v={brof?.craft_score} />
            <Row k="chain blocks" v={brof?.blocks} />
            <Row k="builds" v={brof?.files} />
            <div>
              <div className="text-xs uppercase text-neutral-400 mb-1">stack</div>
              <div className="flex flex-wrap gap-1.5">{(brof?.stack || []).map((s) => <span key={s} className="text-[10px] uppercase border border-[#FFD200] text-[#FFD200] px-1.5 py-0.5">{s}</span>)}{(!brof?.stack?.length) && <span className="text-neutral-600 text-xs">none yet</span>}</div>
            </div>
            <div>
              <div className="text-xs uppercase text-neutral-400 mb-1">broficiencies</div>
              <div className="flex flex-wrap gap-1.5">{(brof?.broficiencies || []).map((b) => <span key={b.id} className="text-[10px] uppercase border border-[#7CFC00] text-[#7CFC00] px-1.5 py-0.5">{b.name}</span>)}{(!brof?.broficiencies?.length) && <span className="text-neutral-600 text-xs">install some skills</span>}</div>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-xs uppercase text-neutral-400 mb-2"><Terminal className="w-4 h-4" /> .brofile</div>
          <pre data-testid="brofile-json" className="bg-black border-2 border-[#FFD200] p-3 text-[11px] text-[#7CFC00] overflow-auto max-h-96">{pretty}</pre>
        </Card>
      </div>
    </Panel>
  );
}
const Row = ({ k, v }) => (
  <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
    <span className="text-xs uppercase text-neutral-400">{k}</span>
    <span className="font-bold">{v ?? 0}</span>
  </div>
);
