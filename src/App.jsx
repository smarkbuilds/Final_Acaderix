import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/routes/ProtectedRoute';
import LoadingFallback from './components/common/LoadingFallback';

// Route-based code splitting with React.lazy
const WelcomePage = lazy(() => import('./pages/WelcomePage'));
const StudentRegistration = lazy(() => import('./pages/StudentRegistration'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const StudentLayout = lazy(() => import('./components/layout/StudentLayout'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentSubjects = lazy(() => import('./pages/student/StudentSubjects'));
const StudentSubjectDetail = lazy(() => import('./pages/student/StudentSubjectDetail'));
const StudentRevision = lazy(() => import('./pages/student/StudentRevision'));
const StudentQuiz = lazy(() => import('./pages/student/StudentQuiz'));

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Public Landing & Student Registration */}
          <Route path="/" element={<WelcomePage />} />
          <Route path="/register" element={<StudentRegistration />} />
          <Route path="/register/student" element={<StudentRegistration />} />

          {/* Protected Student Routes */}
          <Route
            path="/student"
            element={
              <ProtectedRoute>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="subjects" element={<StudentSubjects />} />
            <Route path="subjects/:subjectId" element={<StudentSubjectDetail />} />
            <Route path="revision" element={<StudentRevision />} />
            <Route path="quiz" element={<StudentQuiz />} />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
