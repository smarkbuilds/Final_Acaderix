import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AuthContext } from './authContextValue';

const ACTIVE_USER_KEY = 'acaderix_active_student';
const SAVED_STUDENTS_KEY = 'acaderix_saved_students';

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Provides permanent student session state using localStorage.
 * No pre-populated or hardcoded user exists — only what the user enters.
 */
export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => readStorageJson(ACTIVE_USER_KEY, null));
  const [savedStudents, setSavedStudents] = useState(() => {
    const parsed = readStorageJson(SAVED_STUDENTS_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  // Remove old legacy keys from previous template builds if present
  useEffect(() => {
    try {
      localStorage.removeItem('acaderix_current_profile');
      localStorage.removeItem('acaderix_teacher_modules');
    } catch {
      // Ignore if localStorage is unavailable
    }
  }, []);

  /**
   * Log in or register a student and save permanently in localStorage.
   */
  const loginProfile = useCallback((profile) => {
    const cleanRoll = (profile.rollNumber || '').trim().toUpperCase();
    const studentProfile = {
      ...profile,
      role: 'student',
      rollNumber: cleanRoll,
      lastLoginAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setCurrentUser(studentProfile);

    try {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(studentProfile));
    } catch (err) {
      console.error('Failed to save active student profile:', err);
    }

    setSavedStudents((prev) => {
      const filtered = prev.filter((s) => s.rollNumber !== cleanRoll);
      const updated = [studentProfile, ...filtered];
      try {
        localStorage.setItem(SAVED_STUDENTS_KEY, JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to save student directory:', err);
      }
      return updated;
    });
  }, []);

  /**
   * Log out the active session (keeps student data safe in localStorage).
   */
  const logout = useCallback(() => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(ACTIVE_USER_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      savedStudents,
      isAuthenticated: Boolean(currentUser),
      loginProfile,
      logout
    }),
    [currentUser, savedStudents, loginProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
