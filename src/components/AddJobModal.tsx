import { useState, type FormEvent } from 'react';
import type { JobStatus, WorkplaceType } from '../types/job';
import { statusColors, statusLabels } from '../config/theme';

interface AddJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    company: string;
    title: string;
    location?: string;
    workplaceType?: WorkplaceType;
    salary?: string;
    deadline?: string;
    url?: string;
    notes?: string;
    resumeVersion?: string;
    initialStatus: JobStatus;
  }) => Promise<void>;
  userName: string;
}

const STATUS_OPTIONS: { label: string; value: JobStatus }[] = [
  { label: statusLabels.saved, value: 'saved' },
  { label: statusLabels.applied, value: 'applied' },
  { label: statusLabels.not_applied, value: 'not_applied' },
  { label: statusLabels.interview, value: 'interview' },
  { label: statusLabels.selected, value: 'selected' },
  { label: statusLabels.not_selected, value: 'not_selected' },
];

export function AddJobModal({ isOpen, onClose, onSubmit, userName }: AddJobModalProps) {
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>('Remote');
  const [salary, setSalary] = useState('');
  const [deadline, setDeadline] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<JobStatus>('saved'); // Default: Saved
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !title.trim()) {
      setError('Company and Job Title are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        company,
        title,
        location,
        workplaceType,
        salary,
        deadline,
        url,
        initialStatus: status,
      });
      // Reset form
      setCompany('');
      setTitle('');
      setLocation('');
      setWorkplaceType('Remote');
      setSalary('');
      setDeadline('');
      setUrl('');
      setStatus('saved');
      onClose();
    } catch (err: unknown) {
      console.error('Failed to add job:', err);
      setError(err instanceof Error ? err.message : 'Failed to save job. Try again.');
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
          borderRadius: '18px',
          width: '100%',
          maxWidth: '540px',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          border: '1.5px solid var(--color-border)',
          padding: '24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Add New Job Application
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
              Default status is Saved. You and Uzair can update status anytime.
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '28px',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: '#FEE2E2',
              color: '#B91C1C',
              padding: '12px 16px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '14px',
              fontWeight: 700,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Row 1: Company and Role */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
                Company Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Stripe, Google"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 13px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
                Role / Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Senior Backend Dev"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 13px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                }}
              />
            </div>
          </div>

          {/* Row 2: Initial Status (Default = Saved) */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '8px' }}>
              Your Initial Status ({userName}) <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>(Default: Saved)</span>
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = status === opt.value;
                const color = statusColors[opt.value];
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    style={{
                      padding: '7px 13px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      border: `2px solid ${color}`,
                      backgroundColor: isSelected ? color : 'transparent',
                      color: isSelected ? '#FFFFFF' : 'var(--color-text)',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? `0 2px 8px ${color}66` : 'none',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 3: City/Country and Workplace */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
                City / Country
              </label>
              <input
                type="text"
                placeholder="e.g. Bengaluru, IND or Sydney, AUS"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 13px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
                Workplace
              </label>
              <select
                value={workplaceType}
                onChange={(e) => setWorkplaceType(e.target.value as WorkplaceType)}
                style={{
                  width: '100%',
                  padding: '11px 13px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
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

          {/* Row 4: Salary & Deadline */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
                Salary / Comp
              </label>
              <input
                type="text"
                placeholder="e.g. ₹28 LPA / 85,000 USD"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 13px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
                Deadline (Last Date)
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              />
            </div>
          </div>

          {/* Row 5: Job Posting URL */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, marginBottom: '6px' }}>
              Job Posting URL
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 13px',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-background)',
                color: 'var(--color-text)',
                fontSize: '14px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '11px 18px',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'transparent',
                color: 'var(--color-text)',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '11px 24px',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-primary-text)',
                fontSize: '15px',
                fontWeight: 800,
                cursor: 'pointer',
                borderRadius: '20px',
              }}
            >
              {isSubmitting ? 'Saving...' : 'Add Job Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
