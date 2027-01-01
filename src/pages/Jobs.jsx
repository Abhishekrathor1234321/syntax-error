import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { jobsApi, loggedIn, trackVisitor, fmtCount } from "../lib/jobsApi";
import "./Jobs.css";
import OfferPopup from "../components/Page/Offerpopup";
// Instant alerts are switched off for now. Set this to true to show the link again (the code is kept).
const ALERTS_ENABLED = false;

const TYPES = ["Internship", "Full-time", "Part-time"];
const MODES = ["Remote", "Hybrid", "On-site"];
const DEGREES = ["B.Tech", "BCA", "MCA", "B.Sc", "M.Sc", "M.Tech", "MBA", "BBA", "B.Com", "Diploma"];
const BRANCHES = ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil", "AI/ML", "Data Science", "Other"];
const YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];
const STAGES = ["Saved", "Applied", "Assessment", "Interview", "Selected", "Rejected"];
const DATES = [["", "Any time"], ["today", "Today"], ["yesterday", "Yesterday"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["custom", "Custom"]];
const VIEWS = [["all", "All jobs", "🌐"], ["me", "My Profile", "🧑‍🏫"], ["closing", "Closing soon", "⏳"], ["remote", "Remote", "🏡"], ["trending", "Trending", "🔥"], ["saved", "Saved", "⭐"], ["applied", "Applied", "📨"]];
const EMPTY = { q: "", batch: "", degree: "", branch: "", type: "", workMode: "", location: "", company: "", role: "", minSalary: "", date: "", from: "", to: "", sort: "newest" };

const fmt = (d) => new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
const fmtDay = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const rel = (d) => {
  const ms = Date.now() - new Date(d);
  if (ms < 0) return `Opens ${fmtDay(d)}`;
  const m = Math.floor(ms / 6e4);
  if (m < 1) return "Posted just now";
  if (m < 60) return `Posted ${m} minute${m > 1 ? "s" : ""} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Posted ${h} hour${h > 1 ? "s" : ""} ago`;
  const dd = Math.floor(h / 24);
  return `Posted ${dd} day${dd > 1 ? "s" : ""} ago`;
};
const money = (s = {}) =>
  s.text || (s.min || s.max ? `₹${[s.min, s.max].filter(Boolean).map((n) => n.toLocaleString("en-IN")).join(" – ₹")}/${s.period === "year" ? "year" : "month"}` : "Not disclosed");
const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : "#");
const statusCls = (s) => `s-${s === "Verification Needed" ? "VN" : s}`;
const Sel = ({ v, on, opts, ph }) => (
  <select value={v} onChange={on}><option value="">{ph}</option>{opts.map((o) => <option key={o}>{o}</option>)}</select>
);

const Chip = ({ on, children, ...p }) => <button type="button" className={`jb-chip ${on ? "act" : ""}`} {...p}>{children}</button>;

function ProfileModal({ initial, onSave, onClose }) {
  const [p, setP] = useState({
    name: "", passingYear: "", degree: "", branch: "", semester: "", ...initial,
    skills: (initial?.skills || []).join(", "), preferredLocations: (initial?.preferredLocations || []).join(", "),
  });
  const set = (k) => (e) => setP((s) => ({ ...s, [k]: e.target.value }));
  const split = (v) => v.split(",").map((x) => x.trim()).filter(Boolean);
  const submit = (e) => {
    e.preventDefault();
    if (!p.passingYear || !p.degree || !p.branch) return alert("Please choose passing year, degree and branch.");
    onSave({ ...p, passingYear: Number(p.passingYear), semester: Number(p.semester) || "", skills: split(p.skills), preferredLocations: split(p.preferredLocations) });
  };
  return (
    <div className="jb-modal" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>Your profile</h3>
        <small className="jb-small">Used only to match jobs to you. You can edit it anytime.</small>
        <label>Name<input value={p.name} onChange={set("name")} /></label>
        <label>Passing year<Sel v={p.passingYear} on={set("passingYear")} opts={YEARS} ph="Select" /></label>
        <label>Degree<Sel v={p.degree} on={set("degree")} opts={DEGREES} ph="Select" /></label>
        <label>Branch<Sel v={p.branch} on={set("branch")} opts={BRANCHES} ph="Select" /></label>
        <label>Semester<Sel v={p.semester} on={set("semester")} opts={[1, 2, 3, 4, 5, 6, 7, 8]} ph="Select" /></label>
        <label>Skills (comma separated)<input value={p.skills} onChange={set("skills")} placeholder="React, Java, SQL" /></label>
        <label>Preferred locations<input value={p.preferredLocations} onChange={set("preferredLocations")} placeholder="Bhopal, Remote" /></label>
        <div className="jb-actions"><button className="jb-btn primary">Save profile</button><button type="button" className="jb-btn" onClick={onClose}>Cancel</button></div>
      </form>
    </div>
  );
}

