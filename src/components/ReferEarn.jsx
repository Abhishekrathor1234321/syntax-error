import { useEffect, useState } from "react";
import HowReferralWorks from "./HowReferralWorks";

const API = "https://syntax-error-1xds.vercel.app/referral"; // use the live URL before push

// Set ready: false to show "Coming Soon" for a course
const COURSES = [
  { title: "The Complete TCS NQT Course 2026", path: "/course-detail/tcs2026", ready: true },
  { title: "The Complete Data Structure & Algorithm Course 2026", path: "/course-detail/dsa", ready: true },
  { title: "Complete Aptitude Course 2026", path: "/course-detail/aptitude", ready: true },
  { title: "The Complete Infosys Course 2026", path: "/course-detail/infosys-2026", ready: true },
  { title: "Data Analytics Placement Ready Course With Projects", path: "/course-detail/data-analytics", ready: true },
  { title: "CS Fundamentals + GenAI Placement Ready Course", path: "/course-detail/cs-genai", ready: true },
];

export default function ReferEarn() {
  const [data, setData] = useState(null);
  const [upi, setUpi] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState("");
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  };

  useEffect(() => {
    fetch(`${API}/me`, { headers })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) return setMsg("Could not load data");
        setData(d);
        setUpi(d.upiId);
      })
      .catch(() => setMsg("Could not connect to the server"));
  }, []);

  const saveUpi = async () => {
    try {
      const res = await fetch(`${API}/upi`, { method: "PUT", headers, body: JSON.stringify({ upiId: upi }) });
      const d = await res.json();
      setMsg(d.success ? "✅ UPI ID saved" : d.message);
    } catch {
      setMsg("Could not save");
    }
  };

  const copy = async (path) => {
    const link = `${window.location.origin}${path}?aff=${data.affCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(path);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      window.prompt("Copy your referral link:", link);
    }
  };

  if (!data) return <p>{msg || "Loading..."}</p>;

  const total = (...s) =>
    data.history.filter((c) => s.includes(c.status)).reduce((sum, c) => sum + c.commission, 0).toFixed(2);

  return (
    <>
      <h1 className="dash-heading">💸 Refer & Earn</h1>

      <HowReferralWorks percent={data.settings.percent} />

      <div className="dash-stats">
        {[["Pending", total("pending", "on_hold")], ["Approved", total("approved")], ["Paid", total("paid")]].map(([label, value]) => (
          <div className="dash-stat-card" key={label}>
            <div><h4>₹{value}</h4><p>{label}</p></div>
          </div>
        ))}
      </div>

      <div className="dash-section">
        <h2>UPI ID</h2>
        <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@bank" />
        <button className="dash-view-btn" onClick={saveUpi}>Save</button>
        {msg && <p>{msg}</p>}
      </div>

      <div className="dash-section">
        <h2>Referral Links</h2>
        {!data.settings.enabled && <p>The referral program is currently closed.</p>}
        {COURSES.map((c) => {
          const active = c.ready && data.settings.enabled && !data.settings.disabledCourses.includes(c.title);
          return (
            <div className="dash-note-item" key={c.path}>
              <span className="dash-note-title">{c.title}</span>
              <button
                className="dash-view-btn"
                style={{ cursor: active ? "pointer" : "not-allowed" }}
                disabled={!active}
                onClick={() => copy(c.path)}
              >
                {!active ? "Coming Soon" : copied === c.path ? "✅ Copied!" : "Copy Link"}
              </button>
            </div>
          );
        })}
      </div>

      <div className="dash-section">
        <h2>History</h2>
        {data.history.length === 0 && <p className="dash-empty">No earnings yet.</p>}
        {data.history.map((c) => (
          <div className="dash-note-item" key={c._id}>
            <span className="dash-note-title">{c.courseTitle}</span>
            <span>₹{c.commission} • {c.status.replace("_", " ")} • {new Date(c.paidAt || c.createdAt).toLocaleDateString("en-IN")}</span>
          </div>
        ))}
      </div>
    </>
  );
}