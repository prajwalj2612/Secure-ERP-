import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const navStructure = {
  admin: [
    { section: "Overview" },
    { path: "/dashboard",    label: "Command Center",     icon: "⊞" },
    { path: "/admin",        label: "Admin Panel",        icon: "⚙" },
    { section: "People" },
    { path: "/students",     label: "Students",           icon: "◉" },
    { path: "/faculty",      label: "Faculty",            icon: "◎" },
    { section: "Academic" },
    { path: "/attendance",   label: "Attendance",         icon: "◆" },
    { path: "/results",      label: "Results",            icon: "◇" },
    { path: "/performance",  label: "Performance",        icon: "▲" },
    { section: "Finance & Comms" },
    { path: "/fees",         label: "Fees",               icon: "◊" },
    { path: "/notices",      label: "Notices",            icon: "◌" },
    { section: "Intelligence" },
    { path: "/ai-analytics", label: "AI Analytics",       icon: "✦", ai: true },
  ],
  faculty: [
    { section: "Overview" },
    { path: "/dashboard",    label: "Dashboard",          icon: "⊞" },
    { section: "Academic" },
    { path: "/students",     label: "Students",           icon: "◉" },
    { path: "/attendance",   label: "Attendance",         icon: "◆" },
    { path: "/results",      label: "Results",            icon: "◇" },
    { path: "/performance",  label: "Performance",        icon: "▲" },
    { section: "Comms" },
    { path: "/notices",      label: "Notices",            icon: "◌" },
    { section: "Intelligence" },
    { path: "/ai-analytics", label: "AI Analytics",       icon: "✦", ai: true },
  ],
  student: [
    { section: "My Portal" },
    { path: "/dashboard",    label: "My Dashboard",       icon: "⊞" },
    { section: "Academic" },
    { path: "/attendance",   label: "My Attendance",      icon: "◆" },
    { path: "/results",      label: "My Results",         icon: "◇" },
    { section: "Info" },
    { path: "/notices",      label: "Notices",            icon: "◌" },
  ],
};

function getNavItems(role) {
  return (navStructure[role] || []).filter((item) => item.path);
}

function getPageLabel(role, pathname) {
  const items = navStructure[role] || [];
  return items.find((item) => item.path === pathname)?.label || "";
}

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const structure = navStructure[user?.role] || [];
  const roleLabel = { admin: "Administrator", faculty: "Faculty", student: "Student" }[user?.role] || "User";
  const roleBadge = { admin: "ADM", faculty: "FAC", student: "STU" }[user?.role] || "USR";
  const pageLabel = getPageLabel(user?.role, location.pathname);

  const initials = (user?.name || user?.email || "U")
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className={`erp-shell${sidebarOpen ? " sidebar-open" : " sidebar-closed"}`}>

      {/* ── Sidebar ── */}
      <aside className="erp-sidebar">

        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-mark">
            <span className="brand-hex">⊞</span>
          </div>
          <div className="brand-text">
            <strong>SecureERP</strong>
            <small>Campus Intelligence</small>
          </div>
          <button className="sidebar-toggle" type="button" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? "◀" : "▶"}
          </button>
        </div>

        {/* User */}
        <div className="sidebar-user">
          <div className="user-avatar">{roleBadge}</div>
          <div className="user-meta">
            <strong>{user?.name || user?.email || "User"}</strong>
            <small>{roleLabel}</small>
          </div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {structure.map((item, idx) => {
            if (item.section) {
              return (
                <div key={`sec-${idx}`} className="nav-section-heading">
                  {item.section}
                </div>
              );
            }
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item${isActive ? " active" : ""}${item.ai ? " ai-nav-item" : ""}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
                {item.ai && <span className="ai-badge">AI</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer logout */}
        <div className="sidebar-footer">
          <button className="logout-btn" type="button" onClick={handleLogout}>
            <span>⏻</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="erp-main">

        {/* Topbar */}
        <header className="erp-topbar">
          <button className="mobile-toggle" type="button" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>

          <div className="topbar-breadcrumb">
            <span style={{ color: "var(--gray-400)" }}>SecureERP</span>
            <span style={{ color: "var(--gray-300)" }}>›</span>
            {pageLabel && <span>{pageLabel}</span>}
          </div>

          <div className="topbar-actions">
            <div className="topbar-role-pill">{roleLabel}</div>
            <div className="topbar-divider" />
            <div className="topbar-user">{user?.name?.split(" ")[0] || "User"}</div>
            <div className="topbar-avatar">{initials}</div>
          </div>
        </header>

        <main className="erp-content">
          {children}
        </main>
      </div>
    </div>
  );
}