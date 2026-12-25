import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Job, JobStatus, Notice, WorkplaceType } from '../types/job';
import type { UserProfile } from '../config/profiles';

const JOBS_COLLECTION = 'jobs';
const NOTICES_COLLECTION = 'notices';

/**
 * Subscribe to real-time updates for jobs
 */
export function subscribeToJobs(callback: (jobs: Job[]) => void): () => void {
  const q = query(collection(db, JOBS_COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const jobs: Job[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<Job, 'id'>),
      }));
      callback(jobs);
    },
    (err) => {
      console.error('Error fetching jobs:', err);
    }
  );
}

/**
 * Subscribe to real-time notices on the notice board
 */
export function subscribeToNotices(callback: (notices: Notice[]) => void): () => void {
  return onSnapshot(
    collection(db, NOTICES_COLLECTION),
    (snapshot) => {
      const items: Notice[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<Notice, 'id'>),
      }));
      // Sort pinned notices to the top, then newest first
      items.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      callback(items);
    },
    (err) => {
      console.error('Error fetching notices:', err);
    }
  );
}

/**
 * Post an important notice to the Notice Board (pinned option)
 */
export async function addNotice(
  content: string,
  userProfile: UserProfile,
  _userEmail: string,
  userUid: string,
  pinned = false
): Promise<string> {
  const noticeRef = doc(collection(db, NOTICES_COLLECTION));
  const now = new Date().toISOString();

  const newNotice: Omit<Notice, 'id'> = {
    content: content.trim(),
    createdBy: userUid,
    createdByName: userProfile.name,
    userAvatar: userProfile.avatar,
    accentColor: userProfile.accentColor,
    pinned,
    createdAt: now,
  };

  await setDoc(noticeRef, newNotice);
  return noticeRef.id;
}

/**
 * Delete a notice
 */
export async function deleteNotice(noticeId: string): Promise<void> {
  await deleteDoc(doc(db, NOTICES_COLLECTION, noticeId));
}

/**
 * Add a new job
 * Default status is 'saved'
 */
export async function addJob(
  jobData: {
    company: string;
    title: string;
    location?: string;
    workplaceType?: WorkplaceType;
    salary?: string;
    deadline?: string;
    url?: string;
    notes?: string;
    resumeVersion?: string;
    initialStatus?: JobStatus;
  },
  userProfile: UserProfile,
  _userEmail: string,
  userUid: string
): Promise<string> {
  const jobRef = doc(collection(db, JOBS_COLLECTION));
  const now = new Date().toISOString();

  const personKey = userProfile.name.toLowerCase() as 'adithya' | 'uzair';
  const statusToSet = jobData.initialStatus || 'saved';

  const newJob: Omit<Job, 'id'> = {
    company: jobData.company.trim(),
    title: jobData.title.trim(),
    location: jobData.location?.trim() || '',
    workplaceType: jobData.workplaceType || 'Remote',
    salary: jobData.salary?.trim() || '',
    deadline: jobData.deadline?.trim() || '',
    url: jobData.url?.trim() || '',
    notes: jobData.notes?.trim() || '',
    resumeVersion: jobData.resumeVersion?.trim() || '',
    createdAt: now,
    createdBy: userUid,
    createdByName: userProfile.name,
    progress: {
      [personKey]: {
        status: statusToSet,
        updatedAt: now,
      },
    },
  };

  await setDoc(jobRef, newJob);
  return jobRef.id;
}

/**
 * Update interview rounds for a specific person on a job
 */
export async function updateInterviewRounds(
  jobId: string,
  personKey: 'adithya' | 'uzair',
  rounds: import('../types/job').InterviewRound[]
): Promise<void> {
  const jobRef = doc(db, JOBS_COLLECTION, jobId);
  await updateDoc(jobRef, {
    [`progress.${personKey}.interviewRounds`]: rounds,
  });
}

/**
 * Update a user's status for a job
 */
