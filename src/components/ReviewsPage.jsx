import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./ReviewsPage.css";

/* ═══════════════════════════════════════════════════════════════
   HOW TO USE
   Har slot ek line hai:  R("Naam", "Title (jo likhna ho)", "YouTube link")
   - Title me kuch bhi likh sakte ho, jaise "TCS · 7 LPA" ya "DSA Bootcamp".
   - Link khali ("") hai to wo slot site par chhupa rehta hai.
     Saare slots dekhne ho to HIDE_EMPTY = false kar do.
   - Naya slot chahiye to koi ek line copy-paste kar do.
   - Screenshots: image ko  public/reviews/  me daalo, phir
     "/reviews/ss1.png"  likho.
   ═══════════════════════════════════════════════════════════════ */

const HIDE_EMPTY = true;

const R = (name, title, link) => ({ name, title, link });
const S = (name, title, src) => ({ name, title, src });

// 1) PLACEMENT videos (sabse upar dikhenge)
const PLACEMENTS = [
  R("Pawan Raj", "100% salary hike, Capgemini to HCLTech", "https://www.youtube.com/embed/VL4z-7CrT-I"),
  R("Shyam", "Cracked a product-based company", "https://www.youtube.com/embed/bBLzXF8Yuqk"),
  R("Vamsi Priya", "Cracked a KPIT Technology Company", "https://www.youtube.com/embed/_Rec1DdEkmY"),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
  R("Student Name", "Title", ""),
];

// 2) COURSE REVIEW videos
const REVIEWS = [
  R("Student Review #1", "Live DSA Bootcamp", "https://www.youtube.com/embed/VlDPCPBmn94"),
  R("Student Review #2", "Live DSA Bootcamp", "https://www.youtube.com/embed/eeb3-dyM5ZE"),
  R("Student Review #3", "Live DSA Bootcamp", "https://www.youtube.com/embed/cG7rmhZHt_8"),
  R("Student Review #4", "Live DSA Bootcamp", "https://www.youtube.com/embed/ILI2gWizim0"),
  R("Student Review #5", "Live DSA Bootcamp", "https://www.youtube.com/embed/Qm-TanCV0ks"),
  R("Student Review #6", "Live DSA Bootcamp", "https://www.youtube.com/embed/DM6vEPVyfk8"),
  R("Student Review #7", "Live DSA Bootcamp", "https://www.youtube.com/embed/p7zsslYBDwc"),
  R("Student Review #8", "Live DSA Bootcamp", "https://www.youtube.com/embed/f2t4c2te5E8"),
  R("Student Review #9", "Live DSA Bootcamp", "https://www.youtube.com/embed/ivqAdB51kCQ"),
  R("Student Review #10", "Live DSA Bootcamp", "https://www.youtube.com/embed/CRopnYCxipY"),
  R("Student Review #11", "Live DSA Bootcamp", "https://www.youtube.com/embed/vJu2ExKGaYU"),
  R("Student Review #12", "Live DSA Bootcamp", "https://www.youtube.com/embed/lqR7eudaXZw"),
  R("Student Review #13", "Live DSA Bootcamp", "https://www.youtube.com/embed/GZCe79nxegg"),
  R("Student Review #14", "Live DSA Bootcamp", "https://www.youtube.com/embed/EO6b81o420w"),
  R("Student Review #15", "Live DSA Bootcamp", "https://www.youtube.com/embed/g45FXZ1-6R8"),
];

// 3) SCREENSHOTS
const SCREENSHOTS = [
  S("", "DSA Bootcamp", "/reviews/ss1.jpeg"),
  S("Yashika", "Cracked TCS", "/reviews/ss2.jpeg"),
  S("", "Got a Interview", "/reviews/ss3.jpeg"),
  S("", "Got a Job", "/reviews/ss4.jpeg"),
  S("Vamsi", "DSA Bootcamp", "/reviews/ss5.jpeg"),
  S("", "Cracked TCS", "/reviews/ss6.jpeg"),
  S("Student Name", "Title", ""),
  S("Student Name", "Title", ""),
  S("Student Name", "Title", ""),
  S("Student Name", "Title", ""),
  S("Student Name", "Title", ""),
  S("Student Name", "Title", ""),
];

/* ───────────────────────── helpers ───────────────────────── */
const ytId = (u = "") => {
  const m = u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(u.trim()) ? u.trim() : null;
};
const thumb = (link) => {
  const id = ytId(link);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
};
const initials = (n = "") =>
  n.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "SE";
const keep = (arr, key) => (HIDE_EMPTY ? arr.filter((x) => x[key]) : arr);

const livePlacements = keep(PLACEMENTS, "link");
const liveReviews = keep(REVIEWS, "link");
const liveShots = keep(SCREENSHOTS, "src");

/* ───────────────────── Live DSA promo card ───────────────────── */
function BootcampPromo() {
  return (
    <aside className="bp-card" aria-label="Live DSA Bootcamp">
      <div className="bp-glow" aria-hidden="true" />

      <span className="bp-badge">
        <span className="bp-dot" /> LIVE BOOTCAMP
      </span>

      <h3 className="bp-title">Join our Upcoming Live DSA Bootcamp</h3>
    

      {/* <ul className="bp-list">
        <li>🎥 Daily live class @ 9:00 PM IST</li>
        <li>💻 Java / Python / C++ support</li>
        <li>🏆 MAANG &amp; product-based prep</li>
      </ul> */}

      <div className="bp-price">
        <span className="bp-now">₹699</span>
        <span className="bp-old">₹2999</span>
        <span className="bp-off">80% OFF</span>
      </div>

      <Link to="/live-dsa" className="bp-btn">
        Check details <span aria-hidden="true">→</span>
      </Link>

      <p className="bp-note">⚡ Limited seats</p>
    </aside>
  );
}

