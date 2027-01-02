import { useEffect, useState } from "react";

const API = "https://syntax-error-1xds.vercel.app/members"; // use the live URL before push
const field = { padding: 8, borderRadius: 6, background: "#0f172a", color: "white", border: "1px solid #334155", marginRight: 8 };
const time = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);


export default function AdminUsers() {
  const [data, setData] = useState({ users: [], total: 0 });
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("time");
  const [period, setPeriod] = useState("current");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [profile, setProfile] = useState(null);

  const get = (path) =>
    fetch(API + path, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
      .then((r) => r.json())
      .catch(() => ({}));

 useEffect(() => {
  let cancelled = false;
  setProfile(null);
  setStatus("Loading...");
  get(`?period=${period}&sort=${sort}&page=${page}&search=${encodeURIComponent(search)}`)
    .then((d) => {
      if (cancelled) return;
      if (d.success) {
        setData(d);
        setStatus("");
      } else {
        setData({ users: [], total: 0 });
        setStatus(d.message || "Could not load users");
      }
    });
  return () => { cancelled = true; };
}, [search, sort, period, page]);

  const open = async (row) => {
    const d = await get(`/${row._id}?period=${period}`);
    if (d.success) setProfile({ ...d, row });
  };

  const change = (set) => (e) => { set(e.target.value); setPage(1); };

  return (
    <div style={{ background: "#1e293b", borderRadius: 12, padding: 24, color: "white", overflowX: "auto" }}>
      <h2>👥 Users ({data.total})</h2>

      {status && <p>{status}</p>}
      <input style={field} placeholder="Search by name or email" value={search} onChange={change(setSearch)} />
      <select style={field} value={period} onChange={change(setPeriod)}>
        <option value="current">This month</option>
        <option value="last">Last month</option>
      </select>
      <select style={field} value={sort} onChange={change(setSort)}>
        {[["time", "Most active (total time)"], ["tcs", "Most time on TCS"], ["practice", "Most time on Practice"], ["jobs", "Most time on Jobs"], ["referrals", "Most referrals"], ["earnings", "Highest earnings"], ["courses", "Most courses"]].map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>

      {profile && (
        <div style={{ background: "#0f172a", padding: 16, borderRadius: 8, margin: "16px 0" }}>
          <button style={field} onClick={() => setProfile(null)}>✖ Close</button>
          <h3>{profile.user.name}</h3>
          <p>{profile.user.email}</p>
          <p>UPI: {profile.user.upiId || "Not added"}</p>

          <p>Mobile: {profile.user.profile?.phone || "-"} | City: {profile.user.profile?.city || "-"}</p>
<p>College: {profile.user.profile?.college || "-"} | Branch: {profile.user.profile?.branch || "-"}</p>
<p>Year: {profile.user.profile?.year || "-"} | Batch: {profile.user.profile?.batch || "-"}</p>
<p>Interests: {profile.user.profile?.interests || "-"}</p>
          <p>Time: TCS {time(profile.row.tcs)}, Practice {time(profile.row.practice)}, Jobs {time(profile.row.jobs)}</p>
          <h4>Courses</h4>
          {profile.user.purchasedCourses?.map((c, i) => <p key={i}>{c.title} - ₹{c.amount}</p>)}
          <h4>Referrals in this period</h4>
          {profile.commissions.map((c) => <p key={c._id}>{c.courseTitle} - ₹{c.commission} - {c.status}</p>)}
        </div>
      )}

      <table className="admin-table">
        <thead>
          <tr><th>#</th><th>Name</th><th>Email</th><th>Courses</th><th>Total Time</th><th>TCS</th><th>Practice</th><th>Jobs</th><th>Referrals</th><th>Earned</th><th></th></tr>
        </thead>
        <tbody>
          {data.users.map((u, i) => (
            <tr key={u._id}>
              <td>{(page - 1) * 50 + i + 1}</td><td>{u.name}</td><td>{u.email}</td><td>{u.courses}</td>
              <td>{time(u.time)}</td><td>{time(u.tcs)}</td><td>{time(u.practice)}</td><td>{time(u.jobs)}</td>
              <td>{u.referrals}</td><td>₹{u.earnings.toFixed(2)}</td>
              <td><button style={field} onClick={() => open(u)}>View</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <button style={field} disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
      <button style={field} disabled={page * 50 >= data.total} onClick={() => setPage(page + 1)}>Next →</button>
    </div>
  );
}