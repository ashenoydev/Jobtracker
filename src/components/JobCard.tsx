import { useState } from 'react';
import { Avatar } from './Avatar';
import type { Job, JobStatus, InterviewRound } from '../types/job';
import { PROFILES } from '../config/profiles';
import { statusColors, statusLabels, getStatusTextColor } from '../config/theme';
import { InterviewRoundsModal } from './InterviewRoundsModal';

interface JobCardProps {
  job: Job;
  currentUserName: string;
  onUpdateStatus: (job: Job, newStatus: JobStatus) => void;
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

export function JobCard({ job, currentUserName, onUpdateStatus, onDeleteJob, onSaveRounds, onEditJob }: JobCardProps) {
  const [isRoundsModalOpen, setIsRoundsModalOpen] = useState(false);

  const adithyaProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'adithya')!;
  const uzairProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'uzair')!;

  const adithyaProgress = job.progress?.adithya;
  const uzairProgress = job.progress?.uzair;

  const currentIsAdithya = currentUserName.toLowerCase() === 'adithya';
  const currentPersonKey: 'adithya' | 'uzair' = currentIsAdithya ? 'adithya' : 'uzair';
  const myProgress = currentIsAdithya ? adithyaProgress : uzairProgress;
  const currentStatus = myProgress?.status;

  // Format deadline if present
  const formattedDeadline = job.deadline
    ? new Date(job.deadline).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  // Follow-up alert calculation (14+ days since applied)
  const getFollowUpDays = (updatedAt?: string, createdAt?: string): number | null => {
    const dateStr = updatedAt || createdAt;
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const diffMs = Date.now() - date.getTime();
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  };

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
    <>
      <div
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          boxShadow: 'var(--shadow-sm)',
          transition: 'box-shadow 0.2s',
        }}
      >
        {/* Top Header: Company, Role & Delete button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>
                {job.company}
              </h3>
              {job.location && (
                <span
                  style={{
                    fontSize: '12px',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--color-primary-tint)',
                    color: 'var(--color-primary)',
                    fontWeight: 700,
                  }}
                >
                  {job.location}
                </span>
              )}
              {formattedDeadline && (
                <span
                  style={{
                    fontSize: '12px',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    color: '#FBBF24',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  Due: {formattedDeadline}
                </span>
              )}
            </div>
            <p style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
              {job.title}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onSaveRounds && (
              <button
                onClick={() => setIsRoundsModalOpen(true)}
                title="Interview Rounds Checklist"
                type="button"
                style={{
                  padding: '6px 12px',
                  borderRadius: '16px',
                  border: '1.5px solid var(--color-primary)',
                  backgroundColor: completedRoundsCount > 0 ? 'var(--color-primary)' : 'transparent',
                  color: completedRoundsCount > 0 ? 'var(--color-primary-text)' : 'var(--color-primary)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                Rounds {myRounds.length > 0 ? `(${completedRoundsCount}/${myRounds.length})` : ''}
              </button>
            )}

            {onEditJob && (
              <button
                onClick={() => onEditJob(job)}
                title="Edit job details"
                type="button"
                style={{
                  background: 'none',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-primary)',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '8px',
                }}
              >
                ✎ Edit
              </button>
            )}

            <button
              onClick={() => {
                if (confirm(`Delete ${job.company} - ${job.title}?`)) {
                  onDeleteJob(job.id);
                }
              }}
              title="Delete job"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-text-secondary)',
                fontSize: '15px',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                opacity: 0.6,
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Salary & Direct Job URL Quick-Launcher */}
        {(job.salary || job.url) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '14px', flexWrap: 'wrap' }}>
            {job.salary && (
              <span style={{ color: 'var(--color-text)', fontWeight: 700 }}>Salary: {job.salary}</span>
            )}
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: 'var(--color-primary)',
                  textDecoration: 'none',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: 'rgba(222, 209, 193, 0.12)',
                  padding: '4px 12px',
                  borderRadius: '16px',
                }}
              >
                Open Portal Link ↗
              </a>
            )}
          </div>
        )}

      {/* Profile Status Chips: Prominent section with larger avatars and bigger fonts */}
      <div
        style={{
          borderTop: '1px solid var(--color-border)',
          paddingTop: '16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
        }}
      >
        {/* Adithya's Status */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            backgroundColor: 'var(--color-background)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
          }}
        >
          <Avatar
            name="Adithya"
            src={adithyaProfile.avatar}
            srcSmall={adithyaProfile.avatarSmall}
            size="card"
            ringWidth={3}
            ringColor={adithyaProgress ? statusColors[adithyaProgress.status] : adithyaProfile.accentColor}
            statusLabel={adithyaProgress ? statusLabels[adithyaProgress.status][0] : undefined}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)' }}>Adithya</span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: adithyaProgress ? statusColors[adithyaProgress.status] : 'var(--color-text-secondary)',
              }}
            >
              {adithyaProgress ? statusLabels[adithyaProgress.status] : 'Not tracking'}
            </span>
            {adithyaAppliedDays !== null && adithyaAppliedDays >= 14 && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#FBBF24',
                  marginTop: '2px',
                }}
                title={`Applied ${adithyaAppliedDays} days ago without reply`}
              >
                {adithyaAppliedDays}d idle • Follow-up recommended
              </span>
            )}
          </div>
        </div>

        {/* Uzair's Status */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            backgroundColor: 'var(--color-background)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
          }}
        >
          <Avatar
            name="Uzair"
            src={uzairProfile.avatar}
            srcSmall={uzairProfile.avatarSmall}
            size="card"
            ringWidth={3}
            ringColor={uzairProgress ? statusColors[uzairProgress.status] : uzairProfile.accentColor}
            statusLabel={uzairProgress ? statusLabels[uzairProgress.status][0] : undefined}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text)' }}>Uzair</span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: uzairProgress ? statusColors[uzairProgress.status] : 'var(--color-text-secondary)',
              }}
            >
              {uzairProgress ? statusLabels[uzairProgress.status] : 'Not tracking'}
            </span>
            {uzairAppliedDays !== null && uzairAppliedDays >= 14 && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#FBBF24',
                  marginTop: '2px',
                }}
                title={`Applied ${uzairAppliedDays} days ago without reply`}
              >
                {uzairAppliedDays}d idle • Follow-up recommended
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action: Update Your Status */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '4px' }}>
        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
          Update status for {currentUserName}:
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {STATUS_ORDER.map((st) => {
            const isSelected = currentStatus === st;
            const color = statusColors[st];
            const label = statusLabels[st];
            return (
              <button
                key={st}
                onClick={() => onUpdateStatus(job, st)}
                type="button"
                style={{
                  padding: '6px 12px',
                  borderRadius: '14px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `2px solid ${color}`,
                  backgroundColor: isSelected ? color : 'transparent',
                  color: isSelected ? getStatusTextColor(st) : 'var(--color-text)',
                  transition: 'all 0.15s ease',
                  boxShadow: isSelected ? `0 2px 6px ${color}55` : 'none',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>

    {/* Interview Rounds Modal */}
    {isRoundsModalOpen && onSaveRounds && (
      <InterviewRoundsModal
        isOpen={true}
        onClose={() => setIsRoundsModalOpen(false)}
        job={job}
        currentPerson={currentPersonKey}
        onSaveRounds={onSaveRounds}
      />
    )}
  </>
  );
}
