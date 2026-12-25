import { useState } from 'react';
import { Avatar } from './Avatar';
import type { Job, JobStatus, WorkplaceType, InterviewRound } from '../types/job';
import { PROFILES } from '../config/profiles';
import { statusColors, statusLabels, getStatusTextColor } from '../config/theme';
import { InterviewRoundsModal } from './InterviewRoundsModal';

interface JobTableViewProps {
  jobs: Job[];
  currentUserName: string;
  onUpdateStatus: (job: Job, newStatus: JobStatus) => void;
  onBothNotSelected: (job: Job) => void;
  onDeleteJob: (jobId: string) => void;
  onSaveRounds?: (jobId: string, personKey: 'adithya' | 'uzair', rounds: InterviewRound[]) => Promise<void>;
  onEditJob?: (job: Job) => void;
}

const STATUS_ORDER: JobStatus[] = [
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

export function JobTableView({
  jobs,
  currentUserName,
  onUpdateStatus,
  onBothNotSelected,
  onDeleteJob,
  onSaveRounds,
  onEditJob,
}: JobTableViewProps) {
  const [roundsModalJob, setRoundsModalJob] = useState<Job | null>(null);

  const adithyaProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'adithya')!;
  const uzairProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'uzair')!;

  const currentIsAdithya = currentUserName.toLowerCase() === 'adithya';
  const currentPersonKey: 'adithya' | 'uzair' = currentIsAdithya ? 'adithya' : 'uzair';

  const GRID_COLS =
    'minmax(140px, 2fr) minmax(75px, 1fr) minmax(65px, 0.8fr) minmax(65px, 0.8fr) minmax(70px, 0.8fr) minmax(65px, 0.8fr) minmax(65px, 0.8fr) minmax(88px, 0.9fr)';

  const getFollowUpDays = (updatedAt?: string, createdAt?: string): number | null => {
    const dateStr = updatedAt || createdAt;
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const diffMs = Date.now() - date.getTime();
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  };

  return (
    <>
      <div
        style={{
          backgroundColor: 'var(--color-surface)',
          borderRadius: '14px',
          border: '1.5px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
          width: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div style={{ minWidth: '720px' }}>
          {/* Header Row */}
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
            <div>Location</div>
            <div>Type</div>
            <div>Salary</div>
            <div>Deadline</div>
            <div style={{ textAlign: 'center' }}>Adithya</div>
            <div style={{ textAlign: 'center' }}>Uzair</div>
            <div style={{ textAlign: 'center' }}>Action</div>
          </div>

          {/* Rows */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {jobs.map((job) => {
              const adithyaProgress = job.progress?.adithya;
              const uzairProgress = job.progress?.uzair;

              const myProgress = currentIsAdithya ? adithyaProgress : uzairProgress;
              const myStatus = myProgress?.status || 'saved';

              const bothNotSelected =
                adithyaProgress?.status === 'not_selected' &&
                uzairProgress?.status === 'not_selected';

              const workplaceStyle =
                job.workplaceType && workplaceBadges[job.workplaceType]
                  ? workplaceBadges[job.workplaceType]
                  : workplaceBadges.Remote;

              const formattedDeadline = job.deadline
                ? new Date(job.deadline).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })
                : null;

              // Ghosting / Follow-up alert calculations (14+ days in 'applied' status)
              const adithyaAppliedDays =
                adithyaProgress?.status === 'applied'
                  ? getFollowUpDays(adithyaProgress.updatedAt, job.createdAt)
                  : null;
              const uzairAppliedDays =
                uzairProgress?.status === 'applied'
                  ? getFollowUpDays(uzairProgress.updatedAt, job.createdAt)
                  : null;

              const myRounds = myProgress?.interviewRounds || [];
              const completedRoundsCount = myRounds.filter((r) => r.completed).length;

              return (
                <div
                  key={job.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: GRID_COLS,
                    borderBottom: '1px solid var(--color-border)',
                    backgroundColor: bothNotSelected ? 'rgba(239, 68, 68, 0.05)' : 'transparent',
                    padding: '9px 12px',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  {/* 1. Company & Role */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                      minWidth: 0,
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '14px',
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

                      {/* Direct Job URL Quick-Launcher */}
                      {job.url && (
                        <a
                          href={job.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: '10px',
                            color: 'var(--color-primary)',
                            fontWeight: 800,
                            textDecoration: 'none',
                            padding: '1px 5px',
                            borderRadius: '4px',
                            backgroundColor: 'rgba(222, 209, 193, 0.12)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '2px',
                            flexShrink: 0,
                          }}
                          title={`Open ${job.company} portal link directly`}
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
                        lineHeight: 1.2,
                      }}
                      title={job.title}
                    >
                      {job.title}
                    </span>
                  </div>

                  {/* 2. City / Country */}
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
                      title={job.location || '—'}
                    >
                      {job.location || '—'}
                    </span>
                  </div>

                  {/* 3. Workplace */}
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
                      {job.workplaceType || 'Remote'}
                    </span>
                  </div>

                  {/* 4. Salary */}
                  <div style={{ overflow: 'hidden' }}>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 800,
                        color: 'var(--color-text)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: 'block',
                      }}
                      title={job.salary || '—'}
                    >
                      {job.salary || '—'}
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

                  {/* 6. Adithya's Status */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px',
                    }}
                  >
                    <Avatar
                      name="Adithya"
                      src={adithyaProfile.avatar}
                      srcSmall={adithyaProfile.avatarSmall}
                      size="chip"
                      customPx={30}
                      ringWidth={2}
                      ringColor={
                        adithyaProgress ? statusColors[adithyaProgress.status] : adithyaProfile.accentColor
                      }
                    />
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 900,
                        padding: '1px 5px',
                        borderRadius: '8px',
                        backgroundColor: adithyaProgress
                          ? statusColors[adithyaProgress.status]
                          : '#6B7280',
                        color: getStatusTextColor(adithyaProgress?.status),
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {adithyaProgress ? statusLabels[adithyaProgress.status] : 'Saved'}
                    </span>

                    {/* Ghosting Alert for Adithya */}
                    {adithyaAppliedDays !== null && adithyaAppliedDays >= 14 && (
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
                        title={`Applied ${adithyaAppliedDays} days ago with no update. Follow-up recommended!`}
                      >
                        {adithyaAppliedDays}d alert
                      </span>
                    )}
                  </div>

                  {/* 7. Uzair's Status */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px',
                    }}
                  >
                    <Avatar
                      name="Uzair"
                      src={uzairProfile.avatar}
                      srcSmall={uzairProfile.avatarSmall}
                      size="chip"
                      customPx={30}
                      ringWidth={2}
                      ringColor={
                        uzairProgress ? statusColors[uzairProgress.status] : uzairProfile.accentColor
                      }
                    />
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 900,
                        padding: '1px 5px',
                        borderRadius: '8px',
                        backgroundColor: uzairProgress
                          ? statusColors[uzairProgress.status]
                          : '#6B7280',
                        color: getStatusTextColor(uzairProgress?.status),
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {uzairProgress ? statusLabels[uzairProgress.status] : 'Saved'}
                    </span>

                    {/* Ghosting Alert for Uzair */}
                    {uzairAppliedDays !== null && uzairAppliedDays >= 14 && (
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
                        title={`Applied ${uzairAppliedDays} days ago with no update. Follow-up recommended!`}
                      >
                        {uzairAppliedDays}d alert
                      </span>
                    )}
                  </div>

                  {/* 8. Actions */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      justifyContent: 'center',
                      gap: '4px',
                      width: '100%',
                    }}
                  >
                    {/* Status Selector Dropdown */}
                    <select
                      value={myStatus}
                      onChange={(e) => onUpdateStatus(job, e.target.value as JobStatus)}
                      style={{
                        padding: '4px 6px',
                        borderRadius: '8px',
                        border: `1.5px solid ${statusColors[myStatus]}`,
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text)',
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'center',
                      }}
                      title={`Change ${currentUserName}'s status`}
                    >
                      {STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {statusLabels[st]}
                        </option>
                      ))}
                    </select>

                    {/* Interview Rounds Checklist Trigger */}
                    {onSaveRounds && (
                      <button
                        onClick={() => setRoundsModalJob(job)}
                        title="Interview Rounds Checklist"
                        type="button"
                        style={{
                          padding: '3px 6px',
                          borderRadius: '6px',
                          border: '1.5px solid var(--color-primary)',
                          backgroundColor: completedRoundsCount > 0 ? 'var(--color-primary)' : 'transparent',
                          color: completedRoundsCount > 0 ? 'var(--color-primary-text)' : 'var(--color-primary)',
                          fontSize: '10px',
                          fontWeight: 900,
                          cursor: 'pointer',
                          width: '100%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '2px',
                        }}
                      >
                        Rounds{myRounds.length > 0 ? ` (${completedRoundsCount}/${myRounds.length})` : ''}
                      </button>
                    )}

                    {/* Edit Job Action */}
                    {onEditJob && (
                      <button
                        onClick={() => onEditJob(job)}
                        title="Edit Job"
                        type="button"
                        style={{
                          padding: '3px 6px',
                          borderRadius: '6px',
                          border: '1.5px solid var(--color-primary)',
                          backgroundColor: 'transparent',
                          color: 'var(--color-primary)',
                          fontSize: '10px',
                          fontWeight: 900,
                          cursor: 'pointer',
                          width: '100%',
                          textAlign: 'center',
                        }}
                      >
                        ✎ Edit
                      </button>
                    )}

                    {/* Super Action: Both Not Selected */}
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Mark BOTH Adithya and Uzair as "Not Selected" (Archive) for ${job.company}?`
                          )
                        ) {
                          onBothNotSelected(job);
                        }
                      }}
                      title="Mark BOTH as Not Selected (Archive)"
                      type="button"
                      style={{
                        padding: '3px 6px',
                        borderRadius: '6px',
                        border: '1.5px solid #F97316',
                        backgroundColor: 'transparent',
                        color: '#F97316',
                        fontSize: '10px',
                        fontWeight: 900,
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'center',
                      }}
                    >
                      Archive
                    </button>

                    {/* Delete Job Action */}
                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete ${job.company} - ${job.title}?`)) {
                          onDeleteJob(job.id);
                        }
                      }}
                      title="Delete Job"
                      type="button"
                      style={{
                        padding: '2px 4px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: 'var(--color-text-secondary)',
                        fontSize: '10px',
                        cursor: 'pointer',
                        opacity: 0.7,
                        width: '100%',
                        textAlign: 'center',
                      }}
                    >
                      ✕ Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interview Rounds Modal */}
      {roundsModalJob && onSaveRounds && (
        <InterviewRoundsModal
          isOpen={true}
          onClose={() => setRoundsModalJob(null)}
          job={roundsModalJob}
          currentPerson={currentPersonKey}
          onSaveRounds={onSaveRounds}
        />
      )}
    </>
  );
}
