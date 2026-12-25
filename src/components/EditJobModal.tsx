import { useState, useEffect, type FormEvent } from 'react';
import type { Job, WorkplaceType } from '../types/job';

interface EditJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
  onSave: (
    jobId: string,
    data: {
      company: string;
      title: string;
      location?: string;
      workplaceType?: WorkplaceType;
      salary?: string;
      deadline?: string;
      url?: string;
      resumeVersion?: string;
      notes?: string;
    }
  ) => Promise<void>;
}

export function EditJobModal({ isOpen, onClose, job, onSave }: EditJobModalProps) {
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>('Remote');
  const [salary, setSalary] = useState('');
  const [deadline, setDeadline] = useState('');
  const [url, setUrl] = useState('');
  const [resumeVersion, setResumeVersion] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (job) {
      setCompany(job.company || '');
      setTitle(job.title || '');
      setLocation(job.location || '');
      setWorkplaceType(job.workplaceType || 'Remote');
      setSalary(job.salary || '');
      setDeadline(job.deadline || '');
      setUrl(job.url || '');
      setResumeVersion(job.resumeVersion || '');
      setNotes(job.notes || '');
      setError(null);
    }
  }, [job]);

  if (!isOpen || !job) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !title.trim()) {
      setError('Company and Job Title are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave(job.id, {
        company,
        title,
        location,
        workplaceType,
        salary,
        deadline,
        url,
        resumeVersion,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      console.error('Failed to update job:', err);
      setError(err instanceof Error ? err.message : 'Failed to update job.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 1000,
        backdropFilter: 'blur(5px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--color-surface)',
          borderRadius: '20px',
          border: '1.5px solid var(--color-border)',
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-md)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1.5px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Edit Job Application
            </h2>
            <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              Editing {job.company} — {job.title}
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid #EF4444',
                color: '#EF4444',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              {error}
            </div>
          )}

          {/* Company & Role */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Company *
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Job Title / Role *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>
          </div>

          {/* Location & Workplace Type */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Location
              </label>
              <input
                type="text"
                placeholder="Mumbai, Bengaluru, etc."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Workplace Type
              </label>
              <select
                value={workplaceType}
                onChange={(e) => setWorkplaceType(e.target.value as WorkplaceType)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
          </div>

          {/* Salary & Deadline */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Salary / CTC
              </label>
              <input
                type="text"
                placeholder="e.g. 24 LPA, $140k"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>
          </div>

          {/* URL & Resume Version */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Job URL
              </label>
              <input
                type="url"
                placeholder="https://stripe.com/jobs/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Resume Version
              </label>
              <input
                type="text"
                placeholder="e.g. SDE_v3.pdf"
                value={resumeVersion}
                onChange={(e) => setResumeVersion(e.target.value)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>
          </div>

          {/* Notes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Notes / Requirements
            </label>
            <textarea
              rows={3}
              placeholder="Requirements, referral contact, tech stack..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-background)',
                color: 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 600,
                resize: 'vertical',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button
              onClick={onClose}
              type="button"
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'transparent',
                color: 'var(--color-text)',
                fontWeight: 800,
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '10px 24px',
                borderRadius: '20px',
                border: 'none',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-primary-text)',
                fontWeight: 900,
                fontSize: '14px',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
