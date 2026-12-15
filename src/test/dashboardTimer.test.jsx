import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent, act } from '@testing-library/react';
import StudentDashboard from '../pages/student/StudentDashboard';
import { renderWithProviders } from './testUtils';

describe('Dashboard Focus Timer & Study Streak Persistence', () => {
  beforeEach(() => {
    localStorage.setItem(
      'acaderix_active_student',
      JSON.stringify({
        fullName: 'Focus Student',
        rollNumber: 'S-501',
        academicYear: '4th Year',
        instituteName: 'MIT'
      })
    );
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs focus timer accurately, confirms exit, saves study session, and updates streak', () => {
    renderWithProviders(<StudentDashboard />);

    expect(screen.getByText('00:00')).toBeInTheDocument();

    // Start Focus Timer -> opens full-screen overlay
    fireEvent.click(screen.getByRole('button', { name: /start focus timer/i }));
    expect(screen.getByText('FOCUS MODE ACTIVE')).toBeInTheDocument();

    // Advance 10 seconds
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getAllByText('00:10').length).toBeGreaterThanOrEqual(1);

    // Attempt exit -> confirmation modal appears
    fireEvent.click(screen.getByRole('button', { name: /exit focus/i }));
    expect(screen.getByText('Are you sure you want to exit?')).toBeInTheDocument();

    // Cancel exit -> stays in focus mode
    fireEvent.click(screen.getByRole('button', { name: /no, keep studying/i }));
    expect(screen.queryByText('Are you sure you want to exit?')).not.toBeInTheDocument();
    expect(screen.getByText('FOCUS MODE ACTIVE')).toBeInTheDocument();

    // Confirm exit via Escape -> stops timer and closes overlay
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Are you sure you want to exit?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /yes, exit & stop timer/i }));
    expect(screen.queryByText('FOCUS MODE ACTIVE')).not.toBeInTheDocument();

    // Save session -> updates streak & study logs in localStorage
    fireEvent.click(screen.getByRole('button', { name: /save session/i }));
    expect(screen.getByText(/saved 00:10 focus session/i)).toBeInTheDocument();
    expect(localStorage.getItem('acaderix_S-501_study_streak_count')).toBe('1');
    expect(localStorage.getItem('acaderix_S-501_total_study_seconds')).toBe('10');

    const logs = JSON.parse(localStorage.getItem('acaderix_S-501_study_logs'));
    expect(logs).toHaveLength(1);
    expect(logs[0].durationSeconds).toBe(10);
  });
});
