import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HelpCircle,
  LayoutDashboard,
  Plus,
  Search,
  SlidersHorizontal,
  UsersRound,
} from 'lucide-react';
import LeadDetail from './components/LeadDetail';
import LeadForm from './components/LeadForm';
import './App.css';

const API = 'http://localhost:5000/api/leads';
const PAGE_SIZE = 8;
const STATUSES = ['All', 'New', 'Contacted', 'Won', 'Lost'];
const PIPELINE_STATUSES = ['New', 'Contacted', 'Won', 'Lost'];

const getLocalToday = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const isOverdue = (lead) => (
  Boolean(lead.follow_up_date)
  && lead.status !== 'Won'
  && lead.status !== 'Lost'
  && lead.follow_up_date < getLocalToday()
);

const formatDate = (date) => {
  if (!date) return 'No date set';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })
    .format(new Date(`${date}T00:00:00`));
};

const getInitials = (name = '') => name
  .trim()
  .split(/\s+/)
  .slice(0, 2)
  .map((part) => part[0])
  .join('')
  .toUpperCase();

export default function App() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [followUpsOnly, setFollowUpsOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeNav, setActiveNav] = useState('overview');
  const [selectedLead, setSelectedLead] = useState(null);
  const [formState, setFormState] = useState({ open: false, lead: null });

  const fetchLeads = useCallback(async (signal) => {
    try {
      setError('');
      const res = await fetch(API, { signal });
      if (!res.ok) throw new Error('Failed to load leads.');
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('The server returned an invalid lead list.');
      setLeads(data);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => fetchLeads(controller.signal));
    return () => controller.abort();
  }, [fetchLeads]);

  const metrics = useMemo(() => {
    const overdue = leads.filter(isOverdue).length;
    const active = leads.filter((lead) => lead.status === 'New' || lead.status === 'Contacted').length;
    const won = leads.filter((lead) => lead.status === 'Won').length;
    const decided = leads.filter((lead) => lead.status === 'Won' || lead.status === 'Lost').length;

    return {
      total: leads.length,
      active,
      won,
      overdue,
      conversion: decided ? Math.round((won / decided) * 100) : 0,
    };
  }, [leads]);

  const pipeline = useMemo(() => PIPELINE_STATUSES.map((status) => ({
    status,
    count: leads.filter((lead) => lead.status === status).length,
  })), [leads]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesSearch = !query
        || [lead.name, lead.email, lead.phone].some((value) => value?.toLowerCase().includes(query));
      const matchesStatus = statusFilter === 'All' || lead.status === statusFilter;
      const matchesFollowUps = !followUpsOnly
        || (lead.status !== 'Won' && lead.status !== 'Lost' && Boolean(lead.follow_up_date));
      return matchesSearch && matchesStatus && matchesFollowUps;
    });
  }, [followUpsOnly, leads, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const activePage = Math.min(currentPage, pageCount);
  const pageNumbers = Array.from(
    { length: Math.min(pageCount, 5) },
    (_, index) => {
      if (pageCount <= 5 || activePage <= 3) return index + 1;
      if (activePage >= pageCount - 2) return pageCount - 4 + index;
      return activePage - 2 + index;
    },
  );
  const paginatedLeads = filteredLeads.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  const firstVisibleLead = filteredLeads.length ? (activePage - 1) * PAGE_SIZE + 1 : 0;
  const lastVisibleLead = Math.min(activePage * PAGE_SIZE, filteredLeads.length);

  const followUps = useMemo(() => leads
    .filter((lead) => lead.follow_up_date && lead.status !== 'Won' && lead.status !== 'Lost')
    .sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date))
    .slice(0, 5), [leads]);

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
      await fetchLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const navigate = (section) => {
    setActiveNav(section);
    if (section === 'follow-ups') {
      setFollowUpsOnly(true);
      setStatusFilter('All');
      setCurrentPage(1);
    } else {
      setFollowUpsOnly(false);
      setCurrentPage(1);
    }
    if (section !== 'overview') {
      document.getElementById('lead-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openNewLead = () => setFormState({ open: true, lead: null });
  const closeDialog = () => {
    setFormState({ open: false, lead: null });
    setSelectedLead(null);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => navigate('overview')}>
          <span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span>
          <span>myCRM</span>
        </a>

        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><strong>Northstar Studio</strong><small>Workspace</small></span>
          <span className="workspace-chevron">⌄</span>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={activeNav === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('overview')}>
            <LayoutDashboard size={18} /> Overview
          </button>
          <button className={activeNav === 'leads' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('leads')}>
            <UsersRound size={18} /> Leads <span className="nav-count">{leads.length}</span>
          </button>
          <button className={activeNav === 'follow-ups' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('follow-ups')}>
            <CalendarDays size={18} /> Follow-ups
            {metrics.overdue > 0 && <span className="nav-count nav-count-alert">{metrics.overdue}</span>}
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Activity size={17} /></span>
            <strong>Keep your pipeline moving</strong>
            <p>A quick follow-up today can make all the difference.</p>
            <button onClick={() => navigate('follow-ups')}>View follow-ups <ArrowRight size={14} /></button>
          </div>
          <button className="help-link"><HelpCircle size={17} /> Help & support</button>
          <div className="profile">
            <span className="profile-avatar">HM</span>
            <span className="profile-copy"><strong>Harsh Makwana</strong><small>Administrator</small></span>
            <span className="profile-more">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-actions">
            <span className="today-label">{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</span>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button>
            <span className="topbar-avatar">HM</span>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">YOUR BUSINESS AT A GLANCE</p>
              <h1>Good morning, Harsh <span className="wave">✦</span></h1>
              <p className="welcome-subtitle">Here’s what’s happening with your leads today.</p>
            </div>
            <button className="primary-button" onClick={openNewLead}><Plus size={18} /> Add new lead</button>
          </section>

          {error && <div className="error-banner" role="alert">{error}</div>}

          <section className="stats-grid" aria-label="Lead statistics">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Total leads</span><span className="stat-icon stat-icon-blue"><UsersRound size={18} /></span></div>
              <div className="stat-value">{loading ? '—' : metrics.total}</div>
              <p className="stat-footnote">All leads in your workspace</p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Active pipeline</span><span className="stat-icon stat-icon-violet"><BriefcaseBusiness size={18} /></span></div>
              <div className="stat-value">{loading ? '—' : metrics.active}</div>
              <p className="stat-footnote">New and contacted leads</p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Deals won</span><span className="stat-icon stat-icon-green"><CheckCircle2 size={18} /></span></div>
              <div className="stat-value">{loading ? '—' : metrics.won}</div>
              <p className="stat-footnote">{metrics.conversion}% win rate <span>of decided leads</span></p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Overdue follow-ups</span><span className="stat-icon stat-icon-amber"><Clock3 size={18} /></span></div>
              <div className="stat-value">{loading ? '—' : metrics.overdue}</div>
              <p className="stat-footnote">{metrics.overdue ? 'Needs your attention' : 'You’re all caught up'}</p>
            </article>
          </section>

          <section className="insights-grid">
            <article className="panel pipeline-panel">
              <div className="panel-heading">
                <div><h2>Pipeline overview</h2><p>Lead distribution by status</p></div>
                <button className="subtle-button" onClick={() => navigate('leads')}>View all <ArrowRight size={15} /></button>
              </div>
              <div className="pipeline-total"><strong>{loading ? '—' : metrics.total}</strong><span>leads in pipeline</span></div>
              <div className="pipeline-track" aria-label="Lead distribution">
                {pipeline.map(({ status, count }) => (
                  <span key={status} className={`pipeline-segment ${status.toLowerCase()}`} style={{ width: `${metrics.total ? (count / metrics.total) * 100 : 0}%` }} title={`${status}: ${count}`} />
                ))}
              </div>
              <div className="pipeline-legend">
                {pipeline.map(({ status, count }) => (
                  <div className="legend-item" key={status}>
                    <span className={`legend-dot ${status.toLowerCase()}`} />
                    <span>{status}</span>
                    <strong>{loading ? '—' : count}</strong>
                  </div>
                ))}
              </div>
              <div className="pipeline-note"><span className="note-dot" /> Win rate <strong>{metrics.conversion}%</strong><span className="note-divider">·</span> based on closed leads</div>
            </article>

            <article className="panel followup-panel">
              <div className="panel-heading">
                <div><h2>Upcoming follow-ups</h2><p>Your next conversations</p></div>
                <button className="text-button" onClick={() => navigate('follow-ups')}>See all</button>
              </div>
              {loading ? <p className="panel-empty">Loading follow-ups…</p> : followUps.length ? (
                <div className="followup-list">
                  {followUps.map((lead) => (
                    <button className="followup-item" key={lead.id} onClick={() => setSelectedLead(lead)}>
                      <span className={`followup-avatar avatar-${(lead.name?.charCodeAt(0) || 0) % 5}`}>{getInitials(lead.name)}</span>
                      <span className="followup-copy"><strong>{lead.name}</strong><small>{lead.email || lead.phone || 'Contact details unavailable'}</small></span>
                      <span className={`followup-date ${isOverdue(lead) ? 'is-overdue' : ''}`}>{isOverdue(lead) ? 'Overdue' : formatDate(lead.follow_up_date)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="panel-empty"><span className="empty-calendar"><CalendarDays size={22} /></span><strong>No follow-ups scheduled</strong><span>Add a date to keep your next steps on track.</span></div>
              )}
            </article>
          </section>

          <section className="panel leads-panel" id="lead-list">
            <div className="leads-heading">
              <div><h2>{followUpsOnly ? 'Follow-up queue' : 'Your leads'}</h2><p>{followUpsOnly ? 'Leads with a follow-up date' : 'Manage and track your prospects'}</p></div>
              <button className="outline-button" onClick={openNewLead}><Plus size={16} /> Add lead</button>
            </div>
            <div className="table-toolbar">
              <div className="search-field"><Search size={17} /><input aria-label="Search leads" placeholder="Search leads..." value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} /><kbd>⌘ K</kbd></div>
              <div className="table-filters">
                <label className="filter-control"><SlidersHorizontal size={15} /><span className="filter-label">Status</span>
                  <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }}>
                    {STATUSES.map((status) => <option key={status} value={status}>{status === 'All' ? 'All statuses' : status}</option>)}
                  </select>
                </label>
              </div>
            </div>
            <div className="table-wrap">
              <table className="leads-table">
                <thead><tr><th>LEAD</th><th>STATUS</th><th>FOLLOW-UP</th><th>CONTACT</th><th aria-label="Actions" /></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="table-message" colSpan="5">Loading your leads…</td></tr>
                  ) : filteredLeads.length ? paginatedLeads.map((lead, index) => (
                    <tr key={lead.id} onDoubleClick={() => setSelectedLead(lead)}>
                      <td><button className="lead-name-cell" onClick={() => setSelectedLead(lead)}><span className={`lead-avatar avatar-${index % 5}`}>{getInitials(lead.name)}</span><span className="lead-name-copy"><strong>{lead.name}</strong><small>{lead.email || 'No email address'}</small></span></button></td>
                      <td><span className={`status-badge ${lead.status.toLowerCase()}`}><i />{lead.status}</span></td>
                      <td><span className={isOverdue(lead) ? 'date-cell overdue-date' : 'date-cell'}>{lead.follow_up_date ? formatDate(lead.follow_up_date) : '—'}</span>{isOverdue(lead) && <span className="overdue-label">OVERDUE</span>}</td>
                      <td className="contact-cell">{lead.phone || '—'}</td>
                      <td><button className="row-action" aria-label={`View ${lead.name}`} onClick={() => setSelectedLead(lead)}>···</button></td>
                    </tr>
                  )) : (
                    <tr><td className="table-message" colSpan="5">{leads.length ? 'No leads match your filters.' : 'No leads yet. Add your first lead to get started.'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Showing <strong>{firstVisibleLead}–{lastVisibleLead}</strong> of <strong>{filteredLeads.length}</strong> leads</span>
              {filteredLeads.length > PAGE_SIZE && (
                <nav className="pagination" aria-label="Lead pagination">
                  <button className="page-button page-arrow" aria-label="Previous page" disabled={activePage === 1} onClick={() => setCurrentPage(activePage - 1)}><ChevronLeft size={14} /></button>
                  {pageNumbers.map((page) => (
                    <button
                      className={page === activePage ? 'page-button current' : 'page-button'}
                      key={page}
                      aria-label={`Page ${page}`}
                      aria-current={page === activePage ? 'page' : undefined}
                      onClick={() => setCurrentPage(page)}
                    >{page}</button>
                  ))}
                  <button className="page-button page-arrow" aria-label="Next page" disabled={activePage === pageCount} onClick={() => setCurrentPage(activePage + 1)}><ChevronRight size={14} /></button>
                </nav>
              )}
            </div>
          </section>

          <footer className="dashboard-footer"><span>myCRM <span className="footer-dot">·</span> A clearer view of your customer relationships.</span><span>All changes saved</span></footer>
        </div>
      </main>

      {(formState.open || selectedLead) && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
          <div className="modal-window" role="dialog" aria-modal="true" aria-label={formState.open ? (formState.lead ? 'Edit lead' : 'Add lead') : 'Lead details'}>
            {formState.open ? (
              <LeadForm
                initialData={formState.lead}
                onSave={handleSave}
                onCancel={closeDialog}
              />
            ) : (
              <LeadDetail
                lead={selectedLead}
                isOverdue={isOverdue(selectedLead)}
                onBack={closeDialog}
                onEdit={(lead) => setFormState({ open: true, lead })}
                onDelete={handleDelete}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
