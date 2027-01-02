import { useEffect, useState } from "react";

const API = "https://syntax-error-1xds.vercel.app/profile-details"; // use the live URL before push
const KEYS = ["name", "year", "batch", "branch", "college", "phone", "city", "interests"];

export default function MiniProfileRing({ letter }) {
  const [percent, setPercent] = useState(null);

  useEffect(() => {
    const load = () =>
      fetch(API, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
        .then((r) => r.json())
        .then((d) => d.success && setPercent(Math.round((KEYS.filter((k) => d.details[k]).length / KEYS.length) * 100)))
        .catch(() => {});

    load();
    window.addEventListener("profile-updated", load);
    return () => window.removeEventListener("profile-updated", load);
  }, []);

  return (
    <span title={percent === null ? "" : `Profile ${percent}% complete`} style={{ position: "relative", display: "inline-flex", flexShrink: 0, width: 42, height: 42, borderRadius: "50%", alignItems: "center", justifyContent: "center", background: `conic-gradient(#22c55e ${percent || 0}%, #334155 0)` }}>
      <span style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700 }}>
        {letter}
      </span>
    {percent === 100 && (
  <span style={{ position: "absolute", right: -3, bottom: -3, width: 15, height: 15, borderRadius: "50%", background: "#1d9bf0", border: "2px solid #000", color: "white", fontSize: 9, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</span>
)}
{percent !== null && percent < 100 && (
  <span style={{ position: "absolute", bottom: -7, left: "50%", transform: "translateX(-50%)", background: "#052e16", color: "#4ade80", border: "1px solid #22c55e", borderRadius: 999, padding: "0 4px", fontSize: 9, fontWeight: 700, lineHeight: "13px" }}>
    {percent}%
  </span>
)}
    </span>
  );
}