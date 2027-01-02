import { useEffect, useState } from "react";

const API = "https://syntax-error-1xds.vercel.app/referral"; // push se pehle live URL karna

export const getAff = () => {
  try {
    const a = JSON.parse(localStorage.getItem("aff"));
    return a && a.until > Date.now() ? a.code : "";
  } catch {
    return "";
  }
};

export default function ReferButton({ courseTitle, path }) {
  const [settings, setSettings] = useState(null);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [closed, setClosed] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch(`${API}/public`)
      .then((r) => r.json())
      .then((d) => d.success && setSettings(d.settings))
      .catch(() => {});
    if (!token) return;
    fetch(`${API}/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => d.success && setCode(d.affCode))
      .catch(() => {});
  }, []);

  if (closed || !settings?.enabled || settings.disabledCourses.includes(courseTitle)) return null;

  const handleClick = async () => {
    if (!token) {
      sessionStorage.setItem("redirectAfterLogin", path);
      window.location.href = "/login";
      return;
    }
    if (!code) return;
    await navigator.clipboard.writeText(`${window.location.origin}${path}?aff=${code}`);
    setCopied(true);
  };

  return (
    <div style={{ position: "relative", width: "fit-content", margin: "14px auto", display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 999, background: "#052e16", border: "1px solid #22c55e", color: "#4ade80", fontSize: 14, fontWeight: 600 }}>
      <span style={{ position: "absolute", top: -6, left: "50%", width: 10, height: 10, background: "#052e16", borderLeft: "1px solid #22c55e", borderTop: "1px solid #22c55e", transform: "translateX(-50%) rotate(45deg)" }} />
      <button onClick={handleClick} style={{ background: "none", border: "none", color: "inherit", font: "inherit", cursor: "pointer" }}>
        {copied ? "✅ Link copied!" : `💸 Refer & Earn ${settings.percent}%`}
      </button>
      <button onClick={() => setClosed(true)} aria-label="Close" style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>×</button>
    </div>
  );
}