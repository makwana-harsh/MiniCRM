// import { useEffect, useState } from 'react';
// import { Plus, Search } from 'lucide-react';
// import LeadDetail from './components/LeadDetail';
// import LeadForm from './components/LeadForm';
// import './App.css';

// const API = 'http://localhost:5000/api/leads';
// const STATUSES = ['All', 'New', 'Contacted', 'Won', 'Lost'];

// const getLocalToday = () => {
//   const d = new Date();
//   return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// };

// const isOverdue = (lead) => {
//   if (!lead.follow_up_date) return false;
//   if (lead.status === 'Won' || lead.status === 'Lost') return false;
//   return lead.follow_up_date < getLocalToday();
// };

// export default function App() {
//   const [leads, setLeads] = useState([]);
//   const [search, setSearch] = useState('');
//   const [statusFilter, setStatusFilter] = useState('All');
//   const [selectedLead, setSelectedLead] = useState(null);
//   const [formState, setFormState] = useState({ open: false, lead: null });

//   const fetchLeads = async () => {
//     const params = new URLSearchParams();
//     if (search.trim()) params.append('search', search.trim());
//     if (statusFilter !== 'All') params.append('status', statusFilter);
//     const res = await fetch(`${API}?${params.toString()}`);
//     const data = await res.json();
//     setLeads(Array.isArray(data) ? data : []);
//   };

//   useEffect(() => {
//     fetchLeads();
//   }, [search, statusFilter]);

//   const handleSave = async (payload, id) => {
//     const res = await fetch(id ? `${API}/${id}` : API, {
//       method: id ? 'PUT' : 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(payload),
//     });
//     const data = await res.json();
//     if (!res.ok) return data.error || 'Error saving lead.';

//     await fetchLeads();
//     setFormState({ open: false, lead: null });
//     setSelectedLead(id ? data : null);
//     return null;
//   };

//   const handleDelete = async (id) => {
//     await fetch(`${API}/${id}`, { method: 'DELETE' });
//     setSelectedLead(null);
//     fetchLeads();
//   };

//   if (formState.open) {
//     return (
//       <LeadForm
//         initialData={formState.lead}
//         onSave={handleSave}
//         onCancel={() => setFormState({ open: false, lead: null })}
//       />
//     );
//   }

//   if (selectedLead) {
//     return (
//       <LeadDetail
//         lead={selectedLead}
//         isOverdue={isOverdue(selectedLead)}
//         onBack={() => setSelectedLead(null)}
//         onEdit={(lead) => setFormState({ open: true, lead })}
//         onDelete={handleDelete}
//       />
//     );
//   }

//   return (
//     <div className="container">
//       <h1>Leads</h1>

//       <div className="search-filter-bar">
//         <div className="search-box">
//           <Search size={16} />
//           <input placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
//         </div>
//         <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
//           {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
//         </select>
//       </div>

//       <div className="card-list">
//         {leads.length === 0 ? (
//           <p className="empty">No leads found.</p>
//         ) : leads.map((lead) => {
//           const overdue = isOverdue(lead);
//           return (
//             <div
//               key={lead.id}
//               className={`lead-card ${overdue ? 'overdue-card' : ''}`}
//               onClick={() => setSelectedLead(lead)}
//             >
//               <div className="card-header">
//                 <strong>{lead.name}</strong>
//                 <span className={`badge ${lead.status.toLowerCase()}`}>{lead.status}</span>
//               </div>
//               <div className="card-sub">
//                 <span>{lead.follow_up_date ? `Follow-up: ${lead.follow_up_date}` : 'No follow-up date'}</span>
//                 {overdue && <span className="overdue-tag">OVERDUE</span>}
//               </div>
//             </div>
//           );
//         })}
//       </div>

//       <button className="fab" title="Add Lead" onClick={() => setFormState({ open: true, lead: null })}>
//         <Plus size={26} />
//       </button>
//     </div>
//   );
// }

import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import LeadDetail from './components/LeadDetail';
import LeadForm from './components/LeadForm';
import './App.css';

const API = 'http://localhost:5000/api/leads';
const STATUSES = ['All', 'New', 'Contacted', 'Won', 'Lost'];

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedLead, setSelectedLead] = useState(null);
  const [formState, setFormState] = useState({ open: false, lead: null });

  const fetchLeads = useCallback(async (signal) => {
    try {
      setError('');
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'All') params.append('status', statusFilter);

      const res = await fetch(`${API}?${params.toString()}`, { signal });
      if (!res.ok) throw new Error('Failed to load leads.');
      const data = await res.json();
      setLeads(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    fetchLeads(controller.signal);
    return () => controller.abort();
  }, [fetchLeads]);

  const handleSave = async (payload, id) => {
    try {
      const res = await fetch(id ? `${API}/${id}` : API, {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return data.error || 'Error saving lead.';

      await fetchLeads();
      setFormState({ open: false, lead: null });
      setSelectedLead(id ? data : null);
      return null;
    } catch {
      return 'Network error while saving lead.';
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete lead.');
      setSelectedLead(null);
      fetchLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  if (formState.open) {
    return (
      <LeadForm
        initialData={formState.lead}
        onSave={handleSave}
        onCancel={() => setFormState({ open: false, lead: null })}
      />
    );
  }

  if (selectedLead) {
    return (
      <LeadDetail
        lead={selectedLead}
        isOverdue={isOverdue(selectedLead)}
        onBack={() => setSelectedLead(null)}
        onEdit={(lead) => setFormState({ open: true, lead })}
        onDelete={handleDelete}
      />
    );
  }

  return (
    <div className="container">
      <h1>Leads</h1>

      <div className="search-filter-bar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="empty">Loading...</p>
      ) : (
        <div className="card-list">
          {leads.length === 0 ? (
            <p className="empty">No leads found.</p>
          ) : leads.map((lead) => {
            const overdue = isOverdue(lead);
            return (
              <div
                key={lead.id}
                className={`lead-card ${overdue ? 'overdue-card' : ''}`}
                onClick={() => setSelectedLead(lead)}
              >
                <div className="card-header">
                  <strong>{lead.name}</strong>
                  <span className={`badge ${lead.status.toLowerCase()}`}>{lead.status}</span>
                </div>
                <div className="card-sub">
                  <span>{lead.follow_up_date ? `Follow-up: ${lead.follow_up_date}` : 'No follow-up date'}</span>
                  {overdue && <span className="overdue-tag">OVERDUE</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button className="fab" title="Add Lead" onClick={() => setFormState({ open: true, lead: null })}>
        <Plus size={26} />
      </button>
    </div>
  );
}