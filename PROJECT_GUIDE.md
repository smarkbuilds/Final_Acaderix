# ACADERIX – Viva Preparation & Architecture Walkthrough Guide

**Tech Stack:** React 19, React Router DOM v7 (`React.lazy` + `Suspense`), Redux Toolkit (`createSlice` + `createListenerMiddleware`), Context API, Google Gemini REST API (`gemini-3.5-flash-lite`), `localStorage`, Vitest + React Testing Library, Vite 8.

---

## 1. Architecture Overview (Why Context API + Redux Toolkit Coexist)

- **Context API (`src/context/AuthContext.jsx`, `src/context/SubjectContext.jsx`)** manages authentication/session state (`currentUser`, `savedStudents`) and per-student subject catalogs (`subjects`). These are low-frequency global states shared across the entire layout without prop drilling.
- **Redux Toolkit (`src/redux/revisionSlice.js`, `src/redux/store.js`)** manages the Revision Task Planner (`tasks`, `filter`, `activeRollNumber`), where frequent list mutations (`addTask`, `toggleTaskComplete`, `removeTask`, `setFilter`) benefit from pure reducers, derived selectors (`selectFilteredTasks`), and middleware-based persistence.
- **Why Reducers Stay Pure:** `src/redux/revisionSlice.js` performs zero `localStorage` side effects. Persistence runs in `src/redux/store.js` via `createListenerMiddleware`, listening to `addTask`, `toggleTaskComplete`, and `removeTask` and delegating storage I/O to `src/utils/revisionStorage.js`.

---

## 2. React Hooks & Where They Provide Real Value

| Hook | File & Location | Actual Purpose |
|---|---|---|
| `useState` | `StudentRegistration.jsx`, `StudentSubjects.jsx`, `StudentQuiz.jsx`, `AuthContext.jsx` | Controlled form inputs, validation errors, modal states, lazy initialization from `localStorage`. |
| `useEffect` | `StudentDashboard.jsx`, `StudentLayout.jsx`, `StudentQuiz.jsx` | Manages `setInterval` focus timer, cleans up `setTimeout` and `AbortController` on unmount, binds `keydown`/`fullscreenchange` and `acaderix-stats-updated` listeners. |
| `useRef` | `StudentDashboard.jsx`, `StudentRegistration.jsx`, `StudentQuiz.jsx` | Wall-clock timer refs (`startTimestampRef`, `baseSecondsRef`) to prevent browser throttling drift; `toastTimeoutRef` cleanup; `cancelExitBtnRef` focus management; `submitLockRef` & `isGeneratingRef` duplicate-request locks. |
| `useMemo` | `StudentDashboard.jsx`, `StudentSubjects.jsx`, `StudentSubjectDetail.jsx`, `StudentRevision.jsx`, `StudentQuiz.jsx`, `SubjectContext.jsx`, `AuthContext.jsx` | Memoizes filtered subject search results, task counts, subject unit progress totals, quiz average score, and stable context `value` objects. |
| `useCallback` | `StudentSubjects.jsx`, `StudentSubjectDetail.jsx`, `StudentRevision.jsx`, `StudentDashboard.jsx`, `StudentQuiz.jsx` | Stabilizes callbacks passed to `React.memo` child rows (`TopicRow`, `RevisionTaskItem`) and prevents redundant effect re-runs. |

---

## 3. React Router & Code Splitting (`src/App.jsx`)

- All page components and `StudentLayout` are lazy-loaded via `React.lazy(() => import(...))` and wrapped in `<Suspense fallback={<LoadingFallback />}>`.
- **Protected Routes (`src/components/routes/ProtectedRoute.jsx`)**: Redirects unauthenticated visitors to `/` using `<Navigate to="/" replace />`.
- **Nested & Dynamic Routes**: `/student` renders `StudentLayout` with `<Outlet />` for `index` (`StudentDashboard`), `subjects` (`StudentSubjects`), `subjects/:subjectId` (`StudentSubjectDetail`), `revision` (`StudentRevision`), and `quiz` (`StudentQuiz`).
- **404 Fallback**: `*` renders `NotFoundPage`.
- **SPA Refresh Support**: `vercel.json` and `public/_redirects` rewrite nested URLs to `index.html` in production builds.

---

## 4. Gemini REST API Integration (`src/utils/geminiQuiz.js`)

1. **Endpoint & Header**: Sends `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with `x-goog-api-key` in request headers (not in URL query strings).
2. **Supported Models**: Uses `gemini-3.5-flash-lite` as primary and falls back to `gemini-2.5-flash` only on HTTP `404` (`gemini-2.0-flash` was retired in June 2026).
3. **Async & Error Handling**: Uses `async/await` with `AbortController` (25s timeout), maps HTTP `400`, `401`/`403`, `429`, and `5xx` statuses to clear user messages, redacts any key pattern from error text, and handles network `TypeError` failures.
4. **Payload Validation**: Strips optional markdown fences, accepts either raw JSON arrays or wrapped `{ questions: [...] }` objects, and strictly validates every item has a non-empty `question`, 4 non-empty `options`, and an integer `correctIndex` from `0` to `3`.
5. **Security Limitation**: Client-side `localStorage` / `VITE_GEMINI_API_KEY` storage is strictly for local evaluation/demo use. `VITE_GEMINI_PROXY_URL` is supported for routing through a backend/serverless proxy in production.

---

## 5. Form Validation Highlights

- **Student Registration (`src/pages/StudentRegistration.jsx`)**: Trims whitespace, validates required fields, enforces `S-` roll number prefix (`/^S-[A-Z0-9-]+$/i`), 10-digit phone number, detects duplicate roll numbers in `savedStudents` (offering **Resume** or explicit overwrite confirmation), and prevents double submit via `submitLockRef`.
- **Subject Creation (`src/pages/student/StudentSubjects.jsx`)**: Prevents duplicate subject codes (case-insensitive), validates credits as whole numbers `1..10`, and calculates completion percentage dynamically.
- **Syllabus Units (`src/pages/student/StudentSubjectDetail.jsx`)**: Prevents empty or duplicate unit names and supports both mouse click and keyboard (`Enter`/`Space`) toggling via `TopicRow`.
- **Revision Tasks (`src/pages/student/StudentRevision.jsx`)**: Validates non-empty task titles (min 2 chars) and persists per student via Redux listener middleware.

---

## 6. Automated Testing (`src/test/`)

Tested with **Vitest + React Testing Library + JSDOM** (`npm run test` / `npm run test:coverage`):

1. `src/test/registrationAndAuth.test.jsx`: Registration validation, duplicate roll warning, login persistence, `ProtectedRoute` redirect, and logout.
2. `src/test/subjects.test.jsx`: Subject CRUD, duplicate code check, syllabus unit toggling & progress %, and student data isolation.
3. `src/test/revisionRedux.test.jsx`: Pure `revisionSlice` reducer tests, `store.js` listener middleware persistence, and `StudentRevision` UI filters.
4. `src/test/dashboardTimer.test.jsx`: Focus timer fake-timer test, fullscreen black overlay, exit confirmation modal, study log & streak updates.
5. `src/test/geminiQuiz.test.jsx`: Mocked `fetch` tests for Gemini REST success, 404 model fallback, 401/429/network errors, malformed/empty payloads, and full `StudentQuiz` grading + history flow.
6. `src/test/appRouting.test.jsx`: `React.lazy` routing, saved profile resume, nested URL refresh, and 404 fallback.
