import { useId, useState } from "react";

const EMPTY = { title: "", author: "", copies: 1 };

function BookForm({ initialValues = EMPTY, submitLabel, onSubmit, onCancel }) {
    const id = useId();                                                  

    const [title, setTitle] = useState(initialValues.title);              
    const [author, setAuthor] = useState(initialValues.author);
    const [copies, setCopies] = useState(String(initialValues.copies));
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);                          

    async function handleSubmit(event) {                                 
        event.preventDefault();

        const cleanTitle = title.trim();
        const cleanAuthor = author.trim();
        const copiesNumber = Number(copies);

        if (!cleanTitle || !cleanAuthor) {                                
            setError("Title and author are required.");
            return;
        }
        if (copies === "" || !Number.isInteger(copiesNumber) || copiesNumber < 0) {   
            setError("Copies must be a whole number, 0 or more.");
            return;
        }

        setError("");
        setSaving(true);
        try {
            await onSubmit({ title: cleanTitle, author: cleanAuthor, copies: copiesNumber });
            
        } catch (err) {
            setError(err.message);          
        } finally {
            setSaving(false);
        }
    }

    return (
        <form className="book-form" onSubmit={handleSubmit} noValidate>
            {/* (10) no heading: the parent decides "Add a book" or nothing */}
            <fieldset disabled={saving}>
                <label htmlFor={`${id}-title`}>Title</label>
                <input
                    id={`${id}-title`}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    autoFocus
                />

                <label htmlFor={`${id}-author`}>Author</label>
                <input
                    id={`${id}-author`}
                    value={author}
                    onChange={(event) => setAuthor(event.target.value)}
                />

                <label htmlFor={`${id}-copies`}>Copies</label>
                <input
                    id={`${id}-copies`}
                    type="number"
                    min="0"
                    value={copies}
                    onChange={(event) => setCopies(event.target.value)}
                />
            </fieldset>

            {error && <p className="notice error" role="alert">{error}</p>}

            <div className="form-actions">
                <button type="submit" className="btn" disabled={saving}>
                    {saving ? "Saving…" : submitLabel}
                </button>
                {/* (9) type="button" so it doesn't submit the form */}
                <button type="button" className="btn secondary" onClick={onCancel} disabled={saving}>
                    Cancel
                </button>
            </div>
        </form>
    );
}

export default BookForm;