// Rendered inside the "jobs" tab of AdminDashboard: <AdminJobs />
// Uses the same token as the other admin tabs (localStorage "token").
import { useEffect, useState } from "react";
import { jobsApi } from "../lib/jobsApi";

const blank = {
  title: "", company: "", companyLogo: "", applyLink: "", type: "Full-time", workMode: "On-site",
  locations: "", skills: "", description: "", openingDate: "", expiryDate: "",
  batches: "", degrees: "", branches: "", notes: "",
  sMin: "", sMax: "", sPeriod: "month", sText: "", isReferral: false, referralInfo: "", isPublished: true,
};
const field = { width: "100%", padding: "10px 12px", borderRadius: 8, background: "#0f172a", border: "1px solid #334155", color: "white", fontSize: 14 };
const label = { color: "#94a3b8", fontSize: 13, display: "block", marginBottom: 6 };
const btn = (bg, color = "white") => ({ padding: "6px 12px", borderRadius: 6, border: "none", background: bg, color, fontWeight: 600, cursor: "pointer", fontSize: 12 });
const TABS = ["all", "Active", "Upcoming", "Expired", "Verification Needed"];
const COLORS = { Active: "#4ade80", Upcoming: "#a78bfa", Expired: "#f87171", "Verification Needed": "#fbbf24" };
const toLocal = (d) => (d ? new Date(new Date(d) - new Date(d).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "");
const show = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

const fromJob = (j) => ({
  title: j.title, company: j.company, companyLogo: j.companyLogo || "", applyLink: j.applyLink, type: j.type, workMode: j.workMode,
  locations: (j.locations || []).join(", "), skills: (j.skills || []).join(", "), description: j.description || "",
  openingDate: toLocal(j.openingDate), expiryDate: toLocal(j.expiryDate),
  batches: (j.eligibility?.batches || []).join(", "), degrees: (j.eligibility?.degrees || []).join(", "),
  branches: (j.eligibility?.branches || []).join(", "), notes: j.eligibility?.notes || "",
  sMin: j.salary?.min ?? "", sMax: j.salary?.max ?? "", sPeriod: j.salary?.period || "month", sText: j.salary?.text || "",
  isReferral: !!j.isReferral, referralInfo: j.referralInfo || "", isPublished: j.isPublished !== false,
});

const toBody = (f) => ({
  title: f.title, company: f.company, companyLogo: f.companyLogo, applyLink: f.applyLink, type: f.type, workMode: f.workMode,
  locations: f.locations, skills: f.skills, description: f.description,
  openingDate: f.openingDate ? new Date(f.openingDate).toISOString() : undefined,
  expiryDate: f.expiryDate ? new Date(f.expiryDate).toISOString() : null, // empty = no expiry date
  eligibility: { batches: f.batches, degrees: f.degrees, branches: f.branches, notes: f.notes },
  salary: { min: f.sMin, max: f.sMax, period: f.sPeriod, text: f.sText },
  isReferral: f.isReferral, referralInfo: f.referralInfo, isPublished: f.isPublished,
});

// Defined outside AdminJobs on purpose: components created inside a render lose input focus on every keystroke.
const Row = ({ children }) => <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>{children}</div>;
const In = ({ f, set, k, l, ...p }) => <div><label style={label}>{l}</label><input value={f[k]} onChange={set(k)} style={field} {...p} /></div>;


// ---------- Bulk post: paste ONE message with many jobs, review, publish ----------
const toRow = (p) => ({
  inc: !p.existing && !p.dup && !!p.applyLink, open: false, warnings: p.warnings || [], existing: p.existing,
  title: p.title, company: p.company, applyLink: p.applyLink || "", type: p.type, workMode: p.workMode,
  locations: (p.locations || []).join(", "), skills: (p.skills || []).join(", "),
  batches: (p.eligibility?.batches || []).join(", "), degrees: (p.eligibility?.degrees || []).join(", "),
  branches: (p.eligibility?.branches || []).join(", "), notes: p.eligibility?.notes || "",
  salaryText: p.salary?.text || "", sMin: p.salary?.min ?? "", sMax: p.salary?.max ?? "", sPeriod: p.salary?.period || "month",
  expiry: p.expiryDate ? p.expiryDate.slice(0, 10) : "", description: p.description || "",
});
const rowBody = (r) => ({
  title: r.title, company: r.company, applyLink: r.applyLink, type: r.type, workMode: r.workMode,
  locations: r.locations, skills: r.skills, description: r.description,
  expiryDate: r.expiry ? new Date(`${r.expiry}T23:59:00+05:30`).toISOString() : null,
  eligibility: { batches: r.batches, degrees: r.degrees, branches: r.branches, notes: r.notes },
  salary: { min: r.sMin, max: r.sMax, period: r.sPeriod, text: r.salaryText },
});
const small = { ...field, padding: "8px 10px", fontSize: 13 };

function BulkPost({ onDone }) {
  const [text, setText] = useState("");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const upd = (i, patch) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const ed = (i, k, ph, w) => <input value={rows[i][k]} placeholder={ph} onChange={(e) => upd(i, { [k]: e.target.value })} style={{ ...small, ...(w ? { gridColumn: w } : {}) }} />;

  const split = async () => {
    setBusy(true); setMsg(null);
    try {
      const d = await jobsApi.parse(text);
      if (!d.success) setMsg({ ok: false, text: d.message || "Could not read the message." });
      else if (!d.jobs.length) setMsg({ ok: false, text: "No jobs found. Put the apply link inside every job." });
      else setRows(d.jobs.map(toRow));
    } catch { setMsg({ ok: false, text: "Server error. Please try again." }); }
    setBusy(false);
  };

  const publish = async () => {
    const sel = rows.filter((r) => r.inc);
    if (!sel.length) return setMsg({ ok: false, text: "Select at least one job." });
    setBusy(true); setMsg(null);
    let created = 0, skipped = 0; const failed = [];
    try {
      for (let i = 0; i < sel.length; i += 10) { // 10 at a time keeps every request small
        const d = await jobsApi.bulk(sel.slice(i, i + 10).map(rowBody));
        if (!d.success) throw new Error(d.message || "failed");
        created += d.created; skipped += d.skipped.length; failed.push(...d.failed);
      }
      setMsg({ ok: !failed.length, text: `✅ ${created} published${skipped ? ` · ${skipped} skipped (already posted)` : ""}${failed.length ? ` · ${failed.length} failed: ${failed.map((f) => `${f.title} (${f.reason})`).join("; ")}` : ""}` });
      setRows(null); setText(""); onDone();
    } catch (e) { setMsg({ ok: false, text: `Stopped after ${created} job(s): ${e.message}` }); }
    setBusy(false);
  };

  const chosen = rows ? rows.filter((r) => r.inc).length : 0;
  return (
    <div style={{ background: "#1e293b", borderRadius: 12, padding: 24, marginBottom: 24, maxWidth: 820 }}>
      <h2 style={{ color: "white", marginBottom: 6 }}>⚡ Bulk post</h2>
      <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 14 }}>
        Paste one message with many jobs (one after another). Every job needs its apply link; everything else is optional. You can check and fix each job before it goes live.
      </p>
      {!rows && (
        <>
          <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} style={{ ...field, resize: "vertical" }}
            placeholder={"Company: Infosys\nRole: Systems Engineer\nEligibility: B.Tech 2025/26 batch\nApply: https://...\n\nCompany: Wipro\nApply: https://...\n\n(Salary, role, location and dates are optional.)"} />
          <button onClick={split} disabled={busy || text.trim().length < 20} style={{ ...btn(busy ? "#334155" : "#3b82f6"), padding: "12px 20px", fontSize: 15, marginTop: 12 }}>
            {busy ? "⏳ Reading..." : "✂️ Split into jobs"}
          </button>
        </>
      )}
      {rows && (
        <>
          <div style={{ color: "#e2e8f0", fontSize: 14, marginBottom: 10 }}>Found <b>{rows.length}</b> job(s). <b>{chosen}</b> selected.</div>
          {rows.map((r, i) => (
            <div key={i} style={{ background: "#0f172a", borderRadius: 10, padding: 12, marginBottom: 8, opacity: r.inc ? 1 : 0.55 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input type="checkbox" checked={r.inc} onChange={(e) => upd(i, { inc: e.target.checked })} />
                <div style={{ flex: 1, minWidth: 200, color: "#e2e8f0", fontSize: 14 }}>
                  <b>{r.title}</b> · {r.company}
                  <div style={{ fontSize: 12, color: "#94a3b8" }}>
                    {r.type} · {r.workMode}{r.batches && ` · ${r.batches}`}{r.degrees && ` · ${r.degrees}`}{r.branches && ` · ${r.branches}`}{r.salaryText && ` · ${r.salaryText}`}
                  </div>
                  {r.warnings.map((w, k) => <span key={k} style={{ display: "inline-block", marginTop: 4, marginRight: 6, fontSize: 11, padding: "2px 8px", borderRadius: 99, background: "#422006", color: "#fbbf24" }}>{w}</span>)}
                </div>
                <button type="button" style={btn("#334155")} onClick={() => upd(i, { open: !r.open })}>{r.open ? "Close" : "Edit"}</button>
              </div>
              {r.open && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8, marginTop: 10 }}>
                  {ed(i, "title", "Role / title")}{ed(i, "company", "Company")}{ed(i, "applyLink", "Apply link", "1 / -1")}
                  <select value={r.type} onChange={(e) => upd(i, { type: e.target.value })} style={small}><option>Internship</option><option>Full-time</option><option>Part-time</option></select>
                  <select value={r.workMode} onChange={(e) => upd(i, { workMode: e.target.value })} style={small}><option>Remote</option><option>Hybrid</option><option>On-site</option></select>
                  {ed(i, "locations", "Locations")}{ed(i, "batches", "Batches (2025, 2026)")}{ed(i, "degrees", "Degrees")}{ed(i, "branches", "Branches")}
                  {ed(i, "salaryText", "Salary / stipend text")}
                  <input type="date" value={r.expiry} onChange={(e) => upd(i, { expiry: e.target.value })} style={small} title="Last date (empty = no deadline)" />
                  {ed(i, "notes", "Eligibility notes", "1 / -1")}
                </div>
              )}
            </div>
          ))}
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <button onClick={publish} disabled={busy || !chosen} style={{ ...btn(busy || !chosen ? "#334155" : "#22c55e"), padding: "12px 20px", fontSize: 15 }}>{busy ? "⏳ Publishing..." : `✅ Publish ${chosen} job(s)`}</button>
            <button onClick={() => setRows(null)} disabled={busy} style={{ ...btn("#334155"), padding: "12px 20px", fontSize: 15 }}>← Back to message</button>
          </div>
        </>
      )}
      {msg && <div style={{ marginTop: 12, padding: "12px 16px", borderRadius: 8, fontWeight: 600, fontSize: 14, background: msg.ok ? "#14532d" : "#450a0a", color: msg.ok ? "#4ade80" : "#f87171" }}>{msg.text}</div>}
    </div>
  );
}


