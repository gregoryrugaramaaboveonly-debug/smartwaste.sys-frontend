import { useState, useEffect } from "react";
import Layout from "./Layout";
import toast from "react-hot-toast";

const API_URL = "https://smartwaste-sys-backend.onrender.com";

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Reporter filter state
  const [reporterFilter, setReporterFilter] = useState(null);

  // State for manual status edit and note per report
  const [editStatus, setEditStatus] = useState({});
  const [editNote, setEditNote] = useState({});

  const token = localStorage.getItem("token");
  const isAdmin = localStorage.getItem("role") === "admin";

  const fetchData = () => {
    Promise.all([
      fetch(`${API_URL}/api/reports`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()),
      fetch(`${API_URL}/api/teams`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json())
    ]).then(([reportsData, teamsData]) => {
      setReports(Array.isArray(reportsData) ? reportsData : []);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [token]);

  const handleExportCSV = () => {
    if (reports.length === 0) {
      toast.error("No reports available to export.");
      return;
    }

    const headers = [
      "ID",
      "Issue Type",
      "Priority",
      "Status",
      "Assigned Team",
      "Reporter Name",
      "Reporter User ID",
      "Reporter Email",
      "Reporter Role",
      "Latitude",
      "Longitude",
      "Status Note",
      "Resolved At",
      "Description"
    ];
    const rows = reports.map(r => {
      const assignedTeam = teams.find(t => t._id === r.assigned_team_id);
      return [
        r._id,
        `"${(r.issue_type || "").replace(/"/g, '""')}"`,
        r.priority || "",
        r.status || "",
        `"${assignedTeam ? assignedTeam.team_name : "Unassigned"}"`,
        `"${(r.reporter_name || "").replace(/"/g, '""')}"`,
        r.reporter_user_id || "",
        r.reporter_email || "",
        r.reporter_role || "",
        r.location && r.location.lat !== null ? r.location.lat : "",
        r.location && r.location.lng !== null ? r.location.lng : "",
        `"${(r.status_note || "").replace(/"/g, '""')}"`,
        r.resolved_at ? new Date(r.resolved_at).toLocaleString() : "",
        `"${(r.description || "").replace(/"/g, '""')}"`
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `smartwaste_reports_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Reports exported successfully as CSV!");
  };

  // Save manual status change and note
  const handleUpdateReportStatus = async (reportId, currentStatus, currentNote) => {
    const newStatus = editStatus[reportId] || currentStatus;
    const newNote = editNote[reportId] !== undefined ? editNote[reportId] : (currentNote || "");

    try {
      const response = await fetch(`${API_URL}/api/reports/${reportId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: newStatus,
          status_note: newNote
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update report status");
      }

      toast.success("Report status updated");
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Could not update report status");
    }
  };

  if (loading) return <Layout><div style={{ padding: "32px", textAlign: "center", color: "var(--text-muted)" }}>Loading reports...</div></Layout>;

  const filteredReports = reports.filter(r => {
    // Filter by reporter if active
    if (reporterFilter) {
      if (reporterFilter.type === "email" && r.reporter_email !== reporterFilter.value) return false;
      if (reporterFilter.type === "name" && r.reporter_name !== reporterFilter.value) return false;
    }

    return (
      r.issue_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.status?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.priority?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.reporter_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.reporter_email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const glassCard = { backgroundColor: "var(--glass-bg)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid var(--glass-border)", borderRadius: "24px", boxShadow: "0 8px 32px rgba(0,0,0,0.1)", transition: "all 0.3s ease" };

  const getStatusColor = (status) => {
    if (status === "Resolved") return { color: "#4ade80" };
    if (status === "Assigned") return { color: "#60a5fa" };
    return { color: "#fbbf24" };
  };

  return (
    <Layout>
      <div style={{ position: "relative", minHeight: "calc(100vh - 100px)", paddingBottom: "40px" }}>

        <div style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}>
          <img
            src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2070&auto=format&fit=crop"
            alt="Analytics Reports Background"
            style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.22 }}
          />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, var(--bg-color), rgba(11, 15, 25, 0.85))" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px", position: "relative", zIndex: 1 }}>

          {/* HEADER & EXPORT ACTIONS */}
          <div style={{ ...glassCard, padding: "32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "20px" }}>
            <div>
              <h2 style={{ margin: "0 0 6px 0", fontSize: "30px", fontWeight: "900", color: "var(--text-color)" }}>Every Report Tells a Story</h2>
              <p style={{ margin: 0, fontSize: "16px", fontWeight: "500", color: "var(--text-muted)" }}>An overflowing bin. An illegal dump site. A missed collection. Each report is a citizen saying, Something needs to change.</p>
            </div>

            <button
              onClick={handleExportCSV}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.filter = "brightness(1.1)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0px)"; e.currentTarget.style.filter = "brightness(1)"; }}
              style={{ backgroundColor: "#22c55e", color: "white", padding: "12px 24px", borderRadius: "12px", fontWeight: "bold", fontSize: "14px", border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "8px", boxShadow: "0 8px 24px rgba(34, 197, 94, 0.3)", transition: "all 0.2s" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Export CSV
            </button>
          </div>

          {/* REPORTS DIRECTORY TABLE */}
          <div style={{ ...glassCard, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--glass-border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: "var(--text-color)" }}>All Municipal Reports</h3>
                {reporterFilter && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "4px 12px", borderRadius: "20px", backgroundColor: "rgba(59, 130, 246, 0.15)", color: "#60a5fa", fontSize: "12px", fontWeight: "700" }}>
                    Reporter: {reporterFilter.value}
                    <button onClick={() => setReporterFilter(null)} style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", fontWeight: "bold", fontSize: "14px", padding: 0 }}>x</button>
                  </span>
                )}
              </div>
              <input
                type="text"
                placeholder="Search reports by issue, reporter, priority, or status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: "100%", maxWidth: "340px", padding: "10px 14px", borderRadius: "10px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none", fontSize: "14px" }}
              />
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                    <th style={{ padding: "16px 16px 16px 24px", fontWeight: "600" }}>ID</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Issue Type</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Citizen Info</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Priority</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Assigned Team</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Status and Edit</th>
                    <th style={{ padding: "16px 24px 16px 16px", fontWeight: "600" }}>Description and Location</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.map(report => {
                    const assignedTeam = teams.find(t => t._id === report.assigned_team_id);
                    const statusColor = getStatusColor(report.status);
                    return (
                      <tr
                        key={report._id}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(59, 130, 246, 0.04)"}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                        style={{ borderBottom: "1px solid var(--glass-border)", transition: "background-color 0.2s" }}
                      >
                        <td style={{ padding: "16px 16px 16px 24px", fontSize: "14px", fontWeight: "600", color: "var(--text-muted)" }}>{report._id}</td>
                        <td style={{ padding: "16px", fontSize: "14px", fontWeight: "700", color: "var(--text-color)" }}>{report.issue_type}</td>
                        <td style={{ padding: "16px", fontSize: "12px", color: "var(--text-color)" }}>
                          <div
                            onClick={() => {
                              if (!report.is_anonymous && report.reporter_name) {
                                setReporterFilter({ type: "name", value: report.reporter_name });
                              }
                            }}
                            style={{ fontWeight: "700", cursor: report.is_anonymous ? "default" : "pointer", textDecoration: report.is_anonymous ? "none" : "underline" }}
                            title={report.is_anonymous ? "" : "Click to filter reports by this citizen"}
                          >
                            {report.is_anonymous ? "Anonymous Citizen" : (report.reporter_name || "Unknown Citizen")}
                          </div>
                          {report.reporter_user_id && (
                            <div style={{ color: "var(--text-muted)", fontSize: "11px" }}>ID: {report.reporter_user_id}</div>
                          )}
                          {report.reporter_email && (
                            <div
                              onClick={() => setReporterFilter({ type: "email", value: report.reporter_email })}
                              style={{ color: "#60a5fa", fontSize: "11px", cursor: "pointer", textDecoration: "underline" }}
                              title="Click to filter reports by this email"
                            >
                              {report.reporter_email}
                            </div>
                          )}
                          {report.reporter_role && (
                            <div style={{ color: "var(--text-muted)", fontSize: "11px" }}>Role: {report.reporter_role}</div>
                          )}
                        </td>
                        <td style={{ padding: "16px" }}>
                          <span style={{ padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "700", backgroundColor: report.priority === "High" ? "rgba(239, 68, 68, 0.1)" : report.priority === "Medium" ? "rgba(245, 158, 11, 0.1)" : "rgba(34, 197, 94, 0.1)", color: report.priority === "High" ? "#f87171" : report.priority === "Medium" ? "#fbbf24" : "#4ade80" }}>
                            {report.priority}
                          </span>
                        </td>
                        <td style={{ padding: "16px", fontSize: "13px", fontWeight: "600", color: "#60a5fa" }}>
                          {assignedTeam ? assignedTeam.team_name : "Unassigned"}
                        </td>
                        <td style={{ padding: "16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <span style={{ fontSize: "13px", fontWeight: "700", ...statusColor }}>{report.status}</span>
                            {report.resolved_at && (
                              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                Resolved: {new Date(report.resolved_at).toLocaleDateString()}
                              </span>
                            )}
                            {report.status_note && (
                              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Note: {report.status_note}</span>
                            )}
                            {isAdmin && (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center", marginTop: "4px", paddingTop: "6px", borderTop: "1px dashed var(--glass-border)" }}>
                                <select
                                  value={editStatus[report._id] || report.status}
                                  onChange={(e) => setEditStatus({ ...editStatus, [report._id]: e.target.value })}
                                  style={{ padding: "4px 8px", borderRadius: "8px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", fontSize: "11px", outline: "none" }}
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Assigned">Assigned</option>
                                  <option value="Resolved">Resolved</option>
                                </select>
                                <input
                                  type="text"
                                  placeholder="Note..."
                                  value={editNote[report._id] !== undefined ? editNote[report._id] : (report.status_note || "")}
                                  onChange={(e) => setEditNote({ ...editNote, [report._id]: e.target.value })}
                                  style={{ padding: "4px 8px", borderRadius: "8px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", fontSize: "11px", outline: "none", width: "110px" }}
                                />
                                <button
                                  onClick={() => handleUpdateReportStatus(report._id, report.status, report.status_note)}
                                  style={{ padding: "4px 10px", backgroundColor: "#3b82f6", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}
                                >
                                  Save
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "16px 24px 16px 16px", fontSize: "13px", color: "var(--text-muted)" }}>
                          <div>{report.description || "N/A"}</div>
                          {report.location && report.location.lat !== null && report.location.lng !== null && (
                            <div style={{ fontSize: "11px", color: "#60a5fa", marginTop: "4px" }}>
                              GPS Pin: {report.location.lat.toFixed(5)}, {report.location.lng.toFixed(5)}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredReports.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ padding: "32px", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>Zero active reports. That is a good sign. Your city is clean today.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}