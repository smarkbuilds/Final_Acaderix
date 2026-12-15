import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Trophy,
  Key,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  History,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useSubjects } from '../../hooks/useSubjects';
import {
  generateQuizWithGemini,
  getSavedGeminiKey,
  saveGeminiKey,
  clearSavedGeminiKey
} from '../../utils/geminiQuiz';
import {
  getQuizData,
  recordQuizCompletion,
  saveActiveQuiz,
  getActiveQuiz
} from '../../utils/quizTracker';
import StreakInfoModal from '../../components/common/StreakInfoModal';

export function StudentQuiz() {
  const { currentUser } = useAuth();
  const rollNumber = currentUser?.rollNumber;
  const { subjects } = useSubjects();
  const [searchParams] = useSearchParams();
  const proxyConfigured = Boolean((import.meta.env.VITE_GEMINI_PROXY_URL || '').trim());

  // Gemini API Key state (stored in localStorage for local/prototype usage)
  const [apiKey, setApiKey] = useState(() => getSavedGeminiKey());
  const [keyInput, setKeyInput] = useState(() => getSavedGeminiKey());
  const [isEditingKey, setIsEditingKey] = useState(() => !proxyConfigured && !getSavedGeminiKey());
  const [showKeyText, setShowKeyText] = useState(false);

  // Quiz Setup form state
  const urlSubject = searchParams.get('subject') || '';
  const [selectedSubject, setSelectedSubject] = useState(urlSubject);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [numQuestions, setNumQuestions] = useState(5);

  // Loading & Error state
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [canRetry, setCanRetry] = useState(false);

  const isGeneratingRef = useRef(false);
  const abortControllerRef = useRef(null);

  // Quiz Streak & History state (StudentLayout remounts cleanly on rollNumber change)
  const [quizData, setQuizData] = useState(() => getQuizData(rollNumber));
  const [activeQuiz, setActiveQuiz] = useState(() => getActiveQuiz(rollNumber));
  const [reviewRecord, setReviewRecord] = useState(null);
  const [isStreakModalOpen, setIsStreakModalOpen] = useState(false);

  // Abort any in-flight Gemini request if the user leaves the page
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      setErrorMsg('Please paste a valid Gemini API key.');
      return;
    }
    saveGeminiKey(keyInput);
    setApiKey(keyInput.trim());
    setIsEditingKey(false);
    setErrorMsg('');
    setCanRetry(false);
  };

  const handleClearApiKey = () => {
    clearSavedGeminiKey();
    setApiKey('');
    setKeyInput('');
    setIsEditingKey(true);
    setErrorMsg('');
    setCanRetry(false);
  };

  const runQuizGeneration = useCallback(async () => {
    if (isGeneratingRef.current) return;
    setErrorMsg('');
    setCanRetry(false);

    const subjectName = selectedSubject.trim() || 'General Studies';
    const topicName = topic.trim();

    if (!selectedSubject.trim() && !topicName) {
      setErrorMsg('Please select a subject or enter a topic for your quiz.');
      return;
    }

    if (!proxyConfigured && !apiKey.trim()) {
      setIsEditingKey(true);
      setErrorMsg('Please enter and save your Gemini API key first.');
      return;
    }

    isGeneratingRef.current = true;
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const questions = await generateQuizWithGemini({
        apiKey,
        subject: subjectName,
        topic: topicName || subjectName,
        difficulty,
        numQuestions,
        signal: controller.signal
      });

      const newActiveQuiz = {
        subject: subjectName,
        topic: topicName || subjectName,
        difficulty,
        questions,
        answers: {},
        currentIndex: 0
      };

      setActiveQuiz(newActiveQuiz);
      saveActiveQuiz(rollNumber, newActiveQuiz);
      setReviewRecord(null);
    } catch (err) {
      setErrorMsg(
        err.message || 'Could not generate quiz. Please check your Gemini API key and try again.'
      );
      setCanRetry(true);
    } finally {
      isGeneratingRef.current = false;
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  }, [apiKey, difficulty, numQuestions, proxyConfigured, rollNumber, selectedSubject, topic]);

  const handleGenerateQuiz = (e) => {
    e.preventDefault();
    runQuizGeneration();
  };

  // Select an option in the active quiz and persist progress
  const handleSelectOption = useCallback(
    (questionIndex, optionIndex) => {
      setActiveQuiz((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          answers: {
            ...prev.answers,
            [questionIndex]: optionIndex
          }
        };
        saveActiveQuiz(rollNumber, updated);
        return updated;
      });
    },
    [rollNumber]
  );

  // Navigate to a specific question index
  const handleGoToQuestion = useCallback(
    (index) => {
      setActiveQuiz((prev) => {
        if (!prev) return prev;
        const boundedIndex = Math.max(0, Math.min(index, prev.questions.length - 1));
        const updated = { ...prev, currentIndex: boundedIndex };
        saveActiveQuiz(rollNumber, updated);
        return updated;
      });
    },
    [rollNumber]
  );

  // Submit quiz, grade answers, update quiz streak & permanent history
  const handleSubmitQuiz = () => {
    if (!activeQuiz) return;
    const total = activeQuiz.questions.length;
    let score = 0;

    activeQuiz.questions.forEach((q, idx) => {
      if (activeQuiz.answers[idx] === q.correctIndex) {
        score += 1;
      }
    });

    const percentage = Math.round((score / total) * 100);

    const { savedRecord, quizData: updatedQuizData } = recordQuizCompletion(rollNumber, {
      subject: activeQuiz.subject,
      topic: activeQuiz.topic,
      difficulty: activeQuiz.difficulty,
      score,
      totalQuestions: total,
      percentage,
      questions: activeQuiz.questions,
      userAnswers: activeQuiz.answers
    });

    setQuizData(updatedQuizData);
    setActiveQuiz(null);
    setReviewRecord(savedRecord);
    window.dispatchEvent(new Event('acaderix-stats-updated'));
  };

  // Discard current active quiz
  const handleDiscardQuiz = () => {
    setActiveQuiz(null);
    saveActiveQuiz(rollNumber, null);
  };

  // Retake any quiz from review mode
  const handleRetakeQuiz = (record) => {
    const retakeState = {
      subject: record.subject,
      topic: record.topic,
      difficulty: record.difficulty,
      questions: record.questions,
      answers: {},
      currentIndex: 0
    };
    setReviewRecord(null);
    setActiveQuiz(retakeState);
    saveActiveQuiz(rollNumber, retakeState);
  };

  // Compute average score cleanly
  const averageScore = useMemo(() => {
    if (quizData.history.length === 0) return 0;
    return Math.round(
      quizData.history.reduce((sum, item) => sum + item.percentage, 0) / quizData.history.length
    );
  }, [quizData.history]);

  const activeQuizStats = useMemo(() => {
    if (!activeQuiz || !Array.isArray(activeQuiz.questions) || activeQuiz.questions.length === 0) {
      return null;
    }
    const safeIndex = Math.max(0, Math.min(activeQuiz.currentIndex || 0, activeQuiz.questions.length - 1));
    return {
      currentQ: activeQuiz.questions[safeIndex],
      safeIndex,
      answeredCount: Object.keys(activeQuiz.answers || {}).length,
      total: activeQuiz.questions.length,
      selectedOption: activeQuiz.answers?.[safeIndex]
    };
  }, [activeQuiz]);

  const displayTopicLabel = topic.trim() || selectedSubject.trim() || 'your topic';

  return (
    <div className="page-simple-container">
      {/* Slightly Dull Light Loading Screen with Roundabout Spinner */}
      {isGenerating && (
        <div className="quiz-loading-overlay" role="status" aria-live="polite">
          <div className="quiz-loading-card">
            <div className="quiz-roundabout-spinner" aria-hidden="true"></div>
            <h3>Generating Quiz with Gemini AI...</h3>
            <p>
              Creating {numQuestions} {difficulty.toLowerCase()} questions on &quot;{displayTopicLabel}&quot;
            </p>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="page-simple-header">
        <div>
          <h2>AI Quiz Generator</h2>
          <p>Powered by Google Gemini. Complete daily quizzes to grow your quiz streak.</p>
        </div>

        <button
          type="button"
          className="quiz-streak-pill-btn"
          onClick={() => setIsStreakModalOpen(true)}
          title="Click to see quiz streak details"
        >
          <Trophy size={16} aria-hidden="true" />
          <span>{quizData.streakCount} Day Quiz Streak</span>
        </button>
      </div>

      {/* Gemini API Key Configuration Bar */}
      <section className="card-simple api-key-card" aria-label="Gemini API configuration">
        <div className="api-key-header">
          <div className="api-key-title">
            <Key size={16} className="text-primary" aria-hidden="true" />
            <span>Gemini API Connection</span>
            {proxyConfigured ? (
              <span className="chip-active">Backend Proxy Configured</span>
            ) : (
              apiKey && !isEditingKey && <span className="chip-active">Connected</span>
            )}
          </div>
          {!proxyConfigured && apiKey && !isEditingKey && (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => setIsEditingKey(true)}
            >
              Change API Key
            </button>
          )}
        </div>

        {!proxyConfigured && isEditingKey && (
          <>
            <form onSubmit={handleSaveApiKey} className="api-key-form">
              <div className="api-key-input-wrap">
                <input
                  type={showKeyText ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Paste your Gemini API Key (from Google AI Studio)..."
                  aria-label="Gemini API key"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-toggle-eye"
                  onClick={() => setShowKeyText((prev) => !prev)}
                  aria-label={showKeyText ? 'Hide API key' : 'Show API key'}
                >
                  {showKeyText ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                Save Key
              </button>
              {apiKey && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleClearApiKey}
                    title="Remove saved API key from browser storage"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setKeyInput(apiKey);
                      setIsEditingKey(false);
                    }}
                  >
                    Cancel
                  </button>
                </>
              )}
            </form>
            <p className="field-help-text api-security-note">
              Prototype note: Client-stored keys in browser storage are for local demos only. For public production deployment, configure <code>VITE_GEMINI_PROXY_URL</code> to route requests through a backend proxy.
            </p>
          </>
        )}
      </section>

      {errorMsg && (
        <div className="simple-alert-error quiz-error-banner" role="alert">
          <div className="quiz-error-content">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          {canRetry && (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={runQuizGeneration}
              disabled={isGenerating}
            >
              <RefreshCw size={13} aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* VIEW 1: ACTIVE QUIZ TAKING MODE */}
      {activeQuiz && !reviewRecord && activeQuizStats && (
        <section className="card-simple quiz-active-card" aria-label="Active quiz">
          {urlSubject && urlSubject !== activeQuiz.subject && (
            <div className="active-quiz-subject-notice" role="status">
              <span>
                You have an in-progress quiz for <strong>{activeQuiz.subject}</strong>. Cancel it to start a new quiz for <strong>{urlSubject}</strong>.
              </span>
            </div>
          )}

          <div className="quiz-active-top">
            <div>
              <span className="code-badge">{activeQuiz.difficulty}</span>
              <h3 className="quiz-active-title">
                {activeQuiz.subject} — {activeQuiz.topic}
              </h3>
            </div>
            <div className="quiz-active-meta">
              <span>
                Answered <strong>{activeQuizStats.answeredCount}</strong> of <strong>{activeQuizStats.total}</strong>
              </span>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={handleDiscardQuiz}
              >
                Cancel Quiz
              </button>
            </div>
          </div>

          {/* Clickable Question Navigator */}
          <div className="quiz-nav-pills" role="navigation" aria-label="Question navigator">
            {activeQuiz.questions.map((q, idx) => {
              const isAnswered = activeQuiz.answers[idx] !== undefined;
              const isCurrent = idx === activeQuizStats.safeIndex;
              return (
                <button
                  key={q.id || idx}
                  type="button"
                  className={`quiz-num-pill ${isCurrent ? 'current' : ''} ${isAnswered ? 'answered' : ''}`}
                  onClick={() => handleGoToQuestion(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Question & Options */}
          <div className="quiz-question-box">
            <span className="quiz-q-label">
              Question {activeQuizStats.safeIndex + 1} of {activeQuizStats.total}
            </span>
            <h4 className="quiz-q-text">{activeQuizStats.currentQ.question}</h4>

            <div className="quiz-options-list">
              {activeQuizStats.currentQ.options.map((optText, optIdx) => {
                const letter = ['A', 'B', 'C', 'D'][optIdx];
                const isSelected = activeQuizStats.selectedOption === optIdx;
                return (
                  <button
                    key={letter}
                    type="button"
                    className={`quiz-option-btn ${isSelected ? 'selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectOption(activeQuizStats.safeIndex, optIdx)}
                  >
                    <span className="option-letter">{letter}</span>
                    <span className="option-text">{optText}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prev / Next / Submit Controls */}
          <div className="quiz-bottom-controls">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={activeQuizStats.safeIndex === 0}
              onClick={() => handleGoToQuestion(activeQuizStats.safeIndex - 1)}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Previous</span>
            </button>

            <div className="quiz-right-controls">
              {activeQuizStats.safeIndex < activeQuizStats.total - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleGoToQuestion(activeQuizStats.safeIndex + 1)}
                >
                  <span>Next Question</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : null}

              <button
                type="button"
                className="btn btn-success btn-sm"
                onClick={handleSubmitQuiz}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>Submit Quiz</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* VIEW 2: QUIZ RESULT & FULL REVIEW MODE */}
      {reviewRecord && (
        <div className="page-simple-container">
          <div className="card-simple quiz-result-banner">
            <div className="result-score-circle">
              <span className="result-pct">{reviewRecord.percentage}%</span>
              <span className="result-frac">
                {reviewRecord.score} / {reviewRecord.totalQuestions}
              </span>
            </div>

            <div className="result-summary-text">
              <span className="code-badge">{reviewRecord.difficulty}</span>
              <h3>
                {reviewRecord.subject} — {reviewRecord.topic}
              </h3>
              <p>
                Completed on {reviewRecord.date} at {reviewRecord.timestamp}. Your quiz streak is now{' '}
                <strong>{quizData.streakCount} day{quizData.streakCount === 1 ? '' : 's'}</strong>!
              </p>
              <div className="result-actions-row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleRetakeQuiz(reviewRecord)}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Retake Quiz</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setReviewRecord(null)}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>Back to Quiz Generator</span>
                </button>
              </div>
            </div>
          </div>

          {/* Question-by-question answer review */}
          <div className="card-simple">
            <h3>Answer Review &amp; Explanations</h3>
            <div className="review-questions-list">
              {reviewRecord.questions.map((q, idx) => {
                const chosen = reviewRecord.userAnswers?.[idx];
                const isCorrect = chosen === q.correctIndex;

                return (
                  <div
                    key={q.id || idx}
                    className={`review-q-item ${isCorrect ? 'correct' : 'wrong'}`}
                  >
                    <div className="review-q-head">
                      <span className="unit-tag">Q{idx + 1}</span>
                      <span className={`review-status ${isCorrect ? 'ok' : 'bad'}`}>
                        {isCorrect ? (
                          <>
                            <CheckCircle2 size={14} aria-hidden="true" /> Correct
                          </>
                        ) : (
                          <>
                            <XCircle size={14} aria-hidden="true" /> {chosen === undefined ? 'Not Answered' : 'Incorrect'}
                          </>
                        )}
                      </span>
                    </div>

                    <p className="review-q-title">{q.question}</p>

                    <div className="review-options-grid">
                      {q.options.map((opt, oIdx) => {
                        const isRightOpt = oIdx === q.correctIndex;
                        const isUserOpt = oIdx === chosen;
                        let optClass = 'review-opt';
                        if (isRightOpt) optClass += ' right-answer';
                        else if (isUserOpt && !isRightOpt) optClass += ' wrong-answer';

                        return (
                          <div key={oIdx} className={optClass}>
                            <strong>{['A', 'B', 'C', 'D'][oIdx]}.</strong> {opt}
                            {isRightOpt && <span className="opt-tag right">Correct</span>}
                            {isUserOpt && !isRightOpt && <span className="opt-tag wrong">Your Pick</span>}
                          </div>
                        );
                      })}
                    </div>

                    <p className="review-explanation">
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: QUIZ GENERATOR FORM & STREAK HISTORY */}
      {!activeQuiz && !reviewRecord && (
        <div className="quiz-main-grid">
          {/* Left: Generator Form */}
          <section className="card-simple" aria-label="Quiz setup">
            <h3>Create a New Quiz</h3>
            <p className="card-subtext">
              Pick one of your added subjects or type any topic, and Gemini will generate a custom quiz.
            </p>

            <form onSubmit={handleGenerateQuiz} noValidate className="quiz-setup-form">
              <div className="form-field-group">
                <label htmlFor="quiz-subject" className="form-label">
                  Subject
                </label>
                <select
                  id="quiz-subject"
                  className="form-control"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                >
                  <option value="">-- Custom Topic / Any Subject --</option>
                  {subjects.map((subj) => (
                    <option key={subj.id} value={subj.name}>
                      {subj.code} - {subj.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label htmlFor="quiz-topic" className="form-label">
                  Topic / Chapter
                </label>
                <input
                  id="quiz-topic"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Binary Trees, SQL Joins, CPU Scheduling"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>

              <div className="form-field-group">
                <span className="form-label">Difficulty Level</span>
                <div className="pill-selector-row">
                  {['Easy', 'Medium', 'Hard'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`pill-choice-btn ${difficulty === level ? 'active' : ''}`}
                      aria-pressed={difficulty === level}
                      onClick={() => setDifficulty(level)}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field-group">
                <span className="form-label">Number of Questions</span>
                <div className="pill-selector-row">
                  {[3, 5, 10].map((count) => (
                    <button
                      key={count}
                      type="button"
                      className={`pill-choice-btn ${numQuestions === count ? 'active' : ''}`}
                      aria-pressed={numQuestions === count}
                      onClick={() => setNumQuestions(count)}
                    >
                      {count} Questions
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary full-width"
                disabled={isGenerating}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>{isGenerating ? 'Generating Quiz...' : 'Generate Quiz with Gemini'}</span>
              </button>
            </form>
          </section>

          {/* Right: Quiz Streak Stats & Clickable Track History */}
          <section className="card-simple" aria-label="Quiz streak and history">
            <div className="card-simple-header-row">
              <div>
                <h3>Quiz Streak &amp; Track</h3>
                <p>Click any past quiz to review questions and answers.</p>
              </div>
              <History size={18} className="text-muted" aria-hidden="true" />
            </div>

            <div className="quiz-mini-stats">
              <button
                type="button"
                className="quiz-mini-stat-box clickable"
                onClick={() => setIsStreakModalOpen(true)}
              >
                <span className="mini-stat-val">{quizData.streakCount}</span>
                <span className="mini-stat-lbl">Day Streak</span>
              </button>
              <div className="quiz-mini-stat-box">
                <span className="mini-stat-val">{quizData.totalQuizzes}</span>
                <span className="mini-stat-lbl">Quizzes Done</span>
              </div>
              <div className="quiz-mini-stat-box">
                <span className="mini-stat-val">{averageScore}%</span>
                <span className="mini-stat-lbl">Avg Score</span>
              </div>
            </div>

            <div className="quiz-history-list">
              {quizData.history.length === 0 ? (
                <div className="empty-box-compact">
                  <p>No quizzes completed yet. Generate your first quiz to start tracking!</p>
                </div>
              ) : (
                quizData.history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="quiz-history-row"
                    onClick={() => setReviewRecord(item)}
                  >
                    <div className="quiz-history-info">
                      <strong>{item.topic}</strong>
                      <span>
                        {item.subject} • {item.difficulty} • {item.date} ({item.timestamp})
                      </span>
                    </div>
                    <div className="quiz-history-score">
                      <span className="score-pill">
                        {item.score}/{item.totalQuestions} ({item.percentage}%)
                      </span>
                      <span className="review-link-text">Review →</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* Quiz Streak Info Modal */}
      <StreakInfoModal
        isOpen={isStreakModalOpen}
        onClose={() => setIsStreakModalOpen(false)}
        rollNumber={rollNumber}
        mode="quiz"
      />
    </div>
  );
}

export default StudentQuiz;