/* ───────────────────── video theater (player + list) ───────────────────── */
function Theater({ items, tone }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  if (items.length === 0) {
    return <p className="rv-empty">No videos here yet. Check back soon.</p>;
  }

  const cur = items[Math.min(idx, items.length - 1)];
  const id = ytId(cur.link);
  const go = (i) => {
    setIdx(i);
    setPlaying(true);
  };

  return (
    <div className={`rv-theater rv-${tone}`}>
      <div className="rv-stage">
        <div className="rv-screen">
          {playing && id ? (
            <iframe
              key={id}
              src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
              title={`${cur.name} review`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <button
              className="rv-poster"
              onClick={() => id && setPlaying(true)}
              disabled={!id}
              aria-label={`Play ${cur.name}`}
              style={thumb(cur.link) ? { backgroundImage: `url(${thumb(cur.link)})` } : undefined}
            >
              {!id && <span className="rv-soon">Video coming soon</span>}
              {id && <span className="rv-play" aria-hidden="true">▶</span>}
            </button>
          )}
        </div>

        <div className="rv-now">
          <h3>{cur.name}</h3>
          <p>{cur.title}</p>
        </div>

        <div className="rv-steps">
          <button onClick={() => go((idx - 1 + items.length) % items.length)}>Previous</button>
          <span>{Math.min(idx, items.length - 1) + 1} of {items.length}</span>
          <button onClick={() => go((idx + 1) % items.length)}>Next</button>
        </div>
      </div>

      <div className="rv-list" role="list">
        {items.map((it, i) => (
          <button
            key={i}
            role="listitem"
            className={`rv-item ${i === idx ? "on" : ""}`}
            onClick={() => go(i)}
          >
            <span
              className="rv-thumb"
              style={thumb(it.link) ? { backgroundImage: `url(${thumb(it.link)})` } : undefined}
            >
              {!thumb(it.link) && initials(it.name)}
            </span>
            <span className="rv-meta">
              <b>{it.name}</b>
              <small>{it.title}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────── screenshot wall + lightbox ───────────────────── */
function Shots({ items }) {
  const [open, setOpen] = useState(-1);

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(-1);
      if (e.key === "ArrowRight") setOpen((o) => (o + 1) % items.length);
      if (e.key === "ArrowLeft") setOpen((o) => (o - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items.length]);

  if (items.length === 0) return <p className="rv-empty">Screenshots will appear here soon.</p>;

  return (
    <>
      <div className="rv-wall">
        {items.map((s, i) => (
          <button key={i} className="rv-shot" onClick={() => s.src && setOpen(i)}>
            {s.src ? <img src={s.src} alt={`Feedback from ${s.name}`} loading="lazy" /> : <span>Screenshot slot</span>}
            <em>{s.name}</em>
          </button>
        ))}
      </div>

      {open >= 0 && items[open] && (
        <div className="rv-lightbox" onClick={() => setOpen(-1)} role="dialog" aria-modal="true">
          <img src={items[open].src} alt={`Feedback from ${items[open].name}`} onClick={(e) => e.stopPropagation()} />
          <p>{items[open].name} · {items[open].title}</p>
          <div className="rv-lb-nav" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setOpen((open - 1 + items.length) % items.length)}>Previous</button>
            <button onClick={() => setOpen((open + 1) % items.length)}>Next</button>
          </div>
          <button className="rv-close" onClick={() => setOpen(-1)} aria-label="Close">✕</button>
        </div>
      )}
    </>
  );
}

/* ───────────────────────────── page ───────────────────────────── */
function ReviewsPage() {
  return (
    <div className="rv-page">
      <header className="rv-hero">
        <h1>Students who learned with us, and where they work now</h1>
        <p>Watch real placement stories first, then hear what our courses felt like from the students who took them.</p>
        <nav className="rv-jump">
          <a href="#placements">Placement stories</a>
          <a href="#course-reviews">Course reviews</a>
          <a href="#screenshots">Screenshots</a>
        </nav>
      </header>

      <section id="placements" className="rv-section">
        <div className="rv-head">
          <h2>Placed students</h2>
          <p>Offers our students got after learning with Syntax Error.</p>
        </div>
        <Theater items={livePlacements} tone="gold" />
      </section>

      <section id="course-reviews" className="rv-section">
        <div className="rv-head">
          <h2>Course reviews</h2>
          <p>Honest feedback from students of our courses.</p>
        </div>
        <div className="rv-split">
          <div className="rv-split-main">
            <Theater items={liveReviews} tone="blue" />
          </div>
          <div className="rv-split-side">
            <BootcampPromo />
          </div>
        </div>
      </section>

      <section id="screenshots" className="rv-section">
        <div className="rv-head">
          <h2>Feedback screenshots</h2>
          <p>Messages students sent us, shown as they came in. Tap to enlarge.</p>
        </div>
        <Shots items={liveShots} />
      </section>
    </div>
  );
}

export default ReviewsPage;