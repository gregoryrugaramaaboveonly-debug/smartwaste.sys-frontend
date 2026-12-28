import { useState, useEffect } from "react";
import Layout from "./Layout";
import toast from "react-hot-toast";

const API_URL = "https://smartwaste-sys-backend.onrender.com";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  // Modal state for showing full details when a summary card is clicked
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Modal state for showing full details when a user row is clicked
  const [selectedUser, setSelectedUser] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => {
        if (!res.ok) throw new Error("Failed to fetch users");
        return res.json();
      }),
      fetch(`${API_URL}/api/reports`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => res.json())
    ])
      .then(([usersData, reportsData]) => {
        setUsers(Array.isArray(usersData) ? usersData : []);
        setReports(Array.isArray(reportsData) ? reportsData : []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Users fetch error:", err);
        toast.error("Could not load users");
        setLoading(false);
      });
  }, [token]);

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: "32px", textAlign: "center", color: "var(--text-muted)" }}>
          Loading users...
        </div>
      </Layout>
    );
  }

  const filteredUsers = users.filter(u => {
    if (roleFilter !== "All" && u.role !== roleFilter) return false;
    const term = searchTerm.toLowerCase();
    return (
      u.name?.toLowerCase().includes(term) ||
      u.email?.toLowerCase().includes(term) ||
      u._id?.toLowerCase().includes(term) ||
      u.role?.toLowerCase().includes(term)
    );
  });

  const glassCard = {
    backgroundColor: "var(--glass-bg)",
    backdropFilter: "blur(16px)",
    WebkitBackdropFilter: "blur(16px)",
    border: "1px solid var(--glass-border)",
    borderRadius: "24px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  };

  const handleCardHover = (e, enter) => {
    e.currentTarget.style.transform = enter ? "translateY(-6px)" : "translateY(0px)";
    e.currentTarget.style.boxShadow = enter ? "0 14px 40px rgba(59, 130, 246, 0.2)" : "0 8px 32px rgba(0,0,0,0.1)";
    e.currentTarget.style.borderColor = enter ? "rgba(59, 130, 246, 0.4)" : "var(--glass-border)";
  };

  const handleRowHover = (e, enter) => {
    e.currentTarget.style.backgroundColor = enter ? "rgba(59, 130, 246, 0.08)" : "transparent";
  };

  const getRoleColor = (role) => {
    if (role === "admin") return { backgroundColor: "rgba(239, 68, 68, 0.1)", color: "#f87171" };
    if (role === "dispatcher") return { backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#60a5fa" };
    if (role === "team_member") return { backgroundColor: "rgba(139, 92, 246, 0.1)", color: "#a78bfa" };
    return { backgroundColor: "rgba(34, 197, 94, 0.1)", color: "#4ade80" };
  };

  const roleCounts = {
    admin: users.filter(u => u.role === "admin").length,
    dispatcher: users.filter(u => u.role === "dispatcher").length,
    team_member: users.filter(u => u.role === "team_member").length,
    reporter: users.filter(u => u.role === "reporter").length,
  };

  const summaryCards = [
    {
      label: "Total Users",
      count: users.length,
      color: "var(--text-color)",
      roleKey: "All",
      description: "Every registered account across all roles in SmartWaste."
    },
    {
      label: "Citizens",
      count: roleCounts.reporter,
      color: "#4ade80",
      roleKey: "reporter",
      description: "Citizens and reporters who submit waste issues."
    },
    {
      label: "Dispatchers",
      count: roleCounts.dispatcher,
      color: "#60a5fa",
      roleKey: "dispatcher",
      description: "Supervisors and dispatchers who assign and coordinate teams."
    },
    {
      label: "Team Members",
      count: roleCounts.team_member,
      color: "#a78bfa",
      roleKey: "team_member",
      description: "Field team members assigned to collection crews."
    }
  ];

  // Find all reports submitted by the selected user
  const getUserReports = (user) => {
    if (!user) return [];
    return reports.filter(r =>
      r.reporter_user_id === user._id ||
      (user.email && r.reporter_email && r.reporter_email.toLowerCase() === user.email.toLowerCase())
    );
  };

  return (
    <Layout>
      <div style={{ position: "relative", minHeight: "calc(100vh - 100px)", paddingBottom: "40px" }}>

        <div style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}>
          <img
            src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?q=80&w=2070&auto=format&fit=crop"
            alt="Users Background"
            style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.22 }}
          />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, var(--bg-color), rgba(11, 15, 25, 0.85))" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px", position: "relative", zIndex: 1 }}>

          {/* HEADER */}
          <div style={{ ...glassCard, padding: "32px" }}>
            <h2 style={{ margin: "0 0 6px 0", fontSize: "30px", fontWeight: "900", color: "var(--text-color)" }}>
              The People Behind the City
            </h2>
            <p style={{ margin: 0, fontSize: "16px", fontWeight: "500", color: "var(--text-muted)" }}>
              Every account registered in SmartWaste — citizens, dispatchers, team members, and administrators.
            </p>
          </div>

          {/* CLICKABLE AND HOVERABLE SUMMARY CARDS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            {summaryCards.map((card) => (
              <div
                key={card.label}
                onClick={() => setSelectedGroup(card)}
                onMouseEnter={(e) => handleCardHover(e, true)}
                onMouseLeave={(e) => handleCardHover(e, false)}
                style={{ ...glassCard, padding: "20px", cursor: "pointer" }}
              >
                <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>
                  {card.label}
                </p>
                <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: card.color }}>
                  {card.count}
                </h3>
              </div>
            ))}
          </div>

          {/* USERS TABLE */}
          <div style={{ ...glassCard, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--glass-border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: "var(--text-color)" }}>
                All Registered Users
              </h3>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  style={{ padding: "10px 14px", borderRadius: "10px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none", fontSize: "14px" }}
                >
                  <option value="All">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="team_member">Team Member</option>
                  <option value="reporter">Citizen / Reporter</option>
                </select>
                <input
                  type="text"
                  placeholder="Search by name, email, or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ width: "100%", maxWidth: "280px", padding: "10px 14px", borderRadius: "10px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", color: "var(--text-color)", outline: "none", fontSize: "14px" }}
                />
              </div>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                    <th style={{ padding: "16px 16px 16px 24px", fontWeight: "600" }}>User ID</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Name</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Email</th>
                    <th style={{ padding: "16px", fontWeight: "600" }}>Role</th>
                    <th style={{ padding: "16px 24px 16px 16px", fontWeight: "600" }}>Team ID</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(user => (
                    <tr
                      key={user._id}
                      onClick={() => setSelectedUser(user)}
                      onMouseEnter={(e) => handleRowHover(e, true)}
                      onMouseLeave={(e) => handleRowHover(e, false)}
                      style={{ borderBottom: "1px solid var(--glass-border)", transition: "background-color 0.2s", cursor: "pointer" }}
                    >
                      <td style={{ padding: "16px 16px 16px 24px", fontSize: "14px", fontWeight: "600", color: "var(--text-muted)" }}>{user._id}</td>
                      <td style={{ padding: "16px", fontSize: "14px", fontWeight: "700", color: "var(--text-color)" }}>{user.name}</td>
                      <td style={{ padding: "16px", fontSize: "14px", color: "#60a5fa" }}>{user.email}</td>
                      <td style={{ padding: "16px" }}>
                        <span style={{ padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "700", textTransform: "capitalize", ...getRoleColor(user.role) }}>
                          {user.role ? user.role.replace("_", " ") : "reporter"}
                        </span>
                      </td>
                      <td style={{ padding: "16px 24px 16px 16px", fontSize: "13px", color: "var(--text-muted)" }}>
                        {user.team_id || "None"}
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ padding: "32px", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>
                        No users match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>

      {/* SUMMARY CARD GROUP DETAILS MODAL */}
      {selectedGroup && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "20px" }}>
          <div style={{ ...glassCard, width: "100%", maxWidth: "520px", padding: "32px", backgroundColor: "var(--bg-color)", maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "22px", fontWeight: "900", color: "var(--text-color)" }}>
                {selectedGroup.label} Details
              </h3>
              <button onClick={() => setSelectedGroup(null)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "22px", cursor: "pointer", fontWeight: "bold" }}>&times;</button>
            </div>
            <p style={{ margin: "0 0 16px 0", fontSize: "14px", color: "var(--text-muted)" }}>
              {selectedGroup.description}
            </p>
            <div style={{ padding: "16px", borderRadius: "16px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", marginBottom: "16px" }}>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>Total Count</p>
              <h2 style={{ margin: "6px 0 0 0", fontSize: "32px", fontWeight: "900", color: selectedGroup.color }}>
                {selectedGroup.count}
              </h2>
            </div>
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
              {users
                .filter(u => selectedGroup.roleKey === "All" || u.role === selectedGroup.roleKey)
                .map(u => (
                  <div key={u._id} style={{ padding: "12px", borderRadius: "12px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-color)" }}>{u.name}</div>
                      <div style={{ fontSize: "12px", color: "#60a5fa" }}>{u.email}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>ID: {u._id}</div>
                    </div>
                    <span style={{ padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "700", textTransform: "capitalize", ...getRoleColor(u.role) }}>
                      {u.role ? u.role.replace("_", " ") : "reporter"}
                    </span>
                  </div>
                ))}
            </div>
            <button
              onClick={() => {
                setRoleFilter(selectedGroup.roleKey);
                setSelectedGroup(null);
              }}
              style={{ width: "100%", padding: "12px", backgroundColor: "#3b82f6", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", marginTop: "16px" }}
            >
              Filter Table by This Group
            </button>
          </div>
        </div>
      )}

      {/* SINGLE USER DETAILS MODAL */}
      {selectedUser && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "20px" }}>
          <div style={{ ...glassCard, width: "100%", maxWidth: "480px", padding: "32px", backgroundColor: "var(--bg-color)", maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <span style={{ padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "700", textTransform: "capitalize", ...getRoleColor(selectedUser.role) }}>
                {selectedUser.role ? selectedUser.role.replace("_", " ") : "reporter"}
              </span>
              <button onClick={() => setSelectedUser(null)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "22px", cursor: "pointer", fontWeight: "bold" }}>&times;</button>
            </div>
            <h3 style={{ margin: "0 0 6px 0", fontSize: "24px", fontWeight: "900", color: "var(--text-color)" }}>
              {selectedUser.name}
            </h3>
            <p style={{ margin: "0 0 20px 0", fontSize: "14px", color: "#60a5fa", fontWeight: "600" }}>
              {selectedUser.email}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", backgroundColor: "var(--input-bg)", padding: "16px", borderRadius: "16px", border: "1px solid var(--glass-border)", marginBottom: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>User ID:</span>
                <span style={{ color: "var(--text-color)", fontWeight: "700" }}>{selectedUser._id}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>Role:</span>
                <span style={{ color: "var(--text-color)", fontWeight: "700", textTransform: "capitalize" }}>{selectedUser.role ? selectedUser.role.replace("_", " ") : "reporter"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>Team ID:</span>
                <span style={{ color: "var(--text-color)", fontWeight: "700" }}>{selectedUser.team_id || "None"}</span>
              </div>
            </div>

            <h4 style={{ margin: "0 0 8px 0", fontSize: "14px", fontWeight: "800", color: "var(--text-color)" }}>
              Submitted Reports ({getUserReports(selectedUser).length})
            </h4>
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", flex: 1, marginBottom: "16px" }}>
              {getUserReports(selectedUser).length === 0 ? (
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>No reports submitted by this user yet.</p>
              ) : (
                getUserReports(selectedUser).map(r => (
                  <div key={r._id} style={{ padding: "10px", borderRadius: "10px", backgroundColor: "var(--input-bg)", border: "1px solid var(--glass-border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: "700" }}>
                      <span style={{ color: "var(--text-color)" }}>{r._id} - {r.issue_type}</span>
                      <span style={{ color: r.status === "Resolved" ? "#4ade80" : "#fbbf24" }}>{r.status}</span>
                    </div>
                    <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "var(--text-muted)" }}>{r.description || "No description"}</p>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setSelectedUser(null)}
              style={{ width: "100%", padding: "12px", backgroundColor: "#3b82f6", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "bold" }}
            >
              Close Details
            </button>
          </div>
        </div>
      )}

    </Layout>
  );
}