// ---------- Who can post jobs (visible only to the owner admin; the server refuses everyone else) ----------
function JobManagers() {
  const [list, setList] = useState(null); // null = not the owner (or still loading): the box stays hidden
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState(null);
  const load = () => jobsApi.managers().then((d) => setList(d.success ? d.managers : null)).catch(() => setList(null));
  useEffect(() => { load(); }, []);
  if (list === null) return null;

  const add = async (e) => {
    e.preventDefault();
    const d = await jobsApi.addManager(email).catch(() => null);
    if (d && d.success) { setEmail(""); setMsg({ ok: true, text: `✅ ${d.manager.email} can now post jobs.` }); load(); }
    else setMsg({ ok: false, text: (d && d.message) || "Could not add." });
  };
  const remove = async (m) => { if (window.confirm(`Remove access for ${m.email}?`)) { await jobsApi.removeManager(m._id); load(); } };

  return (
    <div style={{ background: "#1e293b", borderRadius: 12, padding: 24, marginBottom: 24, maxWidth: 820 }}>
      <h2 style={{ color: "white", marginBottom: 6 }}>👥 Who can post jobs</h2>
      <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 14 }}>
        Add the email a person uses to log in to Syntax Error. On the Jobs page they will see a Dashboard button, and can add and edit jobs. They cannot see sales or anything else.
      </p>
      <form onSubmit={add} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="helper@gmail.com" style={{ ...field, flex: 1, minWidth: 220 }} />
        <button style={{ ...btn("#22c55e"), padding: "10px 18px", fontSize: 14 }}>Give access</button>
      </form>
      {msg && <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: msg.ok ? "#4ade80" : "#f87171" }}>{msg.text}</div>}
      {list.length === 0 && <p style={{ color: "#94a3b8", fontSize: 13, marginTop: 12 }}>No one added yet.</p>}
      {list.map((m) => (
        <div key={m._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: "1px solid #334155", marginTop: 8, color: "#e2e8f0", fontSize: 14 }}>
          <span>{m.email}</span>
          <button onClick={() => remove(m)} style={btn("#450a0a", "#f87171")}>Remove</button>
        </div>
      ))}
    </div>
  );
}

