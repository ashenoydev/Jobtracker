import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { SignInScreen } from './components/SignInScreen';
import { AppHeader, type UnseenActivityItem } from './components/AppHeader';
import { EmptyState } from './components/EmptyState';
import { AddJobModal } from './components/AddJobModal';
import { EditJobModal } from './components/EditJobModal';
import { JobTableView } from './components/JobTableView';
import { JobCard } from './components/JobCard';
import { NoticeBoard } from './components/NoticeBoard';
import { PipelineAnalyticsView } from './components/PipelineAnalyticsView';
import { NotesSection } from './components/NotesSection';
import { InternshipTrackerView } from './components/InternshipTrackerView';
import { EventCalendarView } from './components/EventCalendarView';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { AddInternshipModal } from './components/AddInternshipModal';
import { EditInternshipModal } from './components/EditInternshipModal';
import { AddEventModal } from './components/AddEventModal';
import { EditEventModal } from './components/EditEventModal';
import { EditImportantDateModal } from './components/EditImportantDateModal';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  syncUserProfile,
  onAuthStateChanged,
  type User,
} from './config/firebase';
import { getProfileByEmail, type UserProfile } from './config/profiles';
import {
  subscribeToJobs,
  subscribeToNotices,
  subscribeToPersonalNotes,
  subscribeToImportantDates,
  subscribeToInternships,
  subscribeToEvents,
  addJob,
  updateJob,
  updateJobStatus,
  updateInterviewRounds,
  setBothNotSelected,
  deleteJob,
  addNotice,
  deleteNotice,
  addPersonalNote,
  deletePersonalNote,
  togglePinPersonalNote,
  updateNoteColor,
  updatePersonalNote,
  addImportantDate,
  updateImportantDate,
  deleteImportantDate,
  toggleCompleteImportantDate,
  addInternship,
  updateInternship,
  updateInternshipStatus,
  updateInternshipRounds,
  archiveInternship,
  deleteInternship,
  addEvent,
  updateEvent,
  updateEventStatus,
  toggleCompleteEvent,
  deleteEvent,
} from './services/jobService';
import type {
  Job,
  JobStatus,
  Notice,
  PersonalNote,
  ImportantDate,
  WorkplaceType,
  Internship,
  InternshipStatus,
  TechEvent,
  EventCategory,
  EventAttendanceStatus,
} from './types/job';
import { statusColors, statusLabels, getStatusTextColor } from './config/theme';
import {
  requestNotificationPermission,
  sendBrowserNotification,
} from './utils/notification';
import './styles/global.css';

export function formatJobMessage(
  company: string,
  role: string,
  salary?: string,
  location?: string,
  workplaceType?: WorkplaceType,
  author?: string
): string {
  const salaryPart = salary && salary.trim() ? ` (${salary.trim()})` : '';
  const isRemote = workplaceType === 'Remote' || location?.trim().toLowerCase() === 'remote';
  const placePart = isRemote
    ? ' Remote Job'
    : (location && location.trim() ? ` in ${location.trim()}` : '');
  const authorPart = author ? ` added by ${author}` : '';
  return `${company} with role ${role}${salaryPart}${placePart}${authorPart}`;
}

export function formatInternshipMessage(
  company: string,
  role: string,
  stipend?: string,
  location?: string,
  workplaceType?: WorkplaceType,
  author?: string
): string {
  const stipendPart = stipend && stipend.trim() ? ` (${stipend.trim()})` : '';
  const isRemote = workplaceType === 'Remote' || location?.trim().toLowerCase() === 'remote';
  const placePart = isRemote
    ? ' Remote Job'
    : (location && location.trim() ? ` in ${location.trim()}` : '');
  const authorPart = author ? ` added by ${author}` : '';
  return `${company} with role ${role}${stipendPart}${placePart}${authorPart}`;
}

/**
 * App — Root component for Job Tracker.
 *
 * Tabs:
 * 1. Dashboard: Summary overview of jobs, internships, dates, and upcoming events
 * 2. Jobs: Combined Grid spreadsheet job tracker + Notice board
 * 3. Internships: Dedicated tracker for Adithya's internships
 * 4. Events & Schedule: Merged Calendar with Tech Events, Hackathons & Interview Deadlines
 * 5. Pipeline & Analytics: Merged Kanban board, Sankey diagram & Funnel analytics
 * 6. Notes: Google Keep style collaborative pinboard
 * 7. Archived: Dedicated tab for jobs where both were Not Selected
 */
