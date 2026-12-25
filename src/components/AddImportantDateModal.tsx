import { useState, type FormEvent } from 'react';

interface AddImportantDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
  onAddDate: (data: {
    title: string;
    date: string;
    time?: string;
    targetPerson: 'both' | 'adithya' | 'uzair';
  }) => Promise<void>;
}

export function AddImportantDateModal({
  isOpen,
  onClose,
  initialDate,
  onAddDate,
}: AddImportantDateModalProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate || new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('');
  const [targetPerson, setTargetPerson] = useState<'both' | 'adithya' | 'uzair'>('both');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    setIsSubmitting(true);
    try {
      await onAddDate({
        title: title.trim(),
        date,
        time: time || undefined,
        targetPerson,
      });
      setTitle('');
      setTime('');
      onClose();
    } catch (err) {
      console.error('Failed to add important date:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
        animation: 'fadeIn 0.15s ease-out',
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
          maxWidth: '480px',
          boxShadow: 'var(--shadow-md)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1.5px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Add Interview / Important Date
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '2px 0 0 0' }}>
              Track technical rounds, OA deadlines, assessment tests, and offer decisions.
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '18px',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
              Title / Interview Round *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Google L4 System Design, Amazon OA2 Deadline, Final Round"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '12px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-background)',
                color: 'var(--color-text)',
                fontSize: '14px',
                fontWeight: 600,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '13px',
                  fontWeight: 700,
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
                Time (Optional)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-background)',
                  color: 'var(--color-text)',
                  fontSize: '13px',
                  fontWeight: 700,
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
              Target Person
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['both', 'adithya', 'uzair'] as const).map((p) => {
                const isSelected = targetPerson === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setTargetPerson(p)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '12px',
                      border: isSelected ? '2px solid var(--color-primary)' : '1.5px solid var(--color-border)',
                      backgroundColor: isSelected ? 'var(--color-primary)' : 'var(--color-background)',
                      color: isSelected ? 'var(--color-primary-text)' : 'var(--color-text)',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              onClick={onClose}
              type="button"
              style={{
                padding: '10px 20px',
                borderRadius: '20px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'transparent',
                color: 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !date}
              style={{
                padding: '10px 22px',
                borderRadius: '20px',
                border: 'none',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-primary-text)',
                fontSize: '14px',
                fontWeight: 800,
                cursor: isSubmitting || !title.trim() || !date ? 'not-allowed' : 'pointer',
                opacity: isSubmitting || !title.trim() || !date ? 0.6 : 1,
              }}
            >
              {isSubmitting ? 'Saving...' : 'Add to Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
