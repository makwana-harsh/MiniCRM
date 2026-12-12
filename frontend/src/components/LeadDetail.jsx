import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';

export default function LeadDetail({ lead, isOverdue, onBack, onEdit, onDelete }) {
  return (
    <div className="full-page">
      <div className="top-bar">
        <button className="icon-btn" onClick={onBack}><ArrowLeft size={18} /> Back</button>
        <div className="btn-group">
          <button onClick={() => onEdit(lead)}><Pencil size={16} /> Edit</button>
          <button className="danger" onClick={() => onDelete(lead.id)}><Trash2 size={16} /> Delete</button>
        </div>
      </div>

      <div className={`detail-card ${isOverdue ? 'overdue-card' : ''}`}>
        <div className="card-header">
          <h2>{lead.name}</h2>
          <span className={`badge ${lead.status.toLowerCase()}`}>{lead.status}</span>
        </div>

        {isOverdue && <div className="overdue-banner">Follow-up Overdue</div>}

        <div className="detail-grid">
          <p><strong>Email:</strong> {lead.email || '—'}</p>
          <p><strong>Phone:</strong> {lead.phone || '—'}</p>
          <p><strong>Follow-up Date:</strong> {lead.follow_up_date || '—'}</p>
          <p><strong>Status:</strong> {lead.status}</p>
        </div>
      </div>
    </div>
  );
}