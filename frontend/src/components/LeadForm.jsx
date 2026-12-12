import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

const STATUSES = ['New', 'Contacted', 'Won', 'Lost'];

export default function LeadForm({ initialData, onSave, onCancel }) {
  const [form, setForm] = useState(
    initialData
      ? {
          name: initialData.name,
          email: initialData.email || '',
          phone: initialData.phone || '',
          status: initialData.status,
          follow_up_date: initialData.follow_up_date || '',
        }
      : { name: '', email: '', phone: '', status: 'New', follow_up_date: '' }
  );
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required.');
    if (!form.email.trim() && !form.phone.trim()) return setError('Email or phone is required.');

    const errMsg = await onSave({ ...form, follow_up_date: form.follow_up_date || null }, initialData?.id);
    if (errMsg) setError(errMsg);
  };

  return (
    <div className="full-page">
      <div className="top-bar">
        <button className="icon-btn" onClick={onCancel}><ArrowLeft size={18} /> Back</button>
      </div>

      <form className="form-card" onSubmit={handleSubmit}>
        <h2>{initialData ? 'Edit Lead' : 'Add New Lead'}</h2>
        {error && <p className="error">{error}</p>}

        <label>Name *
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
        </label>
        <label>Email
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </label>
        <label>Phone
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="555-0100" />
        </label>
        <label>Status
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>Follow-up Date
          <input type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} />
        </label>

        <div className="btn-group">
          <button type="submit">{initialData ? 'Save Changes' : 'Create Lead'}</button>
          <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}