import BookCard from './BookCard';

function BookList({ books, onDelete }) {
    if (books.length === 0) {
        return <p className="empty">No books available.</p>;
    }

    return (
        <ul className="book-list">
            {books.map((book) => (
                <BookCard key={book.id} book={book} onDelete={onDelete} />
            ))}
        </ul>
    );
}

export default BookList;