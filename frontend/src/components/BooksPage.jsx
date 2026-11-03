import { useState } from "react";
import AddBookForm from "./AddBookForm";
import BookList from "./BookList";
import SearchBar from "./SearchBar";
import { mockBooks } from "../data/mockBooks";

function BooksPage() {
    const [books, setBooks] = useState(mockBooks);
    const [searchTerm, setSearchTerm] = useState("");

    function handleAddBook(newBook) {
        const nextId = books.length > 0 ? Math.max(...books.map((b) => b.id)) + 1 : 1;
        setBooks([...books, { ...newBook, id: nextId }]);
    }

    const query = searchTerm.toLowerCase();
    const filteredBooks = books.filter(
        (book) =>
            book.title.toLowerCase().includes(query) ||
            book.author.toLowerCase().includes(query)
    );

    return (
    <section>
      <h2>Books</h2>
      <AddBookForm onAdd={handleAddBook} />
      <SearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />
      <BookList books={filteredBooks} />
    </section>
  );
}

export default BooksPage;