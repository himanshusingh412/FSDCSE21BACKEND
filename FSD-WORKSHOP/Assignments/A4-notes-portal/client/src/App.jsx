import { useEffect, useState } from 'react';

export default function App() {
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    fetch('/files')
      .then((res) => {
        if (!res.ok) throw new Error('Request failed');
        return res.json();
      })
      .then((files) => {
        setNotes(files);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const visible = notes.filter((file) =>
    file.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <main>
      <h1>FSD Notes Portal</h1>
      <label htmlFor="search">Search notes</label>
      <input
        id="search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {status === 'loading' && <p>Loading notes...</p>}
      {status === 'error' && <p role="alert">Could not load notes. Is the server running?</p>}
      {status === 'ready' && visible.length === 0 && <p>No notes match your search.</p>}

      <ul>
        {visible.map((file) => (
          <li key={file}>
            <span>{file}</span>
            <a href={`/files/${encodeURIComponent(file)}`}>Download</a>
          </li>
        ))}
      </ul>
    </main>
  );
}
