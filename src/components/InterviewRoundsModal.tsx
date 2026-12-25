import { useState } from 'react';
import type { InterviewRound, Job } from '../types/job';

interface InterviewRoundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job;
  currentPerson: 'adithya' | 'uzair';
  onSaveRounds: (jobId: string, personKey: 'adithya' | 'uzair', rounds: InterviewRound[]) => Promise<void>;
}

const DEFAULT_ROUNDS: Omit<InterviewRound, 'id'>[] = [
  { name: '1. Recruiter / HR Screening', completed: false },
  { name: '2. Technical / Coding Round', completed: false },
  { name: '3. System Design / Take-Home', completed: false },
  { name: '4. Hiring Manager / Behavioral', completed: false },
];

export function InterviewRoundsModal({
  isOpen,
  onClose,
  job,
  currentPerson,
  onSaveRounds,
}: InterviewRoundsModalProps) {
  const existingRounds =
    job.progress?.[currentPerson]?.interviewRounds ||
    job.interviewRounds ||
    DEFAULT_ROUNDS.map((r, i) => ({ ...r, id: `round_${i + 1}` }));

  const [rounds, setRounds] = useState<InterviewRound[]>(existingRounds);
  const [newRoundName, setNewRoundName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleToggleRound = (id: string) => {
    setRounds((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setRounds((prev) => prev.map((r) => (r.id === id ? { ...r, notes } : r)));
  };

  const handleUpdateDate = (id: string, date: string) => {
    setRounds((prev) => prev.map((r) => (r.id === id ? { ...r, date } : r)));
  };

  const handleAddRound = () => {
    if (!newRoundName.trim()) return;
    setRounds((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        name: newRoundName.trim(),
        completed: false,
      },
    ]);
    setNewRoundName('');
  };

  const handleDeleteRound = (id: string) => {
    setRounds((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveRounds(job.id, currentPerson, rounds);
      onClose();
    } catch (err) {
      console.error('Failed to save rounds:', err);
    } finally {
      setIsSaving(false);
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
          borderRadius: '18px',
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
            padding: '18px 22px',
            borderBottom: '1.5px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Interview Rounds Checklist
            </h3>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
              {job.company} — {job.title} ({currentPerson.toUpperCase()})
            </span>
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

        {/* Body */}
        <div
          style={{
            padding: '20px 22px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {rounds.map((round) => (
            <div
              key={round.id}
              style={{
                backgroundColor: 'var(--color-background)',
                borderRadius: '12px',
                border: '1.5px solid var(--color-border)',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={round.completed}
                    onChange={() => handleToggleRound(round.id)}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                  />
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: 800,
                      color: 'var(--color-text)',
                      textDecoration: round.completed ? 'line-through' : 'none',
                      opacity: round.completed ? 0.7 : 1,
                    }}
                  >
                    {round.name}
                  </span>
                </label>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="date"
                    value={round.date || ''}
                    onChange={(e) => handleUpdateDate(round.id, e.target.value)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'var(--color-surface)',
                      color: 'var(--color-text)',
                      fontSize: '11px',
                    }}
                  />
                  <button
                    onClick={() => handleDeleteRound(round.id)}
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-text-secondary)',
                      cursor: 'pointer',
                      fontSize: '14px',
                      padding: '2px',
                    }}
                    title="Remove round"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Round Notes / Questions */}
              <input
                type="text"
                placeholder="Questions asked, prep notes, feedback..."
                value={round.notes || ''}
                onChange={(e) => handleUpdateNotes(round.id, e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontSize: '12px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          ))}

          {/* Add custom round */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
            <input
              type="text"
              placeholder="+ Add round (e.g. Partner Chat, Machine Coding)..."
              value={newRoundName}
              onChange={(e) => setNewRoundName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddRound();
                }
              }}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-background)',
                color: 'var(--color-text)',
                fontSize: '13px',
              }}
            />
            <button
              onClick={handleAddRound}
              type="button"
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-primary-text)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              Add
            </button>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1.5px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
          }}
        >
          <button
            onClick={onClose}
            type="button"
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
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
            onClick={handleSave}
            disabled={isSaving}
            type="button"
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-primary-text)',
              fontSize: '13px',
              fontWeight: 800,
              cursor: isSaving ? 'not-allowed' : 'pointer',
              opacity: isSaving ? 0.7 : 1,
            }}
          >
            {isSaving ? 'Saving...' : 'Save Rounds'}
          </button>
        </div>
      </div>
    </div>
  );
}
