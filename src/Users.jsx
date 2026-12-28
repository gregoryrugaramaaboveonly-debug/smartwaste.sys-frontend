import { useState, useEffect } from "react";
import Layout from "./Layout";
import toast from "react-hot-toast";

const API_URL = "https://smartwaste-sys-backend.onrender.com";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch(`${API_URL}/api/auth/users`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch users");
        return res.json();
      })
      .then(data => {
        setUsers(Array.isArray(data) ? data : []);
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
    transition: "all 0.3s ease",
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

          {/* SUMMARY CARDS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            <div style={{ ...glassCard, padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>Total Users</p>
              <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "var(--text-color)" }}>{users.length}</h3>
            </div>
            <div style={{ ...glassCard, padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>Citizens</p>
              <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "#4ade80" }}>{roleCounts.reporter}</h3>
            </div>
            <div style={{ ...glassCard, padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>Dispatchers</p>
              <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "#60a5fa" }}>{roleCounts.dispatcher}</h3>
            </div>
            <div style={{ ...glassCard, padding: "20px" }}>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>Team Members</p>
              <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "#a78bfa" }}>{roleCounts.team_member}</h3>
            </div>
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
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(59, 130, 246, 0.04)"}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                      style={{ borderBottom: "1px solid var(--glass-border)", transition: "background-color 0.2s" }}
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
    </Layout>
  );
}