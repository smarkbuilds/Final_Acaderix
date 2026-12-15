/**
 * Study Streak Tracker utility using permanent localStorage per student.
 * Starts at 0 for new students — nothing is pre-populated.
 */

function getKeys(rollNumber) {
  const prefix = rollNumber ? `acaderix_${rollNumber}` : 'acaderix_guest';
  return {
    STREAK_COUNT: `${prefix}_study_streak_count`,
    LAST_DATE: `${prefix}_last_study_date`,
    TOTAL_SECONDS: `${prefix}_total_study_seconds`,
    LOGS: `${prefix}_study_logs`
  };
}

/**
 * Returns today's date formatted as YYYY-MM-DD in local time
 */
export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns yesterday's date formatted as YYYY-MM-DD in local time
 */
export function getYesterdayDateString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Read current study streak data from localStorage
 */
export function getStreakData(rollNumber) {
  const keys = getKeys(rollNumber);
  const count = parseInt(localStorage.getItem(keys.STREAK_COUNT) || '0', 10);
  const lastDate = localStorage.getItem(keys.LAST_DATE) || null;
  const totalSeconds = parseInt(localStorage.getItem(keys.TOTAL_SECONDS) || '0', 10);
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  let isStreakActive = false;
  let statusMessage = '';

  if (!lastDate) {
    statusMessage = 'No study session saved yet. Start your focus timer to begin Day 1!';
    isStreakActive = false;
  } else if (lastDate === today) {
    statusMessage = `You studied today (${today})! Your ${count}-day streak is active.`;
    isStreakActive = true;
  } else if (lastDate === yesterday) {
    statusMessage = `You studied yesterday (${yesterday}). Study today to reach ${count + 1} days!`;
    isStreakActive = true;
  } else {
    statusMessage = `Last study session was on ${lastDate}. Study today to start a fresh 1-day streak.`;
    isStreakActive = false;
  }

  return {
    streakCount: count,
    lastStudyDate: lastDate,
    totalSeconds,
    today,
    yesterday,
    isStreakActive,
    statusMessage
  };
}

/**
 * Records a study session, updates total time, and updates daily streak
 */
export function recordStudySession(rollNumber, durationSeconds) {
  if (durationSeconds <= 0) return getStreakData(rollNumber);

  const keys = getKeys(rollNumber);
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  const currentLastDate = localStorage.getItem(keys.LAST_DATE);
  let currentCount = parseInt(localStorage.getItem(keys.STREAK_COUNT) || '0', 10);

  if (currentLastDate === today) {
    if (currentCount === 0) currentCount = 1;
  } else if (currentLastDate === yesterday) {
    currentCount += 1;
  } else {
    currentCount = 1;
  }

  const currentTotal = parseInt(localStorage.getItem(keys.TOTAL_SECONDS) || '0', 10);
  const newTotal = currentTotal + durationSeconds;

  let logs = [];
  try {
    logs = JSON.parse(localStorage.getItem(keys.LOGS) || '[]');
  } catch {
    logs = [];
  }

  logs.unshift({
    id: Date.now().toString(),
    date: today,
    durationSeconds,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });

  if (logs.length > 20) logs = logs.slice(0, 20);

  localStorage.setItem(keys.STREAK_COUNT, currentCount.toString());
  localStorage.setItem(keys.LAST_DATE, today);
  localStorage.setItem(keys.TOTAL_SECONDS, newTotal.toString());
  localStorage.setItem(keys.LOGS, JSON.stringify(logs));

  return getStreakData(rollNumber);
}

/**
 * Get recent study logs from permanent localStorage
 */
export function getStudyLogs(rollNumber) {
  const keys = getKeys(rollNumber);
  try {
    return JSON.parse(localStorage.getItem(keys.LOGS) || '[]');
  } catch {
    return [];
  }
}
