import { useState } from 'react';
import type { Job, JobStatus, Internship } from '../types/job';
import { KanbanBoard } from './KanbanBoard';
import { MetricsDashboard } from './MetricsDashboard';
import { statusColors, statusLabels } from '../config/theme';

interface PipelineAnalyticsViewProps {
  jobs: Job[];
  internships?: Internship[];
  currentUserName: string;
  onUpdateStatus: (job: Job, newStatus: JobStatus, targetUser?: 'adithya' | 'uzair') => void;
  onBothNotSelected?: (job: Job) => void;
  onDeleteJob?: (jobId: string) => void;
  onEditJob?: (job: Job) => void;
}

type SubView = 'kanban' | 'funnel';

export function PipelineAnalyticsView({
  jobs,
  internships = [],
  currentUserName,
  onUpdateStatus,
  onBothNotSelected,
  onDeleteJob,
  onEditJob,
}: PipelineAnalyticsViewProps) {
  const isAdithya = currentUserName.toLowerCase() === 'adithya';
  const [pipelineScope, setPipelineScope] = useState<'jobs' | 'internships'>('jobs');
  const [subView, setSubView] = useState<SubView>('kanban');

  const ALLOWED_STATUSES = ['saved', 'applied', 'not_applied', 'interview', 'selected'];
  const totalTrackedJobs = jobs.filter((job) => {
    const a = job.progress?.adithya?.status || 'saved';
    const u = job.progress?.uzair?.status || 'saved';
    return ALLOWED_STATUSES.includes(a) || ALLOWED_STATUSES.includes(u);
  }).length;

  // Active (non-archived) internships
  const activeInternships = internships.filter(
    (item) => !item.archived && item.status !== 'not_selected'
  );

  // Internship Analytics Counts
  const internshipCounts = {
    saved: activeInternships.filter((i) => i.status === 'saved').length,
    applied: activeInternships.filter((i) => i.status === 'applied').length,
    interview: activeInternships.filter((i) => i.status === 'interview').length,
    selected: activeInternships.filter((i) => i.status === 'selected').length,
    not_applied: activeInternships.filter((i) => i.status === 'not_applied').length,
    not_selected: internships.filter((i) => i.status === 'not_selected' || i.archived).length,
  };

  const totalInternshipsCount =
    internshipCounts.saved +
    internshipCounts.applied +
    internshipCounts.interview +
    internshipCounts.selected +
    internshipCounts.not_applied;

  const internshipStatusKeys = ['saved', 'applied', 'interview', 'selected', 'not_applied'] as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      {/* Top Banner & View Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          backgroundColor: 'var(--color-surface)',
          padding: '16px 22px',
          borderRadius: '20px',
          border: '1.5px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Pipeline &amp; Analytics
            </h2>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                padding: '3px 10px',
                borderRadius: '12px',
                backgroundColor: 'rgba(222, 209, 193, 0.15)',
                color: 'var(--color-primary)',
                border: '1px solid rgba(222, 209, 193, 0.3)',
              }}
            >
              {pipelineScope === 'jobs'
                ? `${totalTrackedJobs} Jobs Tracked`
                : `${totalInternshipsCount} Internships Tracked`}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Scope Toggle: Full-time Jobs vs Internships (Only visible to Adithya) */}
          {isAdithya && (
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--color-background)',
                borderRadius: '24px',
                padding: '4px',
                border: '1.5px solid var(--color-border)',
              }}
            >
              <button
                onClick={() => setPipelineScope('jobs')}
                type="button"
                style={{
                  padding: '7px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: pipelineScope === 'jobs' ? 'var(--color-primary)' : 'transparent',
                  color: pipelineScope === 'jobs' ? 'var(--color-primary-text)' : 'var(--color-text)',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Full-Time Jobs
              </button>
              <button
                onClick={() => setPipelineScope('internships')}
                type="button"
                style={{
                  padding: '7px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: pipelineScope === 'internships' ? '#8B5CF6' : 'transparent',
                  color: pipelineScope === 'internships' ? '#FFFFFF' : 'var(--color-text)',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Internships
              </button>
            </div>
          )}

          {/* 2-Way Subview Toggle for Jobs */}
          {pipelineScope === 'jobs' && (
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--color-background)',
                borderRadius: '24px',
                padding: '4px',
                border: '1.5px solid var(--color-border)',
              }}
            >
              <button
                onClick={() => setSubView('kanban')}
                type="button"
                style={{
                  padding: '7px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: subView === 'kanban' ? 'var(--color-primary)' : 'transparent',
                  color: subView === 'kanban' ? 'var(--color-primary-text)' : 'var(--color-text)',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Kanban Board
              </button>
              <button
                onClick={() => setSubView('funnel')}
                type="button"
                style={{
                  padding: '7px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: subView === 'funnel' ? 'var(--color-primary)' : 'transparent',
                  color: subView === 'funnel' ? 'var(--color-primary-text)' : 'var(--color-text)',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Funnel Analytics
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Render Active View */}
      {pipelineScope === 'jobs' ? (
        subView === 'kanban' ? (
          <KanbanBoard
            jobs={jobs}
            currentUserName={currentUserName}
            onUpdateStatus={onUpdateStatus}
            onBothNotSelected={onBothNotSelected}
            onDeleteJob={onDeleteJob}
            onEditJob={onEditJob}
          />
        ) : (
          <MetricsDashboard jobs={jobs} />
        )
      ) : (
        /* ─── INTERNSHIP ANALYTICS VIEW (Only visible to Adithya) ─── */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Top Level Summary Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '18px',
            }}
          >
            <div
              style={{
                backgroundColor: 'var(--color-surface)',
                padding: '24px',
                borderRadius: '18px',
                border: '2px solid var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text-secondary)' }}>
                TOTAL INTERNSHIPS
              </span>
              <span style={{ fontSize: '48px', fontWeight: 900, color: '#8B5CF6', lineHeight: 1 }}>
                {totalInternshipsCount}
              </span>
              <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                {activeInternships.length} Active | {internshipCounts.not_selected} Archived
              </span>
            </div>

            <div
              style={{
                backgroundColor: 'var(--color-surface)',
                padding: '24px',
                borderRadius: '18px',
                border: '2px solid var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text-secondary)' }}>
                IN PROCESS (ROUNDS)
              </span>
              <span style={{ fontSize: '48px', fontWeight: 900, color: '#EAB308', lineHeight: 1 }}>
                {internshipCounts.interview}
              </span>
              <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                Active technical / assessment rounds
              </span>
            </div>

            <div
              style={{
                backgroundColor: 'var(--color-surface)',
                padding: '24px',
                borderRadius: '18px',
                border: '2px solid var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text-secondary)' }}>
                OFFERS / SELECTED
              </span>
              <span style={{ fontSize: '48px', fontWeight: 900, color: '#10B981', lineHeight: 1 }}>
                {internshipCounts.selected}
              </span>
              <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                Confirmed internship offers
              </span>
            </div>
          </div>

          {/* Adithya's Internship Funnel Breakdown */}
          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              padding: '24px',
              borderRadius: '20px',
              border: '2px solid var(--color-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                Adithya's Internship Pipeline Breakdown ({totalInternshipsCount})
              </h3>
              <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                Conversion across stages for summer cohorts and research roles
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {internshipStatusKeys.map((k) => {
                const count = internshipCounts[k];
                const pct = totalInternshipsCount > 0 ? Math.round((count / totalInternshipsCount) * 100) : 0;
                const color = statusColors[k];
                const label = statusLabels[k];

                return (
                  <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 800 }}>
                      <span style={{ color: 'var(--color-text)' }}>{label}</span>
                      <span style={{ color: 'var(--color-text-secondary)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div
                      style={{
                        height: '14px',
                        borderRadius: '7px',
                        backgroundColor: 'var(--color-background)',
                        overflow: 'hidden',
                        width: '100%',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          backgroundColor: color,
                          borderRadius: '7px',
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
