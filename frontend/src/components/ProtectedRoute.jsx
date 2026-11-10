import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function ProtectedRoute() {
  const { isLoggedIn, isChecking } = useAuth();
  const location = useLocation();

  if (isChecking) {
    return <p className="muted" style={{ padding: 24 }}>Checking your session…</p>;
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}