export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Light / Dark Theme State (defaults to Nordic Dark matching the palette)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('ss-jobtracker-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  // Apply theme to document element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ss-jobtracker-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // App Data
  const [jobs, setJobs] = useState<Job[]>([]);
  const [internships, setInternships] = useState<Internship[]>([]);
  const [techEvents, setTechEvents] = useState<TechEvent[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [personalNotes, setPersonalNotes] = useState<PersonalNote[]>([]);
  const [importantDates, setImportantDates] = useState<ImportantDate[]>([]);

  // In-app toast notification state
  const [toastNotification, setToastNotification] = useState<{
    title: string;
    message: string;
  } | null>(null);

  // Navigation & View Preferences
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'jobs' | 'internships' | 'calendar' | 'pipeline' | 'notes' | 'archived'
  >('dashboard');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [archivedSearchQuery, setArchivedSearchQuery] = useState<string>('');
  const [archivedSubTab, setArchivedSubTab] = useState<'jobs' | 'internships'>('jobs');
  const [archivedInternshipSearch, setArchivedInternshipSearch] = useState<string>('');
  const [viewMode, setViewMode] = useState<'excel' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 640 ? 'cards' : 'excel'
  );
  const [archivedViewMode, setArchivedViewMode] = useState<'excel' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 640 ? 'cards' : 'excel'
  );
  const [archivedInternshipViewMode, setArchivedInternshipViewMode] = useState<'excel' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 640 ? 'cards' : 'excel'
  );
  const [isAddJobModalOpen, setIsAddJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [isAddInternshipModalOpen, setIsAddInternshipModalOpen] = useState(false);
  const [editingInternship, setEditingInternship] = useState<Internship | null>(null);
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TechEvent | null>(null);
  const [editingDate, setEditingDate] = useState<ImportantDate | null>(null);

  // Track notified item IDs across the lifetime of the session
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const initialLoadSettledRef = useRef(false);

  // Request browser notification permission once user logs in
  useEffect(() => {
    if (currentUser) {
      requestNotificationPermission();
    }
  }, [currentUser]);

  useEffect(() => {
    // Listen for auth state changes on mount (persistent session)
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && user.email) {
        const profile = getProfileByEmail(user.email);
        if (profile) {
          setCurrentUser(user);
          setCurrentProfile(profile);
          syncUserProfile(user).catch((err) => {
            console.error('Failed to sync profile on auth state change:', err);
          });
        } else {
          await signOutUser();
          setCurrentUser(null);
          setCurrentProfile(null);
          setAuthError(`Email ${user.email} is not authorized. Only Adithya & Uzair can log in.`);
        }
      } else {
        setCurrentUser(null);
        setCurrentProfile(null);
      }
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time subscriptions for Jobs, Internships, Events, Notices, and Notes
  useEffect(() => {
    if (!currentUser || !currentProfile) return;

    const personKey = currentProfile.name.toLowerCase() as 'adithya' | 'uzair';
    const isAdithyaUser = personKey === 'adithya';

    let isFirstJobs = true;
    let isFirstInternships = true;
    let isFirstEvents = true;
    let isFirstDates = true;
    let isFirstNotes = true;

    // Helper to dispatch strictly 1 notification per event/item
    const triggerSingleNotification = (
      id: string,
      title: string,
      message: string,
      isInternship = false
    ) => {
      // 1. Strict deduplication check
      if (notifiedIdsRef.current.has(id)) return;
      notifiedIdsRef.current.add(id);

      // 2. Initial load suppression
      if (!initialLoadSettledRef.current) return;

      // 3. Internship rule: "The internship notification should only be sent to me." (Adithya)
      if (isInternship && !isAdithyaUser) return;

      // 4. Native Browser Notification with OS-level tag
      sendBrowserNotification(title, message, '/logo.png?v=10', id);

      // 5. In-App Toast
      setToastNotification({
        title,
        message,
      });
      setTimeout(() => setToastNotification(null), 4000);
    };

    const unsubJobs = subscribeToJobs((newJobs) => {
      if (isFirstJobs) {
        newJobs.forEach((j) => notifiedIdsRef.current.add(j.id));
        isFirstJobs = false;
      } else {
        newJobs.forEach((j) => {
          if (!notifiedIdsRef.current.has(j.id)) {
            const author = j.createdByName || 'Someone';
            const msg = formatJobMessage(
              j.company,
              j.title,
              j.salary,
              j.location,
              j.workplaceType,
              author
            );
            triggerSingleNotification(j.id, msg, msg);
          }
        });
      }
      setJobs(newJobs);
    });

    const unsubNotices = subscribeToNotices((newNotices) => {
      setNotices(newNotices);
    });

    const unsubNotes = subscribeToPersonalNotes((newNotes) => {
      if (isFirstNotes) {
        newNotes.forEach((n) => notifiedIdsRef.current.add(n.id));
        isFirstNotes = false;
      } else {
        newNotes.forEach((n) => {
          if (!notifiedIdsRef.current.has(n.id)) {
            const author = n.authorName || 'Someone';
            const msg = `Note "${n.title || 'Personal Note'}" added by ${author}`;
            triggerSingleNotification(n.id, msg, msg);
          }
        });
      }
      setPersonalNotes(newNotes);
    });

    const unsubDates = subscribeToImportantDates((dates) => {
      if (isFirstDates) {
        dates.forEach((d) => notifiedIdsRef.current.add(d.id));
        isFirstDates = false;
      } else {
        dates.forEach((d) => {
          if (!notifiedIdsRef.current.has(d.id)) {
            const author = d.createdByName || 'Someone';
            const msg = `Date "${d.title}" (${d.date}) added by ${author}`;
            triggerSingleNotification(d.id, msg, msg);
          }
        });
      }
      setImportantDates(dates);
    });

    // Uzair does not subscribe to or receive notifications for internships
    let unsubInternships = () => {};
    if (isAdithyaUser) {
      unsubInternships = subscribeToInternships('adithya', (items) => {
        if (isFirstInternships) {
          items.forEach((i) => notifiedIdsRef.current.add(i.id));
          isFirstInternships = false;
        } else {
          items.forEach((i) => {
            if (!notifiedIdsRef.current.has(i.id)) {
              const author = i.authorName || 'Adithya';
              const msg = formatInternshipMessage(
                i.company,
                i.role,
                i.stipend,
                i.location,
                i.workplaceType,
                author
              );
              triggerSingleNotification(
                i.id,
                msg,
                msg,
                true
              );
            }
          });
        }
        setInternships(items);
      });
    }

    const unsubEvents = subscribeToEvents((items) => {
      if (isFirstEvents) {
        items.forEach((e) => notifiedIdsRef.current.add(e.id));
        isFirstEvents = false;
      } else {
        items.forEach((e) => {
          if (!notifiedIdsRef.current.has(e.id)) {
            const author = e.createdByName || 'Someone';
            const msg = `Event "${e.title}" (${e.category.toUpperCase()}) added by ${author}`;
            triggerSingleNotification(
              e.id,
              msg,
              msg
            );
          }
        });
      }
      setTechEvents(items);
    });

    const timer = setTimeout(() => {
      initialLoadSettledRef.current = true;
    }, 1200);

    return () => {
      clearTimeout(timer);
      unsubJobs();
      unsubNotices();
      unsubNotes();
      unsubDates();
      unsubInternships();
      unsubEvents();
    };
  }, [currentUser, currentProfile]);

  const handleSignIn = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { user, profile } = await signInWithGoogle();
      setCurrentUser(user);
      setCurrentProfile(profile);
      requestNotificationPermission();
    } catch (err: unknown) {
      console.error('Sign-in error:', err);
      const message = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      setAuthError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setCurrentUser(null);
      setCurrentProfile(null);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleAddJobSubmit = async (data: {
    company: string;
    title: string;
    location?: string;
    workplaceType?: WorkplaceType;
    salary?: string;
    deadline?: string;
    url?: string;
    notes?: string;
    resumeVersion?: string;
    initialStatus: JobStatus;
  }) => {
    if (!currentProfile || !currentUser || !currentUser.email) return;
    await addJob(data, currentProfile, currentUser.email, currentUser.uid);

    const author = currentProfile.name;
    const msg = formatJobMessage(
      data.company,
      data.title,
      data.salary,
      data.location,
      data.workplaceType,
      author
    );
    setToastNotification({
      title: 'Job Added',
      message: msg,
    });
    setTimeout(() => setToastNotification(null), 5000);
    sendBrowserNotification('Job Added', msg, '/logo.png?v=11');

    // If deadline was provided, schedule in Important Dates
    if (data.deadline) {
      await addImportantDate(
        {
          title: `Apply Deadline: ${data.title} at ${data.company}`,
          date: data.deadline,
          targetPerson: 'both',
        },
        currentProfile
      );
    }
  };

  const handleUpdateStatus = async (
    job: Job,
    newStatus: JobStatus,
    targetUser?: 'adithya' | 'uzair'
  ) => {
    if (!currentProfile || !currentUser || !currentUser.email) return;
    await updateJobStatus(
      job,
      currentProfile,
      currentUser.email,
      newStatus,
      undefined,
      targetUser
    );
  };

  const handleBothNotSelected = async (job: Job) => {
    if (!currentProfile || !currentUser || !currentUser.email) return;
    await setBothNotSelected(job, currentProfile, currentUser.email);
  };

  const handleDeleteJob = async (jobId: string) => {
    await deleteJob(jobId);
  };

  const handleUpdateJob = async (
    jobId: string,
    data: {
      company: string;
      title: string;
      location?: string;
      workplaceType?: WorkplaceType;
      salary?: string;
      deadline?: string;
      url?: string;
      resumeVersion?: string;
      notes?: string;
    }
  ) => {
    await updateJob(jobId, data);
  };

  const handleAddNotice = async (content: string) => {
    if (!currentProfile || !currentUser || !currentUser.email) return;
    await addNotice(content, currentProfile, currentUser.email, currentUser.uid);

    const msg = `Notice: "${content.slice(0, 40)}" posted by ${currentProfile.name}`;
    setToastNotification({
      title: 'Notice Board Updated',
      message: msg,
    });
    setTimeout(() => setToastNotification(null), 5000);
    sendBrowserNotification('Notice Board', msg, '/logo.png?v=11');
  };

  const handleDeleteNotice = async (id: string) => {
    await deleteNotice(id);
  };

  const handleAddInternship = async (data: {
    company: string;
    role: string;
    stipend?: string;
    duration?: string;
    location?: string;
    workplaceType?: WorkplaceType;
    deadline?: string;
    url?: string;
    resumeVersion?: string;
    status: InternshipStatus;
    notes?: string;
  }) => {
    if (!currentProfile || !currentUser || !currentUser.email) return;
    await addInternship(data, currentProfile, currentUser.email);

    const author = currentProfile.name;
    const msg = formatInternshipMessage(
      data.company,
      data.role,
      data.stipend,
      data.location,
      data.workplaceType,
      author
    );
    setToastNotification({
      title: 'Internship Added',
      message: msg,
    });
    setTimeout(() => setToastNotification(null), 5000);
    sendBrowserNotification('Internship Added', msg, '/logo.png?v=11');
  };

  const handleUpdateInternship = async (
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
  ) => {
    await updateInternship(id, data);
  };

  const handleUpdateInternshipStatus = async (id: string, newStatus: InternshipStatus) => {
    await updateInternshipStatus(id, newStatus);
    if (newStatus === 'not_selected') {
      await archiveInternship(id, true);
    }
  };

  const handleArchiveInternship = async (id: string, archived: boolean) => {
    await archiveInternship(id, archived);
  };

  const handleRestoreInternship = async (id: string) => {
    await archiveInternship(id, false);
    await updateInternshipStatus(id, 'applied');
  };

  const handleUpdateInternshipRounds = async (id: string, rounds: import('./types/job').InterviewRound[]) => {
    await updateInternshipRounds(id, rounds);
  };

  const handleDeleteInternship = async (id: string) => {
    await deleteInternship(id);
  };

  const handleAddEvent = async (data: {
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
  }) => {
    if (!currentProfile) return;
    await addEvent(data, currentProfile);
    const msg = `Event "${data.title}" (${data.category.toUpperCase()}) added by ${currentProfile.name}`;
    setToastNotification({
      title: 'Event Scheduled',
      message: msg,
    });
    setTimeout(() => setToastNotification(null), 5000);
    sendBrowserNotification('Event Scheduled', msg, '/logo.png?v=11');
  };

  const handleUpdateEvent = async (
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
  ) => {
    await updateEvent(id, data);
  };

  const handleUpdateEventStatus = async (id: string, status: EventAttendanceStatus, person?: 'adithya' | 'uzair') => {
    await updateEventStatus(id, status, person);
  };

  const handleToggleCompleteEvent = async (id: string, completed: boolean) => {
    await toggleCompleteEvent(id, completed);
  };

  const handleDeleteEvent = async (id: string) => {
    await deleteEvent(id);
  };

  const handleUpdateImportantDate = async (
    id: string,
    data: {
      title: string;
      date: string;
      time?: string;
      targetPerson: 'both' | 'adithya' | 'uzair';
      notes?: string;
    }
  ) => {
    await updateImportantDate(id, data);
  };

  const userKey = currentProfile?.name?.toLowerCase() as 'adithya' | 'uzair' | undefined;
  const isAdithya = userKey === 'adithya';

  // Last seen timestamp for notification badge
  const [lastSeenTimestamp, setLastSeenTimestamp] = useState<string>(() => {
    if (typeof window === 'undefined') return new Date().toISOString();
    return localStorage.getItem('ss_last_seen') || new Date().toISOString();
  });

  useEffect(() => {
    if (userKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem(`ss_last_seen_${userKey}`) || localStorage.getItem('ss_last_seen');
      if (stored) {
        setLastSeenTimestamp(stored);
      }
    }
  }, [userKey]);

  // Aggregate all activities across Jobs, Internships (if Adithya), Events, Dates, and Notes
  const allActivities: UnseenActivityItem[] = useMemo(() => {
    const list: UnseenActivityItem[] = [];

    jobs.forEach((j) => {
      const author = j.createdByName || 'Someone';
      const msg = formatJobMessage(
        j.company,
        j.title,
        j.salary,
        j.location,
        j.workplaceType,
        author
      );
      list.push({
        id: `job-${j.id}`,
        title: msg,
        description: '',
        type: 'job',
        createdAt: j.createdAt,
        authorName: j.createdByName,
      });
    });

    if (isAdithya) {
      internships.forEach((i) => {
        const author = i.authorName || 'Adithya';
        const msg = formatInternshipMessage(
          i.company,
          i.role,
          i.stipend,
          i.location,
          i.workplaceType,
          author
        );
        list.push({
          id: `intern-${i.id}`,
          title: msg,
          description: '',
          type: 'internship',
          createdAt: i.createdAt,
          authorName: i.authorName,
        });
      });
    }

    techEvents.forEach((e) => {
      list.push({
        id: `event-${e.id}`,
        title: `Event: ${e.title}`,
        description: `${e.category.toUpperCase()} • ${e.startDate}`,
        type: 'event',
        createdAt: e.createdAt,
        authorName: e.createdByName,
      });
    });

    importantDates.forEach((d) => {
      list.push({
        id: `date-${d.id}`,
        title: `Deadline / Date: ${d.title}`,
        description: `Scheduled for ${d.date}${d.time ? ` at ${d.time}` : ''}`,
        type: 'date',
        createdAt: d.createdAt,
        authorName: d.createdByName,
      });
    });

    personalNotes.forEach((n) => {
      list.push({
        id: `note-${n.id}`,
        title: `Note: ${n.title || 'Personal Note'}`,
        description: `By ${n.authorName}`,
        type: 'note',
        createdAt: n.createdAt,
        authorName: n.authorName,
      });
    });

    // Sort newest first
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [jobs, internships, techEvents, importantDates, personalNotes, isAdithya]);

  // Unseen activities & count: items created after lastSeenTimestamp
  const unseenActivities = useMemo(() => {
    if (!lastSeenTimestamp) return [];
    const seenMs = new Date(lastSeenTimestamp).getTime();
    return allActivities.filter(
      (item) => new Date(item.createdAt).getTime() > seenMs
    );
  }, [allActivities, lastSeenTimestamp]);

  const unseenCount = unseenActivities.length;

  const handleClearUnseen = useCallback(() => {
    const now = new Date().toISOString();
    if (typeof window !== 'undefined') {
      localStorage.setItem('ss_last_seen', now);
      if (userKey) {
        localStorage.setItem(`ss_last_seen_${userKey}`, now);
      }
    }
    setLastSeenTimestamp(now);
  }, [userKey]);

  if (isInitializing) {
    return (
      <div
        style={{
          display: 'flex',
          minHeight: '100dvh',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--color-background)',
          color: 'var(--color-text)',
          fontSize: '24px',
          fontWeight: 900,
        }}
      >
        <span>Loading Job Tracker…</span>
      </div>
    );
  }

  if (!currentUser || !currentProfile) {
    return (
      <div>
        <SignInScreen onSignIn={handleSignIn} isLoading={isLoading} />
        {authError && (
          <div
            style={{
              position: 'fixed',
              bottom: '24px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: '#EF4444',
              color: '#FFFFFF',
              padding: '16px 26px',
              borderRadius: '14px',
              fontSize: '18px',
              fontWeight: 800,
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              maxWidth: '90%',
              textAlign: 'center',
              zIndex: 9999,
            }}
          >
            {authError}
          </div>
        )}
      </div>
    );
  }

  // Separate Active vs Archived Jobs
  const isArchived = (job: Job) =>
    job.progress?.adithya?.status === 'not_selected' &&
    job.progress?.uzair?.status === 'not_selected';

  const activeJobs = jobs.filter((job) => !isArchived(job));
  const archivedJobs = jobs.filter((job) => isArchived(job));

  // Separate Active vs Archived Internships
  const isInternshipArchived = (i: Internship) => !!i.archived || i.status === 'not_selected';
  const activeInternships = internships.filter((i) => !isInternshipArchived(i));
  const archivedInternships = internships.filter((i) => isInternshipArchived(i));

  // Filter archived internships based on search query
  const filteredArchivedInternships = archivedInternships.filter((item) => {
    if (!archivedInternshipSearch.trim()) return true;
    const q = archivedInternshipSearch.toLowerCase().trim();
    return (
      item.company?.toLowerCase().includes(q) ||
      item.role?.toLowerCase().includes(q) ||
      item.location?.toLowerCase().includes(q) ||
      item.notes?.toLowerCase().includes(q)
    );
  });

  // 1-Click Export archived internships to CSV
  const handleExportArchivedInternshipsCSV = () => {
    const list = filteredArchivedInternships.length > 0 ? filteredArchivedInternships : archivedInternships;
    if (list.length === 0) {
      alert('No archived internships to export.');
      return;
    }
    const headers = [
      'Company',
      'Role',
      'Stipend',
      'Duration',
      'Location',
      'Workplace Type',
      'Deadline',
      'Status',
      'Resume Version',
      'Application URL',
      'Notes',
      'Created At',
    ];
    const escapeCsv = (val?: string) => {
      if (!val) return '""';
      const clean = String(val).replace(/"/g, '""');
      return `"${clean}"`;
    };
    const rows = list.map((item) => [
      escapeCsv(item.company),
      escapeCsv(item.role),
      escapeCsv(item.stipend || ''),
      escapeCsv(item.duration || ''),
      escapeCsv(item.location || ''),
      escapeCsv(item.workplaceType || 'Remote'),
      escapeCsv(item.deadline || ''),
      escapeCsv(statusLabels[item.status] || 'Saved'),
      escapeCsv(item.resumeVersion || ''),
      escapeCsv(item.url || ''),
      escapeCsv(item.notes || ''),
      escapeCsv(item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `Archived_Internships_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filter Active Jobs by selected status and real-time search query
  const filteredActiveJobs = activeJobs.filter((job) => {
    if (statusFilter !== 'all') {
      const myStatus = isAdithya ? job.progress?.adithya?.status : job.progress?.uzair?.status;
      if (myStatus !== statusFilter) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchCompany = job.company?.toLowerCase().includes(q);
      const matchTitle = job.title?.toLowerCase().includes(q);
      const matchLocation = job.location?.toLowerCase().includes(q);
      const matchNotes = job.notes?.toLowerCase().includes(q);
      const matchResume = job.resumeVersion?.toLowerCase().includes(q);
      const matchSalary = job.salary?.toLowerCase().includes(q);
      if (!matchCompany && !matchTitle && !matchLocation && !matchNotes && !matchResume && !matchSalary) {
        return false;
      }
    }

    return true;
  });

  // 1-Click Export applications to CSV
  const handleExportCSV = () => {
    const jobsToExport = filteredActiveJobs.length > 0 ? filteredActiveJobs : activeJobs;
    if (jobsToExport.length === 0) {
      alert('No job applications to export.');
      return;
    }

    const headers = [
      'Company',
      'Role',
      'Location',
      'Workplace Type',
      'Salary',
      'Deadline',
      'Adithya Status',
      'Uzair Status',
      'Job URL',
      'Date Added',
    ];

    const escapeCsv = (val?: string) => {
      if (!val) return '""';
      const clean = String(val).replace(/"/g, '""');
      return `"${clean}"`;
    };

    const rows = jobsToExport.map((job) => [
      escapeCsv(job.company),
      escapeCsv(job.title),
      escapeCsv(job.location || ''),
      escapeCsv(job.workplaceType || 'Remote'),
      escapeCsv(job.salary || ''),
      escapeCsv(job.deadline || ''),
      escapeCsv(job.progress?.adithya?.status ? statusLabels[job.progress.adithya.status] : 'Saved'),
      escapeCsv(job.progress?.uzair?.status ? statusLabels[job.progress.uzair.status] : 'Saved'),
      escapeCsv(job.url || ''),
      escapeCsv(job.createdAt ? new Date(job.createdAt).toLocaleDateString() : ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `SS_Jobtracker_Applications_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filter archived jobs based on search query
  const filteredArchivedJobs = archivedJobs.filter((job) => {
    if (!archivedSearchQuery.trim()) return true;
    const q = archivedSearchQuery.toLowerCase().trim();
    return (
      job.company?.toLowerCase().includes(q) ||
      job.title?.toLowerCase().includes(q) ||
      job.location?.toLowerCase().includes(q) ||
      job.salary?.toLowerCase().includes(q)
    );
  });

  // 1-Click Export archived applications to CSV
  const handleExportArchivedCSV = () => {
    const jobsToExport = filteredArchivedJobs.length > 0 ? filteredArchivedJobs : archivedJobs;
    if (jobsToExport.length === 0) {
      alert('No archived job applications to export.');
      return;
    }

    const headers = [
      'Company',
      'Role',
      'Location',
      'Workplace Type',
      'Salary',
      'Deadline',
      'Adithya Status',
      'Uzair Status',
      'Job URL',
      'Date Added',
    ];

    const escapeCsv = (val?: string) => {
      if (!val) return '""';
      const clean = String(val).replace(/"/g, '""');
      return `"${clean}"`;
    };

    const rows = jobsToExport.map((job) => [
      escapeCsv(job.company),
      escapeCsv(job.title),
      escapeCsv(job.location || ''),
      escapeCsv(job.workplaceType || 'Remote'),
      escapeCsv(job.salary || ''),
      escapeCsv(job.deadline || ''),
      escapeCsv(job.progress?.adithya?.status ? statusLabels[job.progress.adithya.status] : 'Saved'),
      escapeCsv(job.progress?.uzair?.status ? statusLabels[job.progress.uzair.status] : 'Saved'),
      escapeCsv(job.url || ''),
      escapeCsv(job.createdAt ? new Date(job.createdAt).toLocaleDateString() : ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `SS_Archived_Applications_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filterOptions: { id: string; label: string; color?: string }[] = [
    { id: 'all', label: `All Active (${activeJobs.length})` },
    { id: 'saved', label: statusLabels.saved, color: statusColors.saved },
    { id: 'applied', label: statusLabels.applied, color: statusColors.applied },
    { id: 'not_applied', label: statusLabels.not_applied, color: statusColors.not_applied },
    { id: 'interview', label: statusLabels.interview, color: statusColors.interview },
    { id: 'selected', label: statusLabels.selected, color: statusColors.selected },
    { id: 'not_selected', label: statusLabels.not_selected, color: statusColors.not_selected },
  ];

  return (
    <>
      <AppHeader
        onSignOut={handleSignOut}
        currentUserEmail={currentUser.email}
        currentProfile={currentProfile}
        theme={theme}
        onToggleTheme={toggleTheme}
        unseenCount={unseenCount}
        recentActivities={unseenActivities}
        onClearUnseen={handleClearUnseen}
      />

      {/* Floating Notification Toast */}
      {toastNotification && (
        <div
          style={{
            position: 'fixed',
            top: '16px',
            left: '16px',
            right: '16px',
            margin: '0 auto',
            maxWidth: '440px',
            backgroundColor: 'var(--color-surface)',
            borderLeft: '6px solid var(--color-primary)',
            padding: '14px 18px',
            borderRadius: '14px',
            boxShadow: '0 14px 35px rgba(0,0,0,0.35)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            border: '1.5px solid var(--color-border)',
            animation: 'fadeIn 0.2s ease-out',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-primary)',
                display: 'inline-block',
                flexShrink: 0,
                marginTop: '4px',
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
              <span style={{ fontWeight: 800, fontSize: '14px', color: 'var(--color-text)', lineHeight: 1.2 }}>
                {toastNotification.title}
              </span>
              {toastNotification.message && toastNotification.message !== toastNotification.title && (
                <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600, lineHeight: 1.35, wordBreak: 'break-word' }}>
                  {toastNotification.message}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setToastNotification(null)}
            type="button"
            title="Dismiss notification"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-secondary)',
              fontSize: '16px',
              fontWeight: 800,
              cursor: 'pointer',
              padding: '2px 6px',
              flexShrink: 0,
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
      )}

      <main
        className="main-content"
        style={{
          width: '100%',
          height: 'auto',
          minHeight: 'calc(100dvh - 90px)',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
        }}
      >
        {/* Navigation Bar */}
        <div className="main-nav-bar">
          {/* Main Tabs (Pill style with horizontal scrolling on mobile) */}
          <div className="nav-tabs-scroll">
            <button
              onClick={() => setActiveTab('dashboard')}
              type="button"
              className={`nav-tab-pill ${activeTab === 'dashboard' ? 'is-active' : ''}`}
            >
              Dashboard
            </button>

            <button
              onClick={() => setActiveTab('jobs')}
              type="button"
              className={`nav-tab-pill ${activeTab === 'jobs' ? 'is-active' : ''}`}
            >
              Jobs ({activeJobs.length})
            </button>

            {isAdithya && (
              <button
                onClick={() => setActiveTab('internships')}
                type="button"
                className={`nav-tab-pill ${activeTab === 'internships' ? 'is-active' : ''}`}
              >
                Internships ({activeInternships.length})
              </button>
            )}

            <button
              onClick={() => setActiveTab('calendar')}
              type="button"
              className={`nav-tab-pill ${activeTab === 'calendar' ? 'is-active' : ''}`}
            >
              Events &amp; Schedule ({techEvents.length + importantDates.length})
            </button>

            <button
              onClick={() => setActiveTab('notes')}
              type="button"
              className={`nav-tab-pill ${activeTab === 'notes' ? 'is-active' : ''}`}
            >
              Notes ({personalNotes.length})
            </button>

            <button
              onClick={() => setActiveTab('pipeline')}
              type="button"
              className={`nav-tab-pill ${activeTab === 'pipeline' ? 'is-active' : ''}`}
            >
              Pipeline &amp; Analytics
            </button>

            <button
              onClick={() => setActiveTab('archived')}
              type="button"
              className={`nav-tab-pill ${activeTab === 'archived' ? 'is-active' : ''}`}
            >
              Archived ({isAdithya ? archivedJobs.length + archivedInternships.length : archivedJobs.length})
            </button>
          </div>

          {/* Add Job CTA — strictly on Jobs tab only */}
          {activeTab === 'jobs' && (
            <button
              onClick={() => setIsAddJobModalOpen(true)}
              type="button"
              className="nav-add-job-btn"
            >
              <span>+</span> Add Job
            </button>
          )}
        </div>

        {/* ─── TAB 0: EXECUTIVE SUMMARY DASHBOARD ─── */}
        {activeTab === 'dashboard' && (
          <ExecutiveDashboard
            jobs={jobs}
            internships={isAdithya ? internships : []}
            events={techEvents}
            dates={importantDates}
            currentProfile={currentProfile}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenAddJob={() => setIsAddJobModalOpen(true)}
            onOpenAddInternship={() => setIsAddInternshipModalOpen(true)}
            onOpenAddEvent={() => setIsAddEventModalOpen(true)}
            onToggleCompleteDate={async (id, completed) => {
              await toggleCompleteImportantDate(id, completed);
            }}
            onToggleCompleteEvent={handleToggleCompleteEvent}
            onUpdateInternshipStatus={async (id, newStatus) => {
              await handleUpdateInternshipStatus(id, newStatus);
            }}
            onEditJob={(job) => setEditingJob(job)}
            onEditInternship={(item) => setEditingInternship(item)}
            onEditEvent={(ev) => setEditingEvent(ev)}
            onEditDate={(d) => setEditingDate(d)}
          />
        )}

        {/* ─── TAB 1: TRACKER (ACTIVE APPLICATIONS 2/3 + NOTICE BOARD 1/3) ─── */}
        {activeTab === 'jobs' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
              gap: '24px',
              alignItems: 'start',
              width: '100%',
            }}
            className="tracker-split-layout"
          >
            {/* 1. Left Side (2/3rd): Active Applications */}
            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <div className="jobs-header-row">
                <div>
                  <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                    Active Applications ({filteredActiveJobs.length})
                  </h2>
                </div>

                <div className="jobs-controls-container">
                  {/* 1. Real-time Search Input */}
                  <div className="jobs-search-wrapper" style={{ position: 'relative', minWidth: '180px', maxWidth: '300px' }}>
                    <input
                      type="text"
                      placeholder="Search company, role, tag..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 28px 8px 14px',
                        borderRadius: '20px',
                        border: '1.5px solid var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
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
                        title="Clear search"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <div className="jobs-actions-subrow">
                    {/* 2. Switch between Spreadsheet View and Card View */}
                    <div
                      style={{
                        display: 'flex',
                        backgroundColor: 'var(--color-surface)',
                        borderRadius: '20px',
                        padding: '3px',
                        border: '1.5px solid var(--color-border)',
                      }}
                    >
                      <button
                        onClick={() => setViewMode('excel')}
                        type="button"
                        style={{
                          padding: '6px 14px',
                          borderRadius: '16px',
                          border: 'none',
                          backgroundColor: viewMode === 'excel' ? 'var(--color-primary)' : 'transparent',
                          color: viewMode === 'excel' ? 'var(--color-primary-text)' : 'var(--color-text)',
                          fontWeight: 800,
                          fontSize: '13px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Table
                      </button>
                      <button
                        onClick={() => setViewMode('cards')}
                        type="button"
                        style={{
                          padding: '6px 14px',
                          borderRadius: '16px',
                          border: 'none',
                          backgroundColor: viewMode === 'cards' ? 'var(--color-primary)' : 'transparent',
                          color: viewMode === 'cards' ? 'var(--color-primary-text)' : 'var(--color-text)',
                          fontWeight: 800,
                          fontSize: '13px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Cards
                      </button>
                    </div>

                    {/* 3. 1-Click Export CSV Button */}
                    <button
                      onClick={handleExportCSV}
                      type="button"
                      title="Export applications to Excel / CSV"
                      style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        border: '1.5px solid var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text)',
                        fontWeight: 700,
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        boxShadow: 'var(--shadow-sm)',
                      }}
                    >
                      Export CSV
                    </button>
                  </div>
                </div>
              </div>

              {/* Status Filter Chips */}
              <div className="horizontal-scroll-chips">
                {filterOptions.map((opt) => {
                  const isSelected = statusFilter === opt.id;
                  const borderCol = opt.color || 'var(--color-border)';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStatusFilter(opt.id)}
                      className="filter-chip-btn"
                      style={{
                        border: `2px solid ${isSelected ? (opt.color || 'var(--color-primary)') : borderCol}`,
                        backgroundColor: isSelected
                          ? (opt.color || 'var(--color-primary)')
                          : 'var(--color-surface)',
                        color: isSelected ? getStatusTextColor(opt.id) : 'var(--color-text)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Jobs Content */}
              {activeJobs.length === 0 ? (
                <EmptyState
                  title={`Welcome, ${currentProfile.name}!`}
                  description="No active jobs tracked yet. Add your first job application above to get started."
                  action={{
                    label: 'Add a job',
                    onClick: () => setIsAddJobModalOpen(true),
                  }}
                />
              ) : filteredActiveJobs.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '48px 20px',
                    color: 'var(--color-text-secondary)',
                    backgroundColor: 'var(--color-surface)',
                    borderRadius: '18px',
                    border: '2px solid var(--color-border)',
                  }}
                >
                  <p style={{ fontSize: '18px', fontWeight: 800 }}>
                    No jobs matching {searchQuery ? `"${searchQuery}"` : `status "${statusFilter}"`}.
                  </p>
                  <button
                    onClick={() => {
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    type="button"
                    style={{
                      marginTop: '8px',
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-primary)',
                      fontWeight: 900,
                      cursor: 'pointer',
                      fontSize: '16px',
                    }}
                  >
                    Reset filters &amp; view all ({activeJobs.length})
                  </button>
                </div>
              ) : viewMode === 'excel' ? (
                <JobTableView
                  jobs={filteredActiveJobs}
                  currentUserName={currentProfile.name}
                  onUpdateStatus={handleUpdateStatus}
                  onBothNotSelected={handleBothNotSelected}
                  onDeleteJob={handleDeleteJob}
                  onSaveRounds={async (jobId, personKey, rounds) => {
                    await updateInterviewRounds(jobId, personKey, rounds);
                  }}
                  onEditJob={setEditingJob}
                />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                  {filteredActiveJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      currentUserName={currentProfile.name}
                      onUpdateStatus={handleUpdateStatus}
                      onDeleteJob={handleDeleteJob}
                      onSaveRounds={async (jobId, personKey, rounds) => {
                        await updateInterviewRounds(jobId, personKey, rounds);
                      }}
                      onEditJob={setEditingJob}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 2. Right Side (1/3rd): Notice Board */}
            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '18px', position: 'sticky', top: '90px' }}>
              <NoticeBoard
                notices={notices}
                onAddNotice={handleAddNotice}
                onDeleteNotice={handleDeleteNotice}
              />
            </div>
          </div>
        )}

        {/* ─── TAB: INTERNSHIP APPLICATIONS ("JUST FOR ME") ─── */}
        {activeTab === 'internships' && isAdithya && (
          <InternshipTrackerView
            internships={activeInternships}
            userName={currentProfile.name}
            onAddInternship={handleAddInternship}
            onUpdateStatus={handleUpdateInternshipStatus}
            onUpdateRounds={handleUpdateInternshipRounds}
            onUpdateInternship={handleUpdateInternship}
            onArchiveInternship={handleArchiveInternship}
            onDeleteInternship={handleDeleteInternship}
          />
        )}

        {/* ─── TAB: EVENT CALENDAR & IMPORTANT DATES ─── */}
        {activeTab === 'calendar' && (
          <EventCalendarView
            events={techEvents}
            importantDates={importantDates}
            userName={currentProfile.name}
            onAddEvent={handleAddEvent}
            onUpdateStatus={handleUpdateEventStatus}
            onDeleteEvent={handleDeleteEvent}
            onAddImportantDate={async (data) => {
              if (!currentProfile) return;
              await addImportantDate(data, currentProfile);
            }}
            onDeleteImportantDate={async (id) => {
              await deleteImportantDate(id);
            }}
            onToggleCompleteImportantDate={async (id, completed) => {
              await toggleCompleteImportantDate(id, completed);
            }}
            onEditEvent={(ev) => setEditingEvent(ev)}
            onEditImportantDate={(d) => setEditingDate(d)}
          />
        )}

        {/* ─── TAB: PIPELINE & ANALYTICS (KANBAN, SANKEY DIAGRAM, METRICS) ─── */}
        {activeTab === 'pipeline' && (
          <PipelineAnalyticsView
            jobs={jobs}
            internships={isAdithya ? internships : []}
            currentUserName={currentProfile.name}
            onUpdateStatus={handleUpdateStatus}
            onBothNotSelected={handleBothNotSelected}
            onDeleteJob={handleDeleteJob}
            onEditJob={setEditingJob}
          />
        )}

        {/* ─── TAB: NOTES TAB (GOOGLE KEEP STYLE) ─── */}
        {activeTab === 'notes' && (
          <NotesSection
            notes={personalNotes}
            currentProfile={currentProfile}
            currentUserEmail={currentUser?.email || ''}
            onAddNote={async (data) => {
              if (!currentProfile || !currentUser || !currentUser.email) return;
              await addPersonalNote(data, currentProfile, currentUser.email);

              const noteTitle = data.title?.trim() || 'Untitled Note';
              setToastNotification({
                title: `Note Saved: ${noteTitle}`,
                message: `Added to personal notes.`,
              });
              setTimeout(() => setToastNotification(null), 4000);
            }}
            onDeleteNote={async (id) => {
              await deletePersonalNote(id);
            }}
            onTogglePin={async (id, isPinned) => {
              await togglePinPersonalNote(id, isPinned);
            }}
            onUpdateColor={async (id, color) => {
              await updateNoteColor(id, color);
            }}
            onUpdateNote={async (id, data) => {
              await updatePersonalNote(id, data);
            }}
          />
        )}

        {/* ─── TAB 4: ARCHIVED TAB (BOTH NOT SELECTED / ARCHIVED) ─── */}
        {activeTab === 'archived' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
            {/* If Adithya: Sub-tabs chip selector */}
            {isAdithya && (
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  borderBottom: '1.5px solid var(--color-border)',
                  paddingBottom: '12px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setArchivedSubTab('jobs')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '20px',
                    border: '1.5px solid var(--color-border)',
                    backgroundColor:
                      archivedSubTab === 'jobs' ? 'var(--color-primary)' : 'var(--color-surface)',
                    color:
                      archivedSubTab === 'jobs' ? 'var(--color-primary-text)' : 'var(--color-text)',
                    fontWeight: 800,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Archived Jobs ({archivedJobs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setArchivedSubTab('internships')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '20px',
                    border: '1.5px solid var(--color-border)',
                    backgroundColor:
                      archivedSubTab === 'internships'
                        ? 'var(--color-primary)'
                        : 'var(--color-surface)',
                    color:
                      archivedSubTab === 'internships'
                        ? 'var(--color-primary-text)'
                        : 'var(--color-text)',
                    fontWeight: 800,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Archived Internships ({archivedInternships.length})
                </button>
              </div>
            )}

            {isAdithya && archivedSubTab === 'internships' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
                <div className="jobs-header-row">
                  <div>
                    <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                      Archived Internships ({filteredArchivedInternships.length})
                    </h2>
                  </div>

                  <div className="jobs-controls-container">
                    {/* Search Input */}
                    <div className="jobs-search-wrapper" style={{ position: 'relative', minWidth: '180px', maxWidth: '300px' }}>
                      <input
                        type="text"
                        placeholder="Search role, company, notes..."
                        value={archivedInternshipSearch}
                        onChange={(e) => setArchivedInternshipSearch(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 28px 8px 14px',
                          borderRadius: '20px',
                          border: '1.5px solid var(--color-border)',
                          backgroundColor: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          fontSize: '13px',
                          fontWeight: 600,
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                      />
                      {archivedInternshipSearch && (
                        <button
                          onClick={() => setArchivedInternshipSearch('')}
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
                          title="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="jobs-actions-subrow">
                      {/* Table / Cards Switch */}
                      <div
                        style={{
                          display: 'flex',
                          backgroundColor: 'var(--color-surface)',
                          borderRadius: '20px',
                          padding: '3px',
                          border: '1.5px solid var(--color-border)',
                        }}
                      >
                        <button
                          onClick={() => setArchivedInternshipViewMode('excel')}
                          type="button"
                          style={{
                            padding: '6px 14px',
                            borderRadius: '16px',
                            border: 'none',
                            backgroundColor: archivedInternshipViewMode === 'excel' ? 'var(--color-primary)' : 'transparent',
                            color: archivedInternshipViewMode === 'excel' ? 'var(--color-primary-text)' : 'var(--color-text)',
                            fontWeight: 800,
                            fontSize: '13px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          Table
                        </button>
                        <button
                          onClick={() => setArchivedInternshipViewMode('cards')}
                          type="button"
                          style={{
                            padding: '6px 14px',
                            borderRadius: '16px',
                            border: 'none',
                            backgroundColor: archivedInternshipViewMode === 'cards' ? 'var(--color-primary)' : 'transparent',
                            color: archivedInternshipViewMode === 'cards' ? 'var(--color-primary-text)' : 'var(--color-text)',
                            fontWeight: 800,
                            fontSize: '13px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          Cards
                        </button>
                      </div>

                      {/* 1-Click Export CSV Button */}
                      <button
                        onClick={handleExportArchivedInternshipsCSV}
                        type="button"
                        title="Export archived internships to CSV"
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          border: '1.5px solid var(--color-border)',
                          backgroundColor: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      >
                        Export CSV
                      </button>
                    </div>
                  </div>
                </div>

                {archivedInternships.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '60px 20px',
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: '18px',
                      border: '1.5px solid var(--color-border)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    <p style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 8px 0' }}>No archived internships</p>
                    <p style={{ fontSize: '15px', margin: 0 }}>
                      When an internship is archived or marked as "Not Selected", it will appear here.
                    </p>
                  </div>
                ) : filteredArchivedInternships.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '48px 20px',
                      color: 'var(--color-text-secondary)',
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: '18px',
                      border: '2px solid var(--color-border)',
                    }}
                  >
                    <p style={{ fontSize: '18px', fontWeight: 800 }}>
                      No archived internships matching "{archivedInternshipSearch}".
                    </p>
                    <button
                      onClick={() => setArchivedInternshipSearch('')}
                      type="button"
                      style={{
                        marginTop: '8px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-primary)',
                        fontWeight: 900,
                        cursor: 'pointer',
                        fontSize: '16px',
                      }}
                    >
                      Reset search &amp; view all ({archivedInternships.length})
                    </button>
                  </div>
                ) : archivedInternshipViewMode === 'cards' ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
                      gap: '16px',
                    }}
                  >
                    {filteredArchivedInternships.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          backgroundColor: 'var(--color-surface)',
                          borderRadius: '16px',
                          border: '1.5px solid var(--color-border)',
                          padding: '18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                          <div>
                            <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                              {item.company}
                            </h3>
                            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                              {item.role}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 900,
                              backgroundColor: statusColors[item.status],
                              color: getStatusTextColor(item.status),
                              padding: '4px 8px',
                              borderRadius: '8px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {statusLabels[item.status]}
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '12px' }}>
                          {item.workplaceType && (
                            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', fontWeight: 700 }}>
                              {item.workplaceType}
                            </span>
                          )}
                          {item.location && (
                            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', fontWeight: 600 }}>
                              📍 {item.location}
                            </span>
                          )}
                          {item.stipend && (
                            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', fontWeight: 700 }}>
                              💰 {item.stipend}
                            </span>
                          )}
                          {item.duration && (
                            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', fontWeight: 600 }}>
                              ⏱️ {item.duration}
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--color-border)' }}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => handleRestoreInternship(item.id)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '10px',
                                border: '1.5px solid var(--color-primary)',
                                backgroundColor: 'transparent',
                                color: 'var(--color-primary)',
                                fontSize: '12px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              ↩ Restore
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Permanently delete "${item.role}" at ${item.company}?`)) {
                                  handleDeleteInternship(item.id);
                                }
                              }}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '10px',
                                border: '1px solid var(--color-border)',
                                backgroundColor: 'transparent',
                                color: '#EF4444',
                                fontSize: '12px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              Delete
                            </button>
                          </div>

                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12px',
                                color: 'var(--color-primary)',
                                textDecoration: 'none',
                                fontWeight: 800,
                              }}
                            >
                              Link ↗
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      overflowX: 'auto',
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: '16px',
                      border: '1.5px solid var(--color-border)',
                    }}
                  >
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--color-border)', backgroundColor: 'var(--color-background)' }}>
                          <th style={{ padding: '12px 16px', fontWeight: 800 }}>Company &amp; Role</th>
                          <th style={{ padding: '12px 16px', fontWeight: 800 }}>Type &amp; Location</th>
                          <th style={{ padding: '12px 16px', fontWeight: 800 }}>Stipend / Duration</th>
                          <th style={{ padding: '12px 16px', fontWeight: 800 }}>Deadline</th>
                          <th style={{ padding: '12px 16px', fontWeight: 800 }}>Status</th>
                          <th style={{ padding: '12px 16px', fontWeight: 800, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredArchivedInternships.map((item) => (
                          <tr
                            key={item.id}
                            style={{
                              borderBottom: '1px solid var(--color-border)',
                              transition: 'background-color 0.15s',
                            }}
                          >
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ fontWeight: 800, color: 'var(--color-text)' }}>{item.company}</div>
                              <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>{item.role}</div>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <span style={{ fontWeight: 700 }}>{item.workplaceType || 'Remote'}</span>
                              {item.location && <span style={{ color: 'var(--color-text-secondary)', fontSize: '12px', display: 'block' }}>{item.location}</span>}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <div>{item.stipend || '—'}</div>
                              {item.duration && <span style={{ color: 'var(--color-text-secondary)', fontSize: '12px' }}>{item.duration}</span>}
                            </td>
                            <td style={{ padding: '12px 16px', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
                              {item.deadline || '—'}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 800,
                                  backgroundColor: statusColors[item.status],
                                  color: getStatusTextColor(item.status),
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {statusLabels[item.status]}
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleRestoreInternship(item.id)}
                                  style={{
                                    padding: '5px 10px',
                                    borderRadius: '8px',
                                    border: '1.5px solid var(--color-primary)',
                                    backgroundColor: 'transparent',
                                    color: 'var(--color-primary)',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                  title="Restore to active applications"
                                >
                                  ↩ Restore
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Permanently delete "${item.role}" at ${item.company}?`)) {
                                      handleDeleteInternship(item.id);
                                    }
                                  }}
                                  style={{
                                    padding: '5px 8px',
                                    borderRadius: '8px',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: 'transparent',
                                    color: '#EF4444',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                  title="Delete internship"
                                >
                                  ×
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              /* ─── ARCHIVED JOBS VIEW ─── */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
                <div className="jobs-header-row">
                  <div>
                    <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text)', margin: 0 }}>
                      Archived Jobs ({filteredArchivedJobs.length})
                    </h2>
                  </div>

                  <div className="jobs-controls-container">
                    {/* Search Input */}
                    <div className="jobs-search-wrapper" style={{ position: 'relative', minWidth: '180px', maxWidth: '300px' }}>
                      <input
                        type="text"
                        placeholder="Search company, role..."
                        value={archivedSearchQuery}
                        onChange={(e) => setArchivedSearchQuery(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 28px 8px 14px',
                          borderRadius: '20px',
                          border: '1.5px solid var(--color-border)',
                          backgroundColor: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          fontSize: '13px',
                          fontWeight: 600,
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                      />
                      {archivedSearchQuery && (
                        <button
                          onClick={() => setArchivedSearchQuery('')}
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
                          title="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="jobs-actions-subrow">
                      {/* Table / Cards Switch */}
                      <div
                        style={{
                          display: 'flex',
                          backgroundColor: 'var(--color-surface)',
                          borderRadius: '20px',
                          padding: '3px',
                          border: '1.5px solid var(--color-border)',
                        }}
                      >
                        <button
                          onClick={() => setArchivedViewMode('excel')}
                          type="button"
                          style={{
                            padding: '6px 14px',
                            borderRadius: '16px',
                            border: 'none',
                            backgroundColor: archivedViewMode === 'excel' ? 'var(--color-primary)' : 'transparent',
                            color: archivedViewMode === 'excel' ? 'var(--color-primary-text)' : 'var(--color-text)',
                            fontWeight: 800,
                            fontSize: '13px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          Table
                        </button>
                        <button
                          onClick={() => setArchivedViewMode('cards')}
                          type="button"
                          style={{
                            padding: '6px 14px',
                            borderRadius: '16px',
                            border: 'none',
                            backgroundColor: archivedViewMode === 'cards' ? 'var(--color-primary)' : 'transparent',
                            color: archivedViewMode === 'cards' ? 'var(--color-primary-text)' : 'var(--color-text)',
                            fontWeight: 800,
                            fontSize: '13px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          Cards
                        </button>
                      </div>

                      {/* 1-Click Export CSV Button */}
                      <button
                        onClick={handleExportArchivedCSV}
                        type="button"
                        title="Export archived applications to Excel / CSV"
                        style={{
                          padding: '8px 16px',
                          borderRadius: '20px',
                          border: '1.5px solid var(--color-border)',
                          backgroundColor: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      >
                        Export CSV
                      </button>
                    </div>
                  </div>
                </div>

                {archivedJobs.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '60px 20px',
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: '18px',
                      border: '1.5px solid var(--color-border)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    <p style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 8px 0' }}>No archived jobs yet</p>
                    <p style={{ fontSize: '15px', margin: 0 }}>
                      When both candidates are not selected for a position, archive it from the tracker table.
                    </p>
                  </div>
                ) : filteredArchivedJobs.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '48px 20px',
                      color: 'var(--color-text-secondary)',
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: '18px',
                      border: '2px solid var(--color-border)',
                    }}
                  >
                    <p style={{ fontSize: '18px', fontWeight: 800 }}>
                      No archived jobs matching "{archivedSearchQuery}".
                    </p>
                    <button
                      onClick={() => setArchivedSearchQuery('')}
                      type="button"
                      style={{
                        marginTop: '8px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-primary)',
                        fontWeight: 900,
                        cursor: 'pointer',
                        fontSize: '16px',
                      }}
                    >
                      Reset search &amp; view all ({archivedJobs.length})
                    </button>
                  </div>
                ) : archivedViewMode === 'cards' ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
                      gap: '16px',
                    }}
                  >
                    {filteredArchivedJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        currentUserName={currentProfile.name}
                        onUpdateStatus={handleUpdateStatus}
                        onDeleteJob={handleDeleteJob}
                        onSaveRounds={async (jobId, personKey, rounds) => {
                          await updateInterviewRounds(jobId, personKey, rounds);
                        }}
                        onEditJob={setEditingJob}
                      />
                    ))}
                  </div>
                ) : (
                  <JobTableView
                    jobs={filteredArchivedJobs}
                    currentUserName={currentProfile.name}
                    onUpdateStatus={handleUpdateStatus}
                    onBothNotSelected={handleBothNotSelected}
                    onDeleteJob={handleDeleteJob}
                    onSaveRounds={async (jobId, personKey, rounds) => {
                      await updateInterviewRounds(jobId, personKey, rounds);
                    }}
                    onEditJob={setEditingJob}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add Job Modal */}
      <AddJobModal
        isOpen={isAddJobModalOpen}
        onClose={() => setIsAddJobModalOpen(false)}
        onSubmit={handleAddJobSubmit}
        userName={currentProfile.name}
      />

      {/* Edit Job Modal (Both Adithya and Uzair) */}
      <EditJobModal
        isOpen={!!editingJob}
        onClose={() => setEditingJob(null)}
        job={editingJob}
        onSave={handleUpdateJob}
      />

      {/* Add Internship Modal - Only for Adithya */}
      {isAdithya && (
        <AddInternshipModal
          isOpen={isAddInternshipModalOpen}
          onClose={() => setIsAddInternshipModalOpen(false)}
          onSubmit={async (internshipData) => {
            await handleAddInternship(internshipData);
            setIsAddInternshipModalOpen(false);
          }}
          userName={currentProfile.name}
        />
      )}

      {/* Edit Internship Modal - Only for Adithya */}
      {isAdithya && (
        <EditInternshipModal
          isOpen={!!editingInternship}
          onClose={() => setEditingInternship(null)}
          internship={editingInternship}
          onSave={handleUpdateInternship}
          userName={currentProfile.name}
        />
      )}

      {/* Add Tech Event Modal */}
      <AddEventModal
        isOpen={isAddEventModalOpen}
        onClose={() => setIsAddEventModalOpen(false)}
        onSubmit={async (eventData) => {
          await handleAddEvent(eventData);
          setIsAddEventModalOpen(false);
        }}
        userName={currentProfile.name}
      />

      {/* Edit Tech Event Modal */}
      <EditEventModal
        isOpen={!!editingEvent}
        onClose={() => setEditingEvent(null)}
        event={editingEvent}
        onSave={handleUpdateEvent}
        userName={currentProfile.name}
      />

      {/* Edit Important Date Modal */}
      <EditImportantDateModal
        isOpen={!!editingDate}
        onClose={() => setEditingDate(null)}
        dateItem={editingDate}
        onSave={handleUpdateImportantDate}
      />
    </>
  );
}
