import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MockTests.css";

const MINUTES = 10; // time per section

// [part, question, options, correct index, solution]
const SECTIONS = [
  { name: "Foundation section", about: "Numerical, verbal and reasoning ability", qs: [
    ["Numerical", "A price rises by 25%. By what percent must it fall to return to the original?", ["25%", "20%", "15%", "30%"], 1, "100 → 125, and 25/125 = 20%"],
    ["Numerical", "Simple interest on ₹5000 at 8% a year for 3 years?", ["₹1000", "₹1500", "₹1200", "₹800"], 2, "5000 × 8 × 3 / 100 = 1200"],
    ["Numerical", "Two numbers are in the ratio 3:5 and add to 64. The larger one?", ["40", "24", "48", "36"], 0, "64 × 5/8 = 40"],
    ["Numerical", "Going at 40 km/h and returning at 60 km/h, the average speed is", ["50 km/h", "45 km/h", "52 km/h", "48 km/h"], 3, "2 × 40 × 60 / 100 = 48"],
    ["Verbal", "Antonym of “Scarce”", ["Rare", "Abundant", "Limited", "Short"], 1, "Scarce means in short supply"],
    ["Verbal", "Neither of the answers ___ correct.", ["is", "are", "were", "be"], 0, "“Neither of” takes a singular verb in formal English"],
    ["Verbal", "Correct spelling", ["Occured", "Ocurred", "Occurred", "Occurrd"], 2, "Occurred has double c and double r"],
    ["Reasoning", "3, 7, 15, 31, 63, ?", ["95", "127", "125", "111"], 1, "Each term is double the previous one plus 1"],
    ["Reasoning", "Pointing to a man, Riya says “He is my mother’s only son.” He is her", ["Uncle", "Cousin", "Father", "Brother"], 3, "Her mother’s only son is her brother"],
    ["Reasoning", "You walk 3 km north, then 4 km east. Distance from the start?", ["5 km", "7 km", "1 km", "6 km"], 0, "√(9 + 16) = 5"],
  ] },
  { name: "Advanced section", about: "Advanced quantitative, reasoning and coding", qs: [
    ["Advanced quant", "A bag has 5 red and 3 blue balls. Two are drawn without replacement. P(both red)?", ["25/64", "5/14", "5/8", "4/7"], 1, "5/8 × 4/7 = 5/14"],
    ["Advanced quant", "How many arrangements of the letters of LEVEL?", ["120", "60", "30", "20"], 2, "5! / (2! × 2!) = 30"],
    ["Advanced quant", "Two pipes fill a tank in 12 h and 15 h, a third empties it in 20 h. All open, time to fill?", ["10 h", "8 h", "12 h", "15 h"], 0, "1/12 + 1/15 − 1/20 = 1/10"],
    ["Advanced reasoning", "In a row, C is left of A, A is left of B, D is right of B, E is left of C. Who is in the middle?", ["B", "C", "D", "A"], 3, "The order is E, C, A, B, D"],
    ["Advanced reasoning", "All pens are tools. Some tools are red. Which must be true?", ["Some pens are red", "All pens are tools", "All tools are pens", "No pen is red"], 1, "Only the given statement is certain"],
  ], coding: {
    q: "Print the second largest distinct number in a list. Print -1 if there is none.",
    solution: "nums = sorted(set(map(int, input().split())))\nprint(nums[-2] if len(nums) > 1 else -1)",
  } },
];

