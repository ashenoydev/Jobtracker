import { useState } from 'react';
import type { Internship, InternshipStatus, InterviewRound, WorkplaceType } from '../types/job';
import { statusColors, statusLabels, getStatusTextColor } from '../config/theme';
import { InterviewRoundsModal } from './InterviewRoundsModal';
import { AddInternshipModal } from './AddInternshipModal';
import { EditInternshipModal } from './EditInternshipModal';

interface InternshipTrackerViewProps {
  internships: Internship[];
  userName: string;
  onAddInternship: (data: {
    company: string;
    role: string;
    stipend?: string;
    duration?: string;
    location?: string;
    workplaceType?: WorkplaceType;
    deadline?: string;
    url?: string;
    resumeVersion?: string;
    status: InternshipStatus;
    notes?: string;
  }) => Promise<void>;
  onUpdateStatus: (id: string, newStatus: InternshipStatus) => Promise<void>;
  onUpdateRounds: (id: string, rounds: InterviewRound[]) => Promise<void>;
  onUpdateInternship?: (
    id: string,
    data: {
      company: string;
      role: string;
      stipend?: string;
      duration?: string;
      location?: string;
      workplaceType?: WorkplaceType;
      deadline?: string;
      url?: string;
      status?: InternshipStatus;
    }
  ) => Promise<void>;
  onArchiveInternship?: (id: string, archived: boolean) => Promise<void>;
  onDeleteInternship: (id: string) => Promise<void>;
}

const STATUS_ORDER: InternshipStatus[] = [
  'saved',
  'applied',
  'not_applied',
  'interview',
  'selected',
  'not_selected',
];

const workplaceBadges: Record<WorkplaceType, { bg: string; color: string }> = {
  Remote: { bg: '#4B5563', color: '#FFFFFF' },
  Hybrid: { bg: '#DB2777', color: '#FFFFFF' },
  'On-site': { bg: '#0284C7', color: '#FFFFFF' },
};

