import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import RequestsTable from "../components/RequestsTable";
import { useOutletContext } from "react-router-dom";
import "./Requests.css";

const FILTERS = ["pending", "approved", "returned", "rejected", "all"];

const ACTIONS = {
  pending: [
    { action: "approve", label: "Approve", className: "btn" },
    { action: "reject", label: "Reject", className: "btn danger" },
  ],
  approved: [
    { action: "return", label: "Mark returned", className: "btn secondary" },
  ],
};

const DONE_TEXT = { approve: "approved", reject: "rejected", return: "marked as returned" };

export default function AdminRequests() {
  const { api } = useAuth();
  const { setPendingCount } = useOutletContext() ?? {}; 

  const [requests, setRequests] = useState(null);   
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("pending");  
  const [notice, setNotice] = useState(null);       
  const [busyId, setBusyId] = useState(null);       

    const load = useCallback(async () => {
    try {
      const data = await api("/requests");
      setRequests(data);
      setPendingCount?.(data.filter((r) => r.status === "pending").length);
      setLoadError("");
    } catch (err) {
      setLoadError(err.message);
    }
  }, [api, setPendingCount]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(req, action) {
    setNotice(null);
    setBusyId(req.id);
    try {
      await api(`/requests/${req.id}/${action}`, { method: "POST" });
      setNotice({
        type: "success",
        text: `#${req.id}: “${req.book.title}” for ${req.user.name} ${DONE_TEXT[action]}.`,
      });
    } catch (err) {
      setNotice({ type: "error", text: `#${req.id}: ${err.message}` });
    } finally {
      await load();
      setBusyId(null);
    }
  }

  if (requests === null) {
    if (loadError) {
      return (
        <div className="notice error">
          Couldn't load requests: {loadError}{" "}
          <button className="btn secondary" onClick={load}>Try again</button>
        </div>
      );
    }
    return <p className="muted">Loading requests…</p>;
  }

  const countFor = (f) =>
    f === "all" ? requests.length : requests.filter((r) => r.status === f).length;

  const visible = (filter === "all" ? requests : requests.filter((r) => r.status === filter))
    .slice()
    .reverse(); 

  return (
    <div>
      <div className="page-header">
        <h1>All requests</h1>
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

      <RequestsTable
        requests={visible}
        showUser
        showCopies
        actions={ACTIONS}
        onAction={runAction}
        busyId={busyId}
        emptyText={filter === "all" ? "No requests yet." : `No ${filter} requests.`}
      />
    </div>
  );
}