export async function updateJobStatus(
  job: Job,
  userProfile: UserProfile,
  _userEmail: string,
  newStatus: JobStatus,
  notes?: string,
  targetPerson?: 'adithya' | 'uzair'
): Promise<void> {
  const personKey = targetPerson || (userProfile.name.toLowerCase() as 'adithya' | 'uzair');
  const now = new Date().toISOString();

  const jobRef = doc(db, JOBS_COLLECTION, job.id);
  await updateDoc(jobRef, {
    [`progress.${personKey}`]: {
      status: newStatus,
      updatedAt: now,
      ...(notes !== undefined ? { notes } : {}),
    },
  });
}

/**
 * Super Option: Mark BOTH Adithya and Uzair as 'not_selected' in a single action
 */
export async function setBothNotSelected(
  job: Job,
  _userProfile: UserProfile,
  _userEmail: string
): Promise<void> {
  const now = new Date().toISOString();
  const jobRef = doc(db, JOBS_COLLECTION, job.id);

  await updateDoc(jobRef, {
    'progress.adithya': {
      status: 'not_selected',
      updatedAt: now,
    },
    'progress.uzair': {
      status: 'not_selected',
      updatedAt: now,
    },
  });
}

/**
 * Delete a job
 */
export async function deleteJob(jobId: string): Promise<void> {
  await deleteDoc(doc(db, JOBS_COLLECTION, jobId));
}

/**
 * Update job application details (both Adithya and Uzair can edit)
 */
export async function updateJob(
  jobId: string,
  data: {
    company: string;
    title: string;
    location?: string;
    workplaceType?: import('../types/job').WorkplaceType;
    salary?: string;
    deadline?: string;
    url?: string;
    resumeVersion?: string;
    notes?: string;
  }
): Promise<void> {
  const jobRef = doc(db, JOBS_COLLECTION, jobId);
  await updateDoc(jobRef, {
    company: data.company.trim(),
    title: data.title.trim(),
    location: data.location?.trim() || '',
    workplaceType: data.workplaceType || 'Remote',
    salary: data.salary?.trim() || '',
    deadline: data.deadline || '',
    url: data.url?.trim() || '',
    resumeVersion: data.resumeVersion?.trim() || '',
    notes: data.notes?.trim() || '',
  });
}

const NOTES_COLLECTION = 'personal_notes';

/**
 * Subscribe to real-time personal notes
 */
export function subscribeToPersonalNotes(callback: (notes: import('../types/job').PersonalNote[]) => void): () => void {
  return onSnapshot(
    collection(db, NOTES_COLLECTION),
    (snapshot) => {
      const notes: import('../types/job').PersonalNote[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<import('../types/job').PersonalNote, 'id'>),
      }));
      // Sort pinned first, then newest
      notes.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      callback(notes);
    },
    (err) => {
      console.error('Error fetching notes:', err);
    }
  );
}

/**
 * Add a new note (Google Keep style)
 */
