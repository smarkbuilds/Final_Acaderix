import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { LayoutDashboard, BookOpen, CheckSquare, Sparkles, Flame, Trophy } from 'lucide-react';
import Navbar from './Navbar';
import { useAuth } from '../../hooks/useAuth';
import { loadTasksForUser } from '../../redux/store';
import { getTimeGreeting } from '../../utils/timeGreeting';
import { getStreakData } from '../../utils/streakTracker';
import { getQuizData } from '../../utils/quizTracker';

function StudentLayoutInner({ currentUser }) {
  const dispatch = useDispatch();
  const rollNumber = currentUser?.rollNumber;

  const { greeting, message } = useMemo(
    () => getTimeGreeting(currentUser?.fullName),
    [currentUser?.fullName]
  );

  const [studyStreak, setStudyStreak] = useState(() => getStreakData(rollNumber));
  const [quizData, setQuizData] = useState(() => getQuizData(rollNumber));

  // Sync Redux tasks from external localStorage when active student mounts
  useEffect(() => {
    dispatch(loadTasksForUser(rollNumber));
  }, [rollNumber, dispatch]);

  // Refresh header streaks when a study session or quiz is completed
  useEffect(() => {
    const refreshStats = () => {
      setStudyStreak(getStreakData(rollNumber));
      setQuizData(getQuizData(rollNumber));
    };
    window.addEventListener('acaderix-stats-updated', refreshStats);
    return () => window.removeEventListener('acaderix-stats-updated', refreshStats);
  }, [rollNumber]);

  return (
    <div className="layout-shell">
      <Navbar />

      {/* Clean Greeting Header */}
      <div className="dashboard-greeting-simple">
        <div className="greeting-inner-container">
          <div className="greeting-text-wrap">
            <h1>{greeting}!</h1>
            <p>{message}</p>
          </div>
          <div className="greeting-meta-wrap">
            <span className="meta-tag">Roll No: <strong>{currentUser?.rollNumber}</strong></span>
            <span className="meta-tag">Year: <strong>{currentUser?.academicYear}</strong></span>
            <span className="meta-tag streak-tag">
              <Flame size={14} aria-hidden="true" /> {studyStreak.streakCount} Day Study Streak
            </span>
            <span className="meta-tag quiz-streak-tag">
              <Trophy size={14} aria-hidden="true" /> {quizData.streakCount} Day Quiz Streak
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Sidebar + Content */}
      <div className="layout-main-grid">
        <aside className="layout-sidebar" aria-label="Student portal navigation">
          <div className="sidebar-header">
            <span className="sidebar-title">Student Menu</span>
          </div>

          <nav className="sidebar-nav">
            <NavLink
              to="/student"
              end
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <LayoutDashboard size={17} aria-hidden="true" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink
              to="/student/subjects"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <BookOpen size={17} aria-hidden="true" />
              <span>My Subjects</span>
            </NavLink>

            <NavLink
              to="/student/revision"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <CheckSquare size={17} aria-hidden="true" />
              <span>Revision Tasks</span>
            </NavLink>

            <NavLink
              to="/student/quiz"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Sparkles size={17} aria-hidden="true" />
              <span>AI Quiz Generator</span>
            </NavLink>
          </nav>

          <div className="sidebar-footer-box">
            <span className="box-sub">Institute</span>
            <p className="box-main">{currentUser?.instituteName}</p>
          </div>
        </aside>

        <main className="layout-content">
          <Outlet />
        </main>
      </div>

      <footer className="app-footer">
        <div className="footer-container">
          <p>Acaderix Student Learning Portal • Built with React, Redux Toolkit &amp; Gemini AI</p>
        </div>
      </footer>
    </div>
  );
}

export function StudentLayout() {
  const { currentUser } = useAuth();
  return <StudentLayoutInner key={currentUser?.rollNumber || 'guest'} currentUser={currentUser} />;
}

export default StudentLayout;
