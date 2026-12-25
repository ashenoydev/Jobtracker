import { useState, useRef, useEffect, type FormEvent } from 'react';
import type { PersonalNote } from '../types/job';
import type { UserProfile } from '../config/profiles';
import { PROFILES } from '../config/profiles';
import { Avatar } from './Avatar';

interface NotesSectionProps {
  notes: PersonalNote[];
  currentProfile: UserProfile;
  currentUserEmail: string;
  onAddNote: (data: {
    title: string;
    content: string;
    author: 'adithya' | 'uzair';
    color?: string;
    pinned?: boolean;
  }) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  onTogglePin: (id: string, isPinned: boolean) => Promise<void>;
  onUpdateColor?: (id: string, color: string) => Promise<void>;
  onUpdateNote?: (id: string, data: { title?: string; content?: string }) => Promise<void>;
}

// Google Keep-inspired pastel colors
export const KEEP_COLORS: { id: string; label: string; bg: string; border: string; darkBg: string }[] = [
  { id: 'default', label: 'Default', bg: 'var(--color-surface)', border: 'var(--color-border)', darkBg: 'var(--color-surface)' },
  { id: 'yellow', label: 'Sunny Yellow', bg: '#FEF9C3', border: '#FDE047', darkBg: '#3F350C' },
  { id: 'green', label: 'Mint Green', bg: '#DCFCE7', border: '#86EFAC', darkBg: '#0F3820' },
  { id: 'blue', label: 'Sky Blue', bg: '#E0F2FE', border: '#7DD3FC', darkBg: '#0C2E46' },
  { id: 'purple', label: 'Lavender', bg: '#F3E8FF', border: '#D8B4FE', darkBg: '#2E1547' },
  { id: 'pink', label: 'Rose Pink', bg: '#FCE7F3', border: '#F472B6', darkBg: '#44142D' },
  { id: 'orange', label: 'Warm Orange', bg: '#FFEDD5', border: '#FDBA74', darkBg: '#45200A' },
  { id: 'teal', label: 'Teal Foam', bg: '#CCFBF1', border: '#5EEAD4', darkBg: '#0A3A35' },
];

export function getNoteContrast(bgColor?: string) {
  if (!bgColor || bgColor === 'default' || bgColor === 'var(--color-surface)') {
    return {
      text: 'var(--color-text)',
      textSecondary: 'var(--color-text-secondary)',
      placeholder: 'var(--color-text-secondary)',
      border: 'var(--color-border)',
      isCustom: false,
    };
  }

  return {
    text: '#0F172A', // Deep obsidian dark slate for crisp readability on pastel colors
    textSecondary: '#334155',
    placeholder: '#475569',
    border: 'rgba(0, 0, 0, 0.18)',
    isCustom: true,
  };
}

/**
 * Renders inline formatted text:
 * Bold (**text**, <b>text</b>, <strong>text</strong>)
 * Italics (*text*, _text_, <i>text</i>, <em>text</em>)
 * Bold+Italics (***text***)
 * Code (`text`)
 * Strikethrough (~~text~~)
 */
