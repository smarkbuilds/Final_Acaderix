/**
 * LocalStorage persistence helpers for student-scoped revision tasks.
 * Kept separate from Redux reducers so reducers remain pure.
 */

export function getRevisionTasksKey(rollNumber) {
  return rollNumber ? `acaderix_${rollNumber}_revision_tasks` : null;
}

export function getActiveStudentRoll() {
  try {
    const raw = localStorage.getItem('acaderix_active_student');
    return raw ? JSON.parse(raw)?.rollNumber || null : null;
  } catch {
    return null;
  }
}

export function loadTasksFromStorage(rollNumber) {
  const key = getRevisionTasksKey(rollNumber);
  if (!key) return [];
  try {
    const data = localStorage.getItem(key);
    const parsed = data ? JSON.parse(data) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to load revision tasks from localStorage:', err);
    return [];
  }
}

export function saveTasksToStorage(rollNumber, tasks) {
  const key = getRevisionTasksKey(rollNumber);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(tasks));
  } catch (err) {
    console.error('Failed to save revision tasks to localStorage:', err);
  }
}

export function getInitialRevisionState() {
  const activeRollNumber = getActiveStudentRoll();
  return {
    activeRollNumber,
    tasks: loadTasksFromStorage(activeRollNumber),
    filter: 'all'
  };
}
