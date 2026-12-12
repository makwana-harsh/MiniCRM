import { useEffect, useState } from 'react';
import './App.css';

const API = 'http://localhost:5000/api/leads';
const STATUSES = ['New', 'Contacted', 'Won', 'Lost'];
const EMPTY_FORM = { name: '', email: '', phone: '', status: 'New', follow_up_date: '' };

// Local YYYY-MM-DD string (avoids UTC off-by-one bugs)
const getLocalToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isOverdue = (lead) => {
  if (!lead.follow_up_date) return false;
  if (lead.status === 'Won' || lead.status === 'Lost') return false;
  return lead.follow_up_date < getLocalToday();
};

export default function App() {
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const fetchLeads = async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.append('search', search.trim());
    if (statusFilter !== 'All') params.append('status', statusFilter);
    const res = await fetch(`${API}?${params.toString()}`);
    const data = await res.json();
    setLeads(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    fetchLeads();
  }, [search, statusFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required.');
    if (!form.email.trim() && !form.phone.trim()) return setError('Email or phone is required.');

    const url = editingId ? `${API}/${editingId}` : API;
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, follow_up_date: form.follow_up_date || null }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error || 'Failed to save lead.');

    setForm(EMPTY_FORM);
    setEditingId(null);
    fetchLeads();
  };

  const startEdit = (lead) => {
    setEditingId(lead.id);
    setForm({
      name: lead.name,
      email: lead.email || '',
      phone: lead.phone || '',
      status: lead.status,
      follow_up_date: lead.follow_up_date || '',
    });
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
  };

  return (
    <div className="container">
      <h1>Mini Lead Follow-Up Tracker</h1>

      <form className="card form-grid" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit Lead' : 'Add Lead'}</h2>
        {error && <p className="error">{error}</p>}
        <input placeholder="Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} />
        <div className="actions">
          <button type="submit">{editingId ? 'Save Changes' : 'Add Lead'}</button>
          {editingId && <button type="button" className="secondary" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <div className="filters">
        <input placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <table className="card">
        <thead>
          <tr>
            <th>Name</th><th>Contact</th><th>Status</th><th>Follow-up</th><th>Action</th>
          </tr>
        </thead>
        <tbody>
          {leads.length === 0 ? (
            <tr><td colSpan="5" style={{ textAlign: 'center' }}>No leads found.</td></tr>
          ) : leads.map((lead) => {
            const overdue = isOverdue(lead);
            return (
              <tr key={lead.id} className={overdue ? 'overdue-row' : ''}>
                <td>{lead.name}</td>
                <td>{[lead.email, lead.phone].filter(Boolean).join(' / ')}</td>
                <td><span className={`badge ${lead.status.toLowerCase()}`}>{lead.status}</span></td>
                <td>
                  {lead.follow_up_date || '—'}
                  {overdue && <span className="overdue-tag">OVERDUE</span>}
                </td>
                <td><button onClick={() => startEdit(lead)}>Edit</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}