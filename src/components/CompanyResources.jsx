import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./CompanyResources.css";

/* ═══════════════════════════════════════════════════════════════
   HOW TO USE
   Har company ek line hai:  C("Company Name", "DRIVE_FOLDER_ID")
   - Drive link ka ID = .../folders/<YAHI_PART>?usp=drive_link
   - ID khali ("") ho to card par "Coming soon" dikhega.
   - Order yahi hai: upar wali companies pehle dikhengi
     (freshers jisme sabse zyada apply karte hain).
   - Naya company chahiye to koi ek line copy-paste kar do.
   ═══════════════════════════════════════════════════════════════ */

const DRIVE = "https://drive.google.com/drive/folders/";
const C = (name, id = "") => ({
  name,
  link: id ? `${DRIVE}${id}?usp=drive_link` : "",
});

const COMPANIES = [
  /* ── Most applied by freshers ── */
  C("Cognizant", "1d5I1KTBJETIPBNBGc8rG1innZCeDG7VI"),
  C("Capgemini", "1Dge7E_VsA6RtnQDJ7gcJGhnPHvLm6DOj"),
  C("Deloitte", "1SbFKmZcr6Xl6b_uSkVof3Qp4Jhl1dK8y"),
  C("Accenture", "14KY-N173ZGD3P-1PsceLAAl6mf0xplk_"),
  C("TCS"),
  C("Infosys"),

  /* ── Popular ── */
  C("Wipro"),
  C("HCL"),
  C("Tech Mahindra"),
  C("IBM"),
  C("Zoho"),
  C("L&T"),
  C("Mphasis"),
  C("Mindtree"),
  C("Hexaware"),
  C("Dell", "1OcqUjgTUCCczyv8xRBNZbofb5rp_B-ce"),

  /* ── More companies & tests ── */
  C("AMCAT", "16gkza8e294gPXdmejStqU7F_GwTsx76S"),
  C("Audi Time", "1mLyy6XOAYzHAIwZW32INBeYie8iBc6Hj"),
  C("Cocubes", "1jOYtJntH5pAZyLk7jI1EBoFbz-q5hUKE"),
  C("eLitmus", "1A-62aD5UyXv11Dw5vjQ2yXifIJpnG-by"),
  C("EPAM"),
  C("Huawei Tech"),
  C("Ion Idea"),
  C("LG Soft"),
  C("Lumen Data"),
  C("Pseudocode Papers"),
  C("Robert Bosch"),
  C("SecureEyes"),
  C("Sopra Steria"),
  C("TEK Systems"),
  C("Unisys"),
  C("Zenpact"),
  C("ZenQ"),
];

const TOP_COUNT = 6; // upar ki itni companies par "Popular" tag dikhega

/* ───────────────────────── helpers ───────────────────────── */
const hueOf = (s) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
};
const initialsOf = (n) => {
  const w = n.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 2)).toUpperCase();
};
const getTheme = () => {
  try {
    const saved = localStorage.getItem("cr-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch (e) {}
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

/* ───────────────────────────── page ───────────────────────────── */
function CompanyResources() {
  const [params, setParams] = useSearchParams();
  const [theme, setTheme] = useState(getTheme);
  const [filter, setFilter] = useState("all");
  const query = params.get("q") || "";

  useEffect(() => {
    try { localStorage.setItem("cr-theme", theme); } catch (e) {}
  }, [theme]);

  const setQuery = (v) => {
    if (v) setParams({ q: v }, { replace: true });
    else setParams({}, { replace: true });
  };

  const total = COMPANIES.length;
  const ready = COMPANIES.filter((c) => c.link).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPANIES.map((c, i) => ({ ...c, rank: i })).filter((c) => {
      if (filter === "ready" && !c.link) return false;
      if (filter === "soon" && c.link) return false;
      return !q || c.name.toLowerCase().includes(q);
    });
  }, [query, filter]);

  return (
    <div className="cr-page" data-theme={theme}>
      <div className="cr-wrap">
        {/* top bar */}
        <div className="cr-top">
        <Link to="/jobs" className="cr-back">← Back to jobs</Link>

          <div className="cr-toggle" role="group" aria-label="Theme">
            <button
              className={theme === "light" ? "on" : ""}
              onClick={() => setTheme("light")}
              aria-label="Light mode"
              aria-pressed={theme === "light"}
            >☀️</button>
            <button
              className={theme === "dark" ? "on" : ""}
              onClick={() => setTheme("dark")}
              aria-label="Dark mode"
              aria-pressed={theme === "dark"}
            >🌙</button>
          </div>
        </div>

        {/* hero */}
        <header className="cr-hero">
          <span className="cr-pill"><i /> 100% free, no signup needed</span>
          <h1>All Free Resources, Company-wise</h1>
          <p>
            Previous papers, notes and prep material for top hiring companies,
            organised in one place. Pick a company and start preparing.
          </p>

          <div className="cr-stats">
            <div><b>{total}</b><span>Companies</span></div>
            <div><b>{ready}</b><span>Available now</span></div>
            <div><b>{total - ready}</b><span>Coming soon</span></div>
          </div>
        </header>

        {/* search + filters */}
        <div className="cr-tools">
          <label className="cr-search">
            <span aria-hidden="true">🔍</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a company, e.g. TCS"
              aria-label="Search companies"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search">✕</button>
            )}
          </label>

          <div className="cr-chips">
            {[
              ["all", `All (${total})`],
              ["ready", `Available (${ready})`],
              ["soon", `Coming soon (${total - ready})`],
            ].map(([key, label]) => (
              <button
                key={key}
                className={filter === key ? "on" : ""}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="cr-count">
          Showing {shown.length} {shown.length === 1 ? "company" : "companies"}
        </p>

        {/* grid */}
        {shown.length === 0 ? (
          <div className="cr-empty">
            <b>No company found</b>
            <span>Try a different name, or clear the search.</span>
          </div>
        ) : (
          <div className="cr-grid">
            {shown.map((c) => {
              const hue = hueOf(c.name);
              return (
                <article className="cr-card" key={c.name}>
                  <div className="cr-card-top">
                    <span
                      className="cr-logo"
                      style={{ "--h": hue }}
                      aria-hidden="true"
                    >
                      {initialsOf(c.name)}
                    </span>
                    {c.rank < TOP_COUNT ? (
                      <span className="cr-tag hot">🔥 Popular</span>
                    ) : c.link ? (
                      <span className="cr-tag ok">Available</span>
                    ) : (
                      <span className="cr-tag">Soon</span>
                    )}
                  </div>

                  <h3>{c.name}</h3>

                  {c.link ? (
                    <a
                      className="cr-btn"
                      href={c.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Resources <span aria-hidden="true">→</span>
                    </a>
                  ) : (
                    <button className="cr-btn off" disabled>Coming soon</button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default CompanyResources;