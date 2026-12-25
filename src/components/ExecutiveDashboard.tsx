import type { Job, Internship, TechEvent, ImportantDate, JobStatus, InternshipStatus } from '../types/job';
import type { UserProfile } from '../config/profiles';
import { PROFILES } from '../config/profiles';
import { statusColors, statusLabels, getStatusTextColor } from '../config/theme';
import { CATEGORY_META } from './AddEventModal';
import { Avatar } from './Avatar';

interface ExecutiveDashboardProps {
  jobs: Job[];
  internships: Internship[];
  events: TechEvent[];
  dates: ImportantDate[];
  currentProfile: UserProfile;
  onNavigate: (tab: 'jobs' | 'internships' | 'calendar' | 'pipeline' | 'notes' | 'archived') => void;
  onOpenAddJob: () => void;
  onOpenAddInternship: () => void;
  onOpenAddEvent: () => void;
  onToggleCompleteDate: (id: string, completed: boolean) => Promise<void>;
  onToggleCompleteEvent?: (id: string, completed: boolean) => Promise<void>;
  onUpdateJobStatus?: (job: Job, newStatus: JobStatus) => void;
  onUpdateInternshipStatus?: (id: string, newStatus: InternshipStatus) => Promise<void>;
  onEditJob?: (job: Job) => void;
  onEditInternship?: (internship: Internship) => void;
  onEditEvent?: (event: TechEvent) => void;
  onEditDate?: (date: ImportantDate) => void;
}

const DASHBOARD_ALLOWED_STATUSES: JobStatus[] = ['saved', 'applied', 'not_applied', 'interview'];

const eventStatusMeta: Record<string, { label: string; color: string }> = {
  registered: { label: 'Registered', color: '#3B82F6' },
  attending: { label: 'Attending', color: '#10B981' },
  interested: { label: 'Interested', color: '#F59E0B' },
  attended: { label: 'Attended', color: '#8B5CF6' },
  completed: { label: 'Completed', color: '#8B5CF6' },
  not_interested: { label: 'Not Interested', color: '#6B7280' },
};

