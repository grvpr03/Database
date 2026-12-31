import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import RequestsTable from "../components/RequestsTable";
import "./Requests.css";

export default function MyRequests() {
  const { api } = useAuth();

  const [requests, setRequests] = useState(null);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    try {
      setRequests(await api("/requests"));
      setLoadError("");
    } catch (err) {
      setLoadError(err.message);
    }
  }, [api]);

  useEffect(() => {
    load();

    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);   
  }, [load]);

  if (requests === null) {
    if (loadError) {
      return (
        <div className="notice error">
          Couldn't load your requests: {loadError}{" "}
          <button className="btn secondary" onClick={load}>Try again</button>
        </div>
      );
    }
    return <p className="muted">Loading your requests…</p>;
  }

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div>
      <div className="page-header">
        <h1>My requests</h1>
        <span className="muted">
          {pendingCount > 0 ? `${pendingCount} waiting for approval · ` : ""}
          <button className="link" onClick={load}>Refresh</button>
        </span>
      </div>

      {loadError && <p className="notice error">Couldn't refresh: {loadError}</p>}

      <RequestsTable
        requests={requests.slice().reverse()}
        emptyText={
          <>
            You haven't requested any books yet. <Link to="/books">Browse books</Link>
          </>
        }
      />
    </div>
  );
}