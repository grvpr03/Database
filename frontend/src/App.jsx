import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Books from "./pages/Books";
import AdminRequests from "./pages/AdminRequests";
import MyRequests from "./pages/MyRequests";
import History from "./pages/History";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import { useAuth } from "./auth/useAuth";

function RequestsRedirect() {
  const { isAdmin } = useAuth();
  return <Navigate to={isAdmin ? "/admin/requests" : "/my-requests"} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* public */}
      <Route path="/login" element={<Login />} />

      {/* everything in here needs a login */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/books" element={<Books />} />
          <Route path="/history" element={<History />} />
          <Route path="/requests" element={<RequestsRedirect />} />

          {/* admins only */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin/requests" element={<AdminRequests />} />
          </Route>

          {/* normal users only */}
          <Route element={<ProtectedRoute role="user" />}>
            <Route path="/my-requests" element={<MyRequests />} />
          </Route>
        </Route>
      </Route>

      {/* "/" or any unknown URL → Books (which sends you to Login if needed) */}
      <Route path="*" element={<Navigate to="/books" replace />} />
    </Routes>
  );
}