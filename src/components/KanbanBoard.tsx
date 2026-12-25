import React, { useState } from 'react';
import type { Job, JobStatus } from '../types/job';
import { PROFILES } from '../config/profiles';
import { statusColors, statusLabels } from '../config/theme';
import { Avatar } from './Avatar';

interface KanbanBoardProps {
  jobs: Job[];
  currentUserName: string;
  onUpdateStatus: (job: Job, newStatus: JobStatus, targetUser?: 'adithya' | 'uzair') => void;
  onBothNotSelected?: (job: Job) => void;
  onDeleteJob?: (jobId: string) => void;
  onEditJob?: (job: Job) => void;
}

const KANBAN_COLUMNS: JobStatus[] = [
  'saved',
  'applied',
  'interview',
  'selected',
  'not_applied',
  'not_selected',
];

export function KanbanBoard({
  jobs,
  currentUserName,
  onUpdateStatus,
  onBothNotSelected,
  onEditJob,
}: KanbanBoardProps) {
  const [viewUser, setViewUser] = useState<'adithya' | 'uzair'>(
    currentUserName.toLowerCase() === 'uzair' ? 'uzair' : 'adithya'
  );

  const [showNotSelectedCol, setShowNotSelectedCol] = useState(false);
  const [draggedJobId, setDraggedJobId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<JobStatus | null>(null);

  const adithyaProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'adithya')!;
  const uzairProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'uzair')!;
  const selectedProfile = viewUser === 'adithya' ? adithyaProfile : uzairProfile;

  // Active columns based on whether Not Selected is shown or hidden
  const activeColumns = showNotSelectedCol
    ? KANBAN_COLUMNS
    : KANBAN_COLUMNS.filter((c) => c !== 'not_selected');

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, job: Job) => {
    e.dataTransfer.setData('text/plain', job.id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedJobId(job.id);
  };

  const handleDragEnd = () => {
    setDraggedJobId(null);
    setDragOverCol(null);
  };

  const handleDragOver = (e: React.DragEvent, colStatus: JobStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colStatus) {
      setDragOverCol(colStatus);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDragOverCol(null);
  };

  const handleDrop = (e: React.DragEvent, colStatus: JobStatus) => {
    e.preventDefault();
    const jobId = e.dataTransfer.getData('text/plain') || draggedJobId;
    if (jobId) {
      const targetJob = jobs.find((j) => j.id === jobId);
      if (targetJob) {
        onUpdateStatus(targetJob, colStatus, viewUser);
      }
    }
    setDraggedJobId(null);
    setDragOverCol(null);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        gap: '10px',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Sleek Controls Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          backgroundColor: 'var(--color-surface)',
          padding: '8px 16px',
          borderRadius: '12px',
          border: '1.5px solid var(--color-border)',
          flexShrink: 0,
        }}
      >
        {/* Active Profile Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Avatar
            name={selectedProfile.name}
            src={selectedProfile.avatar}
            size="chip"
            customPx={34}
            ringWidth={2.5}
            ringColor={selectedProfile.accentColor}
          />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)' }}>
              {selectedProfile.name}'s Board
            </span>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              (Drag cards between stages or click Not Selected)
            </span>
          </div>
        </div>

        {/* Action Controls: Show/Hide Not Selected & Candidate Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Option: Toggle Not Selected column */}
          <button
            onClick={() => setShowNotSelectedCol((prev) => !prev)}
            type="button"
            title="Toggle visibility of the Not Selected column"
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              border: showNotSelectedCol
                ? '1.5px solid var(--color-border)'
                : '1.5px solid var(--color-primary)',
              backgroundColor: showNotSelectedCol
                ? 'var(--color-background)'
                : 'rgba(222, 209, 193, 0.15)',
              color: 'var(--color-text)',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ color: statusColors.not_selected }}>●</span>
            {showNotSelectedCol ? 'Hide Not Selected' : 'Show Not Selected'}
          </button>

          {/* Toggle between Adithya and Uzair */}
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--color-background)',
              borderRadius: '10px',
              padding: '3px',
              border: '1px solid var(--color-border)',
            }}
          >
            <button
              onClick={() => setViewUser('adithya')}
              type="button"
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: viewUser === 'adithya' ? 'var(--color-primary)' : 'transparent',
                color: viewUser === 'adithya' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'background-color 0.15s ease',
              }}
            >
              Adithya ({jobs.filter((j) => (j.progress?.adithya?.status || 'saved') !== 'not_selected').length})
            </button>
            <button
              onClick={() => setViewUser('uzair')}
              type="button"
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: viewUser === 'uzair' ? 'var(--color-primary)' : 'transparent',
                color: viewUser === 'uzair' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'background-color 0.15s ease',
              }}
            >
              Uzair ({jobs.filter((j) => (j.progress?.uzair?.status || 'saved') !== 'not_selected').length})
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Columns Grid (Horizontally scrollable on mobile) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${activeColumns.length}, minmax(260px, 1fr))`,
          gap: '12px',
          flex: 1,
          minHeight: 0,
          width: '100%',
          overflowX: 'auto',
          overflowY: 'hidden',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: '8px',
        }}
      >
        {activeColumns.map((colKey) => {
          const colColor = statusColors[colKey];
          const colLabel = statusLabels[colKey];
          const isOver = dragOverCol === colKey;

          const columnJobs = jobs.filter((job) => {
            const userProg = job.progress?.[viewUser];
            const currentStat = userProg?.status || 'saved';
            return currentStat === colKey;
          });

          return (
            <div
              key={colKey}
              onDragOver={(e) => handleDragOver(e, colKey)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, colKey)}
              style={{
                backgroundColor: isOver ? 'var(--color-primary-tint)' : 'var(--color-surface)',
                borderRadius: '12px',
                border: isOver
                  ? `2px dashed ${colColor}`
                  : '1.5px solid var(--color-border)',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                minHeight: 0,
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
                transition: 'background-color 0.15s ease, border-color 0.15s ease',
              }}
            >
              {/* Column Header */}
              <div
                style={{
                  padding: '10px 12px',
                  backgroundColor: 'var(--color-background)',
                  borderBottom: `2.5px solid ${colColor}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: colColor,
                      flexShrink: 0,
                    }}
                  />
                  <h4
                    style={{
                      fontSize: '14px',
                      fontWeight: 900,
                      color: 'var(--color-text)',
                      margin: 0,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={colLabel}
                  >
                    {colLabel}
                  </h4>
                </div>
                <span
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    padding: '1px 6px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontWeight: 900,
                    color: 'var(--color-text)',
                    flexShrink: 0,
                  }}
                >
                  {columnJobs.length}
                </span>
              </div>

              {/* Cards in Column */}
              <div
                className="kanban-cards-scroll"
                style={{
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'auto',
                  scrollbarWidth: 'thin',
                }}
              >
                {columnJobs.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '24px 8px',
                      color: 'var(--color-text-secondary)',
                      fontSize: '12px',
                      fontWeight: 600,
                      fontStyle: 'italic',
                      border: '1px dashed var(--color-border)',
                      borderRadius: '8px',
                      margin: '4px 0',
                    }}
                  >
                    Drop here
                  </div>
                ) : (
                  columnJobs.map((job) => {
                    const isDragging = draggedJobId === job.id;

                    return (
                      <div
                        key={job.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, job)}
                        onDragEnd={handleDragEnd}
                        className={`kanban-card ${isDragging ? 'is-dragging' : ''}`}
                        style={{
                          backgroundColor: 'var(--color-background)',
                          borderRadius: '10px',
                          border: '1.5px solid var(--color-border)',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                          cursor: 'grab',
                          userSelect: 'none',
                          flexShrink: 0,
                        }}
                      >
                        {/* Company Name */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                          <span
                            style={{
                              fontSize: '15px',
                              fontWeight: 900,
                              color: 'var(--color-text)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              lineHeight: 1.2,
                            }}
                            title={job.company}
                          >
                            {job.company}
                          </span>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                            {onEditJob && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditJob(job);
                                }}
                                type="button"
                                title="Edit job details"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--color-primary)',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  padding: '0 2px',
                                }}
                              >
                                ✎
                              </button>
                            )}

                            {job.url && (
                              <a
                                href={job.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  fontSize: '10px',
                                  color: 'var(--color-primary)',
                                  textDecoration: 'none',
                                  fontWeight: 800,
                                  flexShrink: 0,
                                }}
                              >
                                ↗
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Role */}
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: 700,
                            color: 'var(--color-text-secondary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            lineHeight: 1.2,
                          }}
                          title={job.title}
                        >
                          {job.title}
                        </span>

                        {/* Quick Option: Not Selected Button */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: '4px',
                            paddingTop: '6px',
                            borderTop: '1px solid var(--color-border)',
                          }}
                        >
                          {colKey !== 'not_selected' ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateStatus(job, 'not_selected', viewUser);
                              }}
                              type="button"
                              title={`Move directly to Not Selected for ${selectedProfile.name}`}
                              style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: '1px solid rgba(220, 38, 38, 0.4)',
                                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                                color: '#EF4444',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <span>✕</span> Not Selected
                            </button>
                          ) : (
                            onBothNotSelected && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm(`Archive ${job.company} (Mark BOTH as Not Selected)?`)) {
                                    onBothNotSelected(job);
                                  }
                                }}
                                type="button"
                                title="Mark both candidates as Not Selected (Archive)"
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--color-border)',
                                  backgroundColor: 'var(--color-surface)',
                                  color: 'var(--color-text-secondary)',
                                  fontSize: '10px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                Archive Both
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
