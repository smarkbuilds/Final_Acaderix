import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import revisionReducer, {
  addTask,
  toggleTaskComplete,
  removeTask,
  setFilter,
  setUserTasks
} from '../redux/revisionSlice';
import { createAppStore, loadTasksForUser } from '../redux/store';
import StudentRevision from '../pages/student/StudentRevision';
import { renderWithProviders } from './testUtils';

describe('Revision Planner (Redux Toolkit & Persistence)', () => {
  beforeEach(() => {
    localStorage.setItem(
      'acaderix_active_student',
      JSON.stringify({
        fullName: 'Test Student',
        rollNumber: 'S-101',
        academicYear: '2nd Year',
        instituteName: 'Test Institute'
      })
    );
  });

  it('keeps revisionSlice reducers pure without mutating localStorage directly', () => {
    const initial = { activeRollNumber: 'S-101', tasks: [], filter: 'all' };
    const added = revisionReducer(
      initial,
      addTask({ title: 'Revise Graphs', subject: 'DSA', priority: 'high', dueDate: 'Today' })
    );

    expect(added.tasks).toHaveLength(1);
    expect(added.tasks[0].title).toBe('Revise Graphs');
    expect(added.tasks[0].completed).toBe(false);
    // Pure reducer should NOT touch localStorage directly
    expect(localStorage.getItem('acaderix_S-101_revision_tasks')).toBeNull();

    const toggled = revisionReducer(added, toggleTaskComplete(added.tasks[0].id));
    expect(toggled.tasks[0].completed).toBe(true);

    const filtered = revisionReducer(toggled, setFilter('completed'));
    expect(filtered.filter).toBe('completed');

    const removed = revisionReducer(filtered, removeTask(added.tasks[0].id));
    expect(removed.tasks).toHaveLength(0);
  });

  it('persists revision tasks via Redux listener middleware per student', () => {
    const store = createAppStore({ activeRollNumber: 'S-101', tasks: [], filter: 'all' });
    store.dispatch(addTask({ title: 'Practice SQL Joins', subject: 'DBMS' }));

    const saved = JSON.parse(localStorage.getItem('acaderix_S-101_revision_tasks'));
    expect(saved).toHaveLength(1);
    expect(saved[0].title).toBe('Practice SQL Joins');

    // Switching student loads isolated tasks
    store.dispatch(loadTasksForUser('S-202'));
    expect(store.getState().revision.tasks).toHaveLength(0);

    // Switching back restores S-101 tasks
    store.dispatch(loadTasksForUser('S-101'));
    expect(store.getState().revision.tasks).toHaveLength(1);
    expect(store.getState().revision.tasks[0].title).toBe('Practice SQL Joins');

    // Pure setUserTasks check
    const next = revisionReducer(undefined, setUserTasks({ rollNumber: 'S-303', tasks: [] }));
    expect(next.activeRollNumber).toBe('S-303');
  });

  it('adds, completes, filters, and deletes revision tasks in UI', async () => {
    const user = userEvent.setup();
    renderWithProviders(<StudentRevision />);

    // Validation on empty title
    await user.click(screen.getByRole('button', { name: /add task/i }));
    expect(screen.getByText('Please enter a revision task title.')).toBeInTheDocument();

    // Add task
    await user.type(screen.getByLabelText(/task \/ topic/i), 'Review Operating Systems');
    await user.click(screen.getByRole('button', { name: /add task/i }));

    expect(screen.getByText('Review Operating Systems')).toBeInTheDocument();
    expect(screen.getByText('Pending: 1')).toBeInTheDocument();

    // Complete task
    await user.click(
      screen.getByRole('button', { name: /mark "review operating systems" completed/i })
    );
    expect(screen.getByText('Completed: 1')).toBeInTheDocument();

    // Filter Pending -> empty
    await user.click(screen.getByRole('tab', { name: /pending \(0\)/i }));
    expect(screen.getByText('No pending tasks found.')).toBeInTheDocument();

    // Filter Completed -> visible
    await user.click(screen.getByRole('tab', { name: /completed \(1\)/i }));
    expect(screen.getByText('Review Operating Systems')).toBeInTheDocument();

    // Delete task
    await user.click(
      screen.getByRole('button', { name: /delete task "review operating systems"/i })
    );
    expect(screen.queryByText('Review Operating Systems')).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('acaderix_S-101_revision_tasks'))).toHaveLength(0);
  });
});
