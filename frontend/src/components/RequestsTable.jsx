import "./RequestsTable.css";

export function StatusBadge({ status }) {
  return <span className={`badge ${status}`}>{status}</span>;
}

export default function RequestsTable({
  requests,
  showUser = false,
  showCopies = false,
  actions = null,          
  onAction,
  busyId = null,
  emptyText = "No requests.",
}) {
  if (requests.length === 0) {
    return <p className="muted">{emptyText}</p>;
  }

  const showActions = actions !== null;

  return (
    <div className="table-wrap">
      <table className="requests-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Book</th>
            {showUser && <th>Requested by</th>}
            {showCopies && <th>Copies left</th>}
            <th>Status</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {requests.map((r) => {
            const rowActions = showActions ? actions[r.status] ?? [] : [];
            const busy = busyId === r.id;

            return (
              <tr key={r.id}>
                <td>{r.id}</td>

                <td>
                  <div>{r.book.title}</div>
                  <div className="cell-sub">{r.book.author}</div>
                </td>

                {showUser && (
                  <td>
                    <div>{r.user.name}</div>
                    <div className="cell-sub">{r.user.email}</div>
                  </td>
                )}

                {showCopies && (
                  <td className={r.book.copies === 0 ? "copies-none" : ""}>
                    {r.book.copies}
                  </td>
                )}

                <td>
                  <StatusBadge status={r.status} />
                </td>

                {showActions && (
                  <td>
                    <div className="actions">
                      {rowActions.length === 0 ? (
                        <span className="muted">—</span>
                      ) : (
                        rowActions.map(({ action, label, className }) => (
                          <button
                            key={action}
                            className={className}
                            disabled={busy}
                            onClick={() => onAction(r, action)}
                          >
                            {busy ? "…" : label}
                          </button>
                        ))
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}