export async function addPersonalNote(
  noteData: {
    title: string;
    content: string;
    author: 'adithya' | 'uzair';
    color?: string;
    pinned?: boolean;
  },
  userProfile: UserProfile,
  userEmail: string
): Promise<string> {
  const noteRef = doc(collection(db, NOTES_COLLECTION));
  const now = new Date().toISOString();

  const newNote: Omit<import('../types/job').PersonalNote, 'id'> = {
    title: noteData.title.trim(),
    content: noteData.content.trim(),
    author: noteData.author,
    authorName: noteData.author === 'adithya' ? 'Adithya' : 'Uzair',
    authorAvatar: userProfile.avatar,
    authorEmail: userEmail,
    pinned: !!noteData.pinned,
    color: noteData.color || '#FFFFFF',
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(noteRef, newNote);
  return noteRef.id;
}

/**
 * Delete a personal note
 */
export async function deletePersonalNote(noteId: string): Promise<void> {
  await deleteDoc(doc(db, NOTES_COLLECTION, noteId));
}

/**
 * Toggle pin status of a note
 */
export async function togglePinPersonalNote(noteId: string, isPinned: boolean): Promise<void> {
  const noteRef = doc(db, NOTES_COLLECTION, noteId);
  await updateDoc(noteRef, {
    pinned: isPinned,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Update note color (Google Keep style)
 */
export async function updateNoteColor(noteId: string, color: string): Promise<void> {
  const noteRef = doc(db, NOTES_COLLECTION, noteId);
  await updateDoc(noteRef, {
    color,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Update note title / content
 */
export async function updatePersonalNote(
  noteId: string,
  data: { title?: string; content?: string }
): Promise<void> {
  const noteRef = doc(db, NOTES_COLLECTION, noteId);
  await updateDoc(noteRef, {
    ...(data.title !== undefined ? { title: data.title.trim() } : {}),
    ...(data.content !== undefined ? { content: data.content.trim() } : {}),
    updatedAt: new Date().toISOString(),
  });
}

const DATES_COLLECTION = 'important_dates';

/**
 * Subscribe to real-time important dates
 */
export function subscribeToImportantDates(
  callback: (dates: import('../types/job').ImportantDate[]) => void
): () => void {
  return onSnapshot(
    collection(db, DATES_COLLECTION),
    (snapshot) => {
      const dates: import('../types/job').ImportantDate[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<import('../types/job').ImportantDate, 'id'>),
      }));
      // Sort upcoming dates first (ascending by date)
      dates.sort((a, b) => {
        if (a.completed && !b.completed) return 1;
        if (!a.completed && b.completed) return -1;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      });
      callback(dates);
    },
    (err) => {
      console.error('Error fetching important dates:', err);
    }
  );
}

/**
 * Add an important date (interview, deadline, test, etc.)
 */
export async function addImportantDate(
  data: {
    title: string;
    date: string;
    time?: string;
    targetPerson: 'both' | 'adithya' | 'uzair';
  },
  userProfile: UserProfile
): Promise<string> {
  const dateRef = doc(collection(db, DATES_COLLECTION));
  const now = new Date().toISOString();

  const newDate: Omit<import('../types/job').ImportantDate, 'id'> = {
    title: data.title.trim(),
    date: data.date,
    time: data.time || '',
    targetPerson: data.targetPerson,
    createdByName: userProfile.name,
    completed: false,
    createdAt: now,
  };

  await setDoc(dateRef, newDate);
  return dateRef.id;
}

/**
 * Delete an important date
 */
export async function deleteImportantDate(id: string): Promise<void> {
  await deleteDoc(doc(db, DATES_COLLECTION, id));
}

/**
 * Toggle completion of an important date
 */
export async function toggleCompleteImportantDate(id: string, completed: boolean): Promise<void> {
  const dateRef = doc(db, DATES_COLLECTION, id);
  await updateDoc(dateRef, { completed });
}

/**
 * Update an important date
 */
export async function updateImportantDate(
  id: string,
  data: {
    title: string;
    date: string;
    time?: string;
    targetPerson: 'both' | 'adithya' | 'uzair';
    notes?: string;
  }
): Promise<void> {
  const dateRef = doc(db, DATES_COLLECTION, id);
  await updateDoc(dateRef, {
    title: data.title.trim(),
    date: data.date,
    time: data.time || '',
    targetPerson: data.targetPerson,
    notes: data.notes?.trim() || '',
  });
}

/* ==========================================================================
   INTERNSHIP APPLICATIONS ("Just for Me")
   ========================================================================== */

const INTERNSHIPS_COLLECTION = 'internships';

/**
 * Subscribe to real-time personal internships for a specific user
 */
export function subscribeToInternships(
  author: 'adithya' | 'uzair',
  callback: (internships: import('../types/job').Internship[]) => void
): () => void {
  return onSnapshot(
    collection(db, INTERNSHIPS_COLLECTION),
    (snapshot) => {
      const items: import('../types/job').Internship[] = snapshot.docs
        .map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<import('../types/job').Internship, 'id'>),
        }))
        .filter((item) => item.author === author);

      // Sort newest first
      items.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      callback(items);
    },
    (err) => {
      console.error('Error fetching internships:', err);
    }
  );
}

