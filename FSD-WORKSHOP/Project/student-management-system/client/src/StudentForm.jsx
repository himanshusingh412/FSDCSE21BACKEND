import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

export const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE'];

// Pass a student to edit it, or an empty object to add a new one
export default function StudentForm({ student, onClose, onSaved }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const editing = Boolean(student._id);

  useEffect(() => dialog.current.showModal(), []);

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.target));
    const body = {
      ...values,
      semester: Number(values.semester),
      cgpa: values.cgpa === '' ? null : Number(values.cgpa),
    };
    setBusy(true);
    setError('');
    try {
      await api(editing ? `/students/${student._id}` : '/students', {
        method: editing ? 'PUT' : 'POST',
        body,
      });
      onSaved(editing ? 'Student updated' : 'Student added');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="form-title">
      <h2 id="form-title">{editing ? 'Edit student' : 'Add student'}</h2>
      <form onSubmit={handleSubmit}>
        <label>
          Roll number
          <input name="rollNo" defaultValue={student.rollNo} maxLength="20" required />
        </label>
        <label>
          Name
          <input name="name" defaultValue={student.name} maxLength="80" required />
        </label>
        <label>
          Email
          <input name="email" type="email" defaultValue={student.email} required />
        </label>
        <div className="row">
          <label>
            Branch
            <select name="branch" defaultValue={student.branch ?? 'CSE'}>
              {BRANCHES.map((branch) => <option key={branch}>{branch}</option>)}
            </select>
          </label>
          <label>
            Semester
            <input name="semester" type="number" min="1" max="8" defaultValue={student.semester} required />
          </label>
          <label>
            CGPA (optional)
            <input name="cgpa" type="number" min="0" max="10" step="0.01" defaultValue={student.cgpa ?? ''} />
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button type="button" onClick={() => dialog.current.close()}>Cancel</button>
          <button className="primary" disabled={busy}>{busy ? 'Saving...' : 'Save student'}</button>
        </div>
      </form>
    </dialog>
  );
}
