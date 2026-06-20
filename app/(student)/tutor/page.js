"use client";
import { useState, useRef, useEffect } from "react";

const SUBJECTS = ["Biology", "Chemistry", "Physics", "General"];

export default function TutorPage() {
  const [messages,  setMessages]  = useState([]);
  const [input,     setInput]     = useState("");
  const [subject,   setSubject]   = useState("Biology");
  const [image,     setImage]     = useState(null);
  const [loading,   setLoading]   = useState(false);
  const bottomRef   = useRef(null);
  const fileRef     = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Welcome message
  useEffect(() => {
    setMessages([{
      role: "assistant",
      content: "Hi! I'm Neura, your AI NEET tutor 🧠\n\nI can help you with Biology, Chemistry, and Physics. You can also upload a photo of your textbook or handwritten doubt.\n\nWhat would you like to learn today?",
    }]);
  }, []);

  async function send() {
    if (!input.trim() && !image) return;
    if (loading) return;

    const userMsg = { role: "user", content: input, image };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setImage(null);
    setLoading(true);

    // Add placeholder AI message
    setMessages((m) => [...m, { role: "assistant", content: "", streaming: true }]);

    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/tutor/stream", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ question: input, subject, history, image: image?.base64 || null, imageMime: image?.mime || "image/jpeg" }),
      });

      if (!res.ok) throw new Error("Tutor unavailable");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let   full    = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const updated = [...m];
          updated[updated.length - 1] = { role: "assistant", content: full, streaming: true };
          return updated;
        });
      }

      setMessages((m) => {
        const updated = [...m];
        updated[updated.length - 1] = { role: "assistant", content: full };
        return updated;
      });

    } catch (err) {
      setMessages((m) => {
        const updated = [...m];
        updated[updated.length - 1] = { role: "assistant", content: "Sorry, I'm having trouble right now. Please try again in a moment." };
        return updated;
      });
    }

    setLoading(false);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  async function handleImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      // Compress/resize BEFORE encoding so we stay well under Vercel's 4.5MB
      // request-body limit and Gemini's image caps (large full-page photos
      // would otherwise blow past both once base64 inflates them ~33%).
      const { base64, dataUrl } = await compressImage(file, 1024, 0.8);
      setImage({ base64, mime: "image/jpeg", preview: dataUrl, name: file.name });
    } catch (err) {
      // Fallback: send the original file if compression fails for any reason
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target.result.split(",")[1];
        const mime = ev.target.result.split(";")[0].split(":")[1] || "image/jpeg";
        setImage({ base64, mime, preview: ev.target.result, name: file.name });
      };
      reader.readAsDataURL(file);
    } finally {
      e.target.value = ""; // allow re-selecting the same file
    }
  }

  // Resize to a max longest side + re-encode as JPEG via canvas.
  function compressImage(file, maxSide = 1024, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) {
              height = Math.round((height * maxSide) / width);
              width = maxSide;
            } else {
              width = Math.round((width * maxSide) / height);
              height = maxSide;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve({ base64: dataUrl.split(",")[1], dataUrl });
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function formatMessage(text) {
    if (!text) return "";
    const lines = text.split("\n");
    const out   = [];
    let i = 0;

    const fmt = (s) =>
      s
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g,     "<em>$1</em>")
        .replace(/`(.*?)`/g,       "<code style='background:#1a1a2e;color:#a5b4fc;padding:1px 5px;border-radius:3px;font-size:0.82em'>$1</code>");

    while (i < lines.length) {
      const line = lines[i].trimEnd();

      if (line.startsWith("### ")) {
        out.push(`<p style="font-weight:700;color:#a5b4fc;margin:10px 0 3px 0">${fmt(line.slice(4))}</p>`);
      } else if (line.startsWith("## ")) {
        out.push(`<p style="font-weight:800;font-size:1.05em;margin:12px 0 3px 0;color:#e8e8f0">${fmt(line.slice(3))}</p>`);
      } else if (line.startsWith("# ")) {
        out.push(`<p style="font-weight:900;font-size:1.1em;margin:14px 0 4px 0;color:#e8e8f0">${fmt(line.slice(2))}</p>`);
      } else if (line.trim() === "---") {
        out.push(`<hr style="border:none;border-top:1px solid #2d2d44;margin:8px 0"/>`);
      } else if (line.startsWith("- ") || line.startsWith("• ")) {
        const items = [];
        while (i < lines.length && (lines[i].startsWith("- ") || lines[i].startsWith("• "))) {
          items.push(`<li style="margin:2px 0">${fmt(lines[i].replace(/^[-•]\s/, "").trimEnd())}</li>`);
          i++;
        }
        out.push(`<ul style="padding-left:1.3em;margin:4px 0;list-style-type:disc">${items.join("")}</ul>`);
        continue;
      } else if (/^\d+\.\s/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
          items.push(`<li style="margin:2px 0">${fmt(lines[i].replace(/^\d+\.\s/, "").trimEnd())}</li>`);
          i++;
        }
        out.push(`<ol style="padding-left:1.3em;margin:4px 0;list-style-type:decimal">${items.join("")}</ol>`);
        continue;
      } else if (line.trim() === "") {
        out.push(`<div style="height:5px"></div>`);
      } else {
        out.push(`<div>${fmt(line)}</div>`);
      }
      i++;
    }
    return out.join("");
  }

  const subjectColor = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6", General: "#6366f1" };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -mt-8" style={{ marginLeft: "-2rem", marginRight: "-2rem", width: "calc(100% + 4rem)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-4 border-b flex-shrink-0" style={{ background: "#13131f", borderColor: "#2d2d44" }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>🤖</div>
          <div>
            <div className="font-bold text-white">NeuraTutor AI Tutor</div>
            <div className="text-xs" style={{ color: "#22c55e" }}>● Online 24/7</div>
          </div>
        </div>

        {/* Subject selector */}
        <div className="flex gap-2">
          {SUBJECTS.map((s) => (
            <button key={s} onClick={() => setSubject(s)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{ background: subject === s ? `${subjectColor[s]}20` : "#1a1a2e", color: subject === s ? subjectColor[s] : "#6b7280", border: `1px solid ${subject === s ? subjectColor[s] + "44" : "#2d2d44"}` }}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""} fade-in`}>
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm"
              style={{ background: msg.role === "assistant" ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "#2d2d44" }}>
              {msg.role === "assistant" ? "🤖" : "👤"}
            </div>

            {/* Bubble */}
            <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === "user" ? "rounded-tr-sm" : "rounded-tl-sm"}`}
              style={{
                background: msg.role === "user" ? "#6366f1" : "#1a1a2e",
                color:      "white",
                border:     msg.role === "assistant" ? "1px solid #2d2d44" : "none",
              }}>
              {msg.image && (
                <img src={msg.image.preview} alt="doubt" className="rounded-lg mb-2 max-w-xs" />
              )}
              <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
              {msg.streaming && (
                <span className="inline-block w-1.5 h-4 ml-1 rounded-sm animate-pulse" style={{ background: "#6366f1", verticalAlign: "middle" }} />
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 px-8 py-4 border-t" style={{ background: "#13131f", borderColor: "#2d2d44" }}>
        {/* Image preview */}
        {image && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg" style={{ background: "#1a1a2e" }}>
            <img src={image.preview} alt="" className="w-10 h-10 rounded object-cover" />
            <span className="text-sm text-white flex-1 truncate">{image.name}</span>
            <button onClick={() => setImage(null)} className="text-red-400 hover:text-red-300 text-lg">×</button>
          </div>
        )}

        <div className="flex gap-3 items-end">
          {/* Image upload */}
          <button onClick={() => fileRef.current?.click()}
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors"
            style={{ background: "#1a1a2e", border: "1px solid #2d2d44", color: "#6b7280" }}
            title="Upload doubt image">
            📎
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />

          {/* Text input */}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask Neura any NEET doubt — Biology, Chemistry or Physics..."
            rows={1}
            className="input flex-1 resize-none"
            style={{ maxHeight: "120px", overflowY: "auto" }}
            onInput={(e) => { e.target.style.height = "auto"; e.target.style.height = e.target.scrollHeight + "px"; }}
          />

          {/* Send button */}
          <button onClick={send} disabled={loading || (!input.trim() && !image)}
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
            style={{ background: loading ? "#2d2d44" : "#6366f1", color: "white" }}>
            {loading ? "⏳" : "→"}
          </button>
        </div>

        <p className="text-xs mt-2 text-center" style={{ color: "#4a4a6a" }}>
          Press Enter to send • Shift+Enter for new line • Upload photo of your doubt
        </p>
      </div>
    </div>
  );
}
