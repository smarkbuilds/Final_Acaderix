import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  ArrowRight,
  CheckSquare,
  Clock,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function WelcomePage() {
  const navigate = useNavigate();
  const { savedStudents, loginProfile } = useAuth();

  const handleResumeStudent = (student) => {
    loginProfile(student);
    navigate('/student');
  };

  return (
    <main className="welcome-split-page">
      {/* Left Column: Student Portal Overview */}
      <section className="welcome-left-brand" aria-label="Acaderix overview">
        <div className="brand-inner-content">
          <div className="welcome-logo-row">
            <div className="welcome-icon-box">
              <GraduationCap size={32} aria-hidden="true" />
            </div>
            <div>
              <h1 className="welcome-brand-name">Acaderix</h1>
              <span className="brand-tagline-text">Personal Student Study &amp; Quiz Portal</span>
            </div>
          </div>

          <p className="welcome-tagline">
            A clean, distraction-free workspace for students to add their own subjects, study in full-screen focus mode, generate Gemini AI quizzes, and keep permanent daily streaks.
          </p>

          <div className="welcome-features-list">
            <div className="welcome-feature-item">
              <BookOpen size={18} className="feature-icon" aria-hidden="true" />
              <div>
                <strong>Dynamic Subjects:</strong> Add only the subjects and syllabus units you choose and track completion.
              </div>
            </div>

            <div className="welcome-feature-item">
              <Clock size={18} className="feature-icon" aria-hidden="true" />
              <div>
                <strong>Full-Screen Focus Timer:</strong> Study in a distraction-free black screen that tracks daily study streaks.
              </div>
            </div>

            <div className="welcome-feature-item">
              <Sparkles size={18} className="feature-icon" aria-hidden="true" />
              <div>
                <strong>Gemini AI Quiz Generator:</strong> Create instant topic quizzes, track your daily quiz streak, and review every attempt.
              </div>
            </div>

            <div className="welcome-feature-item">
              <CheckSquare size={18} className="feature-icon" aria-hidden="true" />
              <div>
                <strong>Revision Planner:</strong> Organize daily exam tasks with permanent browser storage so nothing ever vanishes.
              </div>
            </div>
          </div>

          <div className="brand-footer-note">
            <span>Acaderix Student Portal • React, Redux Toolkit &amp; Gemini AI</span>
          </div>
        </div>
      </section>

      {/* Right Column: Student Entry */}
      <section className="welcome-right-role" aria-label="Student login and registration">
        <div className="role-selection-box">
          <div className="role-select-header">
            <h2>Student Portal</h2>
            <p>Register your student details to open your personal study workspace.</p>
          </div>

          <div className="role-cards-container">
            <div className="role-choice-card student-entry-card">
              <div className="role-choice-icon-wrap student-icon">
                <BookOpen size={24} aria-hidden="true" />
              </div>
              <div className="role-choice-content">
                <div className="role-choice-title-row">
                  <h3>New Student</h3>
                  <span className="role-tag">Clean Slate</span>
                </div>
                <p>
                  Enter your name, roll number, and college details. Your dashboard starts completely blank and stores only what you add.
                </p>
                <button
                  type="button"
                  className="btn btn-primary full-width"
                  onClick={() => navigate('/register')}
                >
                  <span>Continue to Student Login</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Only shown if the user has previously saved profiles in permanent storage */}
          {savedStudents.length > 0 && (
            <div className="evaluator-quick-panel">
              <span className="evaluator-label">Saved Student Profiles (Continue):</span>
              <div className="saved-profiles-list">
                {savedStudents.map((student) => (
                  <button
                    key={student.rollNumber}
                    type="button"
                    className="btn-saved-profile"
                    onClick={() => handleResumeStudent(student)}
                  >
                    <UserCheck size={15} aria-hidden="true" />
                    <span>
                      <strong>{student.fullName}</strong> ({student.rollNumber})
                    </span>
                    <ArrowRight size={14} className="ml-auto" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default WelcomePage;
