import { useState } from "react";

function AddBookForm({ onAddBook }) {
    const [title, setTitle] = useState("");
    const [author, setAuthor] = useState("");
    const [copies, setCopies] = useState(1);
    const [error, setError] = useState("");

    function handleSubmit(event) {
        event.preventDefault();

        const cleanTitle = title.trim();
        const cleanAuthor = author.trim();
        const copiesNumber = Number(copies);

        if (!cleanTitle || !cleanAuthor) {
            setError("Title and author are required.");
            return;
        }

        if (!cleanTitle || !cleanAuthor) {
            setError("Title and author are required.");
            return;
        }
        if (!Number.isInteger(copiesNumber) || copiesNumber < 0) {
            setError("Copies must be a whole number, 0 or more ");
            return;
        }

        onAdd({ title: cleanTitle, author: cleanAuthor, copies: copiesNumber });

        setTitle("");
        setAuthor("");
        setCopies(1);
        setError("");
    }

    return (
        <form className="add-book-form" onSubmit={handleSubmit}>
            <h3>Add a New Book</h3>

            <label htmlFor="title">Title:</label>
            <input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
            />

            <label htmlFor="author">Author:</label>
            <input
                id="author"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
            />

            <label htmlFor="copies">Copies:</label>
            <input
                id="copies"
                type="number"
                min="0"
                value={copies}
                onChange={(event) => setCopies(event.target.value)}
            />

            {error && <p className="error">{error}</p>}

            <button type="submit">Add Book</button>
        </form>
    );
}

export default AddBookForm;
