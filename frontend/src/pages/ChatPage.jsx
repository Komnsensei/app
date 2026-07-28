import { useState, useRef, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import {
  Plus, MessageSquare, Trash2, ArrowLeft, Github, Send, Paperclip,
  Mic, Cpu, ChevronDown, Dumbbell, Sparkles, Menu, X, HardHat, Terminal,
  Loader2, FileText, StopCircle, Settings, Check, Zap,
} from "lucide-react";
import { QUIPS, GITHUB_URL } from "@/lib/broData";
import { getClientId, getSavedSession, saveSession, clearSavedSession } from "@/lib/client";
import { getModel, saveModel } from "@/lib/client";
import Markdown from "@/components/Markdown";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const AVATAR = "https://static.prod-images.emergentagent.com/jobs/fe8ce98f-bafc-4389-b796-59bcff35d66c/images/91e954e8082e643d55a54060125b068adc55848cf23b389bb5aad7daa0a97951.png";
const MASCOT = "https://static.prod-images.emergentagent.com/jobs/fe8ce98f-bafc-4389-b796-59bcff35d66c/images/878e008bd0f1deae6887e5f9c19b9b903ca14aa983ba778ca4213fc4538eba97.png";

const SUGGESTIONS = [
  { t: "Scaffold a vanilla site", p: "Scaffold me a vanilla site. Give me the exact builderBRO commands." },
  { t: "Find a Postgres connector", p: "Find me the right Bromance connector to talk to a Postgres database." },
  { t: "Spot me for launch day", p: "Spot me, bro. I'm launching my side project this week.", mode: "spot" },
  { t: "Explain the build wizard", p: "Explain what the builderBRO build wizard can scaffold." },
];

const MODELS = [
  { id: "gpt-5.4", label: "builderBRO", provider: "OpenAI", sub: "gpt-5.4", blurb: "The all-rounder. Fast, sharp, ships clean code." },
  { id: "claude-sonnet-4-6", label: "bro-sonnet", provider: "Anthropic", sub: "claude-sonnet-4.6", blurb: "The craftsman. Deep reasoning + long context." },
  { id: "gemini-3.1-pro", label: "bro-gemini", provider: "Google", sub: "gemini-3.1 pro", blurb: "The heavy lifter. Big brain for big builds." },
];

export default function ChatPage() {
  const [conversations, setConversations] = useState([]);
  const [sessionId, setSessionId] = useState(() => getSavedSession() || crypto.randomUUID());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [quip, setQuip] = useState(QUIPS[0]);
  const [elapsed, setElapsed] = useState(0);
  const [spot, setSpot] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [model, setModel] = useState(() => getModel());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const scrollRef = useRef(null);
  const timerRef = useRef(null);
  const quipRef = useRef(null);
  const taRef = useRef(null);
  const clientId = useRef(getClientId());

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/conversations`, { params: { client_id: clientId.current } });
      setConversations(data.conversations || []);
    } catch (e) {
      /* ignore */
    }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // Restore the last open conversation on reload (P1 persistence).
  useEffect(() => {
    const saved = getSavedSession();
    if (!saved) return;
    (async () => {
      try {
        const { data } = await axios.get(`${API}/chat/history/${saved}`);
        if (data.messages?.length) {
          setMessages(data.messages.map((m) => ({ role: m.role, content: m.content })));
        }
      } catch (e) { /* ignore */ }
    })();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, waiting]);

  const startTickers = () => {
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed((e) => e + 0.1), 100);
    quipRef.current = setInterval(() => setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]), 2200);
  };
  const stopTickers = () => { clearInterval(timerRef.current); clearInterval(quipRef.current); };

  const newChat = () => {
    if (loading) return;
    const id = crypto.randomUUID();
    setSessionId(id);
    saveSession(id);
    setMessages([]);
    setSpot(false);
    setSidebar(false);
  };

  const openConversation = async (id) => {
    if (loading) return;
    setSessionId(id);
    saveSession(id);
    setSidebar(false);
    try {
      const { data } = await axios.get(`${API}/chat/history/${id}`);
      setMessages((data.messages || []).map((m) => ({ role: m.role, content: m.content })));
    } catch (e) {
      setMessages([]);
    }
  };

  const removeConversation = async (id, e) => {
    e.stopPropagation();
    await axios.delete(`${API}/conversations/${id}`);
    toast.success("Wiped that one, bro.");
    if (id === sessionId) { clearSavedSession(); newChat(); }
    loadConversations();
  };

  const BACKEND = process.env.REACT_APP_BACKEND_URL;

  const chooseModel = (id) => { setModel(id); saveModel(id); setModelOpen(false); };

  const clearAllHistory = async () => {
    try {
      await Promise.all(conversations.map((c) => axios.delete(`${API}/conversations/${c.session_id}`)));
    } catch (e) { /* ignore */ }
    clearSavedSession();
    setConversations([]);
    setSettingsOpen(false);
    newChat();
    toast.success("History wiped clean, bro.");
  };

  const currentModel = MODELS.find((m) => m.id === model) || MODELS[0];

  const uploadFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUploading(true);
    for (const f of files) {
      const fd = new FormData();
      fd.append("file", f);
      try {
        const { data } = await axios.post(`${API}/upload`, fd);
        setAttachments((a) => [...a, data]);
      } catch (e) {
        toast.error(`Couldn't upload ${f.name}, bro.`);
      }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachment = (id) => setAttachments((a) => a.filter((x) => x.id !== id));

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        setRecording(false);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("file", blob, "voice.webm");
          const { data } = await axios.post(`${API}/transcribe`, fd);
          if (data.text) {
            setInput((v) => (v ? v + " " : "") + data.text);
            toast.success("Got it, bro.");
          } else {
            toast("Didn't catch that, bro.");
          }
        } catch (e) {
          toast.error("Transcription flopped, bro.");
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch (e) {
      toast.error("Mic access denied, bro.");
    }
  };

  const send = async (text, forceMode) => {
    const content = (text ?? input).trim();
    if ((!content && attachments.length === 0) || loading) return;
    const mode = forceMode || (spot ? "spot" : "chat");

    let payloadText = content;
    if (attachments.length) {
      payloadText += (content ? "\n\n" : "") + "---\nAttached files:\n" +
        attachments.map((a) => `- ${a.filename} (${BACKEND}${a.url})`).join("\n");
      for (const a of attachments.filter((x) => x.text_preview)) {
        payloadText += `\n\n**${a.filename}**\n\`\`\`\n${a.text_preview}\n\`\`\``;
      }
    }

    setInput("");
    setAttachments([]);
    saveSession(sessionId);
    if (taRef.current) taRef.current.style.height = "auto";
    setMessages((m) => [...m, { role: "user", content: payloadText }, { role: "assistant", content: "" }]);
    setLoading(true);
    setWaiting(true);
    setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
    startTickers();

    try {
      const res = await fetch(`${API}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, message: payloadText, mode, client_id: clientId.current, model }),
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let first = true;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop();
        for (const frame of frames) {
          if (!frame.startsWith("data: ")) continue;
          const token = frame.slice(6);
          if (token === "[DONE]") continue;
          if (first) { setWaiting(false); first = false; }
          setMessages((m) => {
            const c = [...m];
            c[c.length - 1] = { role: "assistant", content: c[c.length - 1].content + token };
            return c;
          });
        }
      }
    } catch (e) {
      setMessages((m) => {
        const c = [...m];
        c[c.length - 1] = { role: "assistant", content: "Bro, the connection snapped mid-rep. Hit send again." };
        return c;
      });
    } finally {
      setLoading(false);
      setWaiting(false);
      stopTickers();
      loadConversations();
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };
  const autoGrow = (e) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  const empty = messages.length === 0;

  return (
    <div className="pixel-grid h-screen w-full flex text-white font-mono2 overflow-hidden">
      {/* Sidebar */}
      <aside
        data-testid="chat-sidebar"
        className={`fixed md:static z-40 h-full w-72 bg-[#0a0a0a] border-r-4 border-[#FFD200] flex flex-col transition-transform duration-200 ${sidebar ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b-4 border-[#FFD200]">
          <Link to="/" className="flex items-center gap-2" data-testid="sidebar-logo">
            <img src={AVATAR} alt="bro" className="pixelated w-8 h-8 border-2 border-[#FFD200]" />
            <span className="font-pixel text-[10px] leading-tight">builder<span className="text-[#FFD200]">BRO</span></span>
          </Link>
          <button className="md:hidden" onClick={() => setSidebar(false)} data-testid="sidebar-close"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-3">
          <button
            data-testid="new-chat-btn"
            onClick={newChat}
            className="w-full flex items-center justify-center gap-2 bg-[#FFD200] text-black font-bold uppercase text-sm px-3 py-2.5 border-3 border-[#FFD200] hover:bg-white transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={3} /> New build
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2">
          <p className="font-pixel text-[8px] text-neutral-500 uppercase px-2 py-2">History</p>
          {conversations.length === 0 && (
            <p className="text-xs text-neutral-600 px-2">No builds yet, bro.</p>
          )}
          {conversations.map((c) => (
            <button
              key={c.session_id}
              data-testid={`conv-${c.session_id}`}
              onClick={() => openConversation(c.session_id)}
              className={`group w-full flex items-center gap-2 text-left text-xs px-2 py-2.5 mb-1 border-2 transition-colors ${c.session_id === sessionId ? "border-[#FFD200] bg-[#FFD200]/10" : "border-transparent hover:border-neutral-700"}`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#FFD200]" />
              <span className="flex-1 truncate">{c.title}</span>
              <span
                onClick={(e) => removeConversation(c.session_id, e)}
                className="opacity-0 group-hover:opacity-100 hover:text-[#FF3366]"
                data-testid={`conv-delete-${c.session_id}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>

        <div className="border-t-4 border-[#FFD200] p-3 flex items-center justify-between text-xs">
          <Link to="/suite" className="flex items-center gap-1.5 hover:text-[#FFD200]" data-testid="chat-to-suite">
            <ArrowLeft className="w-4 h-4" /> The Suite
          </Link>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="hover:text-[#FFD200]" data-testid="sidebar-github">
            <Github className="w-4 h-4" />
          </a>
        </div>
      </aside>

      {sidebar && <div className="fixed inset-0 bg-black/60 z-30 md:hidden" onClick={() => setSidebar(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Topbar */}
        <header className="flex items-center justify-between px-4 py-3 border-b-4 border-[#FFD200] bg-[#0a0a0a]/90 relative z-20">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setSidebar(true)} data-testid="sidebar-open"><Menu className="w-5 h-5" /></button>
            <div className="relative">
              <button
                data-testid="model-selector"
                onClick={() => setModelOpen((o) => !o)}
                className="flex items-center gap-2 bg-[#141414] border-3 border-[#FFD200] px-3 py-1.5 text-sm font-bold"
              >
                <Cpu className="w-4 h-4 text-[#FFD200]" /> {currentModel.sub}
                <ChevronDown className={`w-4 h-4 transition-transform ${modelOpen ? "rotate-180" : ""}`} />
              </button>
              {modelOpen && (
                <div className="absolute top-full mt-2 w-64 bg-[#0a0a0a] border-3 border-[#FFD200] z-30" data-testid="model-menu">
                  {MODELS.map((m) => (
                    <button
                      key={m.id}
                      data-testid={`model-option-${m.id}`}
                      onClick={() => chooseModel(m.id)}
                      className={`w-full text-left px-3 py-2.5 text-xs border-b-2 border-neutral-800 last:border-0 flex items-center justify-between hover:bg-[#FFD200]/10 ${m.id === model ? "text-[#FFD200]" : "text-white"}`}
                    >
                      <span><span className="font-bold">{m.label}</span> <span className="text-neutral-500">· {m.sub}</span></span>
                      {m.id === model && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {spot && (
              <span className="hidden sm:flex items-center gap-1.5 bg-[#FF3366] text-white text-xs font-bold uppercase px-2 py-1 border-2 border-[#FF3366]">
                <Dumbbell className="w-3.5 h-3.5" /> Spot mode
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-pixel text-[8px] text-neutral-500 uppercase hidden sm:block">v3.1 console</span>
            <button
              data-testid="settings-btn"
              onClick={() => setSettingsOpen(true)}
              className="p-2 border-2 border-[#FFD200] text-white hover:bg-[#FFD200] hover:text-black transition-colors"
              title="Console settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Messages / empty */}
        <div ref={scrollRef} data-testid="chat-scroll" className="flex-1 overflow-y-auto scanlines relative">
          {empty ? (
            <div className="h-full flex flex-col items-center justify-center px-4 text-center">
              <img src={MASCOT} alt="bro" className="pixelated w-32 sm:w-40 drop-shadow-[5px_5px_0_rgba(255,210,0,1)]" />
              <h1 className="font-display uppercase text-3xl sm:text-5xl mt-6">Yo. What are we building?</h1>
              <p className="font-mono2 text-sm text-neutral-400 mt-2 max-w-md">
                Ask me anything, scaffold a project, or flip on SPOT mode and I'll get you launch-day ready.
              </p>
              <div className="mt-8 grid sm:grid-cols-2 gap-3 w-full max-w-2xl">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.t}
                    data-testid={`suggestion-${s.t.replace(/\s+/g, "-").toLowerCase()}`}
                    onClick={() => send(s.p, s.mode)}
                    className="text-left text-sm bg-[#141414] border-3 border-[#FFD200] px-4 py-3 hover:bg-[#FFD200] hover:text-black transition-colors"
                  >
                    {s.t}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                  {m.role === "assistant" ? (
                    <img src={AVATAR} alt="bro" className="pixelated w-9 h-9 border-2 border-[#FFD200] shrink-0" />
                  ) : (
                    <div className="w-9 h-9 border-2 border-white bg-[#FFD200] text-black shrink-0 flex items-center justify-center font-pixel text-[10px]">U</div>
                  )}
                  <div
                    data-testid={`chat-msg-${m.role}`}
                    className={`max-w-[82%] text-sm leading-relaxed px-4 py-3 border-2 ${
                      m.role === "user" ? "bg-[#FFD200] text-black border-[#FFD200] whitespace-pre-wrap" : "bg-[#141414] text-[#e8ffe8] border-[#FFD200]"
                    }`}
                  >
                    {m.role === "assistant" ? (
                      m.content ? (
                        <Markdown>{m.content}</Markdown>
                      ) : waiting && i === messages.length - 1 ? (
                        <span className="text-[#7CFC00] blink">▋</span>
                      ) : ""
                    ) : (
                      m.content
                    )}
                  </div>
                </div>
              ))}
              {waiting && (
                <div className="flex gap-3" data-testid="thinking-indicator">
                  <img src={AVATAR} alt="bro" className="pixelated w-9 h-9 border-2 border-[#FFD200] shrink-0" />
                  <div className="bg-[#141414] border-2 border-[#FFD200] px-4 py-3 text-xs">
                    <div className="flex items-center gap-2 text-[#FFD200] font-bold uppercase">
                      <HardHat className="w-4 h-4 animate-pulse" />
                      Bro is working
                      <span className="text-white tabular-nums" data-testid="chat-timer">{elapsed.toFixed(1)}s</span>
                    </div>
                    <div className="mt-2 text-[#7CFC00]"><span className="text-neutral-500">$ </span>{quip}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input dock */}
        <div className="border-t-4 border-[#FFD200] bg-[#0a0a0a] p-3 sm:p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <button
                data-testid="spot-toggle"
                onClick={() => setSpot((s) => !s)}
                className={`flex items-center gap-1.5 text-xs font-bold uppercase px-3 py-1.5 border-2 transition-colors ${spot ? "bg-[#FF3366] text-white border-[#FF3366]" : "bg-[#141414] text-white border-[#FFD200] hover:bg-[#FFD200] hover:text-black"}`}
              >
                <Dumbbell className="w-3.5 h-3.5" strokeWidth={3} /> Spot me
              </button>
              <span className="font-pixel text-[8px] text-neutral-600 uppercase">launch-day copilot</span>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2" data-testid="attachment-list">
                {attachments.map((a) => (
                  <span key={a.id} data-testid={`attachment-${a.id}`} className="flex items-center gap-1.5 bg-[#141414] border-2 border-[#FFD200] px-2 py-1 text-xs max-w-[220px]">
                    <FileText className="w-3.5 h-3.5 text-[#FFD200] shrink-0" />
                    <span className="truncate">{a.filename}</span>
                    <button onClick={() => removeAttachment(a.id)} data-testid={`attachment-remove-${a.id}`} className="hover:text-[#FF3366]"><X className="w-3.5 h-3.5" /></button>
                  </span>
                ))}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              data-testid="file-input"
              onChange={(e) => uploadFiles(e.target.files)}
            />

            <div className="flex items-end gap-2 bg-[#141414] border-3 border-[#FFD200] p-2">
              <button
                data-testid="attach-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="p-2 text-neutral-400 hover:text-[#FFD200] disabled:opacity-50"
                title="Attach files"
              >
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
              </button>
              <textarea
                ref={taRef}
                data-testid="chat-textarea"
                rows={1}
                value={input}
                onChange={autoGrow}
                onKeyDown={onKey}
                placeholder={transcribing ? "Transcribing your voice, bro..." : spot ? "Tell the bro what you're shipping..." : "Message builderBRO..."}
                className="flex-1 bg-transparent resize-none outline-none text-sm py-2 placeholder:text-neutral-600 max-h-40"
              />
              <button
                data-testid="mic-btn"
                onClick={toggleRecording}
                disabled={transcribing}
                className={`p-2 disabled:opacity-50 ${recording ? "text-[#FF3366]" : "text-neutral-400 hover:text-[#FFD200]"}`}
                title={recording ? "Stop recording" : "Record voice"}
              >
                {transcribing ? <Loader2 className="w-5 h-5 animate-spin" /> : recording ? <StopCircle className="w-5 h-5 animate-pulse" /> : <Mic className="w-5 h-5" />}
              </button>
              <button
                data-testid="chat-send-btn"
                onClick={() => send()}
                disabled={loading || (!input.trim() && attachments.length === 0)}
                className="bg-[#FFD200] text-black p-2.5 border-2 border-black disabled:opacity-40 hover:brightness-105"
              >
                {loading ? <Sparkles className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" strokeWidth={2.5} />}
              </button>
            </div>
            <p className="text-center font-pixel text-[7px] text-neutral-600 uppercase mt-2 flex items-center justify-center gap-1.5">
              <Terminal className="w-3 h-3" /> builderBRO can be a cocky bro. verify important stuff.
            </p>
          </div>
        </div>
      </div>

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="settings-panel">
          <div className="absolute inset-0 bg-black/75" onClick={() => setSettingsOpen(false)} />
          <div className="relative w-full max-w-lg bg-[#0a0a0a] border-4 border-[#FFD200] pixel-box max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b-4 border-[#FFD200] sticky top-0 bg-[#0a0a0a]">
              <h2 className="font-pixel text-xs text-[#FFD200] uppercase flex items-center gap-2">
                <Settings className="w-4 h-4" /> Console Settings
              </h2>
              <button data-testid="settings-close" onClick={() => setSettingsOpen(false)} className="hover:text-[#FFD200]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-7">
              <div>
                <p className="font-pixel text-[9px] uppercase text-neutral-400 mb-3">Model · pick your bro</p>
                <div className="space-y-2">
                  {MODELS.map((m) => (
                    <button
                      key={m.id}
                      data-testid={`settings-model-${m.id}`}
                      onClick={() => { setModel(m.id); saveModel(m.id); toast.success(`Switched to ${m.label}, bro.`); }}
                      className={`w-full text-left border-3 p-3 flex items-start gap-3 transition-colors ${m.id === model ? "border-[#FFD200] bg-[#FFD200]/10" : "border-neutral-700 hover:border-[#FFD200]"}`}
                    >
                      <Cpu className={`w-5 h-5 mt-0.5 shrink-0 ${m.id === model ? "text-[#FFD200]" : "text-neutral-500"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold flex flex-wrap items-center gap-x-2">
                          {m.label}
                          <span className="text-[10px] text-neutral-500 font-normal">{m.provider} · {m.sub}</span>
                        </div>
                        <div className="text-xs text-neutral-400 mt-0.5">{m.blurb}</div>
                      </div>
                      {m.id === model && <Check className="w-5 h-5 text-[#FFD200] shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-pixel text-[9px] uppercase text-neutral-400 mb-3">Launch mode</p>
                <button
                  data-testid="settings-spot-toggle"
                  onClick={() => setSpot((s) => !s)}
                  className={`w-full flex items-center justify-between border-3 p-3 transition-colors ${spot ? "border-[#FF3366] bg-[#FF3366]/10" : "border-neutral-700 hover:border-[#FFD200]"}`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold"><Dumbbell className="w-4 h-4" /> SPOT ME mode</span>
                  <span className={`text-xs font-bold uppercase px-2 py-1 border-2 ${spot ? "border-[#FF3366] text-[#FF3366]" : "border-neutral-600 text-neutral-500"}`}>{spot ? "ON" : "OFF"}</span>
                </button>
                <p className="text-[11px] text-neutral-500 mt-2">When on, the bro treats every message as launch-day prep and hypes you up with a checklist.</p>
              </div>

              <div>
                <p className="font-pixel text-[9px] uppercase text-neutral-400 mb-3">Danger zone</p>
                <button
                  data-testid="settings-clear-history"
                  onClick={clearAllHistory}
                  className="w-full flex items-center justify-center gap-2 border-3 border-[#FF3366] text-[#FF3366] p-3 text-sm font-bold uppercase hover:bg-[#FF3366] hover:text-white transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Wipe all my history
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
