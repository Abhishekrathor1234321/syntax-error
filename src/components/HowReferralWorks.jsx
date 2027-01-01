import { useState } from "react";

export default function HowReferralWorks({ percent }) {
  const [open, setOpen] = useState(false);

  const steps = [
    ["Add your UPI ID", "Save your UPI ID. Your earnings will be sent to it."],
    ["Share your link", "Copy your referral link and send it to your friends."],
    ["Your friend buys the course", `You earn ${percent}% of the amount your friend actually pays, after any discount.`],
    ["Verification", "Your earning stays Pending while we verify the purchase. This takes a maximum of 3 days, and is often faster."],
    ["Get paid", "After verification, we send the payment to your UPI ID."],
  ];

  return (
    <>
      <button className="dash-view-btn" style={{ marginBottom: 16 }} onClick={() => setOpen(true)}>
        ❓ How it works?
      </button>

      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 520, maxHeight: "85vh", overflowY: "auto", background: "#111827", border: "1px solid #334155", borderRadius: 14, padding: 24, color: "#cbd5e1", textAlign: "left" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ color: "white", margin: 0 }}>How it works</h2>
              <button onClick={() => setOpen(false)} aria-label="Close" style={{ background: "none", border: "none", color: "white", fontSize: 26, cursor: "pointer" }}>×</button>
            </div>

            {steps.map(([title, text], i) => (
              <p key={title}><strong style={{ color: "white" }}>Step {i + 1}: {title}.</strong> {text}</p>
            ))}

            <p style={{ color: "#4ade80" }}>Example: if your friend pays ₹500, you earn ₹{(500 * percent) / 100}.</p>
            <p style={{ fontSize: 13, opacity: 0.7 }}>
              Self-referrals are not counted. Your friend should buy within 60 days, on the same phone or computer where they opened your link.
            </p>
          </div>
        </div>
      )}
    </>
  );
}