function JobCard({ j, st = {}, A, i = 0, full = null, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [det, setDet] = useState(full);
  const [sim, setSim] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const e = j.eligibility || {};
  const m = j.match;
  const closed = j.effectiveStatus === "Expired";
  const hue = [...j.company].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const loadDetails = () => {
    if (loaded) return;
    setLoaded(true);
    if (!det) jobsApi.one(j._id).then((d) => d.success && setDet(d.job)).catch(() => {});
    jobsApi.similar(j._id).then((d) => d.success && setSim(d.jobs)).catch(() => {});
    if (loggedIn()) jobsApi.viewed(j._id).catch(() => {});
  };
  const toggle = () => { const o = !open; setOpen(o); if (o) loadDetails(); };
  useEffect(() => { if (defaultOpen) loadDetails(); /* eslint-disable-next-line */ }, []);
  const chips = [...(e.batches || []), ...(e.degrees || []), ...(e.branches || [])];
  return (
    <article id={`job-${j._id}`} className={`jb-card t-${j.type} ${m?.eligible ? "elig" : ""} ${closed ? "closed" : ""}`} style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
      <div className="jb-top">
        {j.companyLogo ? <img className="jb-logo" src={j.companyLogo} alt="" /> : <div className="jb-logo" style={{ "--h": hue }}>{j.company[0]}</div>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 className="jb-title">{j.title}</h3>
          <button className="jb-co" onClick={() => A.company(j.company)}>{j.company}</button>
        </div>
        <span className={`jb-b st ${statusCls(j.effectiveStatus)}`}>{j.effectiveStatus}</span>
      </div>
      <div className="jb-badges">
        <span className="jb-b">{j.type}</span><span className="jb-b">{j.workMode}</span>
        {j.isReferral && <span className="jb-b ok">Referral</span>}
        {m && <span className={`jb-b ${m.eligible ? "ok" : "vn"}`}>{m.eligible ? "✅ You are eligible" : `⚠ ${m.score}% match`}</span>}
      </div>
      <div className="jb-facts">
        <span>📍 {(j.locations || []).join(", ") || "Not specified"}</span>
        <span className="jb-pay">💰 {money(j.salary)}</span>
        <span title={fmt(j.openingDate)}>🕒 {rel(j.openingDate)} · {fmt(j.openingDate)}</span>
        {j.expiryDate && <span>⏳ Apply by {fmtDay(j.expiryDate)}</span>}
      </div>
      {chips.length > 0 && <div className="jb-chips">{chips.map((c, i) => <span key={i}>{c}</span>)}</div>}
      <div className="jb-small" style={{ marginTop: 8 }}>
        {j.verification?.lastVerifiedAt ? `Last verified: ${fmt(j.verification.lastVerifiedAt)}` : "Not verified yet"}
      </div>
      <div className="jb-actions">
        <a className="jb-btn primary" href={safeUrl(j.applyLink)} target="_blank" rel="noopener noreferrer" aria-disabled={closed} onClick={() => A.apply(j)}>Apply now</a>
        <button className={`jb-btn ${st.saved ? "on" : ""}`} onClick={() => A.save(j)}>{st.saved ? "★ Saved" : "☆ Save"}</button>
        <button className="jb-btn" onClick={() => A.share(j)}>↗ Share</button>
        <button className="jb-btn" onClick={toggle}>{open ? "Hide details" : "Details"}</button>
      </div>
      {open && (
        <div className="jb-more">
          <h4>About the role</h4>
          <div className="jb-desc">{det ? det.description || "No description added." : "Loading..."}</div>
          <h4>Eligibility</h4>
          {m ? m.reasons.map((r, i) => <div key={i}>{r.ok ? "✅" : "❌"} {r.text}</div>) : (
            <div>Batch: {e.batches?.length ? e.batches.join(", ") : "All"} · Degree: {e.degrees?.length ? e.degrees.join(", ") : "All"} · Branch: {e.branches?.length ? e.branches.join(", ") : "All"}
              <div className="jb-small">Create a profile to see if you are eligible.</div></div>
          )}
          {m?.matchedSkills?.length > 0 && <div>Matching skills: {m.matchedSkills.join(", ")}</div>}
          {e.minCgpa && <div>Minimum CGPA: {e.minCgpa}</div>}
          {e.notes && <div>{e.notes}</div>}
          {j.isReferral && j.referralInfo && <><h4>Referral</h4><div>{j.referralInfo}</div></>}
          <h4>Track this job</h4>
          <select value={st.status || ""} onChange={(ev) => A.stage(j, ev.target.value)}>
            <option value="">Not tracked</option>{STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {sim.length > 0 && <><h4>Similar jobs</h4>{sim.slice(0, 3).map((s) => (
            <div key={s._id}><a href={safeUrl(s.applyLink)} target="_blank" rel="noopener noreferrer">{s.title} · {s.company}</a></div>))}</>}
          <h4>Something wrong?</h4>
          <div className="jb-actions" style={{ marginTop: 0 }}>
            {["Expired", "Fake", "Wrong details"].map((r) => <button key={r} className="jb-btn" onClick={() => A.report(j, r)}>Report: {r}</button>)}
          </div>
        </div>
      )}
    </article>
  );
}

export default function Jobs() {
  const navigate = useNavigate();
  const authed = loggedIn();
  const [f, setF] = useState(EMPTY);
  const [view, setView] = useState("all");
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem("se_job_profile")) || null; } catch { return null; } });
  const [showProfile, setShowProfile] = useState(false);
  const [showF, setShowF] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [mine, setMine] = useState({});
  const [facets, setFacets] = useState({});
  const [toast, setToast] = useState("");
  const { id: sharedId } = useParams(); // /jobs/<id> = one shared job
  const [one, setOne] = useState({ job: null, loading: !!sharedId, err: false });
  const [staff, setStaff] = useState(null); // "admin" | "manager" | null
  const [visitors, setVisitors] = useState(null);
  useEffect(() => { trackVisitor().then((n) => n != null && setVisitors(n)); }, []);
  const [theme, setTheme] = useState(() => localStorage.getItem("se_jobs_theme") || "light");
  useEffect(() => { localStorage.setItem("se_jobs_theme", theme); }, [theme]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const filterable = view === "all" || view === "me";

  useEffect(() => { jobsApi.facets().then((d) => d.success && setFacets(d)).catch(() => {}); }, []);
  useEffect(() => {
    if (!authed) return;
    jobsApi.getProfile().then((d) => { if (d.profile) { localStorage.setItem("se_job_profile", JSON.stringify(d.profile)); setProfile(d.profile); } }).catch(() => {});
    jobsApi.myTracker().then((d) => {
      if (!d.success) return;
      const m = {};
      d.items.forEach((i) => { m[i.job._id] = { saved: i.saved, status: i.status }; });
      setMine(m);
    }).catch(() => {});
  }, [authed]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(""), 2500); return () => clearTimeout(t); } }, [toast]);
  // old shared links (/jobs?job=<id>) are sent to the new single-job page
  useEffect(() => {
    const old = new URLSearchParams(window.location.search).get("job");
    if (old && !sharedId) navigate(`/jobs/${old}`, { replace: true });
    // eslint-disable-next-line
  }, []);
  // single shared job
  useEffect(() => {
    if (!sharedId) return;
    setOne({ job: null, loading: true, err: false });
    const pp = profile ? { pBatch: profile.passingYear, pDegree: profile.degree, pBranch: profile.branch, pSkills: (profile.skills || []).join(",") } : {};
    jobsApi.one(sharedId, pp)
      .then((d) => setOne({ job: d.success ? d.job : null, loading: false, err: !d.success }))
      .catch(() => setOne({ job: null, loading: false, err: true }));
    // eslint-disable-next-line
  }, [sharedId]);
  // Dashboard button is only for the owner and added job managers
  useEffect(() => { if (authed) jobsApi.staffMe().then((d) => d.success && setStaff(d.role)).catch(() => {}); }, [authed]);

  const params = useMemo(() => {
    const p = { ...f };
    if (view === "me" && profile) { p.batch = p.batch || profile.passingYear; p.degree = p.degree || profile.degree; p.branch = p.branch || profile.branch; }
    if (profile) { p.pBatch = profile.passingYear; p.pDegree = profile.degree; p.pBranch = profile.branch; p.pSkills = (profile.skills || []).join(","); }
    return p;
  }, [f, view, profile]);

  const load = async (pg) => {
    setLoading(true); setErr("");
    try {
      let d;
      if (view === "saved" || view === "applied") {
        if (!authed) { setJobs([]); setTotal(0); setErr(`Log in to see your ${view} jobs.`); return; }
        d = await jobsApi.myTracker(view);
        d.jobs = (d.items || []).map((i) => i.job); d.pages = 1;
      } else if (["closing", "remote", "trending"].includes(view)) {
        d = await jobsApi.section(view === "closing" ? "closing-soon" : view, params); d.pages = 1;
      } else d = await jobsApi.list({ ...params, page: pg, limit: 12 });
      if (!d.success) throw new Error();
      setJobs((old) => (pg > 1 ? [...old, ...d.jobs] : d.jobs));
      setPage(pg); setPages(d.pages || 1); setTotal(d.total ?? d.jobs.length);
    } catch { setErr("Could not load jobs. Please try again."); } finally { setLoading(false); }
  };
  useEffect(() => {
    if (sharedId) return;
    if (view === "me" && !profile) { setShowProfile(true); setView("all"); return; }
    const t = setTimeout(() => load(1), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [params, view, sharedId]);

  const saveProfile = (p) => {
    localStorage.setItem("se_job_profile", JSON.stringify(p));
    setProfile(p); setShowProfile(false); setToast("Profile saved");
    if (authed) jobsApi.saveProfile(p).catch(() => {});
  };
  const need = () => {
    if (authed) return false;
    setToast("Please log in to save and track jobs");
    setTimeout(() => navigate("/login"), 1200);
    return true;
  };
  const patch = (id, v) => setMine((m) => ({ ...m, [id]: { ...m[id], ...v } }));
  const A = {
    save: (j) => { if (need()) return; const s = !mine[j._id]?.saved; patch(j._id, { saved: s }); jobsApi.track(j._id, { saved: s }).catch(() => {}); },
    stage: (j, status) => { if (need() || !status) return; patch(j._id, { status, ...(status === "Saved" ? { saved: true } : {}) }); jobsApi.track(j._id, { status }).catch(() => {}); },
    apply: (j) => { if (authed && !mine[j._id]?.status) { patch(j._id, { status: "Applied" }); jobsApi.track(j._id, { status: "Applied" }).catch(() => {}); } },
    report: async (j, reason) => { if (need()) return; const d = await jobsApi.report(j._id, reason).catch(() => null); setToast(d?.message || "Could not send report"); },
    company: (c) => { setView("all"); setF((s) => ({ ...s, company: c })); setShowF(true); window.scrollTo({ top: 0, behavior: "smooth" }); },
    share: async (j) => {
      const url = `${window.location.origin}/jobs/${j._id}`; // opens only this job
      try {
        if (navigator.share) return await navigator.share({ title: j.title, text: `${j.title} at ${j.company} on Syntax Error`, url });
        await navigator.clipboard.writeText(url); setToast("Link copied");
      } catch { /* share sheet closed */ }
    },
  };
  const list = jobs;

  if (sharedId) {
    return (
      <div className="jb-wrap" data-theme={theme}>
        <div className="jb-one">
          <div className="jb-onebar">
            <Link className="jb-btn" to="/jobs">← All jobs</Link>
            <button className="jb-theme" role="switch" aria-checked={theme === "dark"} aria-label="Switch light or dark mode" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              <i /><span>☀️</span><span>🌙</span>
            </button>
          </div>
          {one.loading && <div className="jb-skel" />}
          {one.err && <div className="jb-empty">This job is not available any more.<br /><br /><Link className="jb-btn lime" to="/jobs">Browse all jobs</Link></div>}
          {one.job && <JobCard j={one.job} full={one.job} defaultOpen st={mine[one.job._id]} A={A} />}
          {one.job && (
            <div className="jb-cta">
              <div><b>Looking for more openings?</b><div className="jb-small">Filter by batch, degree, branch and date.</div></div>
              <Link className="jb-btn lime" to="/jobs">Browse all jobs →</Link>
            </div>
          )}
        </div>
        {toast && <div className="jb-toast" role="status">{toast}</div>}
      </div>
    );
  }

  const activeCount = Object.entries(f).filter(([k, v]) => v && k !== "sort").length;
  const pick = (key, val) => setF((x) => ({ ...x, [key]: x[key] === val ? "" : val }));
  const hr = new Date().getHours();
  const hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const first = (profile?.name || "").trim().split(" ")[0];
  const counts = {
    saved: Object.values(mine).filter((x) => x.saved).length,
    applied: Object.values(mine).filter((x) => ["Applied", "Assessment", "Interview", "Selected", "Rejected"].includes(x.status)).length,
  };

  return (
    <div className="jb-wrap" data-theme={theme}>
         <OfferPopup />
      <div className="jb-layout">
        {showF && <div className="jb-ov" onClick={() => setShowF(false)} />}
        <aside className={`jb-side ${showF ? "open" : ""}`}>
          <div className="jb-side-head"><b>Menu</b><button className="jb-x" onClick={() => setShowF(false)} aria-label="Close menu">✕</button></div>
          <div className="jb-lab">Job search</div>
                 <nav className="jb-nav">
            {VIEWS.map(([k, l, ic]) => (
              <button key={k} className={view === k ? "act" : ""} onClick={() => { setView(k); setShowF(false); }}>
                <span>{ic}</span>{l}{counts[k] > 0 && <em className="jb-count">{counts[k]}</em>}
              </button>
            ))}
            <button onClick={() => navigate("/company-resources")}>
              <span>📚</span>Company-wise Resources
            </button>
          </nav>
          <div className="jb-lab">Profile</div>
          <div className="jb-pcard">
            {profile ? (
              <><div className="jb-av">{(profile.name || "S")[0].toUpperCase()}</div>
                <div><b>{profile.name || "Your profile"}</b><div className="jb-small">{[profile.passingYear, profile.degree, profile.branch].filter(Boolean).join(" • ")}</div></div>
                <button className="jb-mini" onClick={() => setShowProfile(true)}>Edit</button></>
            ) : (
              <><div><b>Get matched jobs</b><div className="jb-small">Optional. See where you are eligible.</div></div>
                <button className="jb-mini pri" onClick={() => setShowProfile(true)}>Create</button></>
            )}
          </div>
          {filterable && (
            <div className="jb-fs">
              <div className="jb-lab">Filters</div>
              <h5>Posted</h5>
              <div className="jb-col">{DATES.map(([k, l]) => <button key={k} className={`jb-opt ${f.date === k ? "act" : ""}`} onClick={() => setF((x) => ({ ...x, date: k }))}>{l}</button>)}</div>
              {f.date === "custom" && <div className="jb-two"><input type="date" value={f.from} onChange={set("from")} /><input type="date" value={f.to} onChange={set("to")} /></div>}
              <h5>Job type</h5>
              <div className="jb-chips2">{TYPES.map((t) => <Chip key={t} on={f.type === t} onClick={() => pick("type", t)}>{t}</Chip>)}</div>
              <h5>Work mode</h5>
              <div className="jb-chips2">{MODES.map((t) => <Chip key={t} on={f.workMode === t} onClick={() => pick("workMode", t)}>{t}</Chip>)}</div>
              <h5>Passing year</h5>
              <div className="jb-chips2">{YEARS.map((y) => <Chip key={y} on={String(f.batch) === String(y)} onClick={() => pick("batch", String(y))}>{y}</Chip>)}</div>
              <h5>Degree &amp; branch</h5>
              <div className="jb-stack"><Sel v={f.degree} on={set("degree")} opts={DEGREES} ph="Any degree" /><Sel v={f.branch} on={set("branch")} opts={BRANCHES} ph="Any branch" /></div>
              <h5>More</h5>
              <div className="jb-stack">
                <input list="jb-loc" placeholder="Location" value={f.location} onChange={set("location")} />
                <input list="jb-co" placeholder="Company" value={f.company} onChange={set("company")} />
                <input placeholder="Job role" value={f.role} onChange={set("role")} />
                <input type="number" min="0" placeholder="Min pay (₹ per month)" value={f.minSalary} onChange={set("minSalary")} />
              </div>
              <datalist id="jb-loc">{(facets.locations || []).map((x) => <option key={x} value={x} />)}</datalist>
              <datalist id="jb-co">{(facets.companies || []).map((x) => <option key={x} value={x} />)}</datalist>
              <button className="jb-mini jb-reset" onClick={() => setF(EMPTY)}>Reset all filters</button>
            </div>
          )}
        </aside>

        <main>
          <div className="jb-head">
            <div>
              <h1>{hello}{first ? `, ${first}` : ""} 👋</h1>
              <p>{loading && !total ? "Loading jobs..." : `${total} job${total === 1 ? "" : "s"} ${activeCount ? "match your filters" : "open right now"}`}</p>
            </div>
            <div className="jb-tools">
              <button className="jb-theme" role="switch" aria-checked={theme === "dark"} aria-label="Switch light or dark mode" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                <i /><span>☀️</span><span>🌙</span>
              </button>
              {staff && <Link className="jb-btn lime" to="/jobs/manage">🛠 Dashboard</Link>}
              <button className="jb-btn" onClick={() => setShowProfile(true)}>{profile ? "Update profile" : "Create profile"}</button>
            </div>
          </div>

          <section className="jb-hero">
            <div style={{ position: "relative", zIndex: 1 }}>
              <span className="jb-pill">Live status on every job</span>
              <h2>{profile ? "Jobs picked for your profile" : "Find your next job or internship"}</h2>
              <p>Filter by batch, degree and branch. Every job shows its status and when it was last verified.</p>
            </div>
            <div className="jb-hbtns">
              {ALERTS_ENABLED && <Link className="jb-btn" to="/openings">🔔 Instant alerts</Link>}
              <div className="jb-vis" title="Unique visitors"><span className="dot" /><span></span><b>{visitors === null ? "…" : Number(visitors).toLocaleString("en-IN")}</b><small>visitors</small></div>
              <button className="jb-btn lime" onClick={() => (profile ? setView("me") : setShowProfile(true))}>{profile ? "See my matches" : "Create profile"}</button>
            </div>
          </section>

          <div className="jb-statrow">
            <button className="jb-sc" onClick={() => setView("all")}><div><span className="ic">🔎</span><em>{(facets.companies || []).length} companies</em></div><b>{total}</b><small>Jobs found</small></button>
            <button className="jb-sc" onClick={() => setView("applied")}><div><span className="ic">📨</span><em>{authed ? "tracked" : "log in"}</em></div><b>{counts.applied}</b><small>Jobs applied</small></button>
            <button className="jb-sc" onClick={() => setView("saved")}><div><span className="ic">⭐</span><em>{authed ? "later" : "log in"}</em></div><b>{counts.saved}</b><small>Saved to apply later</small></button>
          </div>

          <div className="jb-bar">
            {filterable && <input className="jb-search" placeholder="🔍  Search role, company or skill" value={f.q} onChange={set("q")} />}
            <button className="jb-fbtn" onClick={() => setShowF(true)}>☰ Menu &amp; filters{activeCount ? ` (${activeCount})` : ""}</button>
            {filterable && (
              <select value={f.sort} onChange={set("sort")}>
                <option value="newest">Newest</option><option value="deadline">Deadline</option><option value="salary">Highest pay</option><option value="popular">Most popular</option>
              </select>
            )}
          </div>

          {err && <div className="jb-empty">{err}</div>}
          {loading && jobs.length === 0 && [1, 2, 3].map((i) => <div key={i} className="jb-skel" />)}
          {!loading && !err && list.length === 0 && <div className="jb-empty">No jobs match these filters yet. Try “Reset all filters”.</div>}
          {list.map((j, i) => <JobCard key={j._id} j={j} st={mine[j._id]} A={A} i={i} />)}
          {page < pages && <button className="jb-btn" style={{ width: "100%", justifyContent: "center" }} disabled={loading} onClick={() => load(page + 1)}>{loading ? "Loading..." : "Load more"}</button>}
        </main>
      </div>

      {showProfile && <ProfileModal initial={profile} onSave={saveProfile} onClose={() => setShowProfile(false)} />}
      {toast && <div className="jb-toast" role="status">{toast}</div>}
    </div>
  );
}