import { useContext } from 'react';
import { SubjectContext } from '../context/subjectContextValue';

/**
 * Custom hook to access student-specific subjects and syllabus actions.
 */
export function useSubjects() {
  const context = useContext(SubjectContext);
  if (!context) {
    throw new Error('useSubjects must be used within a SubjectProvider');
  }
  return context;
}