export function renderInlineFormattedText(text: string): React.ReactNode[] {
  const regex = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|<b>.*?<\/b>|<strong>.*?<\/strong>|<i>.*?<\/i>|<em>.*?<\/em>|`[^`]+`|~~[^~]+~~)/g;
  const parts = text.split(regex);
  return parts.map((part, index) => {
    if (!part) return null;
    if (part.startsWith('***') && part.endsWith('***') && part.length >= 6) {
      return <strong key={index}><em>{part.slice(3, -3)}</em></strong>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if ((part.startsWith('<b>') && part.endsWith('</b>')) || (part.startsWith('<strong>') && part.endsWith('</strong>'))) {
      const inner = part.replace(/^<[^>]+>/, '').replace(/<\/[^>]+>$/, '');
      return <strong key={index}>{inner}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length >= 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    if ((part.startsWith('<i>') && part.endsWith('</i>')) || (part.startsWith('<em>') && part.endsWith('</em>'))) {
      const inner = part.replace(/^<[^>]+>/, '').replace(/<\/[^>]+>$/, '');
      return <em key={index}>{inner}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          style={{
            padding: '1px 4px',
            borderRadius: '4px',
            backgroundColor: 'rgba(0, 0, 0, 0.08)',
            fontSize: '0.9em',
            fontFamily: 'monospace',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length >= 4) {
      return <del key={index}>{part.slice(2, -2)}</del>;
    }
    return part;
  });
}

/**
 * Formatted Note Component:
 * Automatically parses bullet points, numbered lists, line breaks, and inline formatting.
 */
export function FormattedNoteContent({
  content,
  textColor,
  maxHeight,
}: {
  content: string;
  textColor?: string;
  maxHeight?: string;
}) {
  if (!content) return null;

  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let currentList: { type: 'ul' | 'ol'; items: string[] } | null = null;

  const flushList = () => {
    if (!currentList) return;
    const ListTag = currentList.type;
    const listIndex = blocks.length;
    blocks.push(
      <ListTag
        key={`list-${listIndex}`}
        style={{
          margin: '4px 0',
          paddingLeft: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
          listStyleType: currentList.type === 'ul' ? 'disc' : 'decimal',
        }}
      >
        {currentList.items.map((item, i) => (
          <li key={i} style={{ lineHeight: 1.5, wordBreak: 'break-word' }}>
            {renderInlineFormattedText(item)}
          </li>
        ))}
      </ListTag>
    );
    currentList = null;
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const trimmed = rawLine.trim();

    const bulletMatch = rawLine.match(/^(\s*)([-*•])\s+(.*)$/);
    const numberMatch = rawLine.match(/^(\s*)(\d+)[.)]\s+(.*)$/);

    if (bulletMatch) {
      if (currentList && currentList.type !== 'ul') {
        flushList();
      }
      if (!currentList) {
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(bulletMatch[3]);
    } else if (numberMatch) {
      if (currentList && currentList.type !== 'ol') {
        flushList();
      }
      if (!currentList) {
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(numberMatch[3]);
    } else {
      flushList();
      if (trimmed === '') {
        blocks.push(<div key={`empty-${idx}`} style={{ height: '8px' }} />);
      } else {
        blocks.push(
          <div
            key={`p-${idx}`}
            style={{
              lineHeight: 1.5,
              wordBreak: 'break-word',
              margin: '2px 0',
            }}
          >
            {renderInlineFormattedText(rawLine)}
          </div>
        );
      }
    }
  }
  flushList();

  return (
    <div
      style={{
        color: textColor || 'inherit',
        fontSize: '14px',
        maxHeight: maxHeight || undefined,
        overflowY: maxHeight ? 'auto' : undefined,
      }}
    >
      {blocks}
    </div>
  );
}

/**
 * Inserts bold, italics, bullets, or numbers into a textarea.
 */
export function applyFormatting(
  textarea: HTMLTextAreaElement | null,
  format: 'bold' | 'italic' | 'bullet' | 'number',
  setValue: (val: string) => void
) {
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  const selected = text.slice(start, end);

  if (format === 'bold') {
    if (selected) {
      const replacement = `**${selected}**`;
      const newText = text.slice(0, start) + replacement + text.slice(end);
      setValue(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, start + replacement.length);
      }, 0);
    } else {
      const replacement = `**bold text**`;
      const newText = text.slice(0, start) + replacement + text.slice(end);
      setValue(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + 2, start + 11);
      }, 0);
    }
  } else if (format === 'italic') {
    if (selected) {
      const replacement = `*${selected}*`;
      const newText = text.slice(0, start) + replacement + text.slice(end);
      setValue(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, start + replacement.length);
      }, 0);
    } else {
      const replacement = `*italic text*`;
      const newText = text.slice(0, start) + replacement + text.slice(end);
      setValue(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + 1, start + 12);
      }, 0);
    }
  } else if (format === 'bullet') {
    if (selected) {
      const lines = selected.split('\n');
      const formatted = lines
        .map((l) => (l.trim().startsWith('• ') || l.trim().startsWith('- ') ? l : `• ${l}`))
        .join('\n');
      const newText = text.slice(0, start) + formatted + text.slice(end);
      setValue(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, start + formatted.length);
      }, 0);
    } else {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1;
      const currentLine = text.slice(lineStart);
      const isAlreadyBullet = currentLine.trim().startsWith('• ') || currentLine.trim().startsWith('- ');
      if (!isAlreadyBullet) {
        const newText = text.slice(0, lineStart) + '• ' + text.slice(lineStart);
        setValue(newText);
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + 2, start + 2);
        }, 0);
      }
    }
  } else if (format === 'number') {
    if (selected) {
      const lines = selected.split('\n');
      const formatted = lines
        .map((line, idx) => {
          const clean = line.replace(/^\d+[\.\)]\s*/, '');
          return `${idx + 1}. ${clean}`;
        })
        .join('\n');
      const newText = text.slice(0, start) + formatted + text.slice(end);
      setValue(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, start + formatted.length);
      }, 0);
    } else {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1;
      const currentLine = text.slice(lineStart);
      const isAlreadyNumber = /^\d+[\.\)]\s*/.test(currentLine.trim());
      if (!isAlreadyNumber) {
        const newText = text.slice(0, lineStart) + '1. ' + text.slice(lineStart);
        setValue(newText);
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + 3, start + 3);
        }, 0);
      }
    }
  }
}

/**
 * Compact toolbar for formatting note text
 */
function NoteFormattingToolbar({
  onApply,
  textColor,
  borderColor,
}: {
  onApply: (format: 'bold' | 'italic' | 'bullet' | 'number') => void;
  textColor?: string;
  borderColor?: string;
}) {
  const btnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '3px',
    padding: '3px 8px',
    borderRadius: '6px',
    border: `1px solid ${borderColor || 'var(--color-border)'}`,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    color: textColor || 'var(--color-text)',
    fontSize: '11px',
    cursor: 'pointer',
    userSelect: 'none',
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', padding: '2px 0' }}>
      <button
        type="button"
        title="Bold (Ctrl+B)"
        onClick={() => onApply('bold')}
        style={{ ...btnStyle, fontWeight: 900 }}
      >
        <strong>B</strong>
      </button>
      <button
        type="button"
        title="Italics (Ctrl+I)"
        onClick={() => onApply('italic')}
        style={{ ...btnStyle, fontStyle: 'italic', fontWeight: 700 }}
      >
        <em>I</em>
      </button>
      <button
        type="button"
        title="Bullet list"
        onClick={() => onApply('bullet')}
        style={{ ...btnStyle, fontWeight: 700 }}
      >
        <span>•</span> Bullet
      </button>
      <button
        type="button"
        title="Numbered list"
        onClick={() => onApply('number')}
        style={{ ...btnStyle, fontWeight: 700 }}
      >
        <span>1.</span> Numbered
      </button>
    </div>
  );
}

export function NotesSection({
  notes,
  currentProfile,
  onAddNote,
  onDeleteNote,
  onTogglePin,
  onUpdateColor,
  onUpdateNote,
}: NotesSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedColor, setSelectedColor] = useState('default');
  const [isPinned, setIsPinned] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [authorFilter, setAuthorFilter] = useState<'all' | 'adithya' | 'uzair'>('all');

  // Editing state for an existing note
  const [editingNote, setEditingNote] = useState<PersonalNote | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTab, setEditTab] = useState<'write' | 'preview'>('write');

  // Active color picker popover on card
  const [colorPickerNoteId, setColorPickerNoteId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const createTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const adithyaProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'adithya')!;
  const uzairProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'uzair')!;

  const currentAuthorKey = currentProfile.name.toLowerCase() as 'adithya' | 'uzair';

  // Collapse creator on outside click if empty
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (!title.trim() && !content.trim()) {
          setIsExpanded(false);
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [title, content]);

  const handleCreateNote = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim() && !content.trim()) {
      setIsExpanded(false);
      return;
    }

    setIsSubmitting(true);
    try {
      const colorObj = KEEP_COLORS.find((c) => c.id === selectedColor);
      await onAddNote({
        title: title.trim(),
        content: content.trim(),
        author: currentAuthorKey,
        color: colorObj ? colorObj.bg : 'var(--color-surface)',
        pinned: isPinned,
      });

      // Reset
      setTitle('');
      setContent('');
      setSelectedColor('default');
      setIsPinned(false);
      setIsExpanded(false);
    } catch (err) {
      console.error('Failed to create note:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingNote || !onUpdateNote) return;
    try {
      await onUpdateNote(editingNote.id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setEditingNote(null);
    } catch (err) {
      console.error('Failed to edit note:', err);
    }
  };

  // Filter notes
  const filteredNotes = notes.filter((n) => {
    if (authorFilter !== 'all' && n.author !== authorFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = n.title?.toLowerCase().includes(q);
      const matchContent = n.content?.toLowerCase().includes(q);
      const matchAuthor = n.authorName?.toLowerCase().includes(q);
      if (!matchTitle && !matchContent && !matchAuthor) return false;
    }
    return true;
  });

  const pinnedNotes = filteredNotes.filter((n) => n.pinned);
  const otherNotes = filteredNotes.filter((n) => !n.pinned);

  const getProfileForAuthor = (author: 'adithya' | 'uzair') => {
    return author === 'adithya' ? adithyaProfile : uzairProfile;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header & Search Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          backgroundColor: 'var(--color-surface)',
          padding: '16px 22px',
          borderRadius: '16px',
          border: '1.5px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Shared Notes &amp; Prep
            </h2>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                padding: '3px 10px',
                borderRadius: '12px',
                backgroundColor: 'rgba(222, 209, 193, 0.15)',
                color: 'var(--color-primary)',
              }}
            >
              Collaborative Workspace
            </span>
          </div>
        </div>

        {/* Search & Author Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 16px',
                borderRadius: '20px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-background)',
                color: 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 600,
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                type="button"
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-text-secondary)',
                  cursor: 'pointer',
                  fontSize: '13px',
                  padding: '2px',
                }}
              >
                ✕
              </button>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--color-background)',
              borderRadius: '10px',
              padding: '3px',
              border: '1.5px solid var(--color-border)',
            }}
          >
            <button
              onClick={() => setAuthorFilter('all')}
              type="button"
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: authorFilter === 'all' ? 'var(--color-primary)' : 'transparent',
                color: authorFilter === 'all' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              All ({notes.length})
            </button>
            <button
              onClick={() => setAuthorFilter('adithya')}
              type="button"
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: authorFilter === 'adithya' ? adithyaProfile.accentColor : 'transparent',
                color: authorFilter === 'adithya' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Adithya
            </button>
            <button
              onClick={() => setAuthorFilter('uzair')}
              type="button"
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: authorFilter === 'uzair' ? uzairProfile.accentColor : 'transparent',
                color: authorFilter === 'uzair' ? '#161A22' : 'var(--color-text)',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Uzair
            </button>
          </div>
        </div>
      </div>

        {/* Google Keep "Take a Note..." Creator Card */}
        {(() => {
          const creatorBg =
            selectedColor === 'default'
              ? 'var(--color-surface)'
              : KEEP_COLORS.find((c) => c.id === selectedColor)?.bg || 'var(--color-surface)';
          const creatorContrast = getNoteContrast(selectedColor === 'default' ? undefined : creatorBg);

          return (
            <div
              ref={containerRef}
              style={{
                width: '100%',
                maxWidth: '580px',
                margin: '0 auto',
                backgroundColor: creatorBg,
                borderRadius: '16px',
                border: selectedColor === 'default' ? '1.5px solid var(--color-border)' : `1.5px solid ${creatorContrast.border}`,
                boxShadow: isExpanded ? '0 8px 24px rgba(0, 0, 0, 0.12)' : 'var(--shadow-sm)',
                transition: 'all 0.2s ease',
                padding: isExpanded ? '14px 18px' : '10px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                boxSizing: 'border-box',
              }}
            >
              {!isExpanded ? (
                /* Collapsed bar */
                <div
                  onClick={() => setIsExpanded(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'text',
                    padding: '6px 0',
                  }}
                >
                  <span style={{ fontSize: '15px', fontWeight: 600, color: creatorContrast.textSecondary }}>
                    Take a note...
                  </span>
                </div>
              ) : (
                /* Expanded form */
                <form onSubmit={handleCreateNote} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={creatorContrast.isCustom ? 'note-input-dark' : ''}
                      style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        fontSize: '16px',
                        fontWeight: 900,
                        color: creatorContrast.text,
                        padding: '4px 0',
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setIsPinned(!isPinned)}
                      title={isPinned ? 'Unpin note' : 'Pin note to top'}
                      style={{
                        background: 'none',
                        border: isPinned
                          ? (creatorContrast.isCustom ? '1px solid #0F172A' : '1px solid var(--color-primary)')
                          : `1px solid ${creatorContrast.border}`,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        color: isPinned
                          ? (creatorContrast.isCustom ? '#0F172A' : 'var(--color-primary)')
                          : creatorContrast.textSecondary,
                      }}
                    >
                      {isPinned ? 'PINNED' : 'PIN'}
                    </button>
                  </div>

                  {/* Formatting Toolbar */}
                  <NoteFormattingToolbar
                    onApply={(format) => applyFormatting(createTextareaRef.current, format, setContent)}
                    textColor={creatorContrast.text}
                    borderColor={creatorContrast.border}
                  />

                  <textarea
                    ref={createTextareaRef}
                    rows={3}
                    placeholder="Take a note, revision points, checklist... (Supports **bold**, *italics*, • bullets, 1. numbers)"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                        e.preventDefault();
                        applyFormatting(createTextareaRef.current, 'bold', setContent);
                      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                        e.preventDefault();
                        applyFormatting(createTextareaRef.current, 'italic', setContent);
                      }
                    }}
                    className={creatorContrast.isCustom ? 'note-input-dark' : ''}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: creatorContrast.text,
                      resize: 'none',
                      fontFamily: 'inherit',
                      lineHeight: 1.5,
                    }}
                  />

                  {/* Color Palette Selector & Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: `1px solid ${creatorContrast.border}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {KEEP_COLORS.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setSelectedColor(col.id)}
                          title={col.label}
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            backgroundColor: col.bg,
                            border: selectedColor === col.id ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                            cursor: 'pointer',
                            boxShadow: selectedColor === col.id ? '0 0 0 2px var(--color-primary)' : 'none',
                            transition: 'transform 0.1s',
                            transform: selectedColor === col.id ? 'scale(1.15)' : 'scale(1)',
                          }}
                        />
                      ))}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setTitle('');
                          setContent('');
                          setSelectedColor('default');
                          setIsPinned(false);
                          setIsExpanded(false);
                        }}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          background: 'transparent',
                          color: creatorContrast.textSecondary,
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting || (!title.trim() && !content.trim())}
                        style={{
                          padding: '6px 16px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: 'var(--color-primary)',
                          color: 'var(--color-primary-text)',
                          fontWeight: 800,
                          fontSize: '13px',
                          cursor: isSubmitting || (!title.trim() && !content.trim()) ? 'not-allowed' : 'pointer',
                          opacity: isSubmitting || (!title.trim() && !content.trim()) ? 0.6 : 1,
                        }}
                      >
                        {isSubmitting ? 'Saving...' : 'Save Note'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          );
        })()}

      {/* ─── PINNED SECTION ─── */}
      {pinnedNotes.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              PINNED ({pinnedNotes.length})
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '16px',
            }}
          >
            {pinnedNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                currentProfile={currentProfile}
                getProfileForAuthor={getProfileForAuthor}
                onTogglePin={onTogglePin}
                onDeleteNote={onDeleteNote}
                onUpdateColor={onUpdateColor}
                onStartEdit={(n) => {
                  setEditingNote(n);
                  setEditTitle(n.title);
                  setEditContent(n.content);
                  setEditTab('write');
                }}
                colorPickerNoteId={colorPickerNoteId}
                setColorPickerNoteId={setColorPickerNoteId}
              />
            ))}
          </div>
        </div>
      )}

      {/* ─── OTHERS SECTION ─── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {pinnedNotes.length > 0 && (
          <span style={{ fontSize: '11px', fontWeight: 900, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            OTHERS ({otherNotes.length})
          </span>
        )}

        {otherNotes.length === 0 && pinnedNotes.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: 'var(--color-surface)',
              borderRadius: '16px',
              border: '1.5px solid var(--color-border)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <p style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: '0 0 6px 0' }}>
              No notes yet
            </p>
            <p style={{ fontSize: '14px', margin: 0 }}>
              Use the card above to create your first collaborative note with Adithya and Uzair.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '16px',
            }}
          >
            {otherNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                currentProfile={currentProfile}
                getProfileForAuthor={getProfileForAuthor}
                onTogglePin={onTogglePin}
                onDeleteNote={onDeleteNote}
                onUpdateColor={onUpdateColor}
                onStartEdit={(n) => {
                  setEditingNote(n);
                  setEditTitle(n.title);
                  setEditContent(n.content);
                  setEditTab('write');
                }}
                colorPickerNoteId={colorPickerNoteId}
                setColorPickerNoteId={setColorPickerNoteId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Edit Note Modal */}
      {editingNote && (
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
          onClick={() => setEditingNote(null)}
        >
          {(() => {
            const editContrast = getNoteContrast(editingNote.color);
            return (
              <div
                style={{
                  backgroundColor: editingNote.color || 'var(--color-surface)',
                  borderRadius: '18px',
                  border: `2px solid ${editContrast.border}`,
                  width: '100%',
                  maxWidth: '520px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  boxShadow: 'var(--shadow-md)',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  placeholder="Title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className={editContrast.isCustom ? 'note-input-dark' : ''}
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    fontSize: '18px',
                    fontWeight: 900,
                    color: editContrast.text,
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <NoteFormattingToolbar
                    onApply={(format) => applyFormatting(editTextareaRef.current, format, setEditContent)}
                    textColor={editContrast.text}
                    borderColor={editContrast.border}
                  />
                  <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(0, 0, 0, 0.06)', padding: '2px', borderRadius: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setEditTab('write')}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: editTab === 'write' ? 'var(--color-primary)' : 'transparent',
                        color: editTab === 'write' ? 'var(--color-primary-text)' : editContrast.textSecondary,
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditTab('preview')}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: editTab === 'preview' ? 'var(--color-primary)' : 'transparent',
                        color: editTab === 'preview' ? 'var(--color-primary-text)' : editContrast.textSecondary,
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {editTab === 'write' ? (
                  <textarea
                    ref={editTextareaRef}
                    rows={6}
                    placeholder="Note content... (Supports **bold**, *italics*, • bullets, 1. numbers)"
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                        e.preventDefault();
                        applyFormatting(editTextareaRef.current, 'bold', setEditContent);
                      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                        e.preventDefault();
                        applyFormatting(editTextareaRef.current, 'italic', setEditContent);
                      }
                    }}
                    className={editContrast.isCustom ? 'note-input-dark' : ''}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      fontSize: '15px',
                      fontWeight: 600,
                      color: editContrast.text,
                      resize: 'vertical',
                      fontFamily: 'inherit',
                      lineHeight: 1.5,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      minHeight: '140px',
                      maxHeight: '320px',
                      overflowY: 'auto',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(0, 0, 0, 0.04)',
                      border: `1px solid ${editContrast.border}`,
                    }}
                  >
                    {editContent.trim() ? (
                      <FormattedNoteContent
                        content={editContent}
                        textColor={editContrast.text}
                      />
                    ) : (
                      <span style={{ fontSize: '13px', fontStyle: 'italic', color: editContrast.textSecondary }}>
                        Nothing to preview
                      </span>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px', borderTop: `1px solid ${editContrast.border}` }}>
                  <button
                    onClick={() => setEditingNote(null)}
                    type="button"
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: `1px solid ${editContrast.border}`,
                      backgroundColor: 'transparent',
                      color: editContrast.textSecondary,
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    type="button"
                    style={{
                      padding: '8px 20px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'var(--color-primary)',
                      color: 'var(--color-primary-text)',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Save
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

interface NoteCardProps {
  note: PersonalNote;
  currentProfile: UserProfile;
  getProfileForAuthor: (author: 'adithya' | 'uzair') => UserProfile;
  onTogglePin: (id: string, isPinned: boolean) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  onUpdateColor?: (id: string, color: string) => Promise<void>;
  onStartEdit: (note: PersonalNote) => void;
  colorPickerNoteId: string | null;
  setColorPickerNoteId: (id: string | null) => void;
}

function NoteCard({
  note,
  getProfileForAuthor,
  onTogglePin,
  onDeleteNote,
  onUpdateColor,
  onStartEdit,
  colorPickerNoteId,
  setColorPickerNoteId,
}: NoteCardProps) {
  const authorProfile = getProfileForAuthor(note.author);
  const cardColor = note.color || 'var(--color-surface)';
  const cardContrast = getNoteContrast(note.color);
  const isColorPickerOpen = colorPickerNoteId === note.id;

  const formattedDate = new Date(note.updatedAt || note.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      style={{
        backgroundColor: cardColor,
        borderRadius: '16px',
        border: note.pinned ? '2px solid var(--color-primary)' : `1.5px solid ${cardContrast.border}`,
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        boxShadow: 'var(--shadow-sm)',
        position: 'relative',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        cursor: 'pointer',
      }}
      onClick={() => onStartEdit(note)}
    >
      {/* Header: Title and Pin */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <h4
          style={{
            fontSize: '16px',
            fontWeight: 900,
            color: cardContrast.text,
            margin: 0,
            lineHeight: 1.3,
            wordBreak: 'break-word',
          }}
        >
          {note.title || 'Untitled Note'}
        </h4>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(note.id, !note.pinned);
          }}
          title={note.pinned ? 'Unpin note' : 'Pin note'}
          style={{
            background: 'none',
            border: note.pinned ? '1px solid var(--color-primary)' : `1px solid ${cardContrast.border}`,
            borderRadius: '10px',
            cursor: 'pointer',
            fontSize: '10px',
            fontWeight: 800,
            padding: '2px 6px',
            color: note.pinned ? 'var(--color-primary)' : cardContrast.textSecondary,
            opacity: note.pinned ? 1 : 0.75,
            flexShrink: 0,
          }}
        >
          {note.pinned ? 'PINNED' : 'PIN'}
        </button>
      </div>

      {/* Content */}
      {note.content && (
        <FormattedNoteContent
          content={note.content}
          textColor={cardContrast.text}
          maxHeight="220px"
        />
      )}

      {/* Footer: Author chip, Color Picker, Delete */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 'auto',
          paddingTop: '8px',
          borderTop: `1px solid ${cardContrast.border}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Author Chip */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Avatar
            name={authorProfile.name}
            src={authorProfile.avatar}
            size="chip"
            customPx={22}
            ringWidth={1.5}
            ringColor={authorProfile.accentColor}
          />
          <span style={{ fontSize: '11px', fontWeight: 800, color: cardContrast.textSecondary }}>
            {authorProfile.name} • {formattedDate}
          </span>
        </div>

        {/* Action icons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
          {/* Color palette picker trigger */}
          {onUpdateColor && (
            <button
              type="button"
              onClick={() => setColorPickerNoteId(isColorPickerOpen ? null : note.id)}
              title="Change note color"
              style={{
                background: 'none',
                border: `1px solid ${cardContrast.border}`,
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                color: cardContrast.textSecondary,
                padding: '2px 6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-primary)' }} />
              Color
            </button>
          )}

          {/* Delete note */}
          <button
            type="button"
            onClick={() => {
              if (confirm(`Delete note "${note.title || 'Untitled'}"?`)) {
                onDeleteNote(note.id);
              }
            }}
            title="Delete note"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '13px',
              color: cardContrast.textSecondary,
              padding: '2px 6px',
              opacity: 0.75,
            }}
          >
            ✕
          </button>

          {/* Popover Color Picker */}
          {isColorPickerOpen && onUpdateColor && (
            <div
              style={{
                position: 'absolute',
                bottom: '28px',
                right: '0',
                backgroundColor: 'var(--color-surface)',
                borderRadius: '12px',
                border: '1.5px solid var(--color-border)',
                padding: '6px',
                display: 'flex',
                gap: '5px',
                boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                zIndex: 10,
              }}
            >
              {KEEP_COLORS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    onUpdateColor(note.id, col.bg);
                    setColorPickerNoteId(null);
                  }}
                  title={col.label}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    backgroundColor: col.bg,
                    border: '1px solid var(--color-border)',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