export function InternshipTrackerView({
  internships,
  userName,
  onAddInternship,
  onUpdateStatus,
  onUpdateRounds,
  onUpdateInternship,
  onArchiveInternship,
  onDeleteInternship,
}: InternshipTrackerViewProps) {
  const isAdithya = userName.toLowerCase() === 'adithya';
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'excel' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 640 ? 'cards' : 'excel'
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingInternship, setEditingInternship] = useState<Internship | null>(null);
  const [roundsModalInternship, setRoundsModalInternship] = useState<Internship | null>(null);

  const getFollowUpDays = (updatedAt?: string, createdAt?: string): number | null => {
    const dateStr = updatedAt || createdAt;
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const diffMs = Date.now() - date.getTime();
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  };

  // Only show active (non-archived) internships
  const activeInternships = internships.filter(
    (item) => !item.archived && item.status !== 'not_selected'
  );

  // Filter internships by search and status
  const filteredInternships = activeInternships.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchCompany = item.company?.toLowerCase().includes(q);
      const matchRole = item.role?.toLowerCase().includes(q);
      const matchLocation = item.location?.toLowerCase().includes(q);
      const matchStipend = item.stipend?.toLowerCase().includes(q);
      const matchDuration = item.duration?.toLowerCase().includes(q);
      const matchResume = item.resumeVersion?.toLowerCase().includes(q);
      const matchNotes = item.notes?.toLowerCase().includes(q);
      if (!matchCompany && !matchRole && !matchLocation && !matchStipend && !matchDuration && !matchResume && !matchNotes) {
        return false;
      }
    }

    return true;
  });

  // Export to CSV
  const handleExportCSV = () => {
    const list = filteredInternships.length > 0 ? filteredInternships : activeInternships;
    if (list.length === 0) {
      alert('No internship applications to export.');
      return;
    }

    const headers = [
      'Company',
      'Role',
      'Stipend',
      'Duration',
      'Location',
      'Workplace Type',
      'Deadline',
      'Status',
      'Resume Version',
      'Application URL',
      'Notes',
      'Created At',
    ];

    const escapeCsv = (val?: string) => {
      if (!val) return '""';
      const clean = String(val).replace(/"/g, '""');
      return `"${clean}"`;
    };

    const rows = list.map((item) => [
      escapeCsv(item.company),
      escapeCsv(item.role),
      escapeCsv(item.stipend || ''),
      escapeCsv(item.duration || ''),
      escapeCsv(item.location || ''),
      escapeCsv(item.workplaceType || 'Remote'),
      escapeCsv(item.deadline || ''),
      escapeCsv(statusLabels[item.status] || 'Saved'),
      escapeCsv(item.resumeVersion || ''),
      escapeCsv(item.url || ''),
      escapeCsv(item.notes || ''),
      escapeCsv(item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `My_Internships_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filterOptions = [
    { id: 'all', label: `All Internships (${internships.length})` },
    { id: 'saved', label: statusLabels.saved, color: statusColors.saved },
    { id: 'applied', label: statusLabels.applied, color: statusColors.applied },
    { id: 'not_applied', label: statusLabels.not_applied, color: statusColors.not_applied },
    { id: 'interview', label: statusLabels.interview, color: statusColors.interview },
    { id: 'selected', label: statusLabels.selected, color: statusColors.selected },
    { id: 'not_selected', label: statusLabels.not_selected, color: statusColors.not_selected },
  ];

  const GRID_COLS =
    'minmax(140px, 1.8fr) minmax(80px, 0.9fr) minmax(70px, 0.8fr) minmax(65px, 0.8fr) minmax(70px, 0.8fr) minmax(95px, 1fr) minmax(90px, 0.9fr)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
      {/* Top Banner & Header */}
      <div className="jobs-header-row" style={{ backgroundColor: 'var(--color-surface)', padding: '14px 18px', borderRadius: '16px', border: '1.5px solid var(--color-border)' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Internship Applications
          </h2>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          type="button"
          style={{
            padding: '9px 20px',
            borderRadius: '24px',
            border: 'none',
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-primary-text)',
            fontWeight: 900,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <span>+</span> Add Internship
        </button>
      </div>

      {/* Toolbar: Search, CSV, View mode */}
      <div className="jobs-controls-container" style={{ width: '100%' }}>
        {/* Search Bar */}
        <div className="jobs-search-wrapper" style={{ position: 'relative', minWidth: '180px', maxWidth: '320px', flex: 1 }}>
            <input
              type="text"
              placeholder="Search internship role, company, tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 28px 8px 14px',
                borderRadius: '20px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 600,
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                type="button"
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-text-secondary)',
                  cursor: 'pointer',
                  fontSize: '13px',
                  padding: '2px',
                }}
              >
                ×
              </button>
            )}
          </div>

        <div className="jobs-actions-subrow">
          {/* View mode toggle */}
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--color-surface)',
              borderRadius: '20px',
              padding: '3px',
              border: '1.5px solid var(--color-border)',
            }}
          >
            <button
              onClick={() => setViewMode('excel')}
              type="button"
              style={{
                padding: '6px 14px',
                borderRadius: '16px',
                border: 'none',
                backgroundColor: viewMode === 'excel' ? 'var(--color-primary)' : 'transparent',
                color: viewMode === 'excel' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Table
            </button>
            <button
              onClick={() => setViewMode('cards')}
              type="button"
              style={{
                padding: '6px 14px',
                borderRadius: '16px',
                border: 'none',
                backgroundColor: viewMode === 'cards' ? 'var(--color-primary)' : 'transparent',
                color: viewMode === 'cards' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Cards
            </button>
          </div>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            type="button"
            title="Export internships to CSV"
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: '1.5px solid var(--color-border)',
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-text)',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="horizontal-scroll-chips">
        {filterOptions.map((opt) => {
          const isSelected = statusFilter === opt.id;
          const borderCol = opt.color || 'var(--color-border)';
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className="filter-chip-btn"
              style={{
                border: `2px solid ${isSelected ? (opt.color || 'var(--color-primary)') : borderCol}`,
                backgroundColor: isSelected
                  ? (opt.color || 'var(--color-primary)')
                  : 'var(--color-surface)',
                color: isSelected ? getStatusTextColor(opt.id) : 'var(--color-text)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {internships.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '60px 20px',
            backgroundColor: 'var(--color-surface)',
            borderRadius: '18px',
            border: '2px solid var(--color-border)',
            color: 'var(--color-text-secondary)',
          }}
        >
          <h3 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-text)', margin: '0 0 6px 0' }}>
            No internships tracked yet
          </h3>
          <p style={{ fontSize: '15px', margin: '0 0 16px 0' }}>
            Track summer internships, part-time research, and off-campus opportunities just for yourself.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            type="button"
            style={{
              padding: '10px 20px',
              borderRadius: '20px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-primary-text)',
              fontWeight: 800,
              fontSize: '15px',
              cursor: 'pointer',
            }}
          >
            + Add your first internship
          </button>
        </div>
      ) : filteredInternships.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '40px 20px',
            backgroundColor: 'var(--color-surface)',
            borderRadius: '16px',
            border: '2px solid var(--color-border)',
            color: 'var(--color-text-secondary)',
          }}
        >
          <p style={{ fontSize: '16px', fontWeight: 800 }}>
            No internships match {searchQuery ? `"${searchQuery}"` : `status "${statusFilter}"`}.
          </p>
          <button
            onClick={() => {
              setStatusFilter('all');
              setSearchQuery('');
            }}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-primary)',
              fontWeight: 900,
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            View all ({internships.length})
          </button>
        </div>
      ) : viewMode === 'excel' ? (
        /* Spreadsheet View */
        <div
          style={{
            backgroundColor: 'var(--color-surface)',
            borderRadius: '14px',
            border: '1.5px solid var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
            width: '100%',
            overflowX: 'auto',
          }}
        >
          <div style={{ minWidth: '680px' }}>
            {/* Header */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: GRID_COLS,
                backgroundColor: 'var(--color-background)',
                borderBottom: '1.5px solid var(--color-border)',
                color: 'var(--color-text-secondary)',
                fontSize: '11px',
                fontWeight: 900,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                padding: '10px 12px',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <div>Company &amp; Role</div>
              <div>Pay / Duration</div>
              <div>Location</div>
              <div>Type</div>
              <div>Deadline</div>
              <div style={{ textAlign: 'center' }}>Status</div>
              <div style={{ textAlign: 'center' }}>Actions</div>
            </div>

            {/* Rows */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {filteredInternships.map((item) => {
                const workplaceStyle =
                  item.workplaceType && workplaceBadges[item.workplaceType]
                    ? workplaceBadges[item.workplaceType]
                    : workplaceBadges.Remote;

                const formattedDeadline = item.deadline
                  ? new Date(item.deadline).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })
                  : null;

                const appliedDays =
                  item.status === 'applied'
                    ? getFollowUpDays(item.updatedAt, item.createdAt)
                    : null;

                const rounds = item.interviewRounds || [];
                const completedRounds = rounds.filter((r) => r.completed).length;

                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: GRID_COLS,
                      borderBottom: '1px solid var(--color-border)',
                      padding: '9px 12px',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    {/* 1. Company & Role */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '14px',
                            fontWeight: 900,
                            color: 'var(--color-text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={item.company}
                        >
                          {item.company}
                        </span>
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              fontSize: '10px',
                              color: 'var(--color-primary)',
                              fontWeight: 800,
                              textDecoration: 'none',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              backgroundColor: 'rgba(91, 79, 237, 0.1)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              flexShrink: 0,
                            }}
                            title="Open application link"
                          >
                            Open ↗
                          </a>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-text-secondary)',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={item.role}
                      >
                        {item.role}
                      </span>
                    </div>

                    {/* 2. Pay / Duration */}
                    <div style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: '1px' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 800,
                          color: 'var(--color-text)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.stipend || '—'}
                      </span>
                      {item.duration && (
                        <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                          ⏱️ {item.duration}
                        </span>
                      )}
                    </div>

                    {/* 3. Location */}
                    <div style={{ overflow: 'hidden' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--color-text)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: 'block',
                        }}
                      >
                        {item.location || '—'}
                      </span>
                    </div>

                    {/* 4. Type */}
                    <div>
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 900,
                          backgroundColor: workplaceStyle.bg,
                          color: workplaceStyle.color,
                          display: 'inline-block',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.workplaceType || 'Remote'}
                      </span>
                    </div>

                    {/* 5. Deadline */}
                    <div style={{ overflow: 'hidden' }}>
                      {formattedDeadline ? (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: '6px',
                            backgroundColor: 'rgba(245, 158, 11, 0.15)',
                            color: '#FBBF24',
                            border: '1px solid rgba(245, 158, 11, 0.3)',
                            whiteSpace: 'nowrap',
                            display: 'inline-block',
                          }}
                        >
                          {formattedDeadline}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: '12px' }}>—</span>
                      )}
                    </div>

                    {/* 6. Status & Follow up */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '2px',
                      }}
                    >
                      <select
                        value={item.status}
                        onChange={(e) => onUpdateStatus(item.id, e.target.value as InternshipStatus)}
                        style={{
                          padding: '4px 6px',
                          borderRadius: '8px',
                          border: `1.5px solid ${statusColors[item.status]}`,
                          backgroundColor: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          maxWidth: '95px',
                        }}
                      >
                        {STATUS_ORDER.map((st) => (
                          <option key={st} value={st}>
                            {statusLabels[st]}
                          </option>
                        ))}
                      </select>

                      {appliedDays !== null && appliedDays >= 14 && (
                        <span
                          style={{
                            fontSize: '9px',
                            fontWeight: 900,
                            backgroundColor: '#F59E0B',
                            color: '#FFFFFF',
                            padding: '0 4px',
                            borderRadius: '4px',
                            whiteSpace: 'nowrap',
                          }}
                          title={`Applied ${appliedDays} days ago without reply. Follow-up recommended!`}
                        >
                          {appliedDays}d follow-up
                        </span>
                      )}
                    </div>

                    {/* 7. Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <button
                        onClick={() => setRoundsModalInternship(item)}
                        title="Interview Rounds Checklist"
                        type="button"
                        style={{
                          padding: '3px 6px',
                          borderRadius: '6px',
                          border: '1.5px solid var(--color-primary)',
                          backgroundColor: completedRounds > 0 ? 'var(--color-primary)' : 'transparent',
                          color: completedRounds > 0 ? 'var(--color-primary-text)' : 'var(--color-primary)',
                          fontSize: '11px',
                          fontWeight: 900,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px',
                        }}
                      >
                        Rounds {rounds.length > 0 ? `${completedRounds}/${rounds.length}` : ''}
                      </button>

                      {isAdithya && onUpdateInternship && (
                        <button
                          onClick={() => setEditingInternship(item)}
                          title="Edit internship details"
                          type="button"
                          style={{
                            padding: '3px 6px',
                            borderRadius: '6px',
                            border: '1.5px solid var(--color-primary)',
                            backgroundColor: 'transparent',
                            color: 'var(--color-primary)',
                            fontSize: '11px',
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          ✎ Edit
                        </button>
                      )}

                      {onArchiveInternship && (
                        <button
                          onClick={() => {
                            if (confirm(`Archive ${item.company} internship?`)) {
                              onArchiveInternship(item.id, true);
                            }
                          }}
                          title="Archive internship"
                          type="button"
                          style={{
                            background: 'none',
                            border: '1px solid var(--color-border)',
                            borderRadius: '6px',
                            color: 'var(--color-text-secondary)',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: '2px 6px',
                          }}
                        >
                          Archive
                        </button>
                      )}

                      <button
                        onClick={() => {
                          if (confirm(`Delete ${item.company} internship application?`)) {
                            onDeleteInternship(item.id);
                          }
                        }}
                        title="Delete internship"
                        type="button"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#EF4444',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          opacity: 0.8,
                          padding: '2px 4px',
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Card View */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {filteredInternships.map((item) => {
            const formattedDeadline = item.deadline
              ? new Date(item.deadline).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : null;

            const appliedDays =
              item.status === 'applied'
                ? getFollowUpDays(item.updatedAt, item.createdAt)
                : null;

            const rounds = item.interviewRounds || [];
            const completedRounds = rounds.filter((r) => r.completed).length;

            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderRadius: '16px',
                  border: '1.5px solid var(--color-border)',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                      {item.company}
                    </h3>
                    <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-secondary)', margin: '2px 0 0 0' }}>
                      {item.role}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {isAdithya && onUpdateInternship && (
                      <button
                        onClick={() => setEditingInternship(item)}
                        type="button"
                        title="Edit internship details"
                        style={{
                          background: 'none',
                          border: '1px solid var(--color-border)',
                          borderRadius: '8px',
                          color: 'var(--color-primary)',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          padding: '3px 8px',
                        }}
                      >
                        ✎ Edit
                      </button>
                    )}
                    {onArchiveInternship && (
                      <button
                        onClick={() => {
                          if (confirm(`Archive ${item.company} internship?`)) {
                            onArchiveInternship(item.id, true);
                          }
                        }}
                        type="button"
                        title="Archive internship"
                        style={{
                          background: 'none',
                          border: '1px solid var(--color-border)',
                          borderRadius: '8px',
                          color: 'var(--color-text-secondary)',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          padding: '3px 8px',
                        }}
                      >
                        Archive
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (confirm(`Delete ${item.company} internship?`)) {
                          onDeleteInternship(item.id);
                        }
                      }}
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-secondary)',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Details Pills */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {item.stipend && (
                    <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '12px', backgroundColor: 'var(--color-background)', color: 'var(--color-text)' }}>
                      {item.stipend}
                    </span>
                  )}
                  {item.duration && (
                    <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '12px', backgroundColor: 'var(--color-background)', color: 'var(--color-text)' }}>
                      {item.duration}
                    </span>
                  )}
                  {item.location && (
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '12px', backgroundColor: 'var(--color-background)', color: 'var(--color-text-secondary)' }}>
                      {item.location}
                    </span>
                  )}
                  {formattedDeadline && (
                    <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                      Deadline: {formattedDeadline}
                    </span>
                  )}
                </div>

                {/* Link & Rounds */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: '12px',
                        fontWeight: 800,
                        color: 'var(--color-primary)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      Application Portal ↗
                    </a>
                  ) : <span />}

                  <button
                    onClick={() => setRoundsModalInternship(item)}
                    type="button"
                    style={{
                      padding: '4px 10px',
                      borderRadius: '12px',
                      border: '1.5px solid var(--color-primary)',
                      backgroundColor: completedRounds > 0 ? 'var(--color-primary)' : 'transparent',
                      color: completedRounds > 0 ? 'var(--color-primary-text)' : 'var(--color-primary)',
                      fontSize: '11px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Rounds {rounds.length > 0 ? `(${completedRounds}/${rounds.length})` : ''}
                  </button>
                </div>

                {/* Status selector */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid var(--color-border)', paddingTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                      Status:
                    </span>
                    <select
                      value={item.status}
                      onChange={(e) => onUpdateStatus(item.id, e.target.value as InternshipStatus)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '8px',
                        border: `1.5px solid ${statusColors[item.status]}`,
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text)',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {statusLabels[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {appliedDays !== null && appliedDays >= 14 && (
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#FBBF24', marginTop: '2px' }}>
                      Applied {appliedDays} days ago — Follow-up recommended
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Internship Modal */}
      <AddInternshipModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={onAddInternship}
        userName={userName}
      />

      {/* Edit Internship Modal (Adithya only) */}
      {editingInternship && onUpdateInternship && (
        <EditInternshipModal
          isOpen={!!editingInternship}
          onClose={() => setEditingInternship(null)}
          internship={editingInternship}
          onSave={onUpdateInternship}
          userName={userName}
        />
      )}

      {/* Interview Rounds Modal */}
      {roundsModalInternship && (
        <InterviewRoundsModal
          isOpen={true}
          onClose={() => setRoundsModalInternship(null)}
          job={{
            id: roundsModalInternship.id,
            company: roundsModalInternship.company,
            title: roundsModalInternship.role,
            createdAt: roundsModalInternship.createdAt,
            createdBy: '',
            createdByName: userName,
            interviewRounds: roundsModalInternship.interviewRounds,
            progress: {
              [userName.toLowerCase() as 'adithya' | 'uzair']: {
                status: roundsModalInternship.status,
                updatedAt: roundsModalInternship.updatedAt,
                interviewRounds: roundsModalInternship.interviewRounds,
              },
            },
          }}
          currentPerson={userName.toLowerCase() as 'adithya' | 'uzair'}
          onSaveRounds={async (id, _person, rounds) => {
            await onUpdateRounds(id, rounds);
          }}
        />
      )}
    </div>
  );
}
