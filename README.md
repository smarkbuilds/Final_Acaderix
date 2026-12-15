# ACADERIX – Academic Workspace (Student Study & AI Quiz Portal)

ACADERIX is a React 19 single-page application built for students to organize semester subjects and syllabus progress, study in a distraction-free full-screen focus timer with daily study streaks, manage exam revision tasks with Redux Toolkit, and generate custom multiple-choice quizzes using the Google Gemini REST API.

---

## Major Features

- **Student Workspace & Saved Profiles (`AuthContext`)**: Zero pre-populated dummy data. Register with validated student details (`S-` roll number format, 10-digit mobile number, duplicate roll number detection) or resume saved profiles from `localStorage`.
- **Dynamic Subjects & Syllabus Tracking (`SubjectContext`)**: Create, search, and delete subjects with duplicate code protection; add, complete (keyboard & mouse accessible), and delete syllabus units with automatic progress calculation.
- **Full-Screen Black Focus Timer (`StudentDashboard`)**: Wall-clock accurate timer (`Date.now()`-based to prevent tab throttling drift), full-screen black distraction-free overlay, `Escape` / `Exit Focus` confirmation dialog, and persistent study logs & daily study streak tracking.
- **Revision Task Planner (`Redux Toolkit`)**: Add, filter (`All`, `Pending`, `Completed`), toggle, and delete revision tasks with pure reducers and Redux `createListenerMiddleware` persistence scoped per student roll number.
- **Gemini AI Quiz Generator (`StudentQuiz`)**: Calls the official Google Gemini REST API (`generateContent` on `gemini-3.5-flash-lite` with `gemini-2.5-flash` fallback), displays a loading overlay, validates MCQ payloads, grades attempts with explanations, and stores quiz history & daily quiz streaks.
- **Code-Split Routing & 404 Handling (`React Router v7`)**: Route-level lazy loading via `React.lazy` and `Suspense`, protected student routes (`ProtectedRoute`), nested URLs, and a 404 fallback page (`NotFoundPage`).

---

## Tech Stack

- **Frontend**: React 19, Vite 8, React Router DOM v7, Lucide React
- **State Management**: Context API (`AuthContext`, `SubjectContext`) + Redux Toolkit & React Redux (`revisionSlice` + `createListenerMiddleware`)
- **AI Integration**: Google Gemini REST API (`v1beta/models/gemini-3.5-flash-lite:generateContent`)
- **Persistence**: Student-scoped `localStorage` (`acaderix_<ROLL_NUMBER>_*`)
- **Testing & Quality**: Vitest, React Testing Library, `@testing-library/user-event`, `@vitest/coverage-v8`, Oxlint

---

## Folder Structure

```text
├── public/
│   ├── _redirects                  # Netlify/static host SPA fallback
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── FormField.jsx       # Controlled input/select/textarea with validation errors
│   │   │   ├── LoadingFallback.jsx # Suspense fallback spinner for lazy routes
│   │   │   └── StreakInfoModal.jsx # Study & quiz streak modal
│   │   ├── layout/
│   │   │   ├── Navbar.jsx          # Top bar with student badge & logout
│   │   │   └── StudentLayout.jsx   # Greeting banner, sidebar navigation, <Outlet />
│   │   ├── routes/
│   │   │   └── ProtectedRoute.jsx  # Auth guard redirecting to /
│   │   └── student/
│   │       ├── RevisionTaskItem.jsx# Memoized revision row component
│   │       └── TopicRow.jsx        # Memoized keyboard-accessible syllabus row
│   ├── context/
│   │   ├── AuthContext.jsx         # AuthProvider (session & saved students)
│   │   ├── SubjectContext.jsx      # SubjectProvider (per-student subject store)
│   │   ├── authContextValue.js     # AuthContext instance
│   │   └── subjectContextValue.js  # SubjectContext instance & progress helper
│   ├── hooks/
│   │   ├── useAuth.js
│   │   └── useSubjects.js
│   ├── pages/
│   │   ├── WelcomePage.jsx
│   │   ├── StudentRegistration.jsx
│   │   ├── NotFoundPage.jsx
│   │   └── student/
│   │       ├── StudentDashboard.jsx
│   │       ├── StudentSubjects.jsx
│   │       ├── StudentSubjectDetail.jsx
│   │       ├── StudentRevision.jsx
│   │       └── StudentQuiz.jsx
│   ├── redux/
│   │   ├── revisionSlice.js        # Pure Redux Toolkit slice
│   │   └── store.js                # Store factory + listener middleware
│   ├── test/                       # Vitest + React Testing Library test suite
│   ├── utils/
│   │   ├── geminiQuiz.js           # Gemini REST API client & response validator
│   │   ├── quizTracker.js          # Quiz streak & history storage helpers
│   │   ├── revisionStorage.js      # Revision task localStorage helpers
│   │   ├── streakTracker.js        # Study streak & session log helpers
│   │   └── timeGreeting.js         # Time-of-day greeting & MM:SS/HH:MM:SS formatter
│   ├── App.jsx                     # React.lazy routes & Suspense
│   ├── index.css                   # Responsive Red Brick & Ivory academic theme
│   └── main.jsx
├── .env.example
├── .oxlintrc.json
├── index.html
├── package.json
├── PROJECT_GUIDE.md                # Viva preparation & architecture walkthrough
├── vercel.json                     # Vercel SPA rewrite rules
├── vite.config.js
└── vitest.config.js
```

---

## Setup & Scripts

### Prerequisites
- Node.js 20+ (verified on Node v26.14.0) and npm 10+

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```

### Run Automated Tests & Coverage
```bash
npm run test
npm run test:coverage
```

### Run Linter
```bash
npm run lint
```

### Production Build & Preview
```bash
npm run build
npm run preview
```

---

## Environment Variables & API Key Security

See `.env.example`:

- `VITE_GEMINI_PROXY_URL` *(recommended for production)*: Optional backend/serverless endpoint URL to proxy Gemini requests so API keys never reside in client code or browser storage.
- `VITE_GEMINI_API_KEY` *(local/prototype demo only)*: Optional fallback key. **Important:** Any `VITE_` environment variable or `localStorage` key is accessible on the client side and should only be used for local evaluation/demos—never commit `.env` files or real secrets to GitHub.

During local demonstration, you can paste a Google AI Studio Gemini API key directly inside the **AI Quiz Generator** page (sent via the `x-goog-api-key` request header).

---

## Deployment Notes

Because ACADERIX uses `BrowserRouter` for nested client-side routes (`/student`, `/student/subjects/:subjectId`, `/student/revision`, `/student/quiz`), static hosts must rewrite unknown paths to `index.html`:

- **Vercel**: Configured via `vercel.json` (`"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]`).
- **Netlify / Cloudflare Pages / Render**: Configured via `public/_redirects` (`/* /index.html 200`).
