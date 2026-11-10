import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Books from "./pages/Books";
import Requests from "./pages/Requests";
import History from "./pages/History";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

export default function App() {
  return (
    <Routes>
      {/* public */}
      <Route path="/login" element={<Login />} />

      {/* everything in here needs a login */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/books" element={<Books />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/history" element={<History />} />
        </Route>
      </Route>

      {/* "/" or any unknown URL → Books (which sends you to Login if needed) */}
      <Route path="*" element={<Navigate to="/books" replace />} />
    </Routes>
  );
}