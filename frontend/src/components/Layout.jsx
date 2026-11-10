import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import "./Layout.css";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="navbar">
        <span className="brand"> Library</span>

        <nav className="nav-links">
          <NavLink to="/books">Books</NavLink>
          <NavLink to="/requests">Requests</NavLink>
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
        <Outlet />
      </main>
    </div>
  );
}