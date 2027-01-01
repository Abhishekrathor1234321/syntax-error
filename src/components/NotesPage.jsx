import React, { useEffect, useRef, useState } from "react";
import "./NotesPage.css";

const file = (id) => `https://drive.google.com/file/d/${id}/view?usp=drivesdk`;
const folder = (id) => `https://drive.google.com/drive/folders/${id}`;

const MERN = file("1mmSORFw18bRV3nmKhi4FHYOjnwlmVMc4");

const FOLDERS = [
  { name: "All", icon: "📚", color: "#22c55e" },
  { name: "Programming", icon: "💻", color: "#38bdf8" },
  { name: "Web Development", icon: "🌐", color: "#fb923c" },
  { name: "MERN Stack", icon: "⚛️", color: "#2dd4bf" },
  { name: "DSA", icon: "🧩", color: "#a78bfa" },
  { name: "CS Fundamentals", icon: "🖥️", color: "#facc15" },
  { name: "Database", icon: "🗄️", color: "#f472b6" },
  { name: "AI & ML", icon: "🤖", color: "#c084fc" },
  { name: "Tools & DevOps", icon: "🛠️", color: "#94a3b8" },
  { name: "System Design", icon: "🏗️", color: "#818cf8" },
  { name: "Aptitude", icon: "🧮", color: "#f87171" },
  { name: "Soft Skills", icon: "🗣️", color: "#a3e635" },
];

// [title, folder, description, link]
const NOTES = [
  ["C Language", "Programming", "From basics to pointers and memory.", file("1xsFbvt_UwfHKQY5lPP2TBxqPpwIlqQNz")],
  ["Java with OOPs", "Programming", "Core Java and object-oriented concepts.", folder("1NEhW8kPO6ARs9CRAjq3wQ0zaJmV4onVe")],
  ["Python with OOPs", "Programming", "Python fundamentals and OOP.", file("1f3sI4q5d8JOJB_QQqQR6gnHDFnc4LPf1")],

  ["Web Development", "Web Development", "A complete guide to building for the web.", file("1MzjuWmKfacJ49rXFZ_A7F-IIGpYfqBiB")],
  ["HTML", "Web Development", "Tags, forms and page structure.", file("1LaYARZ96Tsp-Ho0WklYHM7E86QoUBcMa")],
  ["CSS", "Web Development", "Flexbox, Grid and responsive design.", file("1BYeSs48OV7oUFZwOOHuuQVpwikjU5cv0")],
  ["JavaScript", "Web Development", "ES6+, DOM, promises and async/await.", file("1E1SwRllNpjP6BCD6qicA0h5IV9E50YWL")],
  ["Tailwind CSS", "Web Development", "Fast styling with utility classes.", file("1OJZF_W-yreyL1dczP-syV8CycMXTzvZq")],
  ["Bootstrap", "Web Development", "Grid system and ready-made components.", file("12zAuKMAp_XTL9hA6ABUfbmC8cdZVrrf9")],
  ["REST API", "Web Development", "Methods, status codes and API design.", file("15w0Lx-plpVYUx1NUBOx73HukPiEocRTM")],

  ["MERN Stack Complete", "MERN Stack", "All four technologies together.", MERN],
  ["MongoDB", "MERN Stack", "Documents, collections and queries.", MERN],
  ["Express.js", "MERN Stack", "Routing, middleware and APIs.", MERN],
  ["React.js", "MERN Stack", "Components, hooks and state.", MERN],
  ["Node.js", "MERN Stack", "Server-side JavaScript.", MERN],

  ["DSA with C++", "DSA", "Data structures and algorithms in C++.", folder("1o3BCwmXYGnAeY6KjbkjL5PykM_xRZ75H")],
  ["DSA with Python", "DSA", "Data structures and algorithms in Python.", file("1XND4BeeFQSwTMIbza5lEa5bHM9SL4-aZ")],

  ["OOPs", "CS Fundamentals", "Inheritance, polymorphism and abstraction.", file("1fsg8GVz_RGJrSHEeZOhbHdjD3iJyWVwN")],
  ["Operating System", "CS Fundamentals", "Processes, memory and scheduling.", file("1Ulmp8kSQ4OrgCiLMH71JMScNCbHHNeL4")],
  ["Computer Networks", "CS Fundamentals", "OSI model, TCP/IP and protocols.", file("1nPti4Cme7JINDRScUBtZBPAi8W8A8aBA")],
  ["System Design", "System Design", "Learn to design scalable systems.", folder("1ff_VfOuiLY2nIgflZ6CE-R9Ybhj9z3w1")],

  ["DBMS", "Database", "Normalization, transactions and keys.", file("1kYKffc5s8CmbprszvFTDYjVCgPWTv-4_")],
  ["SQL Notes", "Database", "Queries, joins and indexing.", file("1AtV5rqtLZQy36IsU8JeGU8x1rsuiUHm_")],
  ["SQL Notes Part 2", "Database", "More SQL practice and revision.", file("1lK5qqd6xER6hMZzbIG1_QmeUQZpV6Bvc")],

  ["AI & ML", "AI & ML", "Artificial Intelligence and Machine Learning.", folder("15sQIs19BTHqyuOSRcqWjWtzjk99GgurY")],
  ["Generative AI", "AI & ML", "LLMs, prompts and GenAI basics.", file("1tXkJrsyIysS3-LUNjE2nYi51WblEhTGD")],

  ["Git & GitHub", "Tools & DevOps", "Commits, branches and workflows.", file("1vitqmf-MgpRveYnNVc7SNCMZwT9El8X2")],
  ["Linux", "Tools & DevOps", "Essential commands and the file system.", file("1N86YRaKElFVj2VoWMyEDwH1nKDSgZQ2I")],
  ["Docker", "Tools & DevOps", "Images, containers and deployment.", file("1x3wkW3JEvbhsEzAbybS7YZGRJY9H-izl")],

  ["Aptitude", "Aptitude", "Quant, reasoning and shortcuts.", folder("17OVt1piz1rMufkr2r34X4C9g0tRsOiFM")],
  ["Soft Skills", "Soft Skills", "Communication and interview confidence.", folder("1ywBhbwMk-rHpUUz-UIN_a0S1J0yZnlL_")],
].map(([title, category, desc, link]) => ({ title, category, desc, link }));

