import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { API_BASE } from '../../../config';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;800&display=swap');
.se-projects{--bg:#15102e;--panel:#211a45;--line:#3b3170;--text:#f4f1ff;--mute:#b5addb;--red:#ff4d6d;background:var(--bg);color:var(--text);font-family:'Bricolage Grotesque',system-ui,sans-serif;line-height:1.55;overflow-x:hidden;min-height:100vh}
.se-projects *{box-sizing:border-box;margin:0;padding:0}
.se-projects a{color:inherit;text-decoration:none}
.se-projects .hero{text-align:center;padding:80px 6% 40px;background:radial-gradient(ellipse at top,#3a2275,transparent 70%)}
.se-projects h1{font-size:clamp(2.2rem,7vw,5rem);line-height:1.03;font-weight:800;max-width:900px;margin:auto}
.se-projects .hero p{color:var(--mute);max-width:620px;margin:20px auto 28px;font-size:1.1rem}
.se-projects #q{width:min(560px,100%);padding:17px 26px;border-radius:40px;border:2px solid var(--line);background:var(--panel);color:var(--text);font:inherit}
.se-projects #q:focus{outline:none;border-color:var(--red)}
.se-projects .belt{overflow:hidden;padding:12px 0}
.se-projects .track{display:flex;width:max-content;animation:run 38s linear infinite}
.se-projects .belt+.belt .track{animation-direction:reverse}
.se-projects .belt:hover .track,.se-projects .belt:focus-within .track{animation-play-state:paused}
@keyframes run{to{transform:translateX(-50%)}}
.se-projects .orb{width:128px;height:128px;margin-right:24px;flex:none;border-radius:50%;border:2px solid var(--c);background:var(--panel);color:var(--text);font:600 .95rem 'Bricolage Grotesque',sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:10px;transition:transform .2s,background .2s}
.se-projects .orb span{font-size:1.8rem}
.se-projects .orb:hover,.se-projects .orb:focus-visible,.se-projects .orb.on{transform:scale(1.08);background:var(--c);color:#15102e}
.se-projects #list{padding:48px 6% 80px;max-width:1200px;margin:auto}
.se-projects #title{font-size:2rem;margin-bottom:24px}
.se-projects .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:20px}
.se-projects .card{background:var(--panel);border:1px solid var(--line);border-top:5px solid var(--c);border-radius:18px;padding:24px;display:flex;flex-direction:column;gap:12px}
.se-projects .card h3{font-size:1.3rem;line-height:1.25}
.se-projects .card small,.se-projects .card p{color:var(--mute)}
.se-projects .tags{display:flex;flex-wrap:wrap;gap:6px}.se-projects .tags i{font-style:normal;font-size:.8rem;border:1px solid var(--line);border-radius:20px;padding:3px 10px}
.se-projects .btn{margin-top:auto;align-self:flex-start;background:var(--c);color:#15102e;font-weight:800;padding:10px 20px;border-radius:30px}
@media(prefers-reduced-motion:reduce){.se-projects .track{animation:none;flex-wrap:wrap;width:auto;justify-content:center;gap:12px}.se-projects .copy,.se-projects .belt+.belt{display:none}}
.se-projects [hidden]{display:none!important}
.se-projects .sec{text-align:center;font-size:1.5rem;margin:36px 6% 12px}
.se-projects .chips{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:1000px;margin:14px auto;padding:0 6%}
.se-projects .chips a{border:1px solid var(--line);background:var(--panel);border-radius:30px;padding:8px 16px}
.se-projects .chips a:hover,.se-projects .chips a:focus-visible{border-color:var(--red)}
.se-projects .back{display:inline-block;margin-bottom:20px;color:var(--mute)}
.se-projects #home{padding-bottom:60px}
.se-projects summary{cursor:pointer;font-weight:600;color:var(--c)}.se-projects details p{margin-top:8px}
.se-projects .ph{display:grid;grid-template-columns:minmax(220px,300px) 1fr minmax(300px,420px);align-items:center;gap:40px;max-width:1400px;margin:0 auto;padding:48px 32px}
.se-projects .ph-art{position:relative}
.se-projects .ph-art svg{width:100%;display:block}
.se-projects .ph-toast{position:absolute;z-index:1;top:-28px;left:50%;translate:-50% 0;white-space:nowrap;padding:12px 22px;border-radius:40px;font-weight:800;font-size:1.1rem;color:#fff;text-shadow:0 1px 4px #000a;border:2px solid #fff;background:linear-gradient(90deg,#ff2d75,#ff8a00,#e0b000,#00b86b,#008cff,#8b2cff,#ff2d75);background-size:300% 100%;animation:ph-flow 4s linear infinite,ph-glow 2s ease-in-out infinite}
.se-projects .ph-copy h1{font-size:clamp(2rem,3.4vw,3.4rem);line-height:1.1;margin-bottom:18px;text-align:left}
.se-projects .ph-copy p{color:var(--mute);font-size:1.1rem;max-width:52ch}
.se-projects .ph-panel{background:#241c52;border:1px solid #4b3d99;border-radius:24px;padding:28px;box-shadow:0 30px 60px #0007}
.se-projects .ph-panel h2{font-size:1.4rem;margin-bottom:16px}
.se-projects .ph-panel input{width:100%;padding:18px 20px;border-radius:14px;border:2px solid #7c5cff;background:#fff;color:#15102e;font:inherit;outline:none}
.se-projects .ph-panel input:focus{box-shadow:0 0 0 5px #7c5cff66}
.se-projects .ph-quick{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.se-projects .ph-quick button{background:transparent;color:var(--text);border:1px solid #5a4ab0;border-radius:20px;padding:6px 14px;cursor:pointer;font:inherit;font-size:.9rem}
.se-projects .ph-quick button:hover,.se-projects .ph-quick button:focus-visible{background:#7c5cff}
.se-projects .ph-results{max-height:220px;overflow-y:auto}
.se-projects .ph-results .chips{justify-content:flex-start;padding:0;margin:16px 0 0}
@keyframes ph-float{50%{transform:translateY(-8px)}}
@media(max-width:1100px){.se-projects .ph{grid-template-columns:minmax(0,1fr);text-align:center;justify-items:center}.se-projects .ph-art{width:min(260px,80%)}.se-projects .ph-copy h1{text-align:center}.se-projects .ph-panel{width:min(520px,100%);text-align:left}}
@media(prefers-reduced-motion:reduce){.se-projects .ph-toast,.se-projects .ph-eyes,.se-projects .ph-bulb,.se-projects .ph-resume{animation:none}}
.se-projects .ph-head,.se-projects .ph-eyes{transition:transform .15s ease-out}
.se-projects .ph-eyes{animation:ph-look 6s ease-in-out infinite}
.se-projects .following .ph-eyes{animation:none;transform:translate(var(--x),var(--y))}
.se-projects .following .ph-head{transform:translate(calc(var(--x)*.3),calc(var(--y)*.3))}
.se-projects .ph-bulb{animation:ph-blink 1.4s infinite}
.se-projects .ph-resume{position:relative;width:78%;margin:-6px auto 0;background:#fff;color:#15102e;border-radius:14px;padding:14px 18px;text-align:left;box-shadow:0 14px 34px #168bff66;animation:ph-float 3s ease-in-out infinite}
.se-projects .ph-resume b{display:block;letter-spacing:2px}
.se-projects .ph-resume i{display:block;height:7px;border-radius:4px;margin-top:8px;background:linear-gradient(90deg,#8b2cff,#008cff);width:80%}
.se-projects .ph-resume i:nth-of-type(2){width:62%}
.se-projects .ph-resume i:nth-of-type(3){width:72%}
.se-projects .ph-resume span{position:absolute;right:-12px;bottom:-12px;width:40px;height:40px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;font-weight:800;font-size:1.3rem}
@keyframes ph-look{0%,15%{transform:translate(0,0)}25%,40%{transform:translate(0,13px)}50%{transform:translate(-14px,0)}62%{transform:translate(14px,0)}75%{transform:translate(0,-11px)}85%,100%{transform:translate(0,13px)}}
.se-projects .ph{padding-top:130px}
.se-projects #list{padding-top:120px}
.se-projects #results{max-width:1200px;margin:0 auto;padding:0 6% 30px;scroll-margin-top:110px}
.se-projects #results h2{margin-bottom:20px}
@keyframes ph-flow{to{background-position:-300% 0}}
@keyframes ph-glow{0%,100%{box-shadow:0 0 16px #ff2d75}50%{box-shadow:0 0 34px #008cff}}
@keyframes ph-blink{50%{opacity:.3}}
`;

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

function ProjectsHero({ q, setQ, children }) {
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
          onKeyDown={e => e.key === 'Enter' && document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })}
          placeholder="🔍 Search field, project or tech" aria-label="Search projects" />
        <div className="ph-quick">
          {QUICK.map(t => <button type="button" key={t} onClick={() => setQ(t)}>{t}</button>)}
        </div>
        <div className="ph-results" aria-live="polite">{children}</div>
      </div>
    </section>
  );
}

const techUrl = t => `/projects/tech/${encodeURIComponent(t)}`;

function Card({ p }) {
  return (
    <article className="card" style={{ '--c': p.color }}>
      <h3>{p.name}</h3>
      <small>{p.repo}</small>
      <details><summary>More details</summary><p>{p.about}</p></details>
      <div className="tags">{p.tech.map(t => <i key={t}>{t}</i>)}</div>
      <p><b>Make it yours:</b> {p.idea}</p>
      <a className="btn" href={`https://github.com/${p.repo}`} target="_blank" rel="noopener noreferrer">View source on GitHub</a>
    </article>
  );
}

export default function Projects() {
  const [all, setAll] = useState([]);
  const [status, setStatus] = useState('Loading projects…');
  const [q, setQ] = useState('');
  const { '*': path = '' } = useParams();
  const navigate = useNavigate();
  const [type, value] = path.split('/');

  useEffect(() => {
fetch(`${API_BASE.replace(/\/(api)?\/?$/, '')}/api/projects`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { setAll(d); setStatus(d.length ? '' : 'No projects yet. Run the seed script.'); })
      .catch(() => setStatus('Could not load projects. Check that the server is running.'));
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [path]);

  const fields = [...new Map(all.map(p => [p.fieldId, p])).values()];
  const tech = [...new Set(all.flatMap(p => p.tech))];

  if (status) return <div className="se-projects"><style>{CSS}</style><p className="sec" style={{ paddingTop: 130 }}>{status}</p></div>;

  if (type) {
    const items = all.filter(p =>
      type === 'field' ? p.fieldId === Number(value)
      : type === 'tech' ? p.tech.includes(value)
      : p.order === Number(value));
    const title = !items.length ? 'No projects found'
      : type === 'tech' ? `Projects using ${value}`
      : type === 'field' ? `${items[0].field} projects` : items[0].field;
    return (
      <div className="se-projects"><style>{CSS}</style>
        <main id="list">
          <Link className="back" to="/projects">← All fields</Link>
          <h2 id="title">{title}</h2>
          <div className="grid">{items.map(p => <Card key={p.repo} p={p} />)}</div>
        </main>
      </div>
    );
  }

  const s = q.trim().toLowerCase();
  const has = v => v.toLowerCase().includes(s);
  const found = s ? all.filter(p => has(`${p.name} ${p.repo} ${p.field} ${p.tech.join(' ')}`)) : [];
  const hits = s ? [
    ...fields.filter(f => has(f.field)).map(f => [`/projects/field/${f.fieldId}`, f.field]),
    ...tech.filter(has).map(t => [techUrl(t), t]),
    ...found.map(p => [`/projects/p/${p.order}`, p.name]),
  ] : [];

  const orb = (f, key, copy) => (
    <button key={key} className={copy ? 'orb copy' : 'orb'} style={{ '--c': f.color }}
      tabIndex={copy ? -1 : 0} onClick={() => navigate(`/projects/field/${f.fieldId}`)}>
      <span aria-hidden="true">{f.icon}</span>{f.field}
    </button>
  );

  return (
    <div className="se-projects"><style>{CSS}</style>
      <div id="home">
        <ProjectsHero q={q} setQ={setQ}>
          {s && <div className="chips">
            {hits.length ? hits.map(([to, label]) => <Link key={to} to={to}>{label}</Link>) : 'No match found. Try RAG, Docker or Kafka.'}
          </div>}
        </ProjectsHero>

        {s && <section id="results">
          <h2>{found.length ? `${found.length} projects for “${q.trim()}”` : 'No projects found. Try RAG, Docker or Kafka.'}</h2>
          <div className="grid">{found.map(p => <Card key={p.repo} p={p} />)}</div>
        </section>}

        <h2 className="sec">Choose your field</h2>
        {[0, 4].map(start => (
          <div className="belt" key={start}>
            <div className="track">
              {[0, 1, 2, 3].flatMap(n => fields.slice(start, start + 4).map(f => orb(f, `${n}-${f.fieldId}`, n > 0)))}
            </div>
          </div>
        ))}

        <h2 className="sec">Explore by tech stack</h2>
        <div className="chips">{tech.map(t => <Link key={t} to={techUrl(t)}>{t}</Link>)}</div>

        <h2 className="sec">Popular projects</h2>
        <div className="chips">{all.map(p => <Link key={p.repo} to={`/projects/p/${p.order}`}>{p.name}</Link>)}</div>
      </div>
    </div>
  );
}