export default function MockDemo() {
  const navigate = useNavigate();
  const [active, setActive] = useState(null); // running section
  const [done, setDone] = useState([false, false]);
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(0);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState({});
  const [review, setReview] = useState({});
  const [code, setCode] = useState("");

  const submit = () => {
    setDone((d) => d.map((v, k) => v || k === active));
    setActive(null);
  };

  useEffect(() => {
    if (active === null) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) submit(); // auto-submit
    }, 500);
    return () => clearInterval(t);
  }, [active, end]);

  const start = (s) => {
    setEnd(Date.now() + MINUTES * 60000);
    setLeft(MINUTES * 60);
    setI(0);
    setActive(s);
  };
  const retry = () => { setDone([false, false]); setAns({}); setReview({}); setCode(""); };
  const back = <button className="mock-btn" onClick={() => navigate("/tcs-prep/mock")}>All mock tests</button>;

  if (active === null) {
    const finished = done[0] && done[1];
    return (
      <div className="mock-page">
        <h1 className="mock-title">Free demo test</h1>
        <p className="mock-sub">Two sections, {MINUTES} minutes each. A submitted section cannot be reopened.</p>
        {SECTIONS.map((sec, s) => {
          const locked = s === 1 && !done[0];
          const score = sec.qs.filter((q, n) => ans[`${s}-${n}`] === q[3]).length;
          return (
            <div className="demo-card demo-row between" key={sec.name}>
              <div>
                <h3>{sec.name}</h3>
                <p>{sec.about}</p>
                <p>{sec.qs.length + (sec.coding ? 1 : 0)} questions, {MINUTES} minutes</p>
                {finished && <p><strong>MCQ score: {score}/{sec.qs.length}</strong></p>}
              </div>
              <button className="mock-btn" disabled={locked || done[s]} onClick={() => start(s)}>
                {done[s] ? "Submitted" : locked ? "🔒 Locked" : "Start section"}
              </button>
            </div>
          );
        })}
        {finished && SECTIONS.map((sec, s) => (
          <div key={sec.name}>
            <h3 style={{ marginTop: 24 }}>{sec.name}: solutions</h3>
            {sec.qs.map((q, n) => {
              const a = ans[`${s}-${n}`];
              return (
                <div className={`demo-card ${a === q[3] ? "right" : "wrong"}`} key={n}>
                  <h3>{n + 1}. {q[1]}</h3>
                  <p>Your answer: {q[2][a] ?? "Not answered"}</p>
                  <p>Correct answer: {q[2][q[3]]}</p>
                  <p>{q[4]}</p>
                </div>
              );
            })}
            {sec.coding && (
              <div className="demo-card">
                <h3>Coding (not scored in the demo)</h3>
                <p>{sec.coding.q}</p>
                <p>Your code:</p><pre>{code || "Not attempted"}</pre>
                <p>Sample solution in Python:</p><pre>{sec.coding.solution}</pre>
              </div>
            )}
          </div>
        ))}
        <div className="demo-row">
          {finished && <button className="mock-btn" onClick={retry}>Try again</button>}
          {back}
        </div>
      </div>
    );
  }

  const sec = SECTIONS[active];
  const total = sec.qs.length + (sec.coding ? 1 : 0);
  const q = sec.qs[i]; // undefined for the coding question
  const key = `${active}-${i}`;
  return (
    <div className="mock-page">
      <div className="demo-row between">
        <h3>{sec.name}: question {i + 1} of {total}</h3>
        <strong className="demo-time">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</strong>
      </div>
      <div className="demo-card">
        <p>{q ? q[0] : "Coding"}</p>
        <h3>{q ? q[1] : sec.coding.q}</h3>
        {q ? q[2].map((o, k) => (
          <button key={o} className={`demo-opt ${ans[key] === k ? "on" : ""}`} onClick={() => setAns({ ...ans, [key]: k })}>{o}</button>
        )) : (
          <textarea className="demo-code" rows={10} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Write your code here" />
        )}
      </div>
      <div className="demo-row">
        <button className="mock-btn" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
        <button className="mock-btn" disabled={i === total - 1} onClick={() => setI(i + 1)}>Next</button>
        <button className="mock-btn gold" onClick={() => setReview({ ...review, [key]: !review[key] })}>{review[key] ? "Unmark" : "Mark for review"}</button>
      </div>
      <div className="demo-row">
        {Array.from({ length: total }, (_, n) => {
          const k = `${active}-${n}`;
          const answered = n < sec.qs.length ? ans[k] !== undefined : code.trim();
          return <button key={n} className={`demo-num ${review[k] ? "review" : answered ? "answered" : ""} ${n === i ? "current" : ""}`} onClick={() => setI(n)}>{n + 1}</button>;
        })}
      </div>
      <button className="mock-btn" onClick={() => window.confirm("Submit this section? You cannot come back to it.") && submit()}>Submit section</button>
    </div>
  );
}