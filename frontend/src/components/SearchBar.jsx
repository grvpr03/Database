function SearchBar({ searchTerm, onSearchChange }) {
    return (
        <div className="search-bar">
            <label htmlFor="search">Search</label>
            <input
                id="search"
                type="text"
                placeholder="Search by title or author"
                value={searchTerm}
                onChange={(event) => onSearchChange(event.target.value)}
            />
        </div>
    );
}

export default SearchBar;