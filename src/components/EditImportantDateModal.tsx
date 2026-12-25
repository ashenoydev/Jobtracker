import { useState, useEffect, type FormEvent } from 'react';
import type { ImportantDate } from '../types/job';

interface EditImportantDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  dateItem: ImportantDate | null;
  onSave: (
    id: string,
    data: {
      title: string;
      date: string;
      time?: string;
      targetPerson: 'both' | 'adithya' | 'uzair';
      notes?: string;
    }
  ) => Promise<void>;
}

export function EditImportantDateModal({
  isOpen,
  onClose,
  dateItem,
  onSave,
}: EditImportantDateModalProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [targetPerson, setTargetPerson] = useState<'both' | 'adithya' | 'uzair'>('both');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (dateItem) {
      setTitle(dateItem.title || '');
      setDate(dateItem.date || '');
      setTime(dateItem.time || '');
      setTargetPerson(dateItem.targetPerson || 'both');
      setNotes(dateItem.notes || '');
      setError(null);
    }
  }, [dateItem]);

  if (!isOpen || !dateItem) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) {
      setError('Title and date are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave(dateItem.id, {
        title: title.trim(),
        date,
        time: time || undefined,
        targetPerson,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      console.error('Failed to update date:', err);
      setError(err instanceof Error ? err.message : 'Failed to update date.');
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
          maxWidth: '520px',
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
              Edit Deadline / Test Date
            </h2>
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
              Title / Description *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Google OA, TCS NQT, Uber Coding Round"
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

          {/* Date & Time */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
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
                Time (Optional)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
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

          {/* Target Candidate */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Candidate
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {(
                [
                  { id: 'both', label: 'Both' },
                  { id: 'adithya', label: 'Adithya' },
                  { id: 'uzair', label: 'Uzair' },
                ] as const
              ).map((cand) => {
                const isSelected = targetPerson === cand.id;
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => setTargetPerson(cand.id)}
                    style={{
                      padding: '8px 12px',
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
                    {cand.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)' }}>
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Portal link, syllabus, test guidelines..."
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
