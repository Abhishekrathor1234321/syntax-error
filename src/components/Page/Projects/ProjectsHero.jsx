import { useEffect, useRef } from 'react';

const QUICK = ['RAG', 'LangGraph', 'Docker', 'Kafka', 'Kubernetes', 'React'];

function Robot() {
  const svg = useRef(null);

  useEffect(() => {
    const el = svg.current;
    let timer;
    const look = e => {
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height * 0.28);
      const reach = Math.min(1, Math.hypot(dx, dy) / 200);
      const angle = Math.atan2(dy, dx);
      el.style.setProperty('--x', `${Math.cos(angle) * reach * 16}px`);
      el.style.setProperty('--y', `${Math.sin(angle) * reach * 12}px`);
      el.classList.add('following');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('following'), 2500);
    };
    window.addEventListener('pointermove', look);
    return () => { window.removeEventListener('pointermove', look); clearTimeout(timer); };
  }, []);

  return (
    <svg ref={svg} width="300" style={{ maxWidth: "100%", height: "auto" }} viewBox="0 0 320 390" role="img" aria-label="A robot holding a code tablet and looking at a resume">
      <defs>
        <linearGradient id="ph-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#b9c4e6" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="362" rx="140" ry="24" fill="#0b4fd8" />
      <ellipse cx="160" cy="354" rx="140" ry="22" fill="#168bff" />
      <g fill="url(#ph-body)">
        <rect x="112" y="275" width="36" height="65" rx="16" />
        <rect x="172" y="275" width="36" height="65" rx="16" />
        <rect x="100" y="325" width="54" height="28" rx="13" />
        <rect x="166" y="325" width="54" height="28" rx="13" />
        <path d="M103 182q57-24 114 0l-14 92q-43 24-86 0z" />
        <path d="M103 193q-55 8-48 62l28-3q-3-28 27-31z" />
        <rect x="48" y="220" width="36" height="42" rx="16" />
        <rect x="56" y="198" width="14" height="34" rx="7" />
        <path d="M217 193q45 14 38 55l-35 14-8-20 24-10q0-18-23-18z" />
      </g>
      <circle cx="190" cy="208" r="11" fill="#168bff" />
      <text x="140" y="222" textAnchor="middle" fontSize="17" fontWeight="800" fill="#7c3aed">SE</text>
      <g transform="rotate(8 215 260)">
        <rect x="175" y="228" width="84" height="66" rx="9" fill="#1f2340" />
        <text x="217" y="270" textAnchor="middle" fontSize="28" fontWeight="800" fill="#5ce1e6">&lt;/&gt;</text>
      </g>
      <circle cx="253" cy="272" r="13" fill="url(#ph-body)" />
      <g className="ph-head">
        <rect x="155" y="12" width="10" height="28" fill="#b9c4e6" />
        <circle className="ph-bulb" cx="160" cy="12" r="10" fill="#ff4d9d" />
        <rect x="58" y="78" width="30" height="62" rx="15" fill="#168bff" />
        <rect x="232" y="78" width="30" height="62" rx="15" fill="#168bff" />
        <rect x="70" y="36" width="180" height="142" rx="68" fill="url(#ph-body)" />
        <rect x="90" y="62" width="140" height="94" rx="44" fill="#0a0c1c" />
        <g className="ph-eyes" fill="none" stroke="#35d6ff" strokeWidth="10" strokeLinecap="round">
          <path d="M119 109q14-22 28 0" />
          <path d="M173 109q14-22 28 0" />
          <path d="M148 130q12 9 24 0" strokeWidth="5" />
        </g>
      </g>
    </svg>
  );
}

export default function ProjectsHero({ q, setQ, children }) {
  return (
    <section className="ph">
      <div className="ph-art">
        <Robot />
        <div className="ph-toast">🎉 Resume shortlisted!</div>
        <div className="ph-resume">
          <b>📄 RESUME</b><i /><i /><i /><span>✓</span>
        </div>
      </div>

      <div className="ph-copy">
        <h1>Build projects that get your resume noticed</h1>
        <p>Pick a project with real source code, add your own feature and walk into interviews with something to talk about.</p>
      </div>

      <div className="ph-panel">
        <h2>Find your next project</h2>
        <input type="search" value={q} onChange={e => setQ(e.target.value)}
          placeholder="🔍 Search field, project or tech" aria-label="Search projects" />
        <div className="ph-quick">
          {QUICK.map(t => <button type="button" key={t} onClick={() => setQ(t)}>{t}</button>)}
        </div>
        <div className="ph-results" aria-live="polite">{children}</div>
      </div>
    </section>
  );
}