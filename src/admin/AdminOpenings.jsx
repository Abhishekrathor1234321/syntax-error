// Rendered inside the "openings" tab of AdminDashboard: <AdminOpenings apiBase={API_BASE} />
// No separate login: it uses the same token as the other admin tabs.
import { useEffect, useState } from "react";
import FormattedText from "../lib/FormattedText";

const empty = { type: "Job", company: "", title: "", message: "", applyLink: "", notify: true };

const field = { width: "100%", padding: "12px 14px", borderRadius: 8, background: "#0f172a", border: "1px solid #334155", color: "white", fontSize: 14 };
const label = { color: "#94a3b8", fontSize: 13, display: "block", marginBottom: 8 };
const btn = (bg, color = "white") => ({ padding: "8px 14px", borderRadius: 6, border: "none", background: bg, color, fontWeight: 600, cursor: "pointer", fontSize: 13 });

export default function AdminOpenings({ apiBase }) {
  const [f, setF] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` });

  const load = async () => {
    try {
      const d = await (await fetch(`${apiBase}/openings`)).json();
      if (d.success) setList(d.openings);
    } catch { setMsg({ type: "error", text: "Could not load posts." }); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const startEdit = (p) => {
    setEditingId(p._id);
    setF({ type: p.type, company: p.company || "", title: p.title, message: p.message, applyLink: p.applyLink, notify: false });
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cancelEdit = () => { setEditingId(null); setF(empty); setMsg(null); };

  const save = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.message.trim()) return setMsg({ type: "error", text: "Please enter a title and a message." });
    if (!/^https?:\/\//i.test(f.applyLink)) return setMsg({ type: "error", text: "The apply link must start with http:// or https://" });
    setSaving(true);
    try {
      const url = editingId ? `${apiBase}/openings/${editingId}` : `${apiBase}/openings`;
      const res = await fetch(url, { method: editingId ? "PUT" : "POST", headers: headers(), body: JSON.stringify(f) });
      const d = await res.json();
      if (d.success) {
        let text = "✅ Published (no notification).";
        if (editingId) text = "✅ Post updated.";
        else if (f.notify && d.push) {
          if (d.push.error) text = `⚠️ Published, but the notification failed: ${d.push.error}`;
          else if (d.push.total === 0) text = "✅ Published. Nobody has turned on alerts yet, so no notification was sent.";
          else text = `✅ Published. Notification sent to ${d.push.sent} of ${d.push.total} device(s)${d.push.failed ? ` (${d.push.failed} failed: ${d.push.firstError})` : ""}.`;
        }
        setMsg({ type: d.push && d.push.error ? "error" : "success", text });
        setEditingId(null); setF(empty); load();
      } else setMsg({ type: "error", text: d.message || "Could not save." });
    } catch { setMsg({ type: "error", text: "Server error. Please try again." }); }
    setSaving(false);
  };

  const remove = async (p) => {
    if (!window.confirm(`"${p.title}" Delete this post?`)) return;
    try {
      const d = await (await fetch(`${apiBase}/openings/${p._id}`, { method: "DELETE", headers: headers() })).json();
      if (d.success) { if (editingId === p._id) cancelEdit(); load(); }
    } catch { setMsg({ type: "error", text: "Could not delete." }); }
  };

  return (
    <div>
      <form onSubmit={save} style={{ background: "#1e293b", borderRadius: 12, padding: 24, marginBottom: 24, maxWidth: 680 }}>
        <h2 style={{ color: "white", marginBottom: 16 }}>{editingId ? "✏️ Edit Post" : "💼 New Job / Internship"}</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div><label style={label}>Type</label>
            <select value={f.type} onChange={set("type")} style={field}><option>Job</option><option>Internship</option></select></div>
          <div><label style={label}>Company</label><input value={f.company} onChange={set("company")} placeholder="e.g. Infosys" style={field} /></div>
          <div><label style={label}>Title</label><input value={f.title} onChange={set("title")} placeholder="e.g. Frontend Developer Intern" style={field} /></div>
          <div><label style={label}>Message (use *text* or **text** for bold)</label>
            <textarea rows={7} value={f.message} onChange={set("message")} placeholder={"**Role:** Web Developer\n**Location:** Remote"} style={{ ...field, resize: "vertical" }} /></div>
          <div style={{ background: "#0f172a", borderRadius: 8, padding: 12, color: "#e2e8f0", fontSize: 14, minHeight: 44 }}>
            {f.message ? <FormattedText text={f.message} /> : <span style={{ color: "#64748b" }}>Preview will appear here</span>}
          </div>
          <div><label style={label}>Apply link</label><input type="url" value={f.applyLink} onChange={set("applyLink")} placeholder="https://company.com/apply" style={field} /></div>

          {!editingId ? (
            <div style={{ color: "#e2e8f0", fontSize: 14 }}>
              <strong>Send a notification to subscribers?</strong>{" "}
              <label style={{ marginLeft: 8 }}><input type="radio" checked={f.notify} onChange={() => setF({ ...f, notify: true })} /> Yes</label>{" "}
              <label style={{ marginLeft: 8 }}><input type="radio" checked={!f.notify} onChange={() => setF({ ...f, notify: false })} /> No</label>
            </div>
          ) : <small style={{ color: "#94a3b8" }}>Editing a post does not send another notification.</small>}

          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" disabled={saving} style={{ ...btn(saving ? "#334155" : "#22c55e"), padding: "12px 20px", fontSize: 15 }}>
              {saving ? "⏳ Saving..." : editingId ? "✅ Save Changes" : "✅ Publish"}
            </button>
            {editingId && <button type="button" onClick={cancelEdit} style={{ ...btn("#334155"), padding: "12px 20px" }}>Cancel</button>}
          </div>
          {msg && <div style={{ padding: "12px 16px", borderRadius: 8, fontWeight: 600, fontSize: 14,
            background: msg.type === "success" ? "#14532d" : "#450a0a", color: msg.type === "success" ? "#4ade80" : "#f87171" }}>{msg.text}</div>}
        </div>
      </form>

      <div style={{ background: "#1e293b", borderRadius: 12, padding: 24 }}>
        <h2 style={{ color: "white", marginBottom: 16 }}>📋 Published Posts</h2>
        {list.length === 0 && <p className="admin-empty">No posts yet.</p>}
        {list.map((p) => (
          <div key={p._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 8px", borderTop: "1px solid #334155",
            background: editingId === p._id ? "rgba(59,130,246,.12)" : "transparent" }}>
            <div style={{ color: "#e2e8f0", fontSize: 14 }}>
              <b>{p.title}</b>
              <div style={{ color: "#94a3b8", fontSize: 12 }}>{p.type} • ♥ {p.likes || 0} • {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => startEdit(p)} style={btn("#334155")}>Edit</button>
              <button onClick={() => remove(p)} style={btn("#450a0a", "#f87171")}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}