export function ExecutiveDashboard({
  jobs,
  internships,
  events,
  dates,
  currentProfile,
  onNavigate,
  onOpenAddJob,
  onOpenAddInternship,
  onOpenAddEvent,
  onToggleCompleteDate,
  onToggleCompleteEvent,
  onEditJob,
  onEditInternship,
  onEditEvent,
  onEditDate,
}: ExecutiveDashboardProps) {
  const adithyaProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'adithya')!;
  const uzairProfile = Object.values(PROFILES).find((p) => p.name.toLowerCase() === 'uzair')!;

  const userKey = currentProfile.name.toLowerCase() as 'adithya' | 'uzair';
  const isAdithya = userKey === 'adithya';

  // 1. Dashboard Jobs: ONLY saved, applied, not interested, and in process (interview)
  const dashboardJobs = jobs.filter((j) => {
    const myStatus = j.progress?.[userKey]?.status || 'saved';
    return DASHBOARD_ALLOWED_STATUSES.includes(myStatus);
  });

  // 2. Dashboard Internships: ONLY saved, applied, not interested, and in process (interview)
  const adithyaInternships = internships.filter((i) => i.author === 'adithya');
  const dashboardInternships = adithyaInternships.filter((item) =>
    ['saved', 'applied', 'not_applied', 'interview'].includes(item.status as any)
  );

  // 3. Upcoming Dates & Interviews
  const upcomingDates = dates.filter((d) => !d.completed);

  // 4. Upcoming Events & Hackathons (exclude completed events & events user marked Not Interested)
  const upcomingEvents = events.filter((e) => {
    if (e.completed) return false;
    const myStatus = e.attendance?.[userKey] || (e.author === userKey ? e.status : undefined);
    return myStatus !== 'not_interested';
  });

  const getDaysBadge = (targetDateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetDateStr);
    target.setHours(0, 0, 0, 0);

    const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return { label: 'Today', color: '#EF4444' };
    if (diffDays === 1) return { label: 'Tomorrow', color: '#F59E0B' };
    if (diffDays > 1 && diffDays <= 7) return { label: `In ${diffDays} days`, color: '#3B82F6' };
    if (diffDays < 0) return { label: `${Math.abs(diffDays)}d ago`, color: '#6B7280' };
    return { label: `In ${diffDays}d`, color: '#8B5CF6' };
  };

  const getGoogleCalendarUrl = (title: string, dateStr: string, timeStr?: string, location?: string): string => {
    const cleanDate = dateStr.replace(/-/g, '');
    let datesParam = '';
    if (timeStr && timeStr.includes(':')) {
      const cleanTime = timeStr.replace(/:/g, '') + '00';
      const [h, m] = timeStr.split(':').map(Number);
      const endH = String((h + 1) % 24).padStart(2, '0');
      const cleanEndTime = `${endH}${String(m).padStart(2, '0')}00`;
      datesParam = `${cleanDate}T${cleanTime}/${cleanDate}T${cleanEndTime}`;
    } else {
      const nextDay = new Date(dateStr);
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

  // High-contrast "+ Add" button style
  const addButtonStyle: React.CSSProperties = {
    padding: '7px 16px',
    borderRadius: '10px',
    border: '1.5px solid var(--color-primary)',
    backgroundColor: 'var(--color-primary)',
    color: '#161A22',
    fontSize: '13px',
    fontWeight: 900,
    cursor: 'pointer',
    boxShadow: 'var(--shadow-sm)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    transition: 'all 0.15s ease',
  };

  const viewAllButtonStyle: React.CSSProperties = {
    padding: '7px 14px',
    borderRadius: '10px',
    border: '1.5px solid var(--color-border)',
    backgroundColor: 'transparent',
    color: 'var(--color-text)',
    fontSize: '12px',
    fontWeight: 800,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  };

  // Render Widget: Job Applications
  const renderJobsWidget = () => (
    <div
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '18px',
        border: '1.5px solid var(--color-border)',
        padding: '20px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Active Job Applications ({dashboardJobs.length})
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Saved, applied &amp; in-process opportunities
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onOpenAddJob} type="button" style={addButtonStyle}>
            + Add
          </button>
          <button onClick={() => onNavigate('jobs')} type="button" style={viewAllButtonStyle}>
            View All →
          </button>
        </div>
      </div>

      {dashboardJobs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-secondary)', fontSize: '13px' }}>
          No active jobs in saved, applied, or in-process stages. Click "+ Add" above to start!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {dashboardJobs.slice(0, 6).map((job) => {
            const adithyaStatus = job.progress?.adithya?.status || 'saved';
            const uzairStatus = job.progress?.uzair?.status || 'saved';

            return (
              <div
                key={job.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--color-background)',
                  border: '1px solid var(--color-border)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14px', fontWeight: 900, color: 'var(--color-text)' }}>
                      {job.company}
                    </span>
                    {job.salary && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '1px 7px',
                          borderRadius: '6px',
                          backgroundColor: 'rgba(34, 197, 94, 0.12)',
                          color: '#10B981',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {job.salary}
                      </span>
                    )}
                    {job.deadline && (() => {
                      const badge = getDaysBadge(job.deadline);
                      const formatted = new Date(job.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                      return (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 900,
                              padding: '1px 5px',
                              borderRadius: '4px',
                              backgroundColor: badge.color,
                              color: '#FFFFFF',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {badge.label}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                            Deadline: {formatted}
                          </span>
                        </div>
                      );
                    })()}
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: '10px',
                          color: 'var(--color-primary)',
                          textDecoration: 'none',
                          fontWeight: 800,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          backgroundColor: 'rgba(91, 79, 237, 0.1)',
                        }}
                      >
                        Open ↗
                      </a>
                    )}
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                    {job.title} {job.location ? `• ${job.location}` : ''}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: 'var(--color-surface)',
                      padding: '2px 6px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <Avatar
                      name={uzairProfile.name}
                      src={uzairProfile.avatar}
                      size="chip"
                      customPx={18}
                      ringWidth={1.5}
                      ringColor={uzairProfile.accentColor}
                    />
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 900,
                        color: statusColors[uzairStatus],
                      }}
                    >
                      {statusLabels[uzairStatus]}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: 'var(--color-surface)',
                      padding: '2px 6px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <Avatar
                      name={adithyaProfile.name}
                      src={adithyaProfile.avatar}
                      size="chip"
                      customPx={18}
                      ringWidth={1.5}
                      ringColor={adithyaProfile.accentColor}
                    />
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 900,
                        color: statusColors[adithyaStatus],
                      }}
                    >
                      {statusLabels[adithyaStatus]}
                    </span>
                  </div>

                  {onEditJob && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditJob(job);
                      }}
                      type="button"
                      title="Edit job details"
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-border)',
                        backgroundColor: 'transparent',
                        color: 'var(--color-primary)',
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '2px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      ✎ Edit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Render Widget: Internship Pipeline (Adithya)
  const renderInternshipsWidget = () => (
    <div
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '18px',
        border: `1.5px solid ${adithyaProfile.accentColor}40`,
        padding: '20px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Adithya's Internship Pipeline ({dashboardInternships.length})
          </h3>
          <span style={{ fontSize: '11px', fontWeight: 800, color: adithyaProfile.accentColor }}>
            Saved, applied &amp; in-process internships
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onOpenAddInternship} type="button" style={addButtonStyle}>
            + Add
          </button>
          <button onClick={() => onNavigate('internships')} type="button" style={viewAllButtonStyle}>
            View All →
          </button>
        </div>
      </div>

      {dashboardInternships.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-secondary)', fontSize: '13px' }}>
          No internships currently in progress for Adithya. Click "+ Add" above to start!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {dashboardInternships.slice(0, 6).map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: '12px',
                backgroundColor: 'var(--color-background)',
                border: '1px solid var(--color-border)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '14px', fontWeight: 900, color: 'var(--color-text)' }}>
                    {item.company}
                  </span>
                  {item.stipend && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '1px 7px',
                        borderRadius: '6px',
                        backgroundColor: 'rgba(34, 197, 94, 0.12)',
                        color: '#10B981',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.stipend}
                    </span>
                  )}
                  {item.duration && (
                    <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                      {item.duration}
                    </span>
                  )}
                  {item.deadline && (() => {
                    const badge = getDaysBadge(item.deadline);
                    const formatted = new Date(item.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                    return (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 900,
                            padding: '1px 5px',
                            borderRadius: '4px',
                            backgroundColor: badge.color,
                            color: '#FFFFFF',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {badge.label}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                          Deadline: {formatted}
                        </span>
                      </div>
                    );
                  })()}
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: '10px',
                        color: 'var(--color-primary)',
                        textDecoration: 'none',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '4px',
                        backgroundColor: 'rgba(91, 79, 237, 0.1)',
                      }}
                    >
                      Link ↗
                    </a>
                  )}
                </div>
                <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                  {item.role} {item.location ? `• ${item.location}` : ''}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 900,
                    backgroundColor: statusColors[item.status],
                    color: getStatusTextColor(item.status),
                    padding: '3px 8px',
                    borderRadius: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {statusLabels[item.status]}
                </span>

                {isAdithya && onEditInternship && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditInternship(item);
                    }}
                    type="button"
                    title="Edit internship details"
                    style={{
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-primary)',
                      fontSize: '11px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '2px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    ✎ Edit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Render Widget: Upcoming Events
  const renderEventsWidget = () => (
    <div
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '18px',
        border: '1.5px solid var(--color-border)',
        padding: '20px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Upcoming Events ({upcomingEvents.length})
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Hackathons, meetups &amp; tech conferences
          </span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={onOpenAddEvent}
            type="button"
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#8B5CF6',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            + Add
          </button>
          <button
            onClick={() => onNavigate('calendar')}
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
            Calendar →
          </button>
        </div>
      </div>

      {upcomingEvents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
          No events scheduled yet. Add a hackathon or meetup!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {upcomingEvents.slice(0, 4).map((ev) => {
            const meta = CATEGORY_META[ev.category] || CATEGORY_META.other;
            const catLabel = ev.category === 'other' && ev.customCategory ? ev.customCategory : meta.label;
            const badge = getDaysBadge(ev.startDate);
            const adithyaStatus = ev.attendance?.adithya || (ev.author === 'adithya' ? ev.status : 'interested');
            const uzairStatus = ev.attendance?.uzair || (ev.author === 'uzair' ? ev.status : 'interested');
            const adithyaMeta = eventStatusMeta[adithyaStatus] || { label: adithyaStatus, color: '#3B82F6' };
            const uzairMeta = eventStatusMeta[uzairStatus] || { label: uzairStatus, color: '#3B82F6' };

            return (
              <div
                key={ev.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--color-background)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                  {onToggleCompleteEvent && (
                    <input
                      type="checkbox"
                      checked={!!ev.completed}
                      onChange={(e) => onToggleCompleteEvent(ev.id, e.target.checked)}
                      title="Mark event completed"
                      style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                    />
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          backgroundColor: meta.bg,
                          color: meta.color,
                        }}
                      >
                        {catLabel}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          backgroundColor: badge.color,
                          color: '#FFFFFF',
                        }}
                      >
                        {badge.label}
                      </span>
                      {ev.startTime && (
                        <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                          {ev.startTime}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text)', display: 'block', marginTop: '2px' }}>
                      {ev.title}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      {new Date(ev.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      {ev.location ? ` • ${ev.location}` : ''}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {/* Both users' event attendance status */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: 'var(--color-surface)',
                      padding: '2px 6px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                    }}
                    title={`Uzair: ${uzairMeta.label}`}
                  >
                    <Avatar
                      name={uzairProfile.name}
                      src={uzairProfile.avatar}
                      size="chip"
                      customPx={18}
                      ringWidth={1.5}
                      ringColor={uzairProfile.accentColor}
                    />
                    <span style={{ fontSize: '10px', fontWeight: 900, color: uzairMeta.color }}>
                      {uzairMeta.label}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: 'var(--color-surface)',
                      padding: '2px 6px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                    }}
                    title={`Adithya: ${adithyaMeta.label}`}
                  >
                    <Avatar
                      name={adithyaProfile.name}
                      src={adithyaProfile.avatar}
                      size="chip"
                      customPx={18}
                      ringWidth={1.5}
                      ringColor={adithyaProfile.accentColor}
                    />
                    <span style={{ fontSize: '10px', fontWeight: 900, color: adithyaMeta.color }}>
                      {adithyaMeta.label}
                    </span>
                  </div>

                  <a
                    href={getGoogleCalendarUrl(ev.title, ev.startDate, ev.startTime, ev.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Add to Google Calendar"
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      textDecoration: 'none',
                      color: 'var(--color-primary)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      padding: '3px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    + Cal
                  </a>

                  {onEditEvent && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditEvent(ev);
                      }}
                      type="button"
                      title="Edit event details"
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-border)',
                        backgroundColor: 'transparent',
                        color: 'var(--color-primary)',
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '2px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      ✎ Edit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Render Widget: Upcoming Deadlines & Tests
  const renderDatesWidget = () => (
    <div
      style={{
        backgroundColor: 'var(--color-surface)',
        borderRadius: '18px',
        border: '1.5px solid var(--color-border)',
        padding: '20px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Upcoming Deadlines &amp; Tests ({upcomingDates.length})
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            Online assessments, technical rounds &amp; deadlines
          </span>
        </div>
        <button
          onClick={() => onNavigate('calendar')}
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
          Schedule →
        </button>
      </div>

      {upcomingDates.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
          All scheduled dates completed!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {upcomingDates.slice(0, 4).map((d) => {
            const badge = getDaysBadge(d.date);
            return (
              <div
                key={d.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--color-background)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={!!d.completed}
                    onChange={(e) => onToggleCompleteDate(d.id, e.target.checked)}
                    style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          backgroundColor: badge.color,
                          color: '#FFFFFF',
                        }}
                      >
                        {badge.label}
                      </span>
                      {d.time && (
                        <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                          {d.time}
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 800,
                        color: 'var(--color-text)',
                        display: 'block',
                        marginTop: '2px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {d.title}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <a
                    href={getGoogleCalendarUrl(d.title, d.date, d.time)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Add to Google Calendar"
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      textDecoration: 'none',
                      color: 'var(--color-primary)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      padding: '3px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    + Cal
                  </a>

                  {onEditDate && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditDate(d);
                      }}
                      type="button"
                      title="Edit deadline or test details"
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-border)',
                        backgroundColor: 'transparent',
                        color: 'var(--color-primary)',
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '2px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      ✎ Edit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      {/* ─── 0. WELCOME HEADER ─── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
            Welcome back, {currentProfile.name}
          </h1>
        </div>
      </div>

      {/* ─── FOR ADITHYA: TWO VERTICAL LAYOUT FOR JOBS & INTERNSHIPS ─── */}
      {isAdithya ? (
        <>
          {/* Row 1: Two Columns (Jobs & Internships side by side on desktop, stacked on mobile) */}
          <div className="dashboard-grid-2col">
            <div>{renderJobsWidget()}</div>
            <div>{renderInternshipsWidget()}</div>
          </div>

          {/* Row 2: Two Columns (Upcoming Events & Upcoming Deadlines) */}
          <div className="dashboard-grid-2col">
            <div>{renderEventsWidget()}</div>
            <div>{renderDatesWidget()}</div>
          </div>
        </>
      ) : (
        /* ─── FOR UZAIR (OR USERS WITHOUT INTERNSHIPS): JOBS ON LEFT, SCHEDULE ON RIGHT ─── */
        <div className="dashboard-grid-2col">
          <div>{renderJobsWidget()}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>{renderEventsWidget()}</div>
            <div>{renderDatesWidget()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
