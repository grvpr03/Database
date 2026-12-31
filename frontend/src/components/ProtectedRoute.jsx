import { Link, Navigate, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function ProtectedRoute({ role }) {
  const { user, isLoggedIn, isChecking } = useAuth();
  const location = useLocation();
  const parentContext = useOutletContext();

  if (isChecking) {
    return <p className="muted" style={{ padding: 24 }}>Checking your session…</p>;
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role && user.role !== role) {
    return (
      <div className="notice error">
        This page isn't available for your account.{" "}
        <Link to="/books">Go to Books</Link>
      </div>
    );
  }

  return <Outlet context={parentContext} />;
}