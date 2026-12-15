import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Play,
  RotateCcw,
  Save,
  Flame,
  Trophy,
  BookOpen,
  CheckSquare,
  ArrowRight,
  CheckCircle2,
  Maximize2,
  X,
  Sparkles,
  Plus
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useSubjects } from '../../hooks/useSubjects';
import { selectAllTasks } from '../../redux/revisionSlice';
import { formatTime } from '../../utils/timeGreeting';
import { getStreakData, recordStudySession, getStudyLogs } from '../../utils/streakTracker';
import { getQuizData } from '../../utils/quizTracker';
import StreakInfoModal from '../../components/common/StreakInfoModal';

export function StudentDashboard() {
  const { currentUser } = useAuth();
  const rollNumber = currentUser?.rollNumber;
  const { subjects } = useSubjects();
  const revisionTasks = useSelector(selectAllTasks);

  const timerStorageKey = rollNumber ? `acaderix_${rollNumber}_unsaved_timer` : null;

  // Timer state (restores unsaved seconds from permanent storage if page refreshed)
  const [timerSeconds, setTimerSeconds] = useState(() => {
    if (!timerStorageKey) return 0;
    const saved = parseInt(localStorage.getItem(timerStorageKey) || '0', 10);
    return Number.isNaN(saved) ? 0 : saved;
  });
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isFocusFullscreen, setIsFocusFullscreen] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [sessionSavedMsg, setSessionSavedMsg] = useState('');

  // Refs for wall-clock accurate timing, timeout cleanup, and modal focus
  const timerRef = useRef(null);
  const startTimestampRef = useRef(null);
  const baseSecondsRef = useRef(timerSeconds);
  const isExitingCleanlyRef = useRef(false);
  const toastTimeoutRef = useRef(null);
  const cancelExitBtnRef = useRef(null);

  // Streak & Study/Quiz data (StudentLayout remounts on rollNumber change)
  const [streakData, setStreakData] = useState(() => getStreakData(rollNumber));
  const [studyLogs, setStudyLogs] = useState(() => getStudyLogs(rollNumber));
  const [quizData] = useState(() => getQuizData(rollNumber));

  // Modal state ('study' | 'quiz' | null)
  const [streakModalMode, setStreakModalMode] = useState(null);

  // Clean up any pending status banner timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  // Persist paused timer seconds so nothing vanishes on refresh
  useEffect(() => {
    if (!timerStorageKey) return;
    if (timerSeconds > 0) {
      localStorage.setItem(timerStorageKey, String(timerSeconds));
    } else {
      localStorage.removeItem(timerStorageKey);
    }
  }, [timerSeconds, timerStorageKey]);

  // Wall-clock accurate timer interval so background tab throttling does not cause drift
  useEffect(() => {
    if (!isTimerRunning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return undefined;
    }

    startTimestampRef.current = Date.now();
    timerRef.current = setInterval(() => {
      const elapsedSinceStart = Math.floor((Date.now() - startTimestampRef.current) / 1000);
      setTimerSeconds(baseSecondsRef.current + elapsedSinceStart);
    }, 500);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isTimerRunning]);

  // Move focus to modal safe action when exit confirmation opens
  useEffect(() => {
    if (showExitConfirm && cancelExitBtnRef.current) {
      cancelExitBtnRef.current.focus();
    }
  }, [showExitConfirm]);

  // Detect Escape key or browser fullscreen exit while in Focus Mode
  useEffect(() => {
    if (!isFocusFullscreen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowExitConfirm(true);
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && !isExitingCleanlyRef.current) {
        setShowExitConfirm(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isFocusFullscreen]);

  const showTemporaryStatus = useCallback((msg, durationMs) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setSessionSavedMsg(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setSessionSavedMsg('');
      toastTimeoutRef.current = null;
    }, durationMs);
  }, []);

  // Start timer and enter full-screen black mode
  const handleStartTimer = useCallback(() => {
    isExitingCleanlyRef.current = false;
    baseSecondsRef.current = timerSeconds;
    setShowExitConfirm(false);
    setIsTimerRunning(true);
    setIsFocusFullscreen(true);

    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        // Fallback black overlay still fills 100% of the screen
      });
    }
  }, [timerSeconds]);

  // User tries to exit the black screen -> show confirmation popup
  const handleAttemptExit = useCallback(() => {
    setShowExitConfirm(true);
  }, []);

  // User cancels exit -> stay in black screen and keep studying
  const handleCancelExit = useCallback(() => {
    setShowExitConfirm(false);
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, []);

  // User confirms exit -> exit black screen AND stop the timer
  const handleConfirmExit = useCallback(() => {
    isExitingCleanlyRef.current = true;
    const finalSeconds =
      isTimerRunning && startTimestampRef.current
        ? baseSecondsRef.current + Math.floor((Date.now() - startTimestampRef.current) / 1000)
        : timerSeconds;
    baseSecondsRef.current = finalSeconds;
    setTimerSeconds(finalSeconds);
    setIsTimerRunning(false);
    setShowExitConfirm(false);
    setIsFocusFullscreen(false);

    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, [isTimerRunning, timerSeconds]);

  const handleResetTimer = useCallback(() => {
    setIsTimerRunning(false);
    baseSecondsRef.current = 0;
    startTimestampRef.current = null;
    setTimerSeconds(0);
    if (timerStorageKey) localStorage.removeItem(timerStorageKey);
  }, [timerStorageKey]);

  const handleRecordSession = useCallback(() => {
    if (timerSeconds < 5) {
      showTemporaryStatus('Please study for at least 5 seconds before saving.', 3000);
      return;
    }

    setIsTimerRunning(false);
    const updated = recordStudySession(rollNumber, timerSeconds);
    setStreakData(updated);
    setStudyLogs(getStudyLogs(rollNumber));
    window.dispatchEvent(new Event('acaderix-stats-updated'));

    const formatted = formatTime(timerSeconds);
    baseSecondsRef.current = 0;
    startTimestampRef.current = null;
    setTimerSeconds(0);
    if (timerStorageKey) localStorage.removeItem(timerStorageKey);

    showTemporaryStatus(`Saved ${formatted} focus session! Study streak updated.`, 4000);
  }, [rollNumber, timerSeconds, timerStorageKey, showTemporaryStatus]);

  const pendingTasks = useMemo(
    () => revisionTasks.filter((t) => !t.completed),
    [revisionTasks]
  );

  const previewSubjects = useMemo(() => subjects.slice(0, 3), [subjects]);
  const recentStudyLogs = useMemo(() => studyLogs.slice(0, 4), [studyLogs]);

  return (
    <div className="dashboard-page-container">
      {/* Full-Screen Black Focus Timer Overlay */}
      {isFocusFullscreen && (
        <div className="focus-black-overlay" role="dialog" aria-modal="true" aria-label="Focus Timer Fullscreen">
          <button
            type="button"
            className="focus-exit-btn"
            onClick={handleAttemptExit}
          >
            <X size={16} aria-hidden="true" />
            <span>Exit Focus</span>
          </button>

          <div className="focus-center-box">
            <span className="focus-mode-badge">FOCUS MODE ACTIVE</span>
            <div className="focus-timer-digits" aria-live="off">{formatTime(timerSeconds)}</div>
            <p className="focus-hint-text">Stay focused. Only the timer is visible until you exit.</p>
          </div>

          {/* Confirmation Popup when user tries exiting black screen */}
          {showExitConfirm && (
            <div className="focus-confirm-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="exit-confirm-title">
              <div className="focus-confirm-modal">
                <h3 id="exit-confirm-title">Are you sure you want to exit?</h3>
                <p>Exiting the black screen will stop your study timer.</p>
                <div className="focus-confirm-actions">
                  <button
                    ref={cancelExitBtnRef}
                    type="button"
                    className="btn btn-outline"
                    onClick={handleCancelExit}
                  >
                    No, Keep Studying
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleConfirmExit}
                  >
                    Yes, Exit &amp; Stop Timer
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Clickable Stats Cards */}
      <section className="metrics-simple-grid" aria-label="Student progress overview">
        <button
          type="button"
          className="metric-box clickable"
          onClick={() => setStreakModalMode('study')}
        >
          <div className="metric-box-top">
            <span className="metric-label">Study Streak</span>
            <span className="metric-icon-pill flame"><Flame size={17} aria-hidden="true" /></span>
          </div>
          <div className="metric-box-val">
            <span className="metric-num">{streakData.streakCount}</span>
            <span className="metric-unit">Days</span>
          </div>
          <span className="metric-hint">{Math.round(streakData.totalSeconds / 60)} mins total studied</span>
        </button>

        <button
          type="button"
          className="metric-box clickable"
          onClick={() => setStreakModalMode('quiz')}
        >
          <div className="metric-box-top">
            <span className="metric-label">Quiz Streak</span>
            <span className="metric-icon-pill purple"><Trophy size={17} aria-hidden="true" /></span>
          </div>
          <div className="metric-box-val">
            <span className="metric-num">{quizData.streakCount}</span>
            <span className="metric-unit">Days</span>
          </div>
          <span className="metric-hint">{quizData.totalQuizzes} quizzes completed</span>
        </button>

        <Link to="/student/subjects" className="metric-box clickable link-card">
          <div className="metric-box-top">
            <span className="metric-label">My Subjects</span>
            <span className="metric-icon-pill primary"><BookOpen size={17} aria-hidden="true" /></span>
          </div>
          <div className="metric-box-val">
            <span className="metric-num">{subjects.length}</span>
            <span className="metric-unit">Courses</span>
          </div>
          <span className="metric-hint">Click to manage subjects</span>
        </Link>

        <Link to="/student/revision" className="metric-box clickable link-card">
          <div className="metric-box-top">
            <span className="metric-label">Pending Revision</span>
            <span className="metric-icon-pill warning"><CheckSquare size={17} aria-hidden="true" /></span>
          </div>
          <div className="metric-box-val">
            <span className="metric-num">{pendingTasks.length}</span>
            <span className="metric-unit">Tasks</span>
          </div>
          <span className="metric-hint">Click to open planner</span>
        </Link>
      </section>

      {/* Main Grid: Focus Timer & Subjects */}
      <div className="dashboard-content-grid">
        {/* Study Focus Timer Card */}
        <section className="card-simple" aria-label="Study focus timer">
          <div className="card-simple-header">
            <h2>Study Focus Timer</h2>
            <p>Starting the timer opens a full-screen black focus screen. Exiting stops the timer.</p>
          </div>

          <div className="timer-box-simple">
            <div className={`timer-digits-simple ${isTimerRunning ? 'running' : ''}`}>
              {formatTime(timerSeconds)}
            </div>
            <div className="timer-status-text">
              {timerSeconds > 0
                ? 'Timer stopped — save your session or resume in full screen'
                : 'Ready to launch full-screen focus mode'}
            </div>
          </div>

          {/* Controls */}
          <div className="timer-btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartTimer}
            >
              <Maximize2 size={15} aria-hidden="true" />
              <span>{timerSeconds > 0 ? 'Resume Full Screen' : 'Start Focus Timer'}</span>
            </button>

            <button
              type="button"
              className="btn btn-success"
              onClick={handleRecordSession}
              disabled={timerSeconds === 0}
            >
              <Save size={15} aria-hidden="true" />
              <span>Save Session</span>
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetTimer}
              disabled={timerSeconds === 0}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {sessionSavedMsg && (
            <div className="simple-alert-success" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{sessionSavedMsg}</span>
            </div>
          )}

          {/* Recent Study Logs */}
          <div className="recent-logs-block">
            <h3>Saved Study Logs</h3>
            {recentStudyLogs.length === 0 ? (
              <p className="empty-subtext">No study sessions saved yet. Start your timer to log your first session.</p>
            ) : (
              <ul className="logs-list-simple">
                {recentStudyLogs.map((log) => (
                  <li key={log.id}>
                    <strong>{formatTime(log.durationSeconds)}</strong> — {log.date} at {log.timestamp}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Dynamic Subjects & Quick Quiz Card */}
        <div className="dashboard-right-stack">
          <section className="card-simple" aria-label="Subjects summary">
            <div className="card-simple-header-row">
              <div>
                <h2>My Subjects</h2>
                <p>Only the subjects you add appear here.</p>
              </div>
              <Link to="/student/subjects" className="btn-link-simple">
                {subjects.length > 0 ? 'Manage All →' : 'Add Subject →'}
              </Link>
            </div>

            {subjects.length === 0 ? (
              <div className="empty-box-compact">
                <BookOpen size={28} className="text-muted" aria-hidden="true" />
                <p>No subjects added yet. Add your own semester subjects to track progress.</p>
                <Link to="/student/subjects" className="btn btn-primary btn-sm">
                  <Plus size={15} aria-hidden="true" />
                  <span>Add Your First Subject</span>
                </Link>
              </div>
            ) : (
              <div className="subjects-simple-list">
                {previewSubjects.map((subject) => (
                  <div key={subject.id} className="subject-item-box">
                    <div className="subject-item-header">
                      <span className="code-badge">{subject.code}</span>
                      {subject.instructor && (
                        <span className="instructor-name">{subject.instructor}</span>
                      )}
                    </div>
                    <h3>{subject.name}</h3>

                    <div className="progress-wrap">
                      <div className="progress-text-row">
                        <span>Progress</span>
                        <strong>{subject.progress}%</strong>
                      </div>
                      <div className="progress-bar-simple">
                        <div
                          className="progress-bar-inner"
                          style={{ width: `${subject.progress}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="subject-box-bottom">
                      <span className="topic-sub">
                        {subject.topics.filter((t) => t.completed).length} of {subject.topics.length} units done
                      </span>
                      <Link to={`/student/subjects/${subject.id}`} className="link-btn">
                        <span>Open Subject</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick AI Quiz Promo Card */}
          <section className="card-simple quiz-promo-card" aria-label="AI Quiz Generator">
            <div className="quiz-promo-content">
              <div className="quiz-promo-icon">
                <Sparkles size={20} aria-hidden="true" />
              </div>
              <div>
                <h2>Gemini AI Quiz Generator</h2>
                <p>Generate custom practice quizzes for any subject and keep your {quizData.streakCount}-day quiz streak going.</p>
              </div>
            </div>
            <Link to="/student/quiz" className="btn btn-secondary btn-sm">
              <Play size={14} aria-hidden="true" />
              <span>Open Quiz Generator</span>
            </Link>
          </section>
        </div>
      </div>

      {/* Streak Info Modal */}
      <StreakInfoModal
        isOpen={Boolean(streakModalMode)}
        onClose={() => setStreakModalMode(null)}
        rollNumber={rollNumber}
        mode={streakModalMode || 'study'}
      />
    </div>
  );
}

export default StudentDashboard;
