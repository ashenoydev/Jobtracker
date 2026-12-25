import { useState, useEffect, type FormEvent } from 'react';
import type { TechEvent, EventCategory, EventAttendanceStatus } from '../types/job';
import { DISPLAY_CATEGORIES, DISPLAY_STATUSES } from './AddEventModal';

interface EditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: TechEvent | null;
  onSave: (
    id: string,
    data: {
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
      status?: EventAttendanceStatus;
      notes?: string;
    }
  ) => Promise<void>;
  userName: string;
}

export function EditEventModal({
  isOpen,
  onClose,
  event,
  onSave,
  userName,
}: EditEventModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('contest');
  const [customCategory, setCustomCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [isVirtual, setIsVirtual] = useState(false);
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<EventAttendanceStatus>('registered');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (event) {
      setTitle(event.title || '');
      setCategory(event.category || 'contest');
      setCustomCategory(event.customCategory || '');
      setStartDate(event.startDate || '');
      setStartTime(event.startTime || '');
      setEndDate(event.endDate || '');
      setLocation(event.location || '');
      setIsVirtual(!!event.isVirtual);
      setRegistrationDeadline(event.registrationDeadline || '');
      setUrl(event.url || '');
      setStatus(event.status || 'registered');
      setNotes(event.notes || '');
      setError(null);
    }
  }, [event]);

  if (!isOpen || !event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) {
      setError('Event title and start date are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave(event.id, {
        title: title.trim(),
        category,
        customCategory: category === 'other' ? customCategory.trim() : undefined,
        startDate,
        startTime: startTime || undefined,
        endDate: endDate || undefined,
        location: isVirtual ? 'Virtual / Online' : location.trim() || undefined,
        isVirtual,
        registrationDeadline: registrationDeadline || undefined,
        url: url.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      console.error('Failed to update event:', err);
      setError(err instanceof Error ? err.message : 'Failed to update event.');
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
              Edit Event / Schedule
            </h2>
            <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              Editing as {userName}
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

          {/* Title */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Event Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Google Kickstart, MLH Hackathon"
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

          {/* Category */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Category *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {DISPLAY_CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: isSelected
                        ? '1.5px solid var(--color-primary)'
                        : '1.5px solid var(--color-border)',
                      backgroundColor: isSelected
                        ? 'rgba(222, 209, 193, 0.15)'
                        : 'var(--color-background)',
                      color: isSelected ? 'var(--color-primary)' : 'var(--color-text)',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            {category === 'other' && (
              <input
                type="text"
                required
                placeholder="Specify Category Name (e.g. Workshop, Summit)"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '13px',
                  fontWeight: 600,
                  marginTop: '4px',
                }}
              />
            )}
          </div>

          {/* Dates */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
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
                Start Time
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                End Date (Optional)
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

          {/* Location / Virtual */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Location
              </label>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isVirtual}
                  onChange={(e) => setIsVirtual(e.target.checked)}
                  style={{ accentColor: 'var(--color-primary)' }}
                />
                Virtual / Online
              </label>
            </div>
            {!isVirtual && (
              <input
                type="text"
                placeholder="e.g. Bangalore International Centre"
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
            )}
          </div>

          {/* Event URL */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Registration / Event URL
            </label>
            <input
              type="url"
              placeholder="https://hackathon.io/..."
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
              My Attendance Status
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {DISPLAY_STATUSES.map((st) => {
                const isSelected = status === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatus(st.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: isSelected
                        ? '1.5px solid var(--color-primary)'
                        : '1.5px solid var(--color-border)',
                      backgroundColor: isSelected
                        ? 'rgba(222, 209, 193, 0.15)'
                        : 'var(--color-background)',
                      color: isSelected ? 'var(--color-primary)' : 'var(--color-text)',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    {st.label}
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
