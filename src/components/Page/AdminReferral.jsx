import { useEffect, useState } from "react";

const API = "https://syntax-error-1xds.vercel.app/referral/admin"; // use the live URL before push

const COURSES = [
  "The Complete TCS NQT Course 2026",
  "The Complete Data Structure & Algorithm Course 2026",
  "Complete Aptitude Course 2026",
  "The Complete Infosys Course 2026",
  "Data Analytics Placement Ready Course With Projects",
  "CS Fundamentals + GenAI Placement Ready Course",
];

const LABELS = { pending: "Pending", approved: "Approved", on_hold: "On Hold", rejected: "Rejected", paid: "Paid" };
const box = { background: "#1e293b", borderRadius: 12, padding: 24, marginBottom: 24, color: "white", overflowX: "auto" };
const btn = { padding: "6px 12px", borderRadius: 6, border: "none", background: "#3b82f6", color: "white", cursor: "pointer", marginRight: 6 };

export default function AdminReferral() {
  const [list, setList] = useState([]);
  const [settings, setSettings] = useState(null);
  const [percent, setPercent] = useState(10);
  const [msg, setMsg] = useState("");

  const call = async (path, method = "GET", body) => {
    try {
      const res = await fetch(`${API}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: body && JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) setMsg(data.message);
      return data;
    } catch {
      setMsg("Could not connect to the server");
      return {};
    }
  };

  const load = async () => {
    const d = await call("/list");
    if (!d.success) return;
    setList(d.list);
    setSettings(d.settings);
    setPercent(d.settings.percent);
  };

  useEffect(() => { load(); }, []);

  const saveSettings = async (change) => {
    setMsg("");
    const { enabled, percent, disabledCourses } = { ...settings, ...change };
    const d = await call("/settings", "PUT", { enabled, percent, disabledCourses });
    if (d.success) setSettings(d.settings);
  };

  const setStatus = async (id, status) => {
    setMsg("");
    const d = await call(`/status/${id}`, "PATCH", { status });
    if (d.success) load();
  };

  const markPaid = async (p) => {
    if (!window.confirm(`Have you sent ₹${p.total.toFixed(2)} to ${p.upiId}?`)) return;
    setMsg("");
    const d = await call(`/pay/${p._id}`, "POST");
    if (d.success) load();
  };

  if (!settings) return <p style={{ color: "white" }}>{msg || "Loading..."}</p>;

  const due = {};
  list.filter((c) => c.status === "approved" && c.referrer).forEach((c) => {
    due[c.referrer._id] ??= { ...c.referrer, total: 0 };
    due[c.referrer._id].total += c.commission;
  });

  return (
    <div style={{ paddingBottom: 40 }}>
      {msg && <p style={{ color: "#f87171" }}>{msg}</p>}

      <div style={box}>
        <h2>⚙️ Settings</h2>
        <button style={{ ...btn, background: settings.enabled ? "#22c55e" : "#ef4444" }} onClick={() => saveSettings({ enabled: !settings.enabled })}>
          Referral: {settings.enabled ? "ON" : "OFF"}
        </button>
        <p>
          Commission %{" "}
          <input type="number" min="0" max="50" value={percent} onChange={(e) => setPercent(e.target.value)} style={{ width: 70 }} />{" "}
          <button style={btn} onClick={() => saveSettings({ percent: Number(percent) })}>Save</button>
        </p>
        {COURSES.map((c) => (
          <label key={c} style={{ display: "block", marginBottom: 6 }}>
            <input
              type="checkbox"
              checked={!settings.disabledCourses.includes(c)}
              onChange={(e) => saveSettings({
                disabledCourses: e.target.checked
                  ? settings.disabledCourses.filter((x) => x !== c)
                  : [...settings.disabledCourses, c],
              })}
            />{" "}
            {c}
          </label>
        ))}
      </div>

      <div style={box}>
        <h2>💰 Pending Payouts</h2>
        {Object.values(due).length === 0 && <p>No approved payments yet.</p>}
        {Object.values(due).map((p) => (
          <p key={p._id}>
            {p.name} ({p.email}) • UPI: {p.upiId || "Not added"} • ₹{p.total.toFixed(2)}{" "}
            <button style={btn} disabled={!p.upiId} onClick={() => markPaid(p)}>
              Mark Paid
            </button>
          </p>
        ))}
      </div>

      <div style={box}>
        <h2>📋 All Referrals</h2>
        {list.length === 0 && <p>No referrals yet.</p>}
        <table className="admin-table">
          <thead>
            <tr><th>Referrer</th><th>Buyer</th><th>Course</th><th>Amount Paid</th><th>Commission</th><th>Date</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id}>
                <td>{c.referrer?.name}<br />{c.referrer?.email}</td>
                <td>{c.buyerEmail}</td>
                <td>{c.courseTitle}</td>
                <td>₹{c.amount}</td>
                <td>₹{c.commission}</td>
                <td>{new Date(c.createdAt).toLocaleDateString("en-IN")}</td>
                <td>{LABELS[c.status]}</td>
                <td>
                  {c.status !== "paid" && ["approved", "on_hold", "rejected"].map((s) => (
                    <button key={s} style={btn} disabled={c.status === s} onClick={() => setStatus(c._id, s)}>
                      {{ approved: "Approve", on_hold: "Hold", rejected: "Reject" }[s]}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}