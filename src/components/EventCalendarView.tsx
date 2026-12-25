import { useState, useMemo } from 'react';
import type { TechEvent, EventCategory, EventAttendanceStatus, ImportantDate } from '../types/job';
import { AddEventModal, CATEGORY_META, STATUS_META, DISPLAY_CATEGORIES, DISPLAY_STATUSES } from './AddEventModal';
import { AddImportantDateModal } from './AddImportantDateModal';

function normalizeEventStatus(status?: string): EventAttendanceStatus {
  if (!status) return 'not_interested';
  if (status === 'interested') return 'not_interested';
  if (status === 'completed') return 'attending';
  return status as EventAttendanceStatus;
}

interface EventCalendarViewProps {
  events: TechEvent[];
  importantDates?: ImportantDate[];
  userName: string;
  onAddEvent: (data: {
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
  onUpdateStatus: (id: string, status: EventAttendanceStatus, person?: 'adithya' | 'uzair') => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddImportantDate?: (data: {
    title: string;
    date: string;
    time?: string;
    targetPerson: 'both' | 'adithya' | 'uzair';
  }) => Promise<void>;
  onDeleteImportantDate?: (id: string) => Promise<void>;
  onToggleCompleteImportantDate?: (id: string, completed: boolean) => Promise<void>;
  onEditEvent?: (event: TechEvent) => void;
  onEditImportantDate?: (date: ImportantDate) => void;
}

type ScheduleScope = 'all' | 'events' | 'dates';

export function EventCalendarView({
  events,
  importantDates = [],
  userName,
  onAddEvent,
  onUpdateStatus,
  onDeleteEvent,
  onAddImportantDate,
  onDeleteImportantDate,
  onToggleCompleteImportantDate,
  onEditEvent,
  onEditImportantDate,
}: EventCalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [scheduleScope, setScheduleScope] = useState<ScheduleScope>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'calendar' | 'agenda'>('calendar');
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState(false);
  const [isAddDateModalOpen, setIsAddDateModalOpen] = useState(false);
  const [modalInitialDate, setModalInitialDate] = useState<string | undefined>(undefined);

  // Month navigation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDateStr(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDateStr(null);
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(today.toISOString().slice(0, 10));
  };

  // Generate calendar days
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sunday
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days: { dateStr: string; dayNumber: number; isCurrentMonth: boolean }[] = [];

    // Prev month padding
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const prevD = daysInPrevMonth - i;
      const prevM = month === 0 ? 12 : month;
      const prevY = month === 0 ? year - 1 : year;
      const dateStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(prevD).padStart(2, '0')}`;
      days.push({ dateStr, dayNumber: prevD, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({ dateStr, dayNumber: i, isCurrentMonth: true });
    }

    // Next month padding to fill grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const nextM = month === 11 ? 1 : month + 2;
      const nextY = month === 11 ? year + 1 : year;
      const dateStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({ dateStr, dayNumber: i, isCurrentMonth: false });
    }

    return days;
  }, [year, month]);

  // Filtered tech events
  const filteredEvents = useMemo(() => {
    if (scheduleScope === 'dates') return [];
    return events.filter((e) => {
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'other') {
          if (e.category !== 'other' && e.category !== 'hackathon' && e.category !== 'webinar') return false;
        } else if (e.category !== selectedCategory) {
          return false;
        }
      }
      if (selectedStatus !== 'all') {
        const adithyaSt = e.attendance?.adithya || (e.author === 'adithya' ? normalizeEventStatus(e.status) : 'not_interested');
        const uzairSt = e.attendance?.uzair || (e.author === 'uzair' ? normalizeEventStatus(e.status) : 'not_interested');
        if (adithyaSt !== selectedStatus && uzairSt !== selectedStatus && normalizeEventStatus(e.status) !== selectedStatus) {
          return false;
        }
      }
      return true;
    });
  }, [events, scheduleScope, selectedCategory, selectedStatus]);

  // Filtered important dates
  const filteredDates = useMemo(() => {
    if (scheduleScope === 'events') return [];
    return importantDates;
  }, [importantDates, scheduleScope]);

  // Map items by dateStr
  const eventsByDate = useMemo(() => {
    const map: Record<string, TechEvent[]> = {};
    filteredEvents.forEach((e) => {
      if (!map[e.startDate]) map[e.startDate] = [];
      map[e.startDate].push(e);
    });
    return map;
  }, [filteredEvents]);

  const datesByDate = useMemo(() => {
    const map: Record<string, ImportantDate[]> = {};
    filteredDates.forEach((d) => {
      if (!map[d.date]) map[d.date] = [];
      map[d.date].push(d);
    });
    return map;
  }, [filteredDates]);

  // Selected date items (or all upcoming if no date selected)
  const detailEvents = useMemo(() => {
    if (selectedDateStr) {
      return filteredEvents.filter(
        (e) =>
          e.startDate === selectedDateStr ||
          (e.endDate && e.startDate <= selectedDateStr && e.endDate >= selectedDateStr)
      );
    }
    // Show upcoming sorted chronologically
    return [...filteredEvents].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [filteredEvents, selectedDateStr]);

  const detailDates = useMemo(() => {
    if (selectedDateStr) {
      return filteredDates.filter((d) => d.date === selectedDateStr);
    }
    return [...filteredDates].sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredDates, selectedDateStr]);

  // Google Calendar URL generator
  const getGoogleCalendarUrl = (ev: TechEvent | ImportantDate) => {
    const title = 'title' in ev ? ev.title : '';
    const startDateStr = 'startDate' in ev ? ev.startDate : ev.date;
    const startTimeStr = 'startTime' in ev ? ev.startTime : ('time' in ev ? ev.time : undefined);
    const location = 'location' in ev ? ev.location : '';

    const cleanDate = startDateStr.replace(/-/g, '');
    let datesParam = '';

    if (startTimeStr) {
      const cleanTime = startTimeStr.replace(':', '') + '00';
      const [h, m] = startTimeStr.split(':').map(Number);
      const endH = String((h + 1) % 24).padStart(2, '0');
      const cleanEndTime = `${endH}${String(m).padStart(2, '0')}00`;
      datesParam = `${cleanDate}T${cleanTime}/${cleanDate}T${cleanEndTime}`;
    } else {
      const nextDay = new Date(startDateStr);
      nextDay.setDate(nextDay.getDate() + 1);
      const cleanNextDate = nextDay.toISOString().slice(0, 10).replace(/-/g, '');
      datesParam = `${cleanDate}/${cleanNextDate}`;
    }

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      title
    )}&dates=${datesParam}&location=${encodeURIComponent(location || '')}&details=${encodeURIComponent(
      'Scheduled via Job Tracker'
    )}`;
  };

  const getDaysBadge = (startDateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(startDateStr);
    target.setHours(0, 0, 0, 0);

    const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return { label: 'Today', color: '#EF4444' };
    if (diffDays === 1) return { label: 'Tomorrow', color: '#F59E0B' };
    if (diffDays > 1 && diffDays <= 7) return { label: `In ${diffDays} days`, color: '#3B82F6' };
    if (diffDays > 7 && diffDays <= 30) return { label: `In ${diffDays}d`, color: '#8B5CF6' };
    if (diffDays < 0) return { label: `${Math.abs(diffDays)}d ago`, color: '#6B7280' };
    return { label: `In ${diffDays}d`, color: '#6B7280' };
  };

  const totalScheduleCount = events.length + importantDates.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      {/* Top Banner */}
      {/* Header Container */}
      <div className="calendar-header-container">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
              Schedule, Events &amp; Interviews
            </h2>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                padding: '3px 10px',
                borderRadius: '12px',
                backgroundColor: 'rgba(139, 92, 246, 0.15)',
                color: '#A78BFA',
                border: '1px solid rgba(139, 92, 246, 0.3)',
              }}
            >
              {totalScheduleCount} Items Scheduled
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* View Mode Toggle */}
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--color-background)',
              borderRadius: '20px',
              padding: '3px',
              border: '1.5px solid var(--color-border)',
            }}
          >
            <button
              onClick={() => setViewMode('calendar')}
              type="button"
              style={{
                padding: '7px 14px',
                borderRadius: '16px',
                border: 'none',
                backgroundColor: viewMode === 'calendar' ? 'var(--color-primary)' : 'transparent',
                color: viewMode === 'calendar' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              Month View
            </button>
            <button
              onClick={() => setViewMode('agenda')}
              type="button"
              style={{
                padding: '7px 14px',
                borderRadius: '16px',
                border: 'none',
                backgroundColor: viewMode === 'agenda' ? 'var(--color-primary)' : 'transparent',
                color: viewMode === 'agenda' ? 'var(--color-primary-text)' : 'var(--color-text)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              Agenda View
            </button>
          </div>

          {/* Add Actions */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {onAddImportantDate && (
              <button
                onClick={() => {
                  setModalInitialDate(selectedDateStr || undefined);
                  setIsAddDateModalOpen(true);
                }}
                type="button"
                style={{
                  padding: '9px 14px',
                  borderRadius: '20px',
                  border: '1.5px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                + Add Interview / Date
              </button>
            )}

            <button
              onClick={() => {
                setModalInitialDate(selectedDateStr || undefined);
                setIsAddEventModalOpen(true);
              }}
              type="button"
              style={{
                padding: '9px 18px',
                borderRadius: '20px',
                border: 'none',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-primary-text)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              + Add Event
            </button>
          </div>
        </div>
      </div>

      {/* Scope Selector: All / Events / Interviews */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div className="horizontal-scroll-chips">
          <button
            onClick={() => setScheduleScope('all')}
            type="button"
            className="filter-chip-btn"
            style={{
              border: `2px solid ${scheduleScope === 'all' ? 'var(--color-primary)' : 'var(--color-border)'}`,
              backgroundColor: scheduleScope === 'all' ? 'var(--color-primary)' : 'var(--color-surface)',
              color: scheduleScope === 'all' ? 'var(--color-primary-text)' : 'var(--color-text)',
            }}
          >
            All Schedule ({totalScheduleCount})
          </button>
          <button
            onClick={() => setScheduleScope('events')}
            type="button"
            className="filter-chip-btn"
            style={{
              border: `2px solid ${scheduleScope === 'events' ? '#8B5CF6' : 'var(--color-border)'}`,
              backgroundColor: scheduleScope === 'events' ? 'rgba(139, 92, 246, 0.2)' : 'var(--color-surface)',
              color: scheduleScope === 'events' ? '#C4B5FD' : 'var(--color-text)',
            }}
          >
            Hackathons &amp; Events ({events.length})
          </button>
          <button
            onClick={() => setScheduleScope('dates')}
            type="button"
            className="filter-chip-btn"
            style={{
              border: `2px solid ${scheduleScope === 'dates' ? '#F59E0B' : 'var(--color-border)'}`,
              backgroundColor: scheduleScope === 'dates' ? 'rgba(245, 158, 11, 0.2)' : 'var(--color-surface)',
              color: scheduleScope === 'dates' ? '#FCD34D' : 'var(--color-text)',
            }}
          >
            Interviews &amp; Deadlines ({importantDates.length})
          </button>
        </div>

        {/* Secondary Filters for Events */}
        {scheduleScope !== 'dates' && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '12px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <option value="all">All Categories</option>
              {DISPLAY_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '12px',
                border: '1.5px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <option value="all">All Statuses</option>
              {DISPLAY_STATUSES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Layout */}
      {viewMode === 'calendar' ? (
        <div className="calendar-split-layout">
          {/* Calendar Box */}
          <div className="calendar-box">
            {/* Month Header Nav */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                  {monthName} {year}
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={goToToday}
                  type="button"
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'transparent',
                    color: 'var(--color-text)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Today
                </button>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={prevMonth}
                    type="button"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-text)',
                      fontSize: '14px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ◀
                  </button>
                  <button
                    onClick={nextMonth}
                    type="button"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-text)',
                      fontSize: '14px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ▶
                  </button>
                </div>
              </div>
            </div>

            {/* Days of Week Header */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <span
                  key={d}
                  style={{
                    fontSize: '11px',
                    fontWeight: 900,
                    color: 'var(--color-text-secondary)',
                    textTransform: 'uppercase',
                    padding: '4px 0',
                  }}
                >
                  {d}
                </span>
              ))}
            </div>

            {/* Days Grid */}
            <div className="calendar-days-grid">
              {calendarDays.map((day) => {
                const todayStr = new Date().toISOString().slice(0, 10);
                const isToday = day.dateStr === todayStr;
                const isSelected = day.dateStr === selectedDateStr;
                const dayEvs = eventsByDate[day.dateStr] || [];
                const dayDts = datesByDate[day.dateStr] || [];
                const totalDayItems = dayEvs.length + dayDts.length;

                return (
                  <div
                    key={day.dateStr}
                    onClick={() => setSelectedDateStr(isSelected ? null : day.dateStr)}
                    className="calendar-day-cell"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--color-primary-tint)'
                        : day.isCurrentMonth
                        ? 'var(--color-background)'
                        : 'rgba(255,255,255,0.02)',
                      border: isSelected
                        ? '2px solid var(--color-primary)'
                        : isToday
                        ? '2px solid var(--color-primary)'
                        : '1px solid var(--color-border)',
                      opacity: day.isCurrentMonth ? 1 : 0.4,
                    }}
                  >
                    {/* Day Number Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: isToday || isSelected ? 900 : 700,
                          color: isToday
                            ? 'var(--color-primary-text)'
                            : isSelected
                            ? 'var(--color-primary)'
                            : 'var(--color-text)',
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isToday ? 'var(--color-primary)' : 'transparent',
                        }}
                      >
                        {day.dayNumber}
                      </span>

                      {totalDayItems > 0 && (
                        <span
                          style={{
                            fontSize: '9px',
                            fontWeight: 900,
                            backgroundColor: dayDts.length > 0 ? '#F59E0B' : 'var(--color-primary)',
                            color: dayDts.length > 0 ? '#FFFFFF' : 'var(--color-primary-text)',
                            borderRadius: '8px',
                            padding: '1px 4px',
                          }}
                        >
                          {totalDayItems}
                        </span>
                      )}
                    </div>

                    {/* Important Dates Badges */}
                    {dayDts.slice(0, 2).map((d) => (
                      <div
                        key={`dt-${d.id}`}
                        className="calendar-cell-pill"
                        style={{
                          fontSize: '10px',
                          fontWeight: 800,
                          backgroundColor: 'rgba(245, 158, 11, 0.18)',
                          color: '#FBBF24',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          borderRadius: '4px',
                          padding: '1px 4px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: 1.2,
                        }}
                        title={`Interview / Deadline: ${d.title}`}
                      >
                        {d.completed ? '✓ ' : ''}{d.title}
                      </div>
                    ))}

                    {/* Event Pills */}
                    {dayEvs.slice(0, 2).map((ev) => {
                      const meta = CATEGORY_META[ev.category] || CATEGORY_META.other;
                      const catLabel = ev.category === 'other' && ev.customCategory ? ev.customCategory : meta.label;
                      return (
                        <div
                          key={`ev-${ev.id}`}
                          className="calendar-cell-pill"
                          style={{
                            fontSize: '10px',
                            fontWeight: 800,
                            backgroundColor: meta ? meta.bg : 'var(--color-surface)',
                            color: meta ? meta.color : 'var(--color-text)',
                            borderRadius: '4px',
                            padding: '1px 4px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.2,
                          }}
                          title={`${ev.title} (${catLabel})`}
                        >
                          {ev.title}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Events & Dates on selected day or upcoming */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                {selectedDateStr
                  ? `Items on ${new Date(selectedDateStr).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}`
                  : 'Upcoming Schedule'}
              </h3>
              {selectedDateStr && (
                <button
                  onClick={() => setSelectedDateStr(null)}
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-primary)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  View All Upcoming
                </button>
              )}
            </div>

            {/* List Items */}
            {detailEvents.length === 0 && detailDates.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px 20px',
                  backgroundColor: 'var(--color-surface)',
                  borderRadius: '16px',
                  border: '1.5px solid var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                <p style={{ fontSize: '15px', fontWeight: 800, margin: '0 0 10px 0' }}>
                  No items scheduled {selectedDateStr ? 'on this date' : 'matching filter'}.
                </p>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                  {onAddImportantDate && (
                    <button
                      onClick={() => setIsAddDateModalOpen(true)}
                      type="button"
                      style={{
                        padding: '8px 14px',
                        borderRadius: '12px',
                        border: '1.5px solid var(--color-border)',
                        backgroundColor: 'transparent',
                        color: 'var(--color-text)',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      + Add Date
                    </button>
                  )}
                  <button
                    onClick={() => setIsAddEventModalOpen(true)}
                    type="button"
                    style={{
                      padding: '8px 16px',
                      borderRadius: '12px',
                      border: 'none',
                      backgroundColor: 'var(--color-primary)',
                      color: 'var(--color-primary-text)',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    + Add Event
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* 1. Important Dates */}
                {detailDates.map((dt) => {
                  const badge = getDaysBadge(dt.date);
                  return (
                    <div
                      key={`card-dt-${dt.id}`}
                      style={{
                        backgroundColor: 'var(--color-surface)',
                        borderRadius: '16px',
                        border: '1.5px solid rgba(245, 158, 11, 0.3)',
                        padding: '14px 16px',
                        boxShadow: 'var(--shadow-sm)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 900,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: 'rgba(245, 158, 11, 0.18)',
                              color: '#FBBF24',
                            }}
                          >
                            Interview / Deadline
                          </span>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 900,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: badge.color,
                              color: '#FFFFFF',
                            }}
                          >
                            {badge.label}
                          </span>
                        </div>

                        {onDeleteImportantDate && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete "${dt.title}"?`)) onDeleteImportantDate(dt.id);
                            }}
                            type="button"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--color-text-secondary)',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              opacity: 0.7,
                            }}
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {onToggleCompleteImportantDate && (
                          <input
                            type="checkbox"
                            checked={!!dt.completed}
                            onChange={(e) => onToggleCompleteImportantDate(dt.id, e.target.checked)}
                            style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                          />
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h4
                            style={{
                              fontSize: '15px',
                              fontWeight: 900,
                              color: 'var(--color-text)',
                              margin: 0,
                              textDecoration: dt.completed ? 'line-through' : 'none',
                              opacity: dt.completed ? 0.6 : 1,
                            }}
                          >
                            {dt.title}
                          </h4>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 700, marginTop: '2px' }}>
                            {new Date(dt.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            {dt.time ? ` at ${dt.time}` : ''}
                            {dt.targetPerson !== 'both' ? ` • For ${dt.targetPerson}` : ' • For Both'}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <a
                            href={getGoogleCalendarUrl(dt)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Add to Google Calendar"
                            style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              color: 'var(--color-primary)',
                              textDecoration: 'none',
                              padding: '4px 8px',
                              borderRadius: '8px',
                              border: '1px solid var(--color-border)',
                            }}
                          >
                            + Cal
                          </a>
                          {onEditImportantDate && (
                            <button
                              onClick={() => onEditImportantDate(dt)}
                              type="button"
                              title="Edit deadline or test"
                              style={{
                                background: 'none',
                                border: '1px solid var(--color-border)',
                                borderRadius: '8px',
                                padding: '4px 8px',
                                color: 'var(--color-primary)',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              ✎ Edit
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* 2. Tech Events */}
                {detailEvents.map((ev) => (
                  <EventCard
                    key={`card-ev-${ev.id}`}
                    event={ev}
                    onUpdateStatus={onUpdateStatus}
                    onDeleteEvent={onDeleteEvent}
                    onEditEvent={onEditEvent}
                    getGoogleCalendarUrl={getGoogleCalendarUrl}
                    getDaysBadge={getDaysBadge}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Agenda View */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {detailDates.map((dt) => {
            const badge = getDaysBadge(dt.date);
            return (
              <div
                key={`agenda-dt-${dt.id}`}
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderRadius: '16px',
                  border: '1.5px solid rgba(245, 158, 11, 0.3)',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                  {onToggleCompleteImportantDate && (
                    <input
                      type="checkbox"
                      checked={!!dt.completed}
                      onChange={(e) => onToggleCompleteImportantDate(dt.id, e.target.checked)}
                      style={{ accentColor: 'var(--color-primary)', width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 900, padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(245, 158, 11, 0.18)', color: '#FBBF24' }}>
                        Interview / Deadline
                      </span>
                      <span style={{ fontSize: '10px', fontWeight: 900, padding: '2px 6px', borderRadius: '4px', backgroundColor: badge.color, color: '#FFFFFF' }}>
                        {badge.label}
                      </span>
                    </div>
                    <h4 style={{ fontSize: '16px', fontWeight: 900, color: 'var(--color-text)', margin: '4px 0 2px 0' }}>
                      {dt.title}
                    </h4>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                      {new Date(dt.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      {dt.time ? ` at ${dt.time}` : ''}
                      {dt.targetPerson !== 'both' ? ` • ${dt.targetPerson}` : ' • Both'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <a
                    href={getGoogleCalendarUrl(dt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: '12px',
                      fontWeight: 800,
                      color: 'var(--color-primary)',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      textDecoration: 'none',
                    }}
                  >
                    + Cal
                  </a>
                  {onEditImportantDate && (
                    <button
                      onClick={() => onEditImportantDate(dt)}
                      type="button"
                      title="Edit deadline or test"
                      style={{
                        background: 'none',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        padding: '4px 10px',
                        color: 'var(--color-primary)',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ✎ Edit
                    </button>
                  )}
                  {onDeleteImportantDate && (
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${dt.title}"?`)) onDeleteImportantDate(dt.id);
                      }}
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-secondary)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {detailEvents.map((ev) => (
            <EventCard
              key={`agenda-ev-${ev.id}`}
              event={ev}
              onUpdateStatus={onUpdateStatus}
              onDeleteEvent={onDeleteEvent}
              onEditEvent={onEditEvent}
              getGoogleCalendarUrl={getGoogleCalendarUrl}
              getDaysBadge={getDaysBadge}
            />
          ))}
        </div>
      )}

      {/* Add Event Modal */}
      <AddEventModal
        isOpen={isAddEventModalOpen}
        onClose={() => setIsAddEventModalOpen(false)}
        initialDate={modalInitialDate}
        onSubmit={onAddEvent}
        userName={userName}
      />

      {/* Add Important Date Modal */}
      {onAddImportantDate && (
        <AddImportantDateModal
          isOpen={isAddDateModalOpen}
          onClose={() => setIsAddDateModalOpen(false)}
          initialDate={modalInitialDate}
          onAddDate={onAddImportantDate}
        />
      )}
    </div>
  );
}

// Subcomponent: Event Card
function EventCard({
  event,
  onUpdateStatus,
  onDeleteEvent,
  onEditEvent,
  getGoogleCalendarUrl,
  getDaysBadge,
}: {
  event: TechEvent;
  onUpdateStatus: (id: string, status: EventAttendanceStatus, person?: 'adithya' | 'uzair') => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onEditEvent?: (event: TechEvent) => void;
  getGoogleCalendarUrl: (ev: TechEvent) => string;
  getDaysBadge: (date: string) => { label: string; color: string };
}) {
  const meta = CATEGORY_META[event.category] || CATEGORY_META.other;
  const catLabel = event.category === 'other' && event.customCategory ? event.customCategory : meta.label;
  const badge = getDaysBadge(event.startDate);
  const formattedDate = new Date(event.startDate).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const adithyaStatus: EventAttendanceStatus =
    event.attendance?.adithya || (event.author === 'adithya' ? normalizeEventStatus(event.status) : 'not_interested');
  const uzairStatus: EventAttendanceStatus =
    event.attendance?.uzair || (event.author === 'uzair' ? normalizeEventStatus(event.status) : 'not_interested');

  const adithyaMeta = STATUS_META[adithyaStatus] || STATUS_META.not_interested;
  const uzairMeta = STATUS_META[uzairStatus] || STATUS_META.not_interested;

  return (
    <div
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1.5px solid var(--color-border)',
        padding: '16px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '10px', fontWeight: 900, padding: '2px 7px', borderRadius: '4px', backgroundColor: meta.bg, color: meta.color }}>
            {catLabel}
          </span>
          <span style={{ fontSize: '10px', fontWeight: 900, padding: '2px 7px', borderRadius: '4px', backgroundColor: badge.color, color: '#FFFFFF' }}>
            {badge.label}
          </span>
          {event.isVirtual && (
            <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', backgroundColor: 'rgba(2, 132, 199, 0.1)', color: '#0284C7' }}>
              Virtual
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onEditEvent && (
            <button
              onClick={() => onEditEvent(event)}
              type="button"
              title="Edit event details"
              style={{
                background: 'none',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                padding: '2px 8px',
                color: 'var(--color-primary)',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ✎ Edit
            </button>
          )}

          <button
            onClick={() => {
              if (confirm(`Delete event "${event.title}"?`)) onDeleteEvent(event.id);
            }}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-secondary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              opacity: 0.7,
            }}
          >
            Delete
          </button>
        </div>
      </div>

      <div>
        <h4 style={{ fontSize: '16px', fontWeight: 900, color: 'var(--color-text)', margin: '0 0 4px 0', lineHeight: 1.3 }}>
          {event.title}
        </h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 700, flexWrap: 'wrap' }}>
          <span>{formattedDate}</span>
          {event.startTime && <span>{event.startTime}</span>}
          {event.location && !event.isVirtual && <span>{event.location}</span>}
        </div>
      </div>

      {/* Attendance & Action Links */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          borderTop: '1px solid var(--color-border)',
          paddingTop: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Attendance Status
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <a
              href={getGoogleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: '11px',
                fontWeight: 800,
                color: 'var(--color-primary)',
                textDecoration: 'none',
                padding: '2px 8px',
                borderRadius: '6px',
                border: '1px solid var(--color-border)',
              }}
            >
              + Cal
            </a>
            {event.url && (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textDecoration: 'none' }}
              >
                Link ↗
              </a>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {/* Adithya's status */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              backgroundColor: 'var(--color-background)',
              padding: '6px 8px',
              borderRadius: '10px',
              border: '1px solid var(--color-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', fontWeight: 900, color: '#38BDF8' }}>Adithya</span>
            </div>
            <select
              value={adithyaStatus}
              onChange={(e) => onUpdateStatus(event.id, e.target.value as EventAttendanceStatus, 'adithya')}
              style={{
                padding: '3px 6px',
                borderRadius: '6px',
                border: `1.5px solid ${adithyaMeta.color}`,
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                width: '100%',
              }}
            >
              <option value="not_interested">Not Interested</option>
              <option value="registered">Registered</option>
              <option value="attending">Attending</option>
            </select>
          </div>

          {/* Uzair's status */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              backgroundColor: 'var(--color-background)',
              padding: '6px 8px',
              borderRadius: '10px',
              border: '1px solid var(--color-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', fontWeight: 900, color: '#34D399' }}>Uzair</span>
            </div>
            <select
              value={uzairStatus}
              onChange={(e) => onUpdateStatus(event.id, e.target.value as EventAttendanceStatus, 'uzair')}
              style={{
                padding: '3px 6px',
                borderRadius: '6px',
                border: `1.5px solid ${uzairMeta.color}`,
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                width: '100%',
              }}
            >
              <option value="not_interested">Not Interested</option>
              <option value="registered">Registered</option>
              <option value="attending">Attending</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
