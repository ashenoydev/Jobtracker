import { useState, type FormEvent } from 'react';
import { Avatar } from './Avatar';
import type { Notice } from '../types/job';

interface NoticeBoardProps {
  notices: Notice[];
  onAddNotice: (content: string) => Promise<void>;
  onDeleteNotice: (id: string) => Promise<void>;
}

export function NoticeBoard({
  notices,
  onAddNotice,
  onDeleteNotice,
}: NoticeBoardProps) {
  const [content, setContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsPosting(true);
    try {
      await onAddNotice(content);
      setContent('');
    } catch (err) {
      console.error('Failed to post notice:', err);
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '18px',
        border: '2px solid var(--color-border)',
        padding: '24px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Notice Board
          </h3>
        </div>
        <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)', fontWeight: 800 }}>
          {notices.length} notice{notices.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Post new notice form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <textarea
          rows={2}
          placeholder="Leave an important message for both of us (e.g. 'Amazon referrals open', 'Check resume format')..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 16px',
            borderRadius: '12px',
            border: '2px solid var(--color-border)',
            backgroundColor: 'var(--color-background)',
            color: 'var(--color-text)',
            fontSize: '15px',
            fontWeight: 600,
            fontFamily: 'inherit',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={isPosting || !content.trim()}
            style={{
              padding: '10px 20px',
              borderRadius: '20px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-primary-text)',
              fontWeight: 800,
              fontSize: '14px',
              cursor: isPosting || !content.trim() ? 'not-allowed' : 'pointer',
              opacity: isPosting || !content.trim() ? 0.6 : 1,
              whiteSpace: 'nowrap',
            }}
          >
            {isPosting ? 'Posting...' : 'Post Notice'}
          </button>
        </div>
      </form>

      {/* Notice list */}
      {notices.length === 0 ? (
        <div
          style={{
            padding: '24px',
            textAlign: 'center',
            backgroundColor: 'var(--color-background)',
            borderRadius: '14px',
            color: 'var(--color-text-secondary)',
            fontSize: '16px',
            fontWeight: 700,
          }}
        >
          No pinned notes yet. Share interview tips, deadlines, or referral updates here!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {notices.map((notice) => {
            const timeStr = new Date(notice.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={notice.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '16px',
                  padding: '16px 20px',
                  backgroundColor: 'var(--color-background)',
                  borderRadius: '14px',
                  borderLeft: `6px solid ${notice.accentColor || 'var(--color-primary)'}`,
                  borderTop: '1px solid var(--color-border)',
                  borderRight: '1px solid var(--color-border)',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <Avatar
                  name={notice.createdByName}
                  src={notice.userAvatar}
                  size="chip"
                  customPx={36}
                  ringWidth={2.5}
                  ringColor={notice.accentColor || 'var(--color-primary)'}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    {notice.pinned && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          backgroundColor: '#EF4444',
                          color: '#FFFFFF',
                          padding: '1px 6px',
                          borderRadius: '8px',
                          letterSpacing: '0.04em',
                        }}
                      >
                        PINNED
                      </span>
                    )}
                    <span style={{ fontSize: '14px', fontWeight: 900, color: 'var(--color-text)' }}>
                      {notice.createdByName}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      {timeStr}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: '14px',
                      color: 'var(--color-text)',
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.45,
                      fontWeight: 500,
                    }}
                  >
                    {notice.content}
                  </p>
                </div>
                <button
                  onClick={() => onDeleteNotice(notice.id)}
                  title="Delete notice"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-text-secondary)',
                    cursor: 'pointer',
                    fontSize: '20px',
                    padding: '6px',
                    borderRadius: '6px',
                  }}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
