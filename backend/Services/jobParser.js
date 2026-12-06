// Splits ONE pasted message (WhatsApp / Telegram style) into many jobs and pulls out the details.
// Rule-based on purpose: free, instant, no API key. Only an apply link is needed; every other field is optional.
// The admin always sees a preview and can fix anything before publishing.

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"'\]]+/gi;
const EMOJI_RE = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;
const SOCIAL_RE = /(?:^|\.)(?:t\.me|telegram\.me|telegram\.org|wa\.me|whatsapp\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|twitter\.com|x\.com)$/i;
const SKIP_HOST_NAME = /^(bit|tinyurl|forms|docs|linkedin|naukri|indeed|unstop|internshala|t|wa|shorturl|rb|lnkd|goo|cutt|forms\.gle)$/i;
const ROLE_RE = /\b(engineer|developer|intern|internship|analyst|trainee|associate|executive|tester|designer|manager|consultant|specialist|support|administrator|programmer|scientist|architect|lead|officer|assistant|sde|qa|devops|apprentice|representative|coordinator|technician|researcher|ninja|digital|prime)\b/i;
const CITY_RE = /\b(bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|noida|gurgaon|gurugram|kolkata|ahmedabad|indore|bhopal|jaipur|chandigarh|kochi|coimbatore|nagpur|lucknow|pan[- ]?india)\b/gi;
const GENERIC = /^(today'?s?|latest|new|daily|urgent|top|big|mega|direct interview|job (alert|opening|update)s?|hiring alert|openings?|opportunit|join|follow|share|forward|telegram|whatsapp|channel|group|note\b|disclaimer|apply\b)/i;

const LABELS = [
  ["company", /^(company( name)?|organi[sz]ation|employer|hiring company|firm)$/i],
  ["title", /^((job|hiring) )?(role|title|position|designation|post|profile|opening|vacancy|for)$/i],
  ["location", /^((job|work) )?(location|locations|place|city|loc)$/i],
  ["batch", /^((eligible|passing|graduation|passout) )?(batch|batches|passout|pass ?out|year|years|year of passing)$/i],
  ["eligibility", /^(eligibility( criteria)?|eligible|qualification|qualifications|education|educational qualification|degree|who can apply|criteria)$/i],
  ["branch", /^(branch|branches|stream|streams|department)$/i],
  ["salary", /^(salary( range)?|ctc|package|stipend|pay|compensation|remuneration)$/i],
  ["experience", /^(experience|exp|work experience)$/i],
  ["skills", /^(skills?|skill ?set|tech stack|key skills|requirements?)$/i],
  ["lastdate", /^(last date( to apply)?|deadline|apply by|apply before|closing date|application deadline)$/i],
  ["link", /^(apply( link| here| now| online| url)?|link( to apply)?|register|registration( link)?|application link)$/i],
  ["type", /^(job type|employment type|type|opportunity)$/i],
  ["mode", /^(work mode|working mode|work type|mode|work from)$/i],
];

const tidy = (s) => s.replace(EMOJI_RE, "").replace(/[*_~`]/g, "").replace(/^[\s•·▪◦●○➤➢→✔✓☑>\-–—#]+/, "").replace(/\s+/g, " ").trim();
const cleanUrl = (u) => {
  u = u.replace(/^[*_~`(<\[]+/, "").replace(/[*_~`.,;:!?)>\]]+$/, "");
  return /^www\./i.test(u) ? "https://" + u : u;
};
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const appLinks = (s) => (s.match(URL_RE) || []).map(cleanUrl).filter((u) => /^https?:\/\//i.test(u) && hostOf(u) && !SOCIAL_RE.test(hostOf(u)));
const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const split = (s, re = /\s*(?:,|\/|\||;|&|\band\b)\s*/i) => (s || "").split(re).map((x) => x.trim()).filter(Boolean);

// ---------- 1. split the message into one block per job ----------
const SEP_RE = /^\s*(?:[-=_*~•·━─═]{3,}|(?:job|opening|vacancy|post)\s*(?:no\.?)?\s*#?\s*\d+\s*[:.)\-]?)\s*$/i;
const CONT_RE = /^(?:eligibility|eligible|batch|batches|passout|last date|deadline|apply by|note|notes|location|salary|ctc|package|stipend|experience|skills|qualification|education|branch)\b/i;

function splitBlocks(text) {
  const t = text.replace(/\r/g, "").trim();
  const all = t.split("\n");
  if (all.some((l) => SEP_RE.test(l))) {
    const out = []; let cur = [];
    for (const l of all) { if (SEP_RE.test(l)) { if (cur.length) out.push(cur.join("\n")); cur = []; } else cur.push(l); }
    if (cur.length) out.push(cur.join("\n"));
    return out.filter((b) => b.trim());
  }
  const lines = all.map((l) => l.trim()).filter(Boolean);
  const urlLines = lines.filter((l) => appLinks(l).length);
  const words = (l) => l.replace(URL_RE, "").replace(EMOJI_RE, "").split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  // one job per line
  if (urlLines.length >= 2 && urlLines.length >= lines.length * 0.6 && urlLines.every((l) => words(l) >= 3)) return urlLines;

  const paras = t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!urlLines.length) return paras.length >= 2 && paras.every((p) => p.split("\n").length >= 2) ? paras : [t];
  const blocks = []; let cur = []; let hasLink = false;
  const flush = () => { if (cur.length) blocks.push(cur.join("\n")); cur = []; hasLink = false; };
  for (const p of paras) {
    if (hasLink && !CONT_RE.test(tidy(p.split("\n")[0]))) flush();
    cur.push(p);
    if (appLinks(p).length) hasLink = true;
  }
  flush();
  // text after the last job without any apply link is usually a footer ("join our channel"): drop it
  if (blocks.length > 1 && !appLinks(blocks[blocks.length - 1]).length) blocks.pop();
  return blocks;
}

// ---------- 2. small extractors ----------
function years(str) {
  const out = new Set();
  const add = (y) => { y = +y; if (y >= 2015 && y <= 2035) out.add(y); };
  let s = str || "";
  s = s.replace(/(20\d\d)\s*(?:-|–|to)\s*(20\d\d|\d\d)\b/gi, (_, a, b) => { const A = +a; let B = +b; if (B < 100) B += 2000; if (B >= A && B - A <= 8) for (let y = A; y <= B; y++) add(y); return " "; });
  s = s.replace(/(20\d\d)((?:\s*[\/,&]\s*\d\d(?!\d))+)/g, (_, a, rest) => { add(a); (rest.match(/\d\d/g) || []).forEach((d) => add(2000 + +d)); return " "; });
  (s.match(/\b20\d\d\b/g) || []).forEach(add);
  return [...out].sort();
}

const DEGREE_RULES = [
  ["B.Tech", /\bB\.?\s?Tech\b/i], ["M.Tech", /\bM\.?\s?Tech\b/i], ["BCA", /\bBCA\b/i], ["MCA", /\bMCA\b/i],
  ["B.Sc", /\bB\.?\s?Sc\b/i], ["M.Sc", /\bM\.?\s?Sc\b/i], ["MBA", /\bMBA\b/i], ["BBA", /\bBBA\b/i], ["B.Com", /\bB\.?\s?Com\b/i], ["Diploma", /\bDiploma\b/i],
];
function degrees(all, elig) {
  const out = new Set();
  DEGREE_RULES.forEach(([n, re]) => re.test(all) && out.add(n));
  if (/\bB\.?E\b/.test(elig)) out.add("B.Tech"); // "BE" only counts inside the eligibility text
  if (/\bM\.?E\b/.test(elig)) out.add("M.Tech");
  return [...out];
}
const BRANCH_RULES = [
  ["CSE", /\bCSE\b|computer science/i], ["ECE", /\bECE\b|electronics/i], ["EEE", /\bEEE\b|electrical/i],
  ["Mechanical", /\bmechanical\b/i], ["Civil", /\bcivil\b/i], ["AI/ML", /\bAI\s?\/?\s?ML\b|artificial intelligence|machine learning/i], ["Data Science", /data science/i],
];
function branches(all, elig) {
  const out = new Set();
  BRANCH_RULES.forEach(([n, re]) => re.test(all) && out.add(n));
  if (/\bIT\b/.test(elig) || /information technology/i.test(all)) out.add("IT"); // "IT" only inside eligibility text
  return [...out];
}

function salary(str) {
  if (!str) return { text: "" };
  const text = str.replace(/\s+/g, " ").trim().slice(0, 60);
  const s = str.toLowerCase().replace(/,/g, "");
  if (/not disclosed|as per|competitive|negotiable|best in|unpaid|industry standard|not mentioned/.test(s)) return { text };
  let m = s.match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|l\b)/);
  if (m) return { min: +m[1] * 1e5, max: +m[2] * 1e5, period: "year", text };
  m = s.match(/(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?)/);
  if (m) return { min: +m[1] * 1e5, max: +m[1] * 1e5, period: "year", text };
  const nums = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(k)?\b/g)].map((x) => +x[1] * (x[2] ? 1000 : 1)).filter((n) => n >= 1000).slice(0, 2);
  if (!nums.length) return { text };
  const period = /year|annum|p\.?a\b|ctc/.test(s) ? "year" : /month|\bpm\b|p\.m|stipend/.test(s) ? "month" : Math.max(...nums) >= 100000 ? "year" : "month";
  return { min: Math.min(...nums), max: Math.max(...nums), period, text };
}

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parseDate(str, now = new Date()) {
  const s = (str || "").toLowerCase();
  let d, mo, y, m;
  if ((m = s.match(/(\d{1,2})(?:st|nd|rd|th)?[\s\-\/.]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-\/.,]*(\d{2,4})?/))) { d = +m[1]; mo = MONTHS[m[2]]; y = m[3] ? +m[3] : null; }
  else if ((m = s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?/))) { mo = MONTHS[m[1]]; d = +m[2]; y = m[3] ? +m[3] : null; }
  else if ((m = s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/))) { d = +m[1]; mo = +m[2] - 1; y = +m[3]; }
  else return null;
  if (y && y < 100) y += 2000;
  if (!y) { y = now.getFullYear(); if (new Date(y, mo, d) < now - 30 * 864e5) y++; }
  if (mo < 0 || mo > 11 || d < 1 || d > 31) return null;
  const dt = new Date(`${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}T23:59:00+05:30`); // end of that day, India time
  return isNaN(dt) ? null : dt.toISOString();
}

function splitHeading(h) {
  let m = h.match(/^(.{2,60}?)\s+(?:is\s+)?(?:now\s+)?hiring\s*(?:for)?\s*[:\-–]?\s*(.{2,80})$/i);
  if (m) return { company: m[1], title: m[2] };
  m = h.match(/^(.{3,80}?)\s+(?:at|@)\s+(.{2,60})$/i);
  if (m && ROLE_RE.test(m[1])) return { title: m[1], company: m[2] };
  m = h.match(/^(.{2,60}?)(?:\s[-–—|]\s|\s*\|\s*)(.{2,80})$/);
  if (m) {
    const [a, b] = [m[1], m[2]];
    if (ROLE_RE.test(a) && !ROLE_RE.test(b)) return { title: a, company: b };
    return { company: a, title: b };
  }
  return null;
}
const companyFromHeading = (h) => (h.match(/^(.+?)\s+(?:off[- ]?campus|hiring|recruitment|drive|walk[- ]?in|careers?|jobs?|internship|openings?)\b/i) || [])[1];
function companyFromLink(u) {
  const host = hostOf(u); if (!host) return "";
  const parts = host.split(".");
  const seg = (() => { try { return new URL(u).pathname.split("/").filter(Boolean)[0] || ""; } catch { return ""; } })();
  if (/(lever\.co|greenhouse\.io|ashbyhq\.com|smartrecruiters\.com)$/.test(host) && seg) return titleCase(seg.replace(/[-_]/g, " "));
  if (/myworkdayjobs\.com$/.test(host)) return titleCase(parts[0]);
  const name = parts.length >= 3 && /^(co|com|org|net|ac)$/.test(parts[parts.length - 2]) ? parts[parts.length - 3] : parts[parts.length - 2];
  return !name || SKIP_HOST_NAME.test(name) ? "" : titleCase(name.replace(/[-_]/g, " "));
}

// ---------- 3. one block -> one job ----------
function parseBlock(raw) {
  const rawLines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const fields = {}; const rest = [];
  let open = null, openCount = 0;
  for (const rl of rawLines) {
    const line = tidy(rl); if (!line) continue;
    const m = line.match(/^([A-Za-z][A-Za-z \/&.]{1,30}?)\s*:\s*(.*)$/);
    const key = m && (LABELS.find(([, re]) => re.test(m[1].trim())) || [])[0];
    if (key) { fields[key] = ((fields[key] || "") + " " + m[2]).trim(); open = m[2] ? null : key; openCount = 0; continue; }
    if (open && openCount < 4 && !appLinks(rl).length) { fields[open] = (fields[open] + " " + line).trim(); openCount++; continue; }
    open = null; rest.push(line);
  }
  const lines = rawLines.map(tidy).filter(Boolean);
  const link = (() => {
    const urls = appLinks(raw); if (!urls.length) return "";
    const pref = rawLines.find((l) => appLinks(l).length && /apply|regist|link|click|here/i.test(l.replace(URL_RE, "")));
    return pref ? appLinks(pref)[0] : urls[0];
  })();

  // "TCS - Ninja Developer - 2025/2026 batch - https://..." (a whole job on one line)
  if (rawLines.length === 1 && !Object.keys(fields).length) {
    const parts = tidy(rawLines[0].replace(URL_RE, " ")).split(/\s+[-–—|•·]\s+|\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const unk = [];
      for (const p of parts) {
        if (/batch|pass.?out|\b20\d\d\b/i.test(p)) fields.batch = fields.batch || p;
        else if (/₹|\brs\.?\s?\d|lpa|stipend|ctc|\d\s?k\b/i.test(p)) fields.salary = fields.salary || p;
        else if (ROLE_RE.test(p) && !fields.title) fields.title = p;
        else if ((p.match(CITY_RE) || []).length) fields.location = fields.location || p;
        else unk.push(p);
      }
      if (unk[0] && !fields.company) fields.company = unk.shift();
      if (unk[0] && !fields.title) fields.title = unk.shift();
    }
  }

  let company = fields.company, title = fields.title;
  const heads = rest.filter((l) => l.length >= 3 && l.length <= 120 && !/https?:\/\/|www\./i.test(l));
  let guessedHeading = "";
  if (!company || !title) {
    for (const h of heads) { const s = splitHeading(h); if (s) { company = company || s.company; title = title || s.title; break; } }
  }
  if (!company || !title) {
    guessedHeading = heads.find((h) => !GENERIC.test(h) && h.length <= 80 && !/[.!?]$/.test(h) && !/^[\d(]/.test(h)) || "";
    if (guessedHeading) { company = company || companyFromHeading(guessedHeading); title = title || guessedHeading; }
  }
  const warnings = [];
  if (!company) { company = companyFromLink(link); if (company) warnings.push("Company guessed from the link"); }
  if (!company) company = "Not mentioned";
  if (!fields.title && !title) warnings.push("Role not mentioned");
  title = tidy(title || `Openings at ${company}`).slice(0, 120);
  company = tidy(company).slice(0, 80);
  if (!link) warnings.push("No apply link found");

  const text = lines.join("\n");
  const eligText = [fields.eligibility, fields.batch, fields.branch].filter(Boolean).join(" ");
  const batchLines = lines.filter((l) => /\b(batch|batches|pass(?:ed)?[- ]?out|graduat\w*|passing)\b/i.test(l) && !/last date|deadline|salary|stipend/i.test(l));
  const batches = years([fields.batch, fields.eligibility, ...batchLines].filter(Boolean).join(" \n "));

  const locs = split(fields.location).filter((x) => !/^(remote|wfh|work from home)$/i.test(x)).map((x) => x.slice(0, 40));
  if (!locs.length) { const found = [...new Set((text.match(CITY_RE) || []).map((c) => (/pan/i.test(c) ? "Pan India" : titleCase(c))))]; locs.push(...found); }

  const typeHint = `${fields.type || ""} ${title}`;
  const type = /intern/i.test(typeHint) ? "Internship" : /part[- ]?time/i.test(text) ? "Part-time"
    : /\bintern(ship)?\b/i.test(text) && !/full[- ]?time/i.test(text) ? "Internship" : "Full-time";
  const modeText = `${fields.mode || ""} ${fields.location || ""} ${text}`;
  const workMode = /hybrid/i.test(modeText) ? "Hybrid" : /work from home|\bwfh\b|\bremote\b/i.test(modeText) ? "Remote" : "On-site";

  const salLine = fields.salary || (lines.find((l) => /(₹|\brs\.?\s?\d|\binr\b|lpa|\bctc\b|stipend|package)/i.test(l) && /\d/.test(l)) || "");
  const cg = text.match(/(\d(?:\.\d{1,2})?)\s*\+?\s*(?:cgpa|gpa)/i);
  const notes = [fields.eligibility && `Eligibility: ${fields.eligibility}`, fields.experience && `Experience: ${fields.experience}`].filter(Boolean).join(" · ").slice(0, 300);

  return {
    title, company, applyLink: link, type, workMode, locations: locs.slice(0, 6),
    skills: split(fields.skills, /\s*(?:,|;|\||•)\s*/).map((s) => s.slice(0, 30)).slice(0, 12),
    salary: salary(salLine.replace(/^(salary|ctc|package|stipend|pay)\s*[:\-]?\s*/i, "")),
    eligibility: { batches, degrees: degrees(text, eligText), branches: branches(text, eligText), minCgpa: cg && +cg[1] <= 10 ? +cg[1] : undefined, notes },
    expiryDate: parseDate(fields.lastdate), 
    description: rawLines.filter((l) => !appLinks(l).length).map((l) => l.replace(/[*~`]/g, "")).join("\n").slice(0, 3000),
    warnings,
  };
}

function parseJobs(text) {
  const blocks = splitBlocks(String(text || ""));
  const jobs = blocks.map(parseBlock).filter((j) => j.applyLink || j.description.length > 25);
  return { jobs, blocks: blocks.length };
}

module.exports = { parseJobs, splitBlocks, parseBlock };