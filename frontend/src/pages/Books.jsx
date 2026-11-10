import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import BookForm from "../components/BookForm";
import "./Books.css";

// Only send the fields that actually changed (PATCH + exclude_unset on the backend)
function changedFields(original, updated) {
  return Object.fromEntries(
    Object.entries(updated).filter(([key, value]) => value !== original[key])
  );
}

export default function Books() {
  const { api, isAdmin } = useAuth();

  // ---- data ----
  const [books, setBooks] = useState(null);                  // null = not loaded yet
  const [pendingBookIds, setPendingBookIds] = useState(new Set());
  const [loadError, setLoadError] = useState("");

  // ---- search ----
  const [search, setSearch] = useState("");   // what's typed in the box (updates every keystroke)
  const [query, setQuery] = useState("");     // what we actually search for (updates after a pause)

  // ---- feedback ----
  const [notice, setNotice] = useState(null);                // { type, text }
  const [busyIds, setBusyIds] = useState(new Set());         // books with an action in flight

  // ---- admin form: null = closed, "new" = adding, a book object = editing that book ----
  const [editing, setEditing] = useState(null);

  // Debounce: wait 300 ms after the last keystroke before searching
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);       // a new keystroke cancels the old timer
  }, [search]);

  // Load books (+ my pending requests, for normal users).
  // isCurrent() lets the effect ignore answers that arrive too late (race conditions).
  const load = useCallback(
    async (isCurrent = () => true) => {
      try {
        const path = query ? `/books?q=${encodeURIComponent(query)}` : "/books";
        const [bookList, myRequests] = await Promise.all([
          api(path),
          isAdmin ? Promise.resolve([]) : api("/requests"),
        ]);
        if (!isCurrent()) return;

        setBooks(bookList);
        setPendingBookIds(
          new Set(myRequests.filter((r) => r.status === "pending").map((r) => r.book_id))
        );
        setLoadError("");
      } catch (err) {
        if (isCurrent()) setLoadError(err.message);
      }
    },
    [api, isAdmin, query]
  );

  // Runs on first render, and again whenever `load` changes (i.e. when `query` changes)
  useEffect(() => {
    let current = true;
    load(() => current);
    return () => {
      current = false;     // this run is now stale; ignore its answer
    };
  }, [load]);

  // Sets are compared by identity, so build a NEW Set for React to notice the change
  function setBusy(id, isBusy) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (isBusy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  // Shared wrapper for card buttons: busy state → call → message → refresh
  async function runAction(id, action, successText) {
    setNotice(null);
    setBusy(id, true);
    try {
      await action();
      setNotice({ type: "success", text: successText });
      await load();
    } catch (err) {
      // 401 never gets here visibly: AuthProvider already logged out and we're redirecting.
      // 403, 404, 409, 422… show the backend's message and stay on the page.
      setNotice({ type: "error", text: err.message });
      if (err.status === 409 || err.status === 404) await load();   // our screen was out of date
    } finally {
      setBusy(id, false);
    }
  }

  // ---- user action ----
  function requestBook(book) {
    runAction(
      book.id,
      () => api("/requests", { method: "POST", body: { book_id: book.id } }),
      `Requested “${book.title}”. An admin will review it.`
    );
  }

  // ---- admin actions ----
  // These THROW on failure (no try/catch) so BookForm can show the error inside the form.
  async function createBook(data) {
    const created = await api("/books", { method: "POST", body: data });
    setEditing(null);
    setNotice({ type: "success", text: `Added “${created.title}”.` });
    await load();
  }

  async function updateBook(book, data) {
    const changes = changedFields(book, data);
    if (Object.keys(changes).length === 0) {
      setEditing(null);                     // nothing changed: just close
      return;
    }
    const updated = await api(`/books/${book.id}`, { method: "PATCH", body: changes });
    setEditing(null);
    setNotice({ type: "success", text: `Saved “${updated.title}”.` });
    await load();
  }

  function deleteBook(book) {
    const ok = window.confirm(
      `Delete “${book.title}” by ${book.author}?\n\nThis can't be undone.`
    );
    if (!ok) return;

    if (editing?.id === book.id) setEditing(null);
    runAction(
      book.id,
      () => api(`/books/${book.id}`, { method: "DELETE" }),
      `Deleted “${book.title}”.`
    );
  }

  // ---- the Request button, with every "disabled" rule in one place ----
  function renderRequestButton(book) {
    if (pendingBookIds.has(book.id)) {
      return <button className="btn secondary" disabled>Requested ✓</button>;
    }
    if (book.copies === 0) {
      return <button className="btn" disabled>Unavailable</button>;
    }
    const busy = busyIds.has(book.id);
    return (
      <button className="btn" onClick={() => requestBook(book)} disabled={busy}>
        {busy ? "Requesting…" : "Request"}
      </button>
    );
  }

  // ================= what to show =================

  // First load: nothing to show yet
  if (books === null) {
    if (loadError) {
      return (
        <div className="notice error">
          Couldn't load books: {loadError}{" "}
          <button className="btn secondary" onClick={() => load()}>Try again</button>
        </div>
      );
    }
    return <p className="muted">Loading books…</p>;
  }

  const isSearching = search.trim() !== query;

  return (
    <div>
      <div className="page-header">
        <h1>Books</h1>
        <span className="muted">
          {isSearching ? "Searching…" : `${books.length} ${query ? "found" : "titles"}`}
          {isAdmin && " · admin view"}
        </span>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search by title or author"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search books"
        />
        {isAdmin && editing === null && (
          <button className="btn" onClick={() => setEditing("new")}>+ Add book</button>
        )}
      </div>

      {notice && <p className={`notice ${notice.type}`}>{notice.text}</p>}

      {/* Had data, but a refresh failed: keep the grid, show a banner */}
      {loadError && (
        <p className="notice error">
          Couldn't refresh: {loadError}{" "}
          <button className="btn secondary" onClick={() => load()}>Retry</button>
        </p>
      )}

      {editing === "new" && (
        <div className="panel">
          <h2>Add a book</h2>
          <BookForm
            key="new"
            submitLabel="Add book"
            onSubmit={createBook}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {books.length === 0 ? (
        <div className="empty-state">
          {query ? (
            <>
              <p>No books match “{query}”.</p>
              <button className="btn secondary" onClick={() => setSearch("")}>Clear search</button>
            </>
          ) : (
            <p>
              No books in the library yet.
              {isAdmin && " Use “+ Add book” to add the first one."}
            </p>
          )}
        </div>
      ) : (
        <div className="book-grid">
          {books.map((book) => {
            // Admin is editing THIS book: show the form in place of the card
            if (editing?.id === book.id) {
              return (
                <article key={book.id} className="book-card editing">
                  <BookForm
                    key={book.id}
                    initialValues={book}
                    submitLabel="Save changes"
                    onSubmit={(data) => updateBook(book, data)}
                    onCancel={() => setEditing(null)}
                  />
                </article>
              );
            }

            const busy = busyIds.has(book.id);
            const noCopies = book.copies === 0;

            return (
              <article key={book.id} className={`book-card ${busy ? "busy" : ""}`}>
                <h3>{book.title}</h3>
                <p className="author">{book.author}</p>
                <p className={`copies ${noCopies ? "none" : ""}`}>
                  {noCopies ? "No copies available" : `${book.copies} available`}
                </p>

                {isAdmin ? (
                  <div className="card-actions">
                    <button className="btn secondary" onClick={() => setEditing(book)} disabled={busy}>
                      Edit
                    </button>
                    <button className="btn danger" onClick={() => deleteBook(book)} disabled={busy}>
                      {busy ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                ) : (
                  renderRequestButton(book)
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}