/**
 * Add a new internship application
 */
export async function addInternship(
  data: {
    company: string;
    role: string;
    stipend?: string;
    duration?: string;
    location?: string;
    workplaceType?: import('../types/job').WorkplaceType;
    deadline?: string;
    url?: string;
    resumeVersion?: string;
    status?: import('../types/job').InternshipStatus;
    notes?: string;
  },
  userProfile: UserProfile,
  userEmail: string
): Promise<string> {
  const internRef = doc(collection(db, INTERNSHIPS_COLLECTION));
  const now = new Date().toISOString();
  const author = userProfile.name.toLowerCase() as 'adithya' | 'uzair';

  const newInternship: Omit<import('../types/job').Internship, 'id'> = {
    company: data.company.trim(),
    role: data.role.trim(),
    stipend: data.stipend?.trim() || '',
    duration: data.duration?.trim() || '',
    location: data.location?.trim() || '',
    workplaceType: data.workplaceType || 'Remote',
    deadline: data.deadline?.trim() || '',
    url: data.url?.trim() || '',
    resumeVersion: data.resumeVersion?.trim() || '',
    status: data.status || 'saved',
    notes: data.notes?.trim() || '',
    author,
    authorName: userProfile.name,
    authorEmail: userEmail,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(internRef, newInternship);
  return internRef.id;
}

/**
 * Update internship application status
 */
export async function updateInternshipStatus(
  id: string,
  newStatus: import('../types/job').InternshipStatus
): Promise<void> {
  const internRef = doc(db, INTERNSHIPS_COLLECTION, id);
  await updateDoc(internRef, {
    status: newStatus,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Update interview rounds for an internship
 */
export async function updateInternshipRounds(
  id: string,
  rounds: import('../types/job').InterviewRound[]
): Promise<void> {
  const internRef = doc(db, INTERNSHIPS_COLLECTION, id);
  await updateDoc(internRef, {
    interviewRounds: rounds,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Archive or unarchive an internship application
 */
export async function archiveInternship(id: string, archived = true): Promise<void> {
  const internRef = doc(db, INTERNSHIPS_COLLECTION, id);
  await updateDoc(internRef, {
    archived,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Delete an internship application
 */
export async function deleteInternship(id: string): Promise<void> {
  await deleteDoc(doc(db, INTERNSHIPS_COLLECTION, id));
}

/**
 * Update internship application details (Adithya only)
 */
export async function updateInternship(
  id: string,
  data: {
    company: string;
    role: string;
    stipend?: string;
    duration?: string;
    location?: string;
    workplaceType?: import('../types/job').WorkplaceType;
    deadline?: string;
    url?: string;
    status?: import('../types/job').InternshipStatus;
  }
): Promise<void> {
  const internRef = doc(db, INTERNSHIPS_COLLECTION, id);
  await updateDoc(internRef, {
    company: data.company.trim(),
    role: data.role.trim(),
    stipend: data.stipend?.trim() || '',
    duration: data.duration?.trim() || '',
    location: data.location?.trim() || '',
    workplaceType: data.workplaceType || 'Remote',
    deadline: data.deadline || '',
    url: data.url?.trim() || '',
    ...(data.status ? { status: data.status } : {}),
    updatedAt: new Date().toISOString(),
  });
}

/* ==========================================================================
   EVENT CALENDAR (Meetups, Hackathons, Conferences)
   ========================================================================== */

const EVENTS_COLLECTION = 'tech_events';

/**
 * Subscribe to real-time events (hackathons, meetups, etc.)
 */
export function subscribeToEvents(
  callback: (events: import('../types/job').TechEvent[]) => void
): () => void {
  return onSnapshot(
    collection(db, EVENTS_COLLECTION),
    (snapshot) => {
      const items: import('../types/job').TechEvent[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<import('../types/job').TechEvent, 'id'>),
      }));

      // Sort upcoming events first (by startDate ascending)
      items.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
      callback(items);
    },
    (err) => {
      console.error('Error fetching tech events:', err);
    }
  );
}

/**
 * Add a new tech event (hackathon, meetup, etc.)
 */
export async function addEvent(
  data: {
    title: string;
    category: import('../types/job').EventCategory;
    customCategory?: string;
    startDate: string;
    startTime?: string;
    endDate?: string;
    location?: string;
    isVirtual?: boolean;
    registrationDeadline?: string;
    url?: string;
    status?: import('../types/job').EventAttendanceStatus;
    notes?: string;
    teamOrProject?: string;
  },
  userProfile: UserProfile
): Promise<string> {
  const eventRef = doc(collection(db, EVENTS_COLLECTION));
  const now = new Date().toISOString();
  const author = userProfile.name.toLowerCase() as 'adithya' | 'uzair';
  const initialStatus = data.status || 'registered';

  const newEvent: Omit<import('../types/job').TechEvent, 'id'> = {
    title: data.title.trim(),
    category: data.category,
    customCategory: data.customCategory?.trim() || '',
    startDate: data.startDate,
    startTime: data.startTime || '',
    endDate: data.endDate || '',
    location: data.location?.trim() || '',
    isVirtual: !!data.isVirtual,
    registrationDeadline: data.registrationDeadline || '',
    url: data.url?.trim() || '',
    status: initialStatus,
    attendance: {
      [author]: initialStatus,
    },
    notes: data.notes?.trim() || '',
    teamOrProject: data.teamOrProject?.trim() || '',
    author,
    createdByName: userProfile.name,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(eventRef, newEvent);
  return eventRef.id;
}

/**
 * Update event attendance status (per person or overall)
 */
export async function updateEventStatus(
  id: string,
  status: import('../types/job').EventAttendanceStatus,
  person?: 'adithya' | 'uzair'
): Promise<void> {
  const eventRef = doc(db, EVENTS_COLLECTION, id);
  const now = new Date().toISOString();
  if (person) {
    await updateDoc(eventRef, {
      [`attendance.${person}`]: status,
      status,
      updatedAt: now,
    });
  } else {
    await updateDoc(eventRef, {
      status,
      updatedAt: now,
    });
  }
}

/**
 * Delete a tech event
 */
export async function deleteEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, EVENTS_COLLECTION, id));
}

/**
 * Update tech event details
 */
export async function updateEvent(
  id: string,
  data: {
    title: string;
    category: import('../types/job').EventCategory;
    customCategory?: string;
    startDate: string;
    startTime?: string;
    endDate?: string;
    location?: string;
    isVirtual?: boolean;
    registrationDeadline?: string;
    url?: string;
    notes?: string;
    status?: import('../types/job').EventAttendanceStatus;
  }
): Promise<void> {
  const eventRef = doc(db, EVENTS_COLLECTION, id);
  const now = new Date().toISOString();
  await updateDoc(eventRef, {
    title: data.title.trim(),
    category: data.category,
    customCategory: data.customCategory?.trim() || '',
    startDate: data.startDate,
    startTime: data.startTime || '',
    endDate: data.endDate || '',
    location: data.location?.trim() || '',
    isVirtual: !!data.isVirtual,
    registrationDeadline: data.registrationDeadline || '',
    url: data.url?.trim() || '',
    notes: data.notes?.trim() || '',
    ...(data.status ? { status: data.status } : {}),
    updatedAt: now,
  });
}

/**
 * Toggle completed state for an event
 */
export async function toggleCompleteEvent(id: string, completed: boolean): Promise<void> {
  const eventRef = doc(db, EVENTS_COLLECTION, id);
  await updateDoc(eventRef, {
    completed,
    status: completed ? 'completed' : 'interested',
    updatedAt: new Date().toISOString(),
  });
}