// Tracking for the dashboard
const trackNote = async ({ title, category }) => {
  const token = localStorage.getItem("token");
  if (!token) return;
  try {
    await fetch("https://syntax-error-1xds.vercel.app/user/track-download", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title, category }),
    });
  } catch (err) {
    console.error("Track error:", err);
  }
};

const PHRASES = [
  "technical interview",
  "campus placement",
  "dream internship",
  "coding round",
  "HR interview",
  "big company offer",
];

// Types a phrase, crosses it out, erases it, then moves to the next one
function RotatingText() {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [phase, setPhase] = useState("typing");
  const word = PHRASES[index];

  useEffect(() => {
    let delay = 70;
    let next = () => setLength(length + 1);

    if (phase === "typing" && length === word.length) {
      delay = 1300;
      next = () => setPhase("crossed");
    } else if (phase === "crossed") {
      delay = 600;
      next = () => setPhase("erasing");
    } else if (phase === "erasing") {
      delay = 35;
      next = () => {
        if (length > 0) return setLength(length - 1);
        setIndex((index + 1) % PHRASES.length);
        setPhase("typing");
      };
    }

    const timer = setTimeout(next, delay);
    return () => clearTimeout(timer);
  }, [index, length, phase, word]);

  return (
    <span className={`nx-word ${phase === "crossed" ? "is-crossed" : ""}`} aria-hidden="true">
      {word.slice(0, length)}
    </span>
  );
}

function NotesPage() {
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("All");
  const query = search.trim().toLowerCase();
  const headingRef = useRef(null);

  // Open the folder, then scroll to its notes
  const openFolder = (name) => {
    setActive(name);
    setSearch("");
    setTimeout(() => {
      headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  // Search looks across all folders
  const visible = NOTES.filter((n) =>
    query
      ? `${n.title} ${n.category} ${n.desc}`.toLowerCase().includes(query)
      : active === "All" || n.category === active
  );

  return (
    <section id="notes" className="nx-page">
      <h1 className="nx-title">Interview Notes &amp; Placement Material</h1>
      <p className="nx-rotator" aria-label="These notes help you prepare for interviews, placements and internships">
        <span aria-hidden="true">These notes help you ace your next</span>
        <RotatingText />
      </p>
      <p className="nx-sub">Handwritten notes, all in one place and <strong>100% free</strong>.</p>

      <input
        type="search"
        className="nx-search"
        placeholder="Search notes, e.g. React, SQL, DSA"
        aria-label="Search notes"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="nx-folders">
        {FOLDERS.map((f) => (
          <button
            key={f.name}
            className={`nx-folder ${!query && active === f.name ? "is-active" : ""}`}
            style={{ "--c": f.color }}
            onClick={() => openFolder(f.name)}
          >
            <span className="nx-folder-icon">{f.icon}</span>
            <span className="nx-folder-name">{f.name}</span>
            <span className="nx-count">
              {f.name === "All" ? NOTES.length : NOTES.filter((n) => n.category === f.name).length}{" "}
              {f.name !== "All" && NOTES.filter((n) => n.category === f.name).length === 1 ? "note" : "notes"}
            </span>
          </button>
        ))}
      </div>

      <h2 ref={headingRef} className="nx-heading">{query ? "Search results" : active === "All" ? "All notes" : active}</h2>

      {visible.length === 0 && <p className="nx-sub">No notes found. Try a different name.</p>}

      <div className="nx-grid">
        {visible.map((n) => {
          const f = FOLDERS.find((x) => x.name === n.category);
          return (
            <article className="nx-card" key={n.title} style={{ "--c": f.color }}>
              <span className="nx-card-cat">{f.icon} {n.category}</span>
              <h3>{n.title}</h3>
              <p>{n.desc}</p>
              <a className="nx-view" href={n.link} target="_blank" rel="noopener noreferrer" onClick={() => trackNote(n)}>
                View Notes
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default NotesPage;