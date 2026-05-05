import { useState, useRef, useEffect } from "react";

const fmt = (d) => d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
const now = new Date();
const today = fmt(now);
const cutoffPast = fmt(new Date(now - 48 * 60 * 60 * 1000));
const cutoffFuture = fmt(new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000));

function Spinner() {
  return (
    <span style={{
      display: "inline-block", width: 13, height: 13,
      border: "2px solid #e5e7eb", borderTopColor: "#3b82f6",
      borderRadius: "50%", animation: "spin 0.7s linear infinite",
      verticalAlign: "middle", marginRight: 8,
    }} />
  );
}

function LogLine({ entry }) {
  const color = entry.type === "success" ? "#16a34a" : entry.type === "error" ? "#dc2626" : "#6b7280";
  const icon = entry.type === "success" ? "✓" : entry.type === "error" ? "✗" : "›";
  return (
    <div style={{ display: "flex", gap: 6, padding: "2px 0", color, fontSize: 12 }}>
      <span style={{ minWidth: 12, fontWeight: 600 }}>{icon}</span>
      <span>{entry.msg}</span>
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState("idle");
  const [subject, setSubject] = useState("");
  const [htmlBody, setHtmlBody] = useState("");
  const [log, setLog] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const logRef = useRef(null);
  const reportRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  function push(msg, type = "info") {
    setLog(p => [...p, { id: Math.random(), msg, type }]);
  }

  async function generate() {
    setPhase("generating"); setLog([]); setErrorMsg(""); setCopied(false);
    push("Fetching edocket.azcc.gov — recent dockets…");
    push("Fetching azcc.gov — today's events…");
    push("Fetching azcc.gov — news releases…");

    try {
      // Calls our own /api/proxy serverless function — API key never touches the browser
      const res = await fetch("/api/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          system: `You are a senior policy analyst covering the Arizona Corporation Commission (ACC). Today is ${today}. Read ACC source pages and translate regulatory activity into plain, accessible language. Always explain what things mean, not just what they are.

DATE FILTERING — apply strictly:
- Past content (dockets, news releases, news roundup): only items dated ${cutoffPast} or later. Discard anything older than 48 hours.
- Future content (events, hearings, meetings): only items from today through ${cutoffFuture}. Discard anything beyond 7 days out or already passed.
- If an item has no date, omit it.`,
          messages: [{
            role: "user",
            content: `Fetch and read each of these three ACC source pages, then search for local news:

SOURCE 1 — Recent Docket Activity:
https://edocket.azcc.gov/recent-dockets

SOURCE 2 — Today's Events / Daily Calendar:
https://azcc.gov/news/today's-events

SOURCE 3 — ACC News Releases:
https://azcc.gov/news/home

After reading all three, search the web for Arizona local news mentioning the ACC in the last 48 hours.

Write a briefing. First line must be exactly:
SUBJECT: [subject line here]

Then a blank line, then the HTML body with these sections using <h3> tags:

<h3>Today's Events & Hearings</h3>
Only events from today through ${cutoffFuture}. For each: state the date and time, then 1–2 sentences on what the hearing is about, who the parties are, what is being decided, and why it matters. Link to the agenda or case page where available.

<h3>Recent Docket Activity</h3>
Only filings from ${cutoffPast} or later. For each: include docket number and case name, then a 2–3 sentence plain-language summary — which utility, what they are requesting, what stage the case is at, and what the outcome could mean for ratepayers. Group related filings under the same docket. Format each link as <a href="https://edocket.azcc.gov/docket/[number]">View docket</a>.

<h3>News Releases</h3>
Only releases from ${cutoffPast} or later. For each: 2–3 sentence summary of what action was taken, who is affected, and practical impact. Include the date and a link as <a href="[url]">Read full release</a>.

<h3>News Roundup</h3>
Only articles from ${cutoffPast} or later. Before writing any item confirm you have the exact URL from the search result. For each item include ALL FOUR or skip entirely:
1. Bold publication name and headline
2. 2–3 sentence summary: what happened, who is involved, why it matters for ACC watchers
3. Publication date
4. Link as <a href="[exact URL from search results]">Read full article — [Publication Name]</a>
CRITICAL: Never include a news item without a confirmed URL. If the URL is missing, omit the item.

<h3>Quick Links</h3>
Direct links to the three ACC source pages.

Use <ul><li> for all bullets. Write for a policy-aware reader, not a lawyer. Briefly define unavoidable jargon. Note if a source is unavailable and continue.`,
          }],
          tools: [{ type: "web_search_20250305", name: "web_search" }],
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error.message);

      const searches = (data.content || []).filter(b => b.type === "tool_use").length;
      push(`${searches || "Multiple"} sources fetched`, "success");
      push("Briefing compiled", "success");

      const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
      const subMatch = text.match(/^SUBJECT:\s*(.+)$/m);
      setSubject(subMatch ? subMatch[1].trim() : `ACC Daily Briefing — ${today}`);
      setHtmlBody(text.replace(/^SUBJECT:.*\n?/m, "").trim());
      setPhase("done");

    } catch (e) {
      setErrorMsg(e.message);
      push("Error: " + e.message, "error");
      setPhase("error");
    }
  }

  function copyReport() {
    if (!reportRef.current) return;
    const html = reportRef.current.innerHTML;
    try {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([reportRef.current.innerText], { type: "text/plain" }),
      });
      navigator.clipboard.write([item]).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      });
    } catch {
      navigator.clipboard.writeText(reportRef.current.innerText).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      });
    }
  }

  const card = {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: "1.25rem",
  };

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }
        .fade-in { animation: fadeIn 0.25s ease; }
        .report h3 { font-size:14px; font-weight:600; margin:18px 0 6px; color:#1e40af; border-bottom:1px solid #e5e7eb; padding-bottom:4px; }
        .report ul { margin:0 0 10px; padding-left:18px; }
        .report li { font-size:13px; line-height:1.75; margin-bottom:6px; }
        .report a { color:#2563eb; }
        .report p { font-size:13px; line-height:1.6; margin:0 0 8px; }
        .report strong { font-weight:600; }
      `}</style>

      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:"1.5rem" }}>
        <div style={{
          width:40, height:40, borderRadius:"50%", background:"#dbeafe", color:"#1d4ed8",
          display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:11,
        }}>ACC</div>
        <div>
          <div style={{ fontWeight:700, fontSize:16 }}>ACC Daily Briefing</div>
          <div style={{ fontSize:12, color:"#6b7280" }}>Arizona Corporation Commission · {today}</div>
        </div>
      </div>

      {/* Idle / Error */}
      {(phase === "idle" || phase === "error") && (
        <div className="fade-in" style={card}>
          <p style={{ margin:"0 0 16px", fontSize:13, color:"#374151", lineHeight:1.6 }}>
            Fetches today's ACC dockets, scheduled events, news releases, and local press — then generates a formatted briefing you can copy directly into Gmail.
          </p>
          <button
            onClick={generate}
            style={{
              width:"100%", padding:"11px 0", fontSize:14, fontWeight:600,
              background:"#1d4ed8", color:"#fff", border:"none",
              borderRadius:8, cursor:"pointer",
            }}
          >
            Generate today's briefing ↗
          </button>
          {errorMsg && (
            <div style={{ marginTop:12, fontSize:12, color:"#dc2626", padding:"10px 12px", background:"#fef2f2", borderRadius:8 }}>
              {errorMsg}
            </div>
          )}
        </div>
      )}

      {/* Generating */}
      {phase === "generating" && (
        <div className="fade-in" style={card}>
          <div style={{ display:"flex", alignItems:"center", marginBottom:14, fontSize:14, fontWeight:500 }}>
            <Spinner /> Researching ACC sources…
          </div>
          <div ref={logRef} style={{ maxHeight:90, overflow:"auto" }}>
            {log.map(e => <LogLine key={e.id} entry={e} />)}
          </div>
          <div style={{ marginTop:16, display:"flex", gap:6 }}>
            {["Fetch", "Search", "Compile", "Done"].map(label => (
              <div key={label} style={{ flex:1, textAlign:"center" }}>
                <div style={{ height:3, borderRadius:2, marginBottom:4, background:"#93c5fd" }} />
                <span style={{ fontSize:10, color:"#9ca3af" }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Done */}
      {phase === "done" && (
        <div className="fade-in">
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div style={{ fontSize:11, color:"#9ca3af" }}>Ready to copy</div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => { setPhase("idle"); setHtmlBody(""); setLog([]); }}>
                Regenerate
              </button>
              <button
                onClick={copyReport}
                style={{
                  fontWeight:500, padding:"0 16px",
                  background: copied ? "#dcfce7" : "#1d4ed8",
                  color: copied ? "#16a34a" : "#fff",
                  border: copied ? "1px solid #bbf7d0" : "1px solid #1d4ed8",
                  transition:"all 0.2s",
                }}
              >
                {copied ? "✓ Copied!" : "Copy for Gmail"}
              </button>
            </div>
          </div>

          <div style={{ padding:"8px 12px", marginBottom:8, background:"#f0f9ff", border:"1px solid #bae6fd", borderRadius:8, fontSize:12, color:"#0369a1" }}>
            <span style={{ fontWeight:600 }}>Subject: </span>{subject}
          </div>

          <div style={card}>
            <div ref={reportRef} className="report" dangerouslySetInnerHTML={{ __html: htmlBody }} />
          </div>

          <p style={{ fontSize:11, color:"#9ca3af", margin:"8px 0 0", textAlign:"center" }}>
            Paste into Gmail with Cmd/Ctrl+V — formatting and links carry over
          </p>
        </div>
      )}
    </div>
  );
}
