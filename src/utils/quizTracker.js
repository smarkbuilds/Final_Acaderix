import { getTodayDateString, getYesterdayDateString } from './streakTracker';

/**
 * Quiz Streak & History Tracker using permanent localStorage per student.
 * Tracks consecutive days of completing quizzes and saves every quiz attempt.
 */

function getQuizKeys(rollNumber) {
  const prefix = rollNumber ? `acaderix_${rollNumber}` : 'acaderix_guest';
  return {
    STREAK_COUNT: `${prefix}_quiz_streak_count`,
    LAST_QUIZ_DATE: `${prefix}_last_quiz_date`,
    HISTORY: `${prefix}_quiz_history`,
    ACTIVE_QUIZ: `${prefix}_active_quiz`
  };
}

/**
 * Get current quiz streak, stats, and full quiz history
 */
export function getQuizData(rollNumber) {
  const keys = getQuizKeys(rollNumber);
  const streakCount = parseInt(localStorage.getItem(keys.STREAK_COUNT) || '0', 10);
  const lastQuizDate = localStorage.getItem(keys.LAST_QUIZ_DATE) || null;
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  let history = [];
  try {
    history = JSON.parse(localStorage.getItem(keys.HISTORY) || '[]');
  } catch {
    history = [];
  }

  let isStreakActive = false;
  let statusMessage = '';

  if (!lastQuizDate) {
    statusMessage = 'No quiz completed yet. Generate and complete a quiz today to start Day 1!';
    isStreakActive = false;
  } else if (lastQuizDate === today) {
    statusMessage = `Awesome! You completed a quiz today (${today}). Your ${streakCount}-day quiz streak is active.`;
    isStreakActive = true;
  } else if (lastQuizDate === yesterday) {
    statusMessage = `You took a quiz yesterday (${yesterday}). Complete one today to hit a ${streakCount + 1}-day streak!`;
    isStreakActive = true;
  } else {
    statusMessage = `Last quiz was on ${lastQuizDate}. Complete a quiz today to start a new 1-day streak.`;
    isStreakActive = false;
  }

  return {
    streakCount,
    lastQuizDate,
    today,
    isStreakActive,
    statusMessage,
    history,
    totalQuizzes: history.length
  };
}

/**
 * Save completed quiz result and update consecutive-day quiz streak
 */
export function recordQuizCompletion(rollNumber, quizAttempt) {
  const keys = getQuizKeys(rollNumber);
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  const lastDate = localStorage.getItem(keys.LAST_QUIZ_DATE);
  let currentStreak = parseInt(localStorage.getItem(keys.STREAK_COUNT) || '0', 10);

  if (lastDate === today) {
    if (currentStreak === 0) currentStreak = 1;
  } else if (lastDate === yesterday) {
    currentStreak += 1;
  } else {
    currentStreak = 1;
  }

  let history = [];
  try {
    history = JSON.parse(localStorage.getItem(keys.HISTORY) || '[]');
  } catch {
    history = [];
  }

  const savedRecord = {
    id: `quiz-${Date.now()}`,
    date: today,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...quizAttempt
  };

  history.unshift(savedRecord);

  localStorage.setItem(keys.STREAK_COUNT, currentStreak.toString());
  localStorage.setItem(keys.LAST_QUIZ_DATE, today);
  localStorage.setItem(keys.HISTORY, JSON.stringify(history));
  localStorage.removeItem(keys.ACTIVE_QUIZ);

  return {
    savedRecord,
    quizData: getQuizData(rollNumber)
  };
}

/**
 * Save in-progress quiz so refreshing the browser never loses progress
 */
export function saveActiveQuiz(rollNumber, activeQuizState) {
  const keys = getQuizKeys(rollNumber);
  try {
    if (!activeQuizState) {
      localStorage.removeItem(keys.ACTIVE_QUIZ);
    } else {
      localStorage.setItem(keys.ACTIVE_QUIZ, JSON.stringify(activeQuizState));
    }
  } catch (err) {
    console.error('Failed to save active quiz:', err);
  }
}

/**
 * Load any in-progress quiz from permanent storage
 */
export function getActiveQuiz(rollNumber) {
  const keys = getQuizKeys(rollNumber);
  try {
    const raw = localStorage.getItem(keys.ACTIVE_QUIZ);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
