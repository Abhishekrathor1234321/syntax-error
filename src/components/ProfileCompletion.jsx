import { useEffect, useState } from "react";

const API = "https://syntax-error-1xds.vercel.app/profile-details"; // use the live URL before push

const FIELDS = [
  ["name", "Full Name"],
  ["year", "Current Year", ["1st Year", "2nd Year", "3rd Year", "4th Year", "Graduated", "Working Professional"]],
  ["batch", "Batch (Passing Year)", Array.from({ length: 12 }, (_, i) => String(2020 + i))],
  ["branch", "Branch"],
  ["college", "College Name"],
  ["phone", "Mobile Number"],
  ["city", "City"],
  ["interests", "Your Interests (e.g. Web Development, DSA, Data Analytics)"],
];

const input = { width: "100%", boxSizing: "border-box", padding: 10, marginTop: 4, borderRadius: 8, background: "#0f172a", color: "white", border: "1px solid #334155" };

export default function ProfileCompletion({ letter }) {
  const [form, setForm] = useState({});
  const [saved, setSaved] = useState(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | saving | done
  const [error, setError] = useState("");
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` };

  useEffect(() => {
    fetch(API, { headers })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) return;
        setForm(d.details);
        setSaved(d.details);
      })
      .catch(() => {});
  }, []);

  const percent = saved ? Math.round((FIELDS.filter(([k]) => saved[k]).length / FIELDS.length) * 100) : 0;

  const openForm = () => {
    if (!saved) return;
    setForm(saved);
    setError("");
    setStatus("idle");
    setOpen(true);
  };

  const save = async () => {
    setStatus("saving");
    setError("");
    try {
      const res = await fetch(API, { method: "PUT", headers, body: JSON.stringify(form) });
      const d = await res.json();
      if (!d.success) {
        setError(d.message);
        return setStatus("idle");
      }
      setSaved(form);
      setStatus("done");
      window.dispatchEvent(new Event("profile-updated"));
      setTimeout(() => setOpen(false), 1200);
    } catch {
      setError("Could not save. Please try again.");
      setStatus("idle");
    }
  };

  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <div onClick={openForm} style={{ position: "relative", cursor: "pointer", width: 104, height: 104, borderRadius: "50%", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center", background: `conic-gradient(#22c55e ${percent}%, #334155 0)` }}>
          <div style={{ width: 94, height: 94, borderRadius: "50%", background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", border: "3px solid #111", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 34, fontWeight: 700 }}>
            {letter}
          </div>
          {percent === 100 && (
            <span title="Verified profile" style={{ position: "absolute", right: 4, bottom: 4, width: 24, height: 24, borderRadius: "50%", background: "#1d9bf0", border: "3px solid #111", color: "white", fontSize: 13, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</span>
          )}
        </div>

        {saved && percent < 100 && <div style={{ color: "#4ade80", fontSize: 13, marginTop: 4 }}>{percent}% Complete</div>}

        <button onClick={openForm} style={{ marginTop: 8, padding: "4px 12px", borderRadius: 999, border: "1px solid #334155", background: "transparent", color: "#93c5fd", fontSize: 12, cursor: "pointer" }}>
          ✏️ Edit Profile
        </button>
      </div>

      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ width: "100%", maxWidth: 460, maxHeight: "85vh", overflowY: "auto", background: "#111827", border: "1px solid #334155", borderRadius: 14, padding: 24, color: "white", textAlign: "left" }}>
            <button onClick={() => setOpen(false)} aria-label="Close" style={{ float: "right", background: "none", border: "none", color: "white", fontSize: 26, cursor: "pointer" }}>×</button>
            <h2>Edit Your Profile</h2>
            <p style={{ color: "#94a3b8" }}>Fill in these basic details so that we can provide you with further opportunities.</p>

            {FIELDS.map(([key, label, options]) => (
              <label key={key} style={{ display: "block", marginBottom: 12, fontSize: 13 }}>
                {label}
                {options ? (
                  <select style={input} value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
                    <option value="">Select</option>
                    {options.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input style={input} value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                )}
              </label>
            ))}

            {error && <p style={{ color: "#f87171" }}>{error}</p>}

            <button onClick={save} disabled={status !== "idle"} style={{ width: "100%", padding: 12, borderRadius: 10, border: "none", color: "white", fontSize: 15, fontWeight: 700, cursor: status === "idle" ? "pointer" : "default", background: status === "done" ? "#16a34a" : status === "saving" ? "#475569" : "linear-gradient(135deg,#3b82f6,#8b5cf6)" }}>
              {status === "done" ? "✅ Saved Successfully!" : status === "saving" ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}