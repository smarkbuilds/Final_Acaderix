/**
 * Generates a time-appropriate greeting based on the current local time.
 * @param {string} name - The student's name
 * @returns {{ greeting: string, message: string, timeOfDay: string }}
 */
export function getTimeGreeting(name = 'Student') {
  const hour = new Date().getHours();

  let greeting = '';
  let timeOfDay = '';

  if (hour < 12) {
    greeting = `Good morning, ${name}`;
    timeOfDay = 'morning';
  } else if (hour < 17) {
    greeting = `Good afternoon, ${name}`;
    timeOfDay = 'afternoon';
  } else {
    greeting = `Good evening, ${name}`;
    timeOfDay = 'evening';
  }

  const studentMessages = {
    morning: 'Ready to conquer your study goals and build momentum today?',
    afternoon: 'Keep up the focused revision and make steady academic progress.',
    evening: 'Wrap up your daily revision tasks and test yourself with a quick quiz.'
  };

  return {
    greeting,
    message: studentMessages[timeOfDay],
    timeOfDay
  };
}

/**
 * Format seconds into HH:MM:SS or MM:SS
 */
export function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
