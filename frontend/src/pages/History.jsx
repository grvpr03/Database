import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import "./Requests.css";   // reuse the table + filter styles

const STATUSES = ["pending", "approved", "rejected", "returned"];

// The backend saves UTC time but sends it without a timezone, e.g. "2026-11-06T10:15:00".
// Adding "Z" tells JavaScript "this is UTC"; toLocaleString() then shows it in IST.
function formatTime(iso) {
  return new Date(iso.endsWith("Z") ? iso : iso + "Z").toLocaleString();
}

export default function History() {
  const { api, user, isAdmin } = useAuth();

  const [rows, setRows] = useState(null);           // null = loading
  const [requestBook, setRequestBook] = useState({}); // { requestId: "1984", ... }
  const [status, setStatus] = useState("");          // "" = any status
  const [requestId, setRequestId] = useState("");    // "" = any request
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    // Build the query string from the filters, e.g. "?status=approved&request_id=6"
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (requestId) params.set("request_id", requestId);
    const query = params.toString();

    try {
      const [history, requests, books] = await Promise.all([
        api(`/requests/history${query ? `?${query}` : ""}`),
        api("/requests"),
        api("/books"),
      ]);

      // history row → request → book title
      const titles = Object.fromEntries(books.map((b) => [b.id, b.title]));
      setRequestBook(
        Object.fromEntries(requests.map((r) => [r.id, titles[r.book_id] ?? `Book #${r.book_id}`]))
      );
      setRows(history.slice().reverse()); // newest first
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [api, status, requestId]);

  // Runs on first load AND whenever status or requestId changes
  useEffect(() => {
    load();
  }, [load]);

  function clearFilters() {
    setStatus("");
    setRequestId("");
  }

  return (
    <div>
      <div className="page-header">
        <h1>History</h1>
        <span className="muted">{isAdmin ? "All changes" : "Changes to your requests"}</span>
      </div>

      <div className="history-filters">
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Any</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        <label>
          Request #
          <input
            type="number"
            min="1"
            placeholder="Any"
            value={requestId}
            onChange={(e) => setRequestId(e.target.value)}
          />
        </label>

        {(status || requestId) && (
          <button className="btn secondary" onClick={clearFilters}>Clear</button>
        )}
      </div>

      {error && <p className="notice error">Couldn't load history: {error}</p>}

      {rows === null ? (
        <p className="muted">Loading history…</p>
      ) : rows.length === 0 ? (
        <p className="muted">No history matches these filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="requests-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Request</th>
                <th>Book</th>
                <th>Change</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((h) => (
                <tr key={h.id}>
                  <td>{formatTime(h.changed_at)}</td>
                  <td>
                    <button className="link" onClick={() => setRequestId(String(h.request_id))}>
                      #{h.request_id}
                    </button>
                  </td>
                  <td>{requestBook[h.request_id] ?? "—"}</td>
                  <td>
                    {h.from_status ? (
                      <>
                        <span className={`badge ${h.from_status}`}>{h.from_status}</span>
                        {" → "}
                      </>
                    ) : (
                      <span className="muted">created → </span>
                    )}
                    <span className={`badge ${h.to_status}`}>{h.to_status}</span>
                  </td>
                  <td>
                    User #{h.changed_by}
                    {h.changed_by === user.id && " (you)"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}