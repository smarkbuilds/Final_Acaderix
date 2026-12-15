import React from 'react';
import { CheckCircle2, AlertCircle, X, Flame, Trophy } from 'lucide-react';
import { getStreakData } from '../../utils/streakTracker';
import { getQuizData } from '../../utils/quizTracker';

/**
 * Displays study streak or quiz streak details and tracking rules.
 * mode: 'study' | 'quiz'
 */
export function StreakInfoModal({ isOpen, onClose, rollNumber, mode = 'study' }) {
  if (!isOpen) return null;

  const isQuiz = mode === 'quiz';
  const data = isQuiz ? getQuizData(rollNumber) : getStreakData(rollNumber);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-simple">
            {isQuiz ? <Trophy size={18} className="text-primary" /> : <Flame size={18} className="text-flame" />}
            <h3>{isQuiz ? 'Daily Quiz Streak' : 'Daily Study Streak'}</h3>
          </div>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className={`streak-stats-highlight-simple ${isQuiz ? 'quiz-highlight' : ''}`}>
            <div className="streak-box-count">
              <span className="big-num">{data.streakCount}</span>
              <span className="streak-lbl">Day {isQuiz ? 'Quiz' : 'Study'} Streak</span>
            </div>
            <div className="streak-status-chip">
              {data.isStreakActive ? (
                <span className="chip-active"><CheckCircle2 size={13} /> Active</span>
              ) : (
                <span className="chip-warning"><AlertCircle size={13} /> {isQuiz ? 'Quiz Needed Today' : 'Study Needed Today'}</span>
              )}
            </div>
          </div>

          <p className="streak-message-simple">{data.statusMessage}</p>

          <div className="tracking-logic-simple">
            <h4>How {isQuiz ? 'quiz' : 'study'} streak tracking works:</h4>
            <ol>
              <li>
                <strong>Calendar Check:</strong> {isQuiz ? 'Submitting a completed quiz' : 'Saving a timer session'} checks today&apos;s date (<code>{data.today}</code>).
              </li>
              <li>
                <strong>Consecutive Day:</strong> If your previous activity was yesterday, your streak increases by +1 day.
              </li>
              <li>
                <strong>Same Day:</strong> Completing multiple {isQuiz ? 'quizzes' : 'sessions'} on the same day keeps your streak intact.
              </li>
              <li>
                <strong>Permanent Memory:</strong> Your streak count and full history are saved permanently in <code>localStorage</code>.
              </li>
            </ol>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default StreakInfoModal;
