import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import "./Layout.css";

export default function Layout() {
  const { user, isAdmin, api, logout } = useAuth();

  const [pendingCount, setPendingCount] = useState(null);

  const loadPendingCount = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const all = await api("/requests");
      setPendingCount(all.filter((r) => r.status === "pending").length);
    } catch {
      // The badge is a nice-to-have: if it fails, just don't show it
    }
  }, [api, isAdmin]);

  useEffect(() => {
    loadPendingCount();
    window.addEventListener("focus", loadPendingCount);
    return () => window.removeEventListener("focus", loadPendingCount);
  }, [loadPendingCount]);

  return (
    <div className="app">
      <header className="navbar">
        <span className="brand">Library</span>

        <nav className="nav-links">
          <NavLink to="/books">Books</NavLink>

          {isAdmin ? (
            <NavLink to="/admin/requests">
              Requests
              {pendingCount > 0 && (
                <span className="nav-count" title={`${pendingCount} pending`}>
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ) : (
            <NavLink to="/my-requests">My requests</NavLink>
          )}

          <NavLink to="/history">History</NavLink>
        </nav>

        <div className="user-box">
          <span>
            {user.name} <span className={`role role-${user.role}`}>{user.role}</span>
          </span>
          <button onClick={() => logout()}>Log out</button>
        </div>
      </header>

      <main className="content">
        {/* Pages inside can call setPendingCount to update the badge */}
        <Outlet context={{ setPendingCount }} />
      </main>
    </div>
  );
}