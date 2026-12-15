import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import StudentSubjects from '../pages/student/StudentSubjects';
import StudentSubjectDetail from '../pages/student/StudentSubjectDetail';
import { calculateSubjectProgress } from '../context/subjectContextValue';
import { renderWithProviders } from './testUtils';

describe('Subjects & Syllabus Progress', () => {
  beforeEach(() => {
    localStorage.setItem(
      'acaderix_active_student',
      JSON.stringify({
        fullName: 'Test Student',
        rollNumber: 'S-101',
        academicYear: '3rd Year',
        instituteName: 'Test Tech'
      })
    );
  });

  it('computes subject progress percentage accurately', () => {
    expect(calculateSubjectProgress([])).toBe(0);
    expect(
      calculateSubjectProgress([
        { id: '1', title: 'A', completed: true },
        { id: '2', title: 'B', completed: false }
      ])
    ).toBe(50);
    expect(
      calculateSubjectProgress([
        { id: '1', title: 'A', completed: true },
        { id: '2', title: 'B', completed: true }
      ])
    ).toBe(100);
  });

  it('creates subjects, prevents duplicate codes, persists to localStorage, and deletes subjects', async () => {
    const user = userEvent.setup();
    renderWithProviders(<StudentSubjects />);

    expect(screen.getByText('No Subjects Added Yet')).toBeInTheDocument();

    // Open Add Subject modal
    await user.click(screen.getByRole('button', { name: /add subject/i }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText(/subject code/i), 'cs-301');
    await user.type(within(dialog).getByLabelText(/subject title/i), 'Data Structures');
    await user.type(
      within(dialog).getByLabelText(/syllabus units/i),
      'Arrays\nLinked Lists'
    );
    await user.click(within(dialog).getByRole('button', { name: /save subject/i }));

    expect(screen.getByText('CS-301')).toBeInTheDocument();
    expect(screen.getByText('Data Structures')).toBeInTheDocument();
    expect(screen.getByText('0 of 2 units completed')).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem('acaderix_S-101_subjects'));
    expect(stored).toHaveLength(1);
    expect(stored[0].code).toBe('CS-301');

    // Attempt duplicate code
    await user.click(screen.getByRole('button', { name: /add subject/i }));
    const dialog2 = screen.getByRole('dialog');
    await user.type(within(dialog2).getByLabelText(/subject code/i), 'CS-301');
    await user.type(within(dialog2).getByLabelText(/subject title/i), 'Duplicate');
    await user.click(within(dialog2).getByRole('button', { name: /save subject/i }));

    expect(
      screen.getByText('Subject code "CS-301" already exists.')
    ).toBeInTheDocument();
    await user.click(within(dialog2).getByRole('button', { name: /cancel/i }));

    // Delete subject
    await user.click(screen.getByRole('button', { name: /remove data structures/i }));
    expect(screen.getByText('No Subjects Added Yet')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('acaderix_S-101_subjects'))).toHaveLength(0);
  });

  it('adds, toggles, and deletes syllabus units while updating progress percentage', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'acaderix_S-101_subjects',
      JSON.stringify([
        {
          id: 'cs-301-1',
          code: 'CS-301',
          name: 'Algorithms',
          instructor: 'Prof. Rao',
          credits: 4,
          progress: 0,
          topics: [{ id: 't-1', title: 'Sorting', completed: false }],
          lastStudied: 'Not started yet'
        }
      ])
    );

    renderWithProviders(
      <Routes>
        <Route path="/student/subjects/:subjectId" element={<StudentSubjectDetail />} />
      </Routes>,
      { initialEntries: ['/student/subjects/cs-301-1'] }
    );

    expect(screen.getByText('0%')).toBeInTheDocument();

    // Add second unit
    await user.type(screen.getByLabelText(/new syllabus unit title/i), 'Graph Traversal');
    await user.click(screen.getByRole('button', { name: /add unit/i }));
    expect(screen.getByText('0 of 2 units done')).toBeInTheDocument();

    // Toggle first unit complete -> 50%
    await user.click(screen.getByText('Sorting'));
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 units done')).toBeInTheDocument();

    // Delete second unit -> 100%
    await user.click(screen.getByRole('button', { name: /delete graph traversal/i }));
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('1 of 1 units done')).toBeInTheDocument();
  });

  it('isolates subject storage per student roll number', () => {
    localStorage.setItem(
      'acaderix_S-101_subjects',
      JSON.stringify([
        { id: 's1', code: 'PHY-101', name: 'Physics', credits: 3, progress: 0, topics: [] }
      ])
    );
    localStorage.setItem(
      'acaderix_active_student',
      JSON.stringify({ fullName: 'Other Student', rollNumber: 'S-999' })
    );

    renderWithProviders(<StudentSubjects />);
    expect(screen.getByText('No Subjects Added Yet')).toBeInTheDocument();
    expect(screen.queryByText('Physics')).not.toBeInTheDocument();
  });
});
