import { useState, useEffect } from "react";
import Layout from "./Layout";
import toast from "react-hot-toast";

const API_URL = "https://smartwaste-sys-backend.onrender.com";

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [points, setPoints] = useState([]);
  const [teams, setTeams] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // State for status update notes
  const [statusNotes, setStatusNotes] = useState({});

  // Updated state to hold date, time, category, and linked report
  const [formData, setFormData] = useState({
    point_id: "",
    team_id: "",
    report_id: "",
    scheduled_date: "",
    scheduled_time: "09:00",
    waste_category: "General",
    status_note: ""
  });

  const token = localStorage.getItem("token");

  const fetchData = () => {
    Promise.all([
      fetch(`${API_URL}/api/schedules`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()),
      fetch(`${API_URL}/api/points`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()),
      fetch(`${API_URL}/api/teams`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()),
      fetch(`${API_URL}/api/reports`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json())
    ])
    .then(([schedulesData, pointsData, teamsData, reportsData]) => {
      setSchedules(Array.isArray(schedulesData) ? schedulesData : []);
      setPoints(Array.isArray(pointsData) ? pointsData : []);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      setReports(Array.isArray(reportsData) ? reportsData : []);
      setLoading(false);
    })
    .catch((err) => {
      console.error("Error fetching schedule data:", err);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, [token]);

  const handleOpenModal = () => {
    const today = new Date().toISOString().split("T")[0];
    setFormData({
      point_id: "",
      team_id: "",
      report_id: "",
      scheduled_date: today,
      scheduled_time: "09:00",
      waste_category: "General",
      status_note: ""
    });
    setShowModal(true);
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        point_id: formData.point_id,
        team_id: formData.team_id,
        report_id: formData.report_id || null,
        scheduled_date: formData.scheduled_date,
        scheduled_time: formData.scheduled_time,
        waste_category: formData.waste_category,
        schedule_status: "Assigned",
        status_note: formData.status_note || ""
      };

      const response = await fetch(`${API_URL}/api/schedules`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save");
      }

      toast.success("Route scheduled successfully!");
      setShowModal(false);
      fetchData();
    } catch (error) {
      console.error("Error saving route:", error);
      toast.error(error.message || "Server error");
    }
  };

  // Move schedule to In Progress or Completed
  const handleUpdateStatus = async (scheduleId, newStatus) => {
    try {
      const note = statusNotes[scheduleId] || "";
      const response = await fetch(`${API_URL}/api/schedules/${scheduleId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          schedule_status: newStatus,
          status_note: note
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update status");
      }

      toast.success(`Status updated to ${newStatus}`);
      fetchData();
    } catch (error) {
      console.error("Status update error:", error);
      toast.error(error.message || "Could not update status");
    }
  };

  // Mark schedule complete and auto-resolve linked report
  const handleCompleteSchedule = async (scheduleId) => {
    try {
      const note = statusNotes[scheduleId] || "";
      const response = await fetch(`${API_URL}/api/schedules/${scheduleId}/complete`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status_note: note })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to complete schedule");
      }

      toast.success("Schedule completed and linked report resolved");
      fetchData();
    } catch (error) {
      console.error("Complete schedule error:", error);
      toast.error(error.message || "Could not complete schedule");
    }
  };

  // Manual resolve for neglected schedules
  const handleManualResolve = async (scheduleId) => {
    const note = statusNotes[scheduleId];
    if (!note || !note.trim()) {
      toast.error("Please enter a status note before manual resolve");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/schedules/${scheduleId}/manual-resolve`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status_note: note })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to manually resolve");
      }

      toast.success("Schedule manually resolved");
      fetchData();
    } catch (error) {
      console.error("Manual resolve error:", error);
      toast.error(error.message || "Could not resolve schedule");
    }
  };

  if (loading) return <Layout><div style={{ padding: "32px", textAlign: "center", color: "var(--text-muted)" }}>Loading schedules...</div></Layout>;

  const nextSchedule = schedules.length > 0 ? schedules[schedules.length - 1] : null;

  // Only show Active and Standby teams when assigning
  const assignableTeams = teams.filter(t => t.team_status !== "Maintenance");

  // Reports that are not resolved yet
  const activeReports = reports.filter(r => r.status !== "Resolved");

  // Points that have active reports
  const pointsWithReports = points.filter(p => activeReports.some(r => r.point_id === p._id));

  const glassCard = { backgroundColor: "var(--glass-bg)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid var(--glass-border)", borderRadius: "24px", boxShadow: "0 8px 32px rgba(0,0,0,0.1)", transition: "all 0.3s ease" };

  const getStatusColor = (status) => {
    if (status === "Completed") return { backgroundColor: "rgba(34, 197, 94, 0.1)", color: "#4ade80" };
    if (status === "In Progress") return { backgroundColor: "rgba(245, 158, 11, 0.1)", color: "#fbbf24" };
    return { backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#60a5fa" };
  };

  return (
    <Layout>
      <div style={{ position: "relative", minHeight: "calc(100vh - 100px)", paddingBottom: "40px" }}>

        <div style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}>
          <img
            src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=2070&auto=format&fit=crop"
            alt="Logistics Background"
            style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.25 }}
          />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, var(--bg-color), rgba(11, 15, 25, 0.85))" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px", position: "relative", zIndex: 1 }}>

          {/* HEADER SECTION */}
          <div style={{ ...glassCard, padding: "32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "30px", fontWeight: "900", color: "var(--text-color)" }}>The Plan to Keep the City Clean</h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "16px", fontWeight: "500", color: "var(--text-muted)" }}>Consistency wins wars. This is the daily plan for every team in the field.</p>
            </div>
            <button
              onClick={handleOpenModal}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.filter = "brightness(1.1)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0px)"; e.currentTarget.style.filter = "brightness(1)"; }}
              style={{ backgroundColor: "#3b82f6", color: "white", padding: "12px 24px", borderRadius: "12px", fontWeight: "bold", fontSize: "15px", border: "none", cursor: "pointer", boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)", transition: "all 0.2s", display: "flex", alignItems: "center", gap: "8px" }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              Schedule a New Route
            </button>
          </div>

          {/* DISPATCH OVERVIEW CARD */}
          <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
            <div
              onClick={() => setShowHistoryModal(true)}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = "#3b82f6"; e.currentTarget.style.boxShadow = "0 14px 40px rgba(59, 130, 246, 0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0px)"; e.currentTarget.style.borderColor = "var(--glass-border)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.1)"; }}
              style={{ ...glassCard, flex: 1, minWidth: "300px", padding: "24px", cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "center" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Dispatch Overview</span>
                <div style={{ padding: "8px", borderRadius: "12px", backgroundColor: "rgba(59, 130, 246, 0.1)" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                </div>
              </div>
              <h2 style={{ margin: 0, fontSize: "36px", fontWeight: "900", color: "var(--text-color)" }}>{schedules.length}</h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "14px", fontWeight: "600", color: "var(--text-muted)" }}>Active Routes Scheduled</p>
              {nextSchedule && (
                <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--glass-border)", fontSize: "13px", color: "#60a5fa" }}>
                  Next Route: {nextSchedule.scheduled_date?.split("T")[0]} to {points.find(p => p._id === nextSchedule.point_id)?.name || "Unknown"}
                </div>
              )}
            </div>
          </div>

          {/* ACTIVE ROUTE ASSIGNMENTS TABLE */}
          <div style={{ ...glassCard, overflow: "hidden" }}>
            <div style={{ padding: "24px", borderBottom: "1px solid var(--glass-border)" }}>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: "var(--text-color)" }}>All Active Route Assignments</h3>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                    <th style={{ padding: "16px 16px 16px 24px", fontWeight: "600" }}>Date and Time</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Collection Point</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Assigned Team</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Linked Report</th>
                    <th style={{ padding: "16px 24px 16px 16px", fontWeight: "600" }}>Status and Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((sch) => {
                    const point = points.find(p => p._id === sch.point_id);
                    const team = teams.find(t => t._id === sch.team_id);
                    const statusStyle = getStatusColor(sch.schedule_status);
                    return (
                      <tr key={sch._id} style={{ borderBottom: "1px solid var(--glass-border)" }}>
                        <td style={{ padding: "16px 16px 16px 24px", fontSize: "14px", fontWeight: "600", color: "var(--text-color)" }}>
                          {sch.scheduled_date ? sch.scheduled_date.split("T")[0] : "N/A"}
                          <span style={{ color: "var(--text-muted)", fontSize: "12px", marginLeft: "8px" }}>{sch.scheduled_time || ""}</span>
                        </td>
                        <td style={{ padding: "16px", fontSize: "14px", fontWeight: "700", color: "var(--text-color)" }}>{point ? point.name : "N/A"}</td>
                        <td style={{ padding: "16px", fontSize: "14px", fontWeight: "600", color: "#60a5fa" }}>{team ? team.team_name : "Unassigned"}</td>
                        <td style={{ padding: "16px", fontSize: "13px", fontWeight: "600", color: "var(--text-muted)" }}>{sch.report_id || "None"}</td>
                        <td style={{ padding: "16px 24px 16px 16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            <span style={{ padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", width: "fit-content", ...statusStyle }}>
                              {sch.schedule_status || "Assigned"}
                            </span>
                            {sch.status_note && (
                              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Note: {sch.status_note}</span>
                            )}
                            {sch.schedule_status !== "Completed" && (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                                <input
                                  type="text"
                                  placeholder="Add note..."
                                  value={statusNotes[sch._id] || ""}
                                  onChange={(e) => setStatusNotes({ ...statusNotes, [sch._id]: e.target.value })}
                                  style={{ padding: "4px 8px", borderRadius: "8px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", fontSize: "11px", outline: "none", width: "130px" }}
                                />
                                {sch.schedule_status === "Assigned" && (
                                  <button
                                    onClick={() => handleUpdateStatus(sch._id, "In Progress")}
                                    style={{ padding: "4px 10px", backgroundColor: "#f59e0b", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}
                                  >
                                    Start
                                  </button>
                                )}
                                {sch.schedule_status === "In Progress" && (
                                  <button
                                    onClick={() => handleCompleteSchedule(sch._id)}
                                    style={{ padding: "4px 10px", backgroundColor: "#22c55e", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}
                                  >
                                    Complete
                                  </button>
                                )}
                                <button
                                  onClick={() => handleManualResolve(sch._id)}
                                  style={{ padding: "4px 10px", backgroundColor: "#64748b", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}
                                >
                                  Manual Resolve
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {schedules.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ padding: "32px", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>No schedules yet. Plan a route to get started.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* CREATE SCHEDULE MODAL */}
          {showModal && (
            <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "20px" }}>
              <div style={{ ...glassCard, width: "100%", maxWidth: "550px", padding: "32px", backgroundColor: "var(--bg-color)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <h3 style={{ margin: 0, fontSize: "22px", fontWeight: "900", color: "var(--text-color)" }}>Schedule New Route</h3>
                  <button onClick={() => setShowModal(false)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "22px", cursor: "pointer", fontWeight: "bold" }}>&times;</button>
                </div>

                <form onSubmit={handleSaveRoute} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

                  <div style={{ display: "flex", gap: "16px" }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Route Date</label>
                      <input
                        type="date"
                        required
                        value={formData.scheduled_date}
                        onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                        style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Route Time</label>
                      <input
                        type="time"
                        required
                        value={formData.scheduled_time}
                        onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                        style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Waste Category</label>
                    <select
                      required
                      value={formData.waste_category}
                      onChange={(e) => setFormData({ ...formData, waste_category: e.target.value })}
                      style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                    >
                      <option value="General">General Waste</option>
                      <option value="Plastics">Plastics and Recycling</option>
                      <option value="Organic">Organic and Compost</option>
                      <option value="Hazardous">Hazardous Materials</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Select Collection Point</label>
                    <select
                      required
                      value={formData.point_id}
                      onChange={(e) => setFormData({ ...formData, point_id: e.target.value })}
                      style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                    >
                      <option value="">Choose Point...</option>
                      {points.map(p => <option key={p._id} value={p._id}>{p.name} ({p.district})</option>)}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Link to Waste Report (Optional)</label>
                    <select
                      value={formData.report_id}
                      onChange={(e) => setFormData({ ...formData, report_id: e.target.value })}
                      style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                    >
                      <option value="">None</option>
                      {activeReports
                        .filter(r => !formData.point_id || r.point_id === formData.point_id)
                        .map(r => (
                          <option key={r._id} value={r._id}>{r._id} - {r.issue_type}</option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Assign Collection Team</label>
                    <select
                      required
                      value={formData.team_id}
                      onChange={(e) => setFormData({ ...formData, team_id: e.target.value })}
                      style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                    >
                      <option value="">Choose Team...</option>
                      {assignableTeams.map(t => (
                        <option key={t._id} value={t._id}>{t.team_name} ({t.operating_district})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>Initial Status Note (Optional)</label>
                    <input
                      type="text"
                      placeholder="Reason or additional detail"
                      value={formData.status_note}
                      onChange={(e) => setFormData({ ...formData, status_note: e.target.value })}
                      style={{ width: "100%", padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none" }}
                    />
                  </div>

                  <button
                    type="submit"
                    style={{ width: "100%", padding: "14px", backgroundColor: "#22c55e", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "15px", marginTop: "8px", boxShadow: "0 8px 24px rgba(34, 197, 94, 0.4)" }}
                  >
                    Save and Dispatch Route
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* DISPATCH HISTORY MODAL */}
          {showHistoryModal && (
            <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "20px" }}>
              <div style={{ ...glassCard, width: "100%", maxWidth: "600px", padding: "32px", backgroundColor: "var(--bg-color)", maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <h3 style={{ margin: 0, fontSize: "22px", fontWeight: "900", color: "var(--text-color)" }}>Dispatch History</h3>
                  <button onClick={() => setShowHistoryModal(false)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "22px", cursor: "pointer", fontWeight: "bold" }}>&times;</button>
                </div>

                <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingRight: "8px" }}>
                  {schedules.length === 0 ? (
                    <p style={{ color: "var(--text-muted)", textAlign: "center" }}>No history yet.</p>
                  ) : (
                    schedules.map((sch) => {
                      const point = points.find(p => p._id === sch.point_id);
                      const team = teams.find(t => t._id === sch.team_id);
                      const statusStyle = getStatusColor(sch.schedule_status);
                      return (
                        <div key={sch._id} style={{ backgroundColor: "var(--input-bg)", padding: "16px", borderRadius: "12px", border: "1px solid var(--glass-border)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                            <span style={{ fontSize: "14px", fontWeight: "800", color: "var(--text-color)" }}>{sch.scheduled_date?.split("T")[0]} at {sch.scheduled_time}</span>
                            <span style={{ fontSize: "12px", fontWeight: "700", padding: "4px 10px", borderRadius: "20px", ...statusStyle }}>{sch.schedule_status}</span>
                          </div>
                          <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>Point: {point?.name || "Unknown"} ({point?.district || ""})</p>
                          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#60a5fa", fontWeight: "600" }}>Team: {team?.team_name || "Unassigned"}</p>
                          <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "var(--text-muted)" }}>Category: {sch.waste_category}</p>
                          <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "var(--text-muted)" }}>Linked Report: {sch.report_id || "None"}</p>
                          {sch.status_note && (
                            <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "#fbbf24" }}>Note: {sch.status_note}</p>
                          )}
                          {sch.completed_at && (
                            <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "#4ade80" }}>Completed At: {new Date(sch.completed_at).toLocaleString()}</p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
}