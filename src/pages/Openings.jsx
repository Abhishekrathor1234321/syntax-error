import { useEffect, useMemo, useState } from "react";
import FormattedText from "../lib/FormattedText";
import useAlerts from "../lib/useAlerts";
import { getOpenings, likeOpening, getSubscriberCount } from "../lib/openingsApi";
import "./Openings.css";

const DAY = 864e5;
const sod = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const FILTERS = [["all", "All"], ["today", "Today"], ["yesterday", "Yesterday"], ["week", "Last 7 days"]];

function inFilter(f, ms) {
  const t0 = sod(Date.now());
  if (f === "today") return ms >= t0;
  if (f === "yesterday") return ms >= t0 - DAY && ms < t0;
  if (f === "week") return ms >= t0 - 6 * DAY;
  return true;
}
const when = (ms) => {
  const d = Math.round((sod(Date.now()) - sod(ms)) / DAY);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`;
};
const SHARE_URL = "https://syntaxerrorr.com/openings"; // link that gets shared
const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : "#");

export default function Openings() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [liked, setLiked] = useState(() => JSON.parse(localStorage.getItem("se_liked") || "[]"));
  const { on, busy, msg, toggle } = useAlerts();
  const [count, setCount] = useState(null); // null = not loaded yet
  const [copiedId, setCopiedId] = useState(null);
  // a shared link looks like /openings#<postId>; that post gets scrolled to and highlighted
  const [focusId, setFocusId] = useState(() => window.location.hash.slice(1) || null);
  useEffect(() => {
    const onHash = () => setFocusId(window.location.hash.slice(1) || null);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    getOpenings()
      .then((d) => { if (d.success) setPosts(d.openings.map((p) => ({ ...p, ms: Date.parse(p.createdAt) }))); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // reload the count whenever alerts are turned on or off
  useEffect(() => {
    getSubscriberCount().then((d) => d.success && setCount(d.count)).catch(() => {});
  }, [on]);

  useEffect(() => {
    if (!focusId || posts.length === 0) return;
    const el = document.getElementById(`post-${focusId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [posts, focusId]);

  const shown = useMemo(() => posts.filter((p) => inFilter(filter, p.ms)), [posts, filter]);

  const like = async (p) => {
    const has = liked.includes(p._id);
    const next = has ? liked.filter((x) => x !== p._id) : [...liked, p._id];
    setLiked(next);
    localStorage.setItem("se_liked", JSON.stringify(next));
    setPosts((ps) => ps.map((x) => (x._id === p._id ? { ...x, likes: Math.max(0, (x.likes || 0) + (has ? -1 : 1)) } : x)));
    likeOpening(p._id, !has).catch(() => {});
  };

  // Opens the phone's share sheet; on desktop it copies the link instead
  const share = async (p) => {
    const text = `${p.title}${p.company ? " at " + p.company : ""}: new ${p.type.toLowerCase()} opening on Syntax Error`;
    const url = `${SHARE_URL}#${p._id}`; // link to this exact post
    try {
      if (navigator.share) {
        await navigator.share({ title: p.title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiedId(p._id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (e) { /* the user closed the share sheet */ }
  };

  return (
    <div className="op-wrap">
      <header className="op-hero">
        <h1>Jobs &amp; internships, posted as they open</h1>
        <p>Turn on alerts and we will notify you the moment a new opening is posted. It is free, and you can turn it off anytime.</p>
        <button className={`op-bell ${on ? "on" : ""}`} onClick={toggle} disabled={busy} aria-pressed={on}>
          {on ? "🔔 Alerts are on (tap to turn off)" : "🔔 Get free alerts"}
        </button>
        {msg && <small role="status" className="op-note">{msg}</small>}
        {count !== null && (
          <p className="op-count">
            👥 {count === 0
              ? "Be the first to turn on alerts"
              : `${count.toLocaleString("en-IN")} ${count === 1 ? "person has" : "people have"} alerts turned on`}
          </p>
        )}
      </header>

      <div className="op-filters" role="group" aria-label="Filter posts">
        {FILTERS.map(([k, label]) => (
          <button key={k} className={filter === k ? "act" : ""} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      {loading && <div className="op-empty">Loading openings...</div>}
      {!loading && shown.length === 0 && <div className="op-empty">No openings for this filter yet. Try “All”.</div>}

      {shown.map((p) => (
        <article id={`post-${p._id}`} className={`op-post ${p._id === focusId ? "focus" : ""}`} key={p._id}>
          <div className="op-meta">
            <span className={`op-tag ${p.type === "Internship" ? "int" : ""}`}>{p.type}</span>
            {p.company && <span>{p.company}</span>}
            <span>•</span><span>{when(p.ms)}</span>
          </div>
          {/* The title is not shown to users; it is still used for the share text and notifications */}
          <div className="op-msg"><FormattedText text={p.message} /></div>
          <div className="op-actions">
            <a className="op-btn primary" href={safeUrl(p.applyLink)} target="_blank" rel="noopener noreferrer">Apply now</a>
            <button className={`op-btn like ${liked.includes(p._id) ? "liked" : ""}`} onClick={() => like(p)} aria-pressed={liked.includes(p._id)}>
              {liked.includes(p._id) ? "♥" : "♡"} {Math.max(0, p.likes || 0)}
            </button>
            <button className="op-btn share" onClick={() => share(p)}>
              {copiedId === p._id ? "✓ Link copied" : "↗ Share"}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}