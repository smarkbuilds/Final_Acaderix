import React, { useState, useCallback, useMemo } from 'react';
import { SubjectContext, calculateSubjectProgress } from './subjectContextValue';
import { useAuth } from '../hooks/useAuth';

function getStorageKey(rollNumber) {
  return rollNumber ? `acaderix_${rollNumber}_subjects` : null;
}

function loadSubjectsFromStorage(rollNumber) {
  const key = getStorageKey(rollNumber);
  if (!key) return [];
  try {
    const stored = localStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to load subjects from localStorage:', err);
    return [];
  }
}

/**
 * Manages subjects dynamically per student in localStorage.
 * Stores subjects keyed by student rollNumber so switching accounts never leaks data
 * and never remounts child routers.
 */
export function SubjectProvider({ children }) {
  const { currentUser } = useAuth();
  const rollNumber = currentUser?.rollNumber || null;

  const [subjectsByRoll, setSubjectsByRoll] = useState(() =>
    rollNumber ? { [rollNumber]: loadSubjectsFromStorage(rollNumber) } : {}
  );

  const subjects = useMemo(() => {
    if (!rollNumber) return [];
    return subjectsByRoll[rollNumber] ?? loadSubjectsFromStorage(rollNumber);
  }, [rollNumber, subjectsByRoll]);

  // Helper to update state and persist immediately in localStorage for the active student
  const saveSubjects = useCallback(
    (updater) => {
      if (!rollNumber) return;
      setSubjectsByRoll((prev) => {
        const currentList = prev[rollNumber] ?? loadSubjectsFromStorage(rollNumber);
        const next = typeof updater === 'function' ? updater(currentList) : updater;
        const key = getStorageKey(rollNumber);
        if (key) {
          try {
            localStorage.setItem(key, JSON.stringify(next));
          } catch (err) {
            console.error('Failed to save subjects to localStorage:', err);
          }
        }
        return { ...prev, [rollNumber]: next };
      });
    },
    [rollNumber]
  );

  const addSubject = useCallback(
    (newSubject) => {
      const cleanCode = (newSubject.code || '').trim().toUpperCase();
      const baseId = cleanCode ? cleanCode.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'subj';
      const uniqueId = `${baseId}-${Date.now()}`;

      const initialTopics = Array.isArray(newSubject.topics) ? newSubject.topics : [];
      const parsedCredits = Number(newSubject.credits);
      const validCredits =
        Number.isFinite(parsedCredits) && parsedCredits >= 1
          ? Math.min(10, Math.round(parsedCredits))
          : 3;

      const createdSubject = {
        id: uniqueId,
        code: cleanCode,
        name: (newSubject.name || '').trim(),
        instructor: newSubject.instructor ? newSubject.instructor.trim() : '',
        progress: calculateSubjectProgress(initialTopics),
        credits: validCredits,
        description: newSubject.description ? newSubject.description.trim() : '',
        topics: initialTopics,
        lastStudied: 'Not started yet'
      };

      saveSubjects((prev) => [createdSubject, ...prev]);
      return createdSubject;
    },
    [saveSubjects]
  );

  const removeSubject = useCallback(
    (subjectId) => {
      saveSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    },
    [saveSubjects]
  );

  const toggleTopicCompletion = useCallback(
    (subjectId, topicId) => {
      saveSubjects((prev) =>
        prev.map((subject) => {
          if (subject.id !== subjectId) return subject;

          const updatedTopics = subject.topics.map((t) =>
            t.id === topicId ? { ...t, completed: !t.completed } : t
          );

          return {
            ...subject,
            topics: updatedTopics,
            progress: calculateSubjectProgress(updatedTopics),
            lastStudied: 'Today'
          };
        })
      );
    },
    [saveSubjects]
  );

  const addTopicToSubject = useCallback(
    (subjectId, topicTitle) => {
      const trimmed = topicTitle.trim();
      if (!trimmed) return;

      saveSubjects((prev) =>
        prev.map((subject) => {
          if (subject.id !== subjectId) return subject;

          const updatedTopics = [
            ...subject.topics,
            {
              id: `topic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: trimmed,
              completed: false
            }
          ];

          return {
            ...subject,
            topics: updatedTopics,
            progress: calculateSubjectProgress(updatedTopics)
          };
        })
      );
    },
    [saveSubjects]
  );

  const removeTopicFromSubject = useCallback(
    (subjectId, topicId) => {
      saveSubjects((prev) =>
        prev.map((subject) => {
          if (subject.id !== subjectId) return subject;

          const updatedTopics = subject.topics.filter((t) => t.id !== topicId);

          return {
            ...subject,
            topics: updatedTopics,
            progress: calculateSubjectProgress(updatedTopics)
          };
        })
      );
    },
    [saveSubjects]
  );

  const getSubjectById = useCallback(
    (subjectId) => {
      if (!subjectId) return undefined;
      return subjects.find(
        (s) => s.id === subjectId || s.code.toLowerCase() === subjectId.toLowerCase()
      );
    },
    [subjects]
  );

  const value = useMemo(
    () => ({
      subjects,
      addSubject,
      removeSubject,
      toggleTopicCompletion,
      addTopicToSubject,
      removeTopicFromSubject,
      getSubjectById
    }),
    [
      subjects,
      addSubject,
      removeSubject,
      toggleTopicCompletion,
      addTopicToSubject,
      removeTopicFromSubject,
      getSubjectById
    ]
  );

  return <SubjectContext.Provider value={value}>{children}</SubjectContext.Provider>;
}

export default SubjectProvider;
