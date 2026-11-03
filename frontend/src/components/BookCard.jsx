function BookCard({ book, onDelete }) {
  return (
    <li className="book-card">
      <div>
        <h3>{book.title}</h3>
        <p>{book.author}</p>
      </div>
      <div className="card-actions">
        <span className="copies">{book.copies} copies</span>
        <button
          type="button"
          className="delete-button"
          onClick={() => onDelete(book.id)}
          aria-label={`Delete ${book.title}`}
        >
          Delete
        </button>
      </div>
    </li>
  );
}

export default BookCard;