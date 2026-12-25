import { useState, useEffect, type FormEvent } from 'react';
import type { Internship, InternshipStatus, WorkplaceType } from '../types/job';
import { statusColors, statusLabels } from '../config/theme';

interface EditInternshipModalProps {
  isOpen: boolean;
  onClose: () => void;
  internship: Internship | null;
  onSave: (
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
  userName: string;
}

const STATUS_OPTIONS: { label: string; value: InternshipStatus }[] = [
  { label: statusLabels.saved, value: 'saved' },
  { label: statusLabels.applied, value: 'applied' },
  { label: statusLabels.not_applied, value: 'not_applied' },
  { label: statusLabels.interview, value: 'interview' },
  { label: statusLabels.selected, value: 'selected' },
  { label: statusLabels.not_selected, value: 'not_selected' },
];

export function EditInternshipModal({
  isOpen,
  onClose,
  internship,
  onSave,
  userName,
}: EditInternshipModalProps) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [stipend, setStipend] = useState('');
  const [duration, setDuration] = useState('');
  const [location, setLocation] = useState('');
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>('Remote');
  const [deadline, setDeadline] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<InternshipStatus>('saved');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (internship) {
      setCompany(internship.company || '');
      setRole(internship.role || '');
      setStipend(internship.stipend || '');
      setDuration(internship.duration || '');
      setLocation(internship.location || '');
      setWorkplaceType(internship.workplaceType || 'Remote');
      setDeadline(internship.deadline || '');
      setUrl(internship.url || '');
      setStatus(internship.status || 'saved');
      setError(null);
    }
  }, [internship]);

  if (!isOpen || !internship) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      setError('Company and Role are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave(internship.id, {
        company,
        role,
        stipend,
        duration,
        location,
        workplaceType,
        deadline,
        url,
        status,
      });
      onClose();
    } catch (err: unknown) {
      console.error('Failed to update internship:', err);
      setError(err instanceof Error ? err.message : 'Failed to update internship.');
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
              Edit Internship Application
            </h2>
            <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              {internship.company} — {internship.role} ({userName})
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
                Role *
              </label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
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

          {/* Stipend & Duration */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Stipend / Pay
              </label>
              <input
                type="text"
                placeholder="₹50,000/mo, $45/hr"
                value={stipend}
                onChange={(e) => setStipend(e.target.value)}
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
                Duration
              </label>
              <input
                type="text"
                placeholder="3 Months, Summer 2026"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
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
                placeholder="Bengaluru, Remote"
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

          {/* Deadline & Link */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Application Link
              </label>
              <input
                type="url"
                placeholder="https://careers.google.com/..."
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
          </div>

          {/* Status selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Status
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = status === opt.value;
                const col = statusColors[opt.value];
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '12px',
                      border: `2px solid ${col}`,
                      backgroundColor: isSelected ? col : 'transparent',
                      color: isSelected ? '#FFFFFF' : 'var(--color-text)',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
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
