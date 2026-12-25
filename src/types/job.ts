export type JobStatus =
  | 'saved'
  | 'applied'
  | 'not_applied' // Displayed as "Not Interested"
  | 'interview'
  | 'selected'
  | 'not_selected';

export type WorkplaceType = 'Remote' | 'Hybrid' | 'On-site';

export interface InterviewRound {
  id: string;
  name: string;
  completed: boolean;
  date?: string;
  notes?: string;
}

export interface UserJobProgress {
  status: JobStatus;
  updatedAt: string; // ISO string
  notes?: string;
  interviewRounds?: InterviewRound[];
}

export interface Job {
  id: string;
  company: string;
  title: string;
  location?: string; // City / Country (e.g. "Bengaluru, IN", "Sydney, AUS")
  workplaceType?: WorkplaceType; // Remote, Hybrid, On-site
  salary?: string;
  deadline?: string; // Last date to apply (e.g. YYYY-MM-DD)
  url?: string;
  notes?: string;
  resumeVersion?: string; // e.g. "SWE_Resume_v2.pdf", "Frontend_Resume"
  interviewRounds?: InterviewRound[];
  createdAt: string; // ISO string
  createdBy: string; // UID or email
  createdByName: string;
  // Progress per person
  progress: {
    adithya?: UserJobProgress;
    uzair?: UserJobProgress;
  };
}

export interface Notice {
  id: string;
  content: string;
  createdBy: string;
  createdByName: string;
  userAvatar: string;
  accentColor: string;
  pinned?: boolean;
  createdAt: string; // ISO string
}

export interface PersonalNote {
  id: string;
  title: string;
  content: string;
  author: 'adithya' | 'uzair';
  authorName: string;
  authorAvatar: string;
  authorEmail?: string;
  pinned?: boolean;
  color?: string; // Pastel color for Google Keep style cards
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface ImportantDate {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  targetPerson: 'both' | 'adithya' | 'uzair';
  createdByName: string;
  completed?: boolean;
  createdAt: string; // ISO string
  notes?: string;
}

export type InternshipStatus =
  | 'saved'
  | 'applied'
  | 'not_applied'
  | 'interview'
  | 'selected'
  | 'not_selected';

export interface Internship {
  id: string;
  company: string;
  role: string;
  stipend?: string;
  duration?: string; // e.g. "2 Months", "6 Months", "Summer 2026"
  location?: string;
  workplaceType?: WorkplaceType;
  deadline?: string;
  url?: string;
  resumeVersion?: string;
  status: InternshipStatus;
  interviewRounds?: InterviewRound[];
  notes?: string;
  author: 'adithya' | 'uzair';
  authorName: string;
  authorEmail: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EventCategory = 'contest' | 'meetup' | 'conference' | 'other' | 'hackathon' | 'webinar';
export type EventAttendanceStatus = 'not_interested' | 'registered' | 'attending' | 'interested' | 'completed';

export interface TechEvent {
  id: string;
  title: string;
  category: EventCategory;
  customCategory?: string;
  startDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endDate?: string; // YYYY-MM-DD
  location?: string;
  isVirtual?: boolean;
  registrationDeadline?: string;
  url?: string;
  status: EventAttendanceStatus;
  completed?: boolean;
  attendance?: {
    adithya?: EventAttendanceStatus;
    uzair?: EventAttendanceStatus;
  };
  notes?: string;
  teamOrProject?: string;
  author: 'adithya' | 'uzair';
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}


