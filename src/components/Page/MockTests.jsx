import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./MockTests.css";

const API = "https://syntax-error-1xds.vercel.app/mock"; // use the live URL before push

export default function MockTests() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  const call = (path, body) =>
    fetch(API + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: body && JSON.stringify(body),
    }).then((r) => r.json());

  const load = () => call("/me").then((d) => d.success && setData(d)).catch(() => alert("Could not load mock tests"));
  useEffect(() => { load(); }, []);

  const buy = async (item) => {
    const d = await call("/order", { item });
    if (!d.success) return alert(d.message);
    new window.Razorpay({
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      order_id: d.order.id,
      amount: d.order.amount,
      currency: "INR",
      name: "Syntax Error",
      description: item === "all" ? "All 3 Mock Tests" : `Mock Test ${item}`,
      handler: async (response) => {
        const v = await call("/verify", response);
        if (!v.success) return alert(v.message);
        await load();
        if (item !== "all") navigate(`/tcs-prep/mock/${item}`);
      },
    }).open();
  };

  if (!data) return <p style={{ padding: 40 }}>Loading...</p>;

  if (id) {
    return (
      <div className="mock-page">
        {data.unlocked.includes(Number(id))
          ? <h1>Mock Test {id} (questions coming here)</h1>
          : <p className="mock-sub">This test is locked.</p>}
        <button className="mock-btn" onClick={() => navigate("/tcs-prep/mock")}>Back to all mock tests</button>
      </div>
    );
  }

  return (
    <div className="mock-page">
      <h1 className="mock-title">TCS NQT Mock Tests</h1>
      <p className="mock-sub">Full-length tests, 190 minutes each.</p>
      <button className="mock-btn" style={{ marginBottom: 20 }} onClick={() => navigate("/tcs-prep/mock/demo")}>Try free demo test</button>

      {data.open && data.unlocked.length === 0 && (
        <div className="mock-combo">
          <div>
            <h3>All 3 mock tests</h3>
            <p className="mock-price"><s>₹147</s>₹99</p>
            <p>You save ₹48.</p>
          </div>
          <button className="mock-btn gold" onClick={() => buy("all")}>Unlock all for ₹99</button>
        </div>
      )}

      {[1, 2, 3].map((n) => {
        const unlocked = data.unlocked.includes(n);
        return (
          <div className="mock-ticket" key={n}>
            <div className="mock-stub">{n}</div>
            <div className="mock-body">
              <div>
                <h3>Mock Test {n}</h3>
                <p>{unlocked ? "✅ Unlocked" : "🔒 Locked"} | 190 minutes</p>
              </div>
              {unlocked
                ? <button className="mock-btn" onClick={() => navigate(`/tcs-prep/mock/${n}`)}>Start test</button>
                : <button className="mock-btn" disabled={!data.open} onClick={() => buy(String(n))}>{data.open ? "Unlock for ₹49" : "Coming soon"}</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}