export default function AdminJobs() {
  const [f, setF] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [tab, setTab] = useState("all");
  const [list, setList] = useState([]);
  const [counts, setCounts] = useState({});
  const [dups, setDups] = useState(null);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const load = async () => {
    try {
      const [l, c] = await Promise.all([jobsApi.adminList({ status: tab, limit: 50 }), jobsApi.adminCounts()]);
      if (l.success) setList(l.jobs);
      if (c.success) setCounts(c);
    } catch { setMsg({ ok: false, text: "Could not load jobs." }); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tab]);

  // Logo upload: resized to max 128px in the browser and stored inside the job, so no file storage is needed.
  const pickLogo = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 128 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        setF((x) => ({ ...x, companyLogo: c.toDataURL("image/png") }));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.company.trim()) return setMsg({ ok: false, text: "Title and company are required." });
    if (!/^https?:\/\//i.test(f.applyLink)) return setMsg({ ok: false, text: "Apply link must start with http:// or https://" });
    setSaving(true);
    try {
      let d = editId ? await jobsApi.update(editId, toBody(f)) : await jobsApi.create(toBody(f));
      if (d.duplicate && window.confirm(`"${d.duplicate.title}" at ${d.duplicate.company} already uses this apply link. Add anyway?`)) {
        d = await jobsApi.create({ ...toBody(f), force: true });
      }
      if (d.success) { setMsg({ ok: true, text: editId ? "✅ Job updated." : "✅ Job published." }); setEditId(null); setF(blank); load(); }
      else setMsg({ ok: false, text: d.message || "Could not save." });
    } catch { setMsg({ ok: false, text: "Server error. Please try again." }); }
    setSaving(false);
  };

  const remove = async (j) => { if (window.confirm(`Delete "${j.title}"?`)) { await jobsApi.remove(j._id); load(); } };
  const verify = async (j, status) => { await jobsApi.setStatus(j._id, status); load(); };
  const edit = (j) => { setEditId(j._id); setF(fromJob(j)); setMsg(null); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const cancel = () => { setEditId(null); setF(blank); };
  const findDups = async () => { const d = await jobsApi.duplicates(); setDups(d.groups || []); };

  return (
    <div>
      <JobManagers />
      <BulkPost onDone={load} />
      <form onSubmit={save} style={{ background: "#1e293b", borderRadius: 12, padding: 24, marginBottom: 24, maxWidth: 820 }}>
        <h2 style={{ color: "white", marginBottom: 16 }}>{editId ? "✏️ Edit Job" : "🧑‍💼 Add Job / Internship"}</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Row><In f={f} set={set} k="title" l="Job title / role" /><In f={f} set={set} k="company" l="Company" /></Row>
          <In f={f} set={set} k="applyLink" l="Apply link" type="url" placeholder="https://company.com/careers/123" />
          <Row>
            <div><label style={label}>Type</label><select value={f.type} onChange={set("type")} style={field}><option>Internship</option><option>Full-time</option><option>Part-time</option></select></div>
            <div><label style={label}>Work mode</label><select value={f.workMode} onChange={set("workMode")} style={field}><option>Remote</option><option>Hybrid</option><option>On-site</option></select></div>
            <In f={f} set={set} k="locations" l="Locations (comma separated)" placeholder="Bhopal, Indore" />
          </Row>
          <Row>
            <In f={f} set={set} k="openingDate" l="Opening date (future = scheduled / Upcoming)" type="datetime-local" />
            <In f={f} set={set} k="expiryDate" l="Expiry date (leave empty = no deadline)" type="datetime-local" />
          </Row>
          <Row><In f={f} set={set} k="batches" l="Eligible batches" placeholder="2026, 2027 (empty = all)" /><In f={f} set={set} k="degrees" l="Eligible degrees" placeholder="B.Tech, BCA (empty = all)" /><In f={f} set={set} k="branches" l="Eligible branches" placeholder="CSE, IT (empty = all)" /></Row>
          <In f={f} set={set} k="notes" l="Other eligibility notes" placeholder="e.g. 60% throughout, no active backlogs" />
          <Row>
            <In f={f} set={set} k="sMin" l="Pay min (₹)" type="number" /><In f={f} set={set} k="sMax" l="Pay max (₹)" type="number" />
            <div><label style={label}>Per</label><select value={f.sPeriod} onChange={set("sPeriod")} style={field}><option value="month">month</option><option value="year">year</option></select></div>
            <In f={f} set={set} k="sText" l="Pay text (optional)" placeholder="e.g. 6-8 LPA" />
          </Row>
          <In f={f} set={set} k="skills" l="Skills (comma separated)" placeholder="React, Node.js, SQL" />
          <div><label style={label}>Description</label><textarea rows={6} value={f.description} onChange={set("description")} style={{ ...field, resize: "vertical" }} /></div>
          <div>
            <label style={label}>Company logo (auto-resized)</label>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <input type="file" accept="image/*" onChange={(e) => pickLogo(e.target.files[0])} style={{ color: "#94a3b8" }} />
              {f.companyLogo && <><img src={f.companyLogo} alt="" style={{ height: 40, borderRadius: 6, background: "#fff" }} /><button type="button" style={btn("#334155")} onClick={() => setF({ ...f, companyLogo: "" })}>Remove</button></>}
            </div>
          </div>
          <div style={{ color: "#e2e8f0", fontSize: 14, display: "flex", gap: 20, flexWrap: "wrap" }}>
            <label><input type="checkbox" checked={f.isReferral} onChange={set("isReferral")} /> Referral opportunity</label>
            <label><input type="checkbox" checked={f.isPublished} onChange={set("isPublished")} /> Published</label>
          </div>
          {f.isReferral && <In f={f} set={set} k="referralInfo" l="Referral details" />}
          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" disabled={saving} style={{ ...btn(saving ? "#334155" : "#22c55e"), padding: "12px 20px", fontSize: 15 }}>{saving ? "⏳ Saving..." : editId ? "✅ Save changes" : "✅ Publish"}</button>
            {editId && <button type="button" onClick={cancel} style={{ ...btn("#334155"), padding: "12px 20px", fontSize: 15 }}>Cancel</button>}
          </div>
          {msg && <div style={{ padding: "12px 16px", borderRadius: 8, fontWeight: 600, fontSize: 14, background: msg.ok ? "#14532d" : "#450a0a", color: msg.ok ? "#4ade80" : "#f87171" }}>{msg.text}</div>}
        </div>
      </form>

      <div style={{ background: "#1e293b", borderRadius: 12, padding: 24 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ ...btn(tab === t ? "#3b82f6" : "#0f172a"), padding: "8px 14px" }}>
              {t === "all" ? "All" : t}{counts[{ Active: "active", Upcoming: "upcoming", Expired: "expired", "Verification Needed": "verification" }[t]] != null ? ` (${counts[{ Active: "active", Upcoming: "upcoming", Expired: "expired", "Verification Needed": "verification" }[t]]})` : ""}
            </button>
          ))}
          <button onClick={findDups} style={{ ...btn("#334155"), marginLeft: "auto" }}>Find duplicates</button>
        </div>
        {counts.openReports > 0 && <p style={{ color: "#fbbf24", fontSize: 13 }}>⚠ {counts.openReports} open student report(s)</p>}
        {dups && (dups.length === 0 ? <p style={{ color: "#4ade80", fontSize: 13 }}>No duplicates found.</p> : dups.map((g) => (
          <div key={g._id} style={{ background: "#0f172a", padding: 10, borderRadius: 8, marginBottom: 8, color: "#e2e8f0", fontSize: 13 }}>
            Same apply link: {g.jobs.map((x) => `${x.title} (${x.company})`).join("  •  ")}
          </div>
        )))}
        {list.length === 0 && <p style={{ color: "#94a3b8" }}>No jobs here yet.</p>}
        {list.map((j) => (
          <div key={j._id} style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: "12px 8px", borderTop: "1px solid #334155", background: editId === j._id ? "rgba(59,130,246,.12)" : "transparent" }}>
            <div style={{ color: "#e2e8f0", fontSize: 14, minWidth: 220 }}>
              <b>{j.title}</b> · {j.company} {!j.isPublished && <span style={{ color: "#94a3b8" }}>(draft)</span>}
              <div style={{ fontSize: 12, color: "#94a3b8" }}>
                <span style={{ color: COLORS[j.effectiveStatus], fontWeight: 700 }}>{j.effectiveStatus}</span> · opens {show(j.openingDate)} · expires {j.expiryDate ? show(j.expiryDate) : "no date"} · last verified {show(j.verification?.lastVerifiedAt)}
                {j.reportCount > 0 && <span style={{ color: "#fbbf24" }}> · {j.reportCount} report(s)</span>}
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <button onClick={() => verify(j, "Active")} style={btn("#14532d", "#4ade80")}>Mark active</button>
              <button onClick={() => verify(j, "Verification Needed")} style={btn("#422006", "#fbbf24")}>Needs check</button>
              <button onClick={() => verify(j, "Expired")} style={btn("#450a0a", "#f87171")}>Mark expired</button>
              <button onClick={() => edit(j)} style={btn("#334155")}>Edit</button>
              <button onClick={() => remove(j)} style={btn("#450a0a", "#f87171")}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}