import { createContext } from 'react';

export const SubjectContext = createContext(null);

export function calculateSubjectProgress(topics) {
  if (!topics || topics.length === 0) return 0;
  const completedCount = topics.filter((t) => t.completed).length;
  return Math.round((completedCount / topics.length) * 100);
}
