import { useState, type FormEvent } from 'react';
import type { EventCategory, EventAttendanceStatus } from '../types/job';

interface AddEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    category: EventCategory;
    customCategory?: string;
    startDate: string;
    startTime?: string;
    endDate?: string;
    location?: string;
    isVirtual?: boolean;
    registrationDeadline?: string;
    url?: string;
    status: EventAttendanceStatus;
    notes?: string;
    teamOrProject?: string;
  }) => Promise<void>;
  userName: string;
  initialDate?: string;
}

export const CATEGORY_META: Record<
  EventCategory,
  { label: string; icon: string; color: string; bg: string }
> = {
  contest: { label: 'Contest', icon: '', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.12)' },
  meetup: { label: 'Meetup', icon: '', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)' },
  conference: { label: 'Conference', icon: '', color: '#0284C7', bg: 'rgba(2, 132, 199, 0.12)' },
  other: { label: 'Other', icon: '', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.12)' },
  hackathon: { label: 'Hackathon', icon: '', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
  webinar: { label: 'Webinar', icon: '', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
};

export const DISPLAY_CATEGORIES: { id: EventCategory; label: string }[] = [
  { id: 'contest', label: 'Contest' },
  { id: 'meetup', label: 'Meetup' },
  { id: 'conference', label: 'Conference' },
  { id: 'other', label: 'Other (Please Specify)' },
];

export const STATUS_META: Record<
  EventAttendanceStatus,
  { label: string; icon: string; color: string }
> = {
  not_interested: { label: 'Not Interested', icon: '', color: '#6B7280' },
  registered: { label: 'Registered', icon: '', color: '#3B82F6' },
  attending: { label: 'Attending', icon: '', color: '#10B981' },
  interested: { label: 'Not Interested', icon: '', color: '#6B7280' },
  completed: { label: 'Attending', icon: '', color: '#10B981' },
};

export const DISPLAY_STATUSES: { id: EventAttendanceStatus; label: string }[] = [
  { id: 'not_interested', label: 'Not Interested' },
  { id: 'registered', label: 'Registered' },
  { id: 'attending', label: 'Attending' },
];

export function AddEventModal({
  isOpen,
  onClose,
  onSubmit,
  userName,
  initialDate,
}: AddEventModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('contest');
  const [customCategory, setCustomCategory] = useState('');
  const [startDate, setStartDate] = useState(initialDate || new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [isVirtual, setIsVirtual] = useState(false);
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<EventAttendanceStatus>('registered');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) {
      setError('Event Title and Start Date are required.');
      return;
    }

    if (category === 'other' && !customCategory.trim()) {
      setError('Please specify the custom category.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        title,
        category,
        customCategory: category === 'other' ? customCategory.trim() : undefined,
        startDate,
        startTime: startTime || undefined,
        endDate: endDate || undefined,
        location: isVirtual ? 'Virtual / Online' : location,
        isVirtual,
        registrationDeadline: registrationDeadline || undefined,
        url: url || undefined,
        status,
      });

      // Reset
      setTitle('');
      setCategory('contest');
      setCustomCategory('');
      setStartDate(new Date().toISOString().slice(0, 10));
      setStartTime('');
      setEndDate('');
      setLocation('');
      setIsVirtual(false);
      setRegistrationDeadline('');
      setUrl('');
      setStatus('registered');
      onClose();
    } catch (err: unknown) {
      console.error('Failed to add event:', err);
      const msg = err instanceof Error ? err.message : 'Failed to add event.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--color-surface)',
          borderRadius: '20px',
          border: '2px solid var(--color-border)',
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-md)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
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
            <h2 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Add Event / Hackathon / Meetup
            </h2>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
              Created by {userName}
            </span>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            overflowY: 'auto',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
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

          {/* Event Category Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Category
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {DISPLAY_CATEGORIES.map((catItem) => {
                const meta = CATEGORY_META[catItem.id];
                const isSelected = category === catItem.id;
                return (
                  <button
                    key={catItem.id}
                    type="button"
                    onClick={() => setCategory(catItem.id)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '12px',
                      border: `2px solid ${isSelected ? meta.color : 'var(--color-border)'}`,
                      backgroundColor: isSelected ? meta.color : 'var(--color-surface)',
                      color: isSelected ? '#FFFFFF' : 'var(--color-text)',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {catItem.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Category input if "Other" is chosen */}
            {category === 'other' && (
              <div style={{ marginTop: '6px' }}>
                <input
                  type="text"
                  required
                  placeholder="Please specify category (e.g. Workshop, Hackathon, Webinar...)"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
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
            )}
          </div>

          {/* Event Title */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Event Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. HackBangalore 2026, React India, Google I/O Extended..."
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

          {/* Start Date & Time */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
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
                Time (optional)
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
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

          {/* End Date & Registration Deadline */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                End Date (Multi-day)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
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
                Registration Deadline
              </label>
              <input
                type="date"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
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

          {/* Location & Virtual Toggle */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Location
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', color: 'var(--color-text)' }}>
                <input
                  type="checkbox"
                  checked={isVirtual}
                  onChange={(e) => setIsVirtual(e.target.checked)}
                  style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                />
                Virtual / Online Event
              </label>
            </div>
            <input
              type="text"
              disabled={isVirtual}
              placeholder={isVirtual ? 'Virtual / Online Event' : 'e.g. Bangalore, MLR Convention Centre, Devpost...'}
              value={isVirtual ? 'Virtual / Online' : location}
              onChange={(e) => setLocation(e.target.value)}
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: isVirtual ? 'var(--color-surface)' : 'var(--color-background)',
                color: 'var(--color-text)',
                fontSize: '14px',
                fontWeight: 600,
                opacity: isVirtual ? 0.7 : 1,
              }}
            />
          </div>

          {/* URL / Registration Link */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Registration / Website Link
            </label>
            <input
              type="url"
              placeholder="https://lu.ma/... or https://devpost.com/..."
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

          {/* Attendance Status */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              My Status ({userName})
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {DISPLAY_STATUSES.map((statusItem) => {
                const meta = STATUS_META[statusItem.id];
                const isSelected = status === statusItem.id;
                return (
                  <button
                    key={statusItem.id}
                    type="button"
                    onClick={() => setStatus(statusItem.id)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '12px',
                      border: `2px solid ${isSelected ? meta.color : 'var(--color-border)'}`,
                      backgroundColor: isSelected ? meta.color : 'transparent',
                      color: isSelected ? '#FFFFFF' : 'var(--color-text)',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    {statusItem.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button
              onClick={onClose}
              type="button"
              style={{
                padding: '10px 20px',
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
              {isSubmitting ? 'Adding...' : 'Add Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
