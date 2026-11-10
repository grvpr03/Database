import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import "./Requests.css";

const FILTERS = ["all", "pending", "approved", "returned", "rejected"];

// Which buttons an admin gets for each status (mirrors the backend's rules)
const ACTIONS = {
  pending: [
    { action: "approve", label: "Approve", className: "btn" },
    { action: "reject", label: "Reject", className: "btn danger" },
  ],
  approved: [
    { action: "return", label: "Mark returned", className: "btn secondary" },
  ],
};

export default function Requests() {
  const { api, isAdmin, user } = useAuth();

  const [requests, setRequests] = useState(null);   // null = loading
  const [bookTitles, setBookTitles] = useState({}); // { 1: "1984", 2: "Animal Farm", ... }
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [reqs, books] = await Promise.all([api("/requests"), api("/books")]);
      setRequests(reqs);
      setBookTitles(Object.fromEntries(books.map((b) => [b.id, b.title])));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(req, action) {
    setNotice(null);
    setBusyId(req.id);
    try {
      const updated = await api(`/requests/${req.id}/${action}`, { method: "POST" });
      setNotice({ type: "success", text: `Request #${req.id} is now ${updated.status}.` });
      await load();
    } catch (err) {
      setNotice({ type: "error", text: `Request #${req.id}: ${err.message}` });
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <p className="notice error">Couldn't load requests: {error}</p>;
  if (requests === null) return <p className="muted">Loading requests…</p>;

  const countFor = (f) =>
    f === "all" ? requests.length : requests.filter((r) => r.status === f).length;

  const visible = (filter === "all" ? requests : requests.filter((r) => r.status === filter))
    .slice()
    .reverse(); // newest first

  return (
    <div>
      <div className="page-header">
        <h1>{isAdmin ? "All requests" : "My requests"}</h1>
        <span className="muted">{requests.length} total</span>
      </div>

      {notice && <p className={`notice ${notice.type}`}>{notice.text}</p>}

      <div className="filters">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`filter ${filter === f ? "active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f} <span className="count">{countFor(f)}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="muted">No {filter === "all" ? "" : filter} requests.</p>
      ) : (
        <div className="table-wrap">
          <table className="requests-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Book</th>
                {isAdmin && <th>User</th>}
                <th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{bookTitles[r.book_id] ?? `Book #${r.book_id}`}</td>
                  {isAdmin && (
                    <td>
                      User #{r.user_id}
                      {r.user_id === user.id && " (you)"}
                    </td>
                  )}
                  <td>
                    <span className={`badge ${r.status}`}>{r.status}</span>
                  </td>
                  {isAdmin && (
                    <td className="actions">
                      {(ACTIONS[r.status] ?? []).map(({ action, label, className }) => (
                        <button
                          key={action}
                          className={className}
                          disabled={busyId === r.id}
                          onClick={() => runAction(r, action)}
                        >
                          {label}
                        </button>
                      ))}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}