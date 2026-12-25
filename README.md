<div align="center">
  <img src="public/logo.png" alt="Job Tracker Logo" width="112" height="112" />
  <h1>Job Tracker</h1>
  <p>A collaborative, real-time Progressive Web App (PWA) for tracking job applications, internships, interview rounds, tech events, and shared notes.</p>
</div>

---

## Overview

**Job Tracker** is a private, two-user collaborative workspace built with **React**, **TypeScript**, **Vite**, and **Firebase (Auth + Cloud Firestore)**. It synchronizes application progress in real time across devices, supports light/dark themes (defaulting to Nordic Dark), and installs as a PWA with offline asset caching and browser notifications.

## Features

- **Executive Dashboard** (`ExecutiveDashboard.tsx`): High-level overview of active jobs, internships, upcoming deadlines, and tech events.
- **Job Tracker & Notice Board** (`JobTableView.tsx`, `NoticeBoard.tsx`): Spreadsheet-style job table tracking per-person status (`Saved`, `Applied`, `Not Interested`, `Interview`, `Selected`, `Not Selected`), salary, location/workplace type (`Remote`, `Hybrid`, `On-site`), resume version, deadlines, and interview rounds, paired with a pinned team notice board.
- **Internship Tracker** (`InternshipTrackerView.tsx`): Dedicated tracker for internship roles, stipends, durations, interview rounds, and archiving.
- **Events & Schedule Calendar** (`EventCalendarView.tsx`): Unified calendar combining tech events (hackathons, contests, conferences, meetups, webinars) with important dates and interview deadlines.
- **Pipeline & Analytics** (`PipelineAnalyticsView.tsx`, `KanbanBoard.tsx`, `MetricsDashboard.tsx`): Interactive Kanban board and funnel analytics across both job and internship pipelines.
- **Collaborative Notes** (`NotesSection.tsx`): Google Keep-style pinboard with color-coded, pinnable shared notes.
- **Archived View** (`JobCard.tsx`): Dedicated archive tab for roles where both collaborators are marked as `Not Selected`.
- **PWA & Notifications** (`public/sw.js`, `src/utils/notification.ts`): Installable web app with service worker asset caching and real-time browser notifications for team updates.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite 5
- **Backend / Realtime DB**: Firebase Authentication (Google Sign-In) & Cloud Firestore
- **PWA & Assets**: Custom Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.json`), `sharp` + `ico-endec` asset pipeline (`scripts/prepare-assets.mjs`)

## Project Structure

```text
Jobtracker/
├── Images/                  # Source logo (personal photos are gitignored)
├── public/                  # Static PWA manifest, service worker, icons & favicons
├── scripts/
│   └── prepare-assets.mjs   # Generates PWA icons, favicons & optional WebP avatars
├── src/
│   ├── components/          # UI views, modals, Kanban board, calendar & cards
│   ├── config/
│   │   ├── firebase.ts      # Firebase initialization & Google Auth helpers
│   │   ├── profiles.ts      # Allowlisted user profile configuration
│   │   └── theme.ts         # Brand, person, and status color tokens
│   ├── services/
│   │   └── jobService.ts    # Firestore real-time subscriptions & CRUD operations
│   ├── styles/
│   │   └── global.css       # Application styling & light/dark theme variables
│   ├── types/
│   │   └── job.ts           # TypeScript interfaces for jobs, internships, events, notes
│   ├── utils/
│   │   └── notification.ts  # Browser notification permission & dispatch helpers
│   ├── App.tsx              # Root application state, tabs & real-time listeners
│   └── main.tsx             # React entry point
├── .env.example             # Environment variable template
├── firebase.json            # Firebase Hosting & Firestore configuration
├── firestore.rules          # Email-allowlisted Firestore security rules
├── index.html               # HTML entry & PWA metadata
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Setup & Configuration

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Firebase project credentials and allowlisted user emails:

```bash
cp .env.example .env.local
```

```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

VITE_USER1_EMAIL=user1@example.com
VITE_USER2_EMAIL=user2@example.com
```

### 3. Update Firestore Rules & Firebase Project

Before deploying to Firebase:
- Update `.firebaserc` with your Firebase project ID.
- Update `firestore.rules` with the same allowlisted emails configured in `.env.local`.

### 4. Generate Assets (Optional)

Project icons and favicons are already included in `public/`. If you want to regenerate them (or generate local user avatars from `Images/adithya.jpeg` and `Images/uzair.jpeg`, which are gitignored for privacy), run:

```bash
npm run assets
```

> **Note:** When avatar images are not present, the `Avatar` component automatically falls back to displaying the user's initial on their accent color.

### 5. Run Locally & Build

```bash
# Start development server
npm run dev

# Type-check and build for production
npm run build

# Preview production build
npm run preview
```
