import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import "./Login.css";

export default function Login() {
  const { login, isLoggedIn, isChecking, authMessage} = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      // nothing else to do: AuthProvider saved the user, and this page redirects below
    } catch (err) {
      console.error("Login failed:", err);   // always log the REAL error for yourself
      setError(err.message);                 // show the message to the user
    } finally {
      setSubmitting(false);
    }
  }

  // Still verifying a saved token on page load: show nothing yet (avoids a flash of the form)
  if (isChecking) return null;

  // Where they were trying to go before being sent here (or Books by default)
  const from = location.state?.from?.pathname || "/books";

  // Already logged in: send them on
  if (isLoggedIn) {
    return <Navigate to={from} replace />;
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Library</h1>
        <p className="subtitle">Sign in to borrow books</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        {authMessage && <p className="error" role="status">{authMessage}</p>}
        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}