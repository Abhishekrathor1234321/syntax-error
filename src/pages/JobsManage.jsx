// /jobs/manage : Jobs-only dashboard for the owner and for emails the owner added as job managers.
// It does NOT show sales, coupons or anything else from the main admin dashboard.
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { jobsApi } from "../lib/jobsApi";
import AdminJobs from "../admin/AdminJobs";

export default function JobsManage() {
  const [role, setRole] = useState(undefined); // undefined = checking

  useEffect(() => {
    jobsApi.staffMe().then((d) => setRole(d.success ? d.role : null)).catch(() => setRole(null));
  }, []);

  if (role === undefined) return <div style={{ minHeight: "100vh", background: "#0f172a", color: "#94a3b8", padding: "120px 16px", textAlign: "center" }}>⏳ Checking access...</div>;
  if (!role) return <Navigate to="/jobs" replace />; // normal users never see this page

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", padding: "100px 16px 60px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
          <div>
            <h1 style={{ color: "white", margin: 0, fontSize: 26 }}>🛠 Jobs Dashboard</h1>
            <p style={{ color: "#94a3b8", margin: "4px 0 0", fontSize: 14 }}>Add, edit and manage jobs · signed in as {role === "admin" ? "admin" : "job manager"}</p>
          </div>
          <Link to="/jobs" style={{ padding: "10px 18px", borderRadius: 10, background: "#1e293b", color: "white", fontWeight: 600, textDecoration: "none", border: "1px solid #334155" }}>← Back to Jobs</Link>
        </div>
        <AdminJobs />
      </div>
    </div>
  );
}