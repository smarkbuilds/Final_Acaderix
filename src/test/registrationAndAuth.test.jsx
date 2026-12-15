import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import StudentRegistration from '../pages/StudentRegistration';
import ProtectedRoute from '../components/routes/ProtectedRoute';
import Navbar from '../components/layout/Navbar';
import { renderWithProviders } from './testUtils';

describe('Student Registration & Authentication', () => {
  it('validates required fields, whitespace, roll number format, and mobile number', async () => {
    const user = userEvent.setup();
    renderWithProviders(<StudentRegistration />, { initialEntries: ['/register'] });

    await user.click(screen.getByRole('button', { name: /enter student dashboard/i }));

    expect(screen.getByText('Full name is required.')).toBeInTheDocument();
    expect(screen.getByText('Roll number is required.')).toBeInTheDocument();
    expect(screen.getByText('Please select your academic year.')).toBeInTheDocument();
    expect(screen.getByText('Mobile number is required.')).toBeInTheDocument();
    expect(screen.getByText('Institute name is required.')).toBeInTheDocument();

    // Whitespace-only & invalid formats
    await user.type(screen.getByLabelText(/full name/i), '   ');
    await user.type(screen.getByLabelText(/student roll number/i), '101');
    await user.type(screen.getByLabelText(/mobile number/i), '12345');
    await user.click(screen.getByRole('button', { name: /enter student dashboard/i }));

    expect(screen.getByText('Full name is required.')).toBeInTheDocument();
    expect(
      screen.getByText(/roll number must begin with "S-"/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText('Please enter a valid 10-digit mobile number.')
    ).toBeInTheDocument();
  });

  it('registers a student, persists to localStorage, and protects routes on logout', async () => {
    const user = userEvent.setup();

    renderWithProviders(
      <Routes>
        <Route path="/" element={<div>Welcome Screen</div>} />
        <Route path="/register" element={<StudentRegistration />} />
        <Route
          path="/student"
          element={
            <ProtectedRoute>
              <div>
                <Navbar />
                <div>Protected Dashboard</div>
              </div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      { initialEntries: ['/register'] }
    );

    await user.type(screen.getByLabelText(/full name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/student roll number/i), 's-101');
    await user.selectOptions(screen.getByLabelText(/academic year/i), '3rd Year');
    await user.type(screen.getByLabelText(/mobile number/i), '9876543210');
    await user.type(screen.getByLabelText(/college \/ institute name/i), 'NIT Delhi');

    await user.click(screen.getByRole('button', { name: /enter student dashboard/i }));

    await waitFor(() => {
      expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
    });

    const active = JSON.parse(localStorage.getItem('acaderix_active_student'));
    expect(active.rollNumber).toBe('S-101');
    expect(active.fullName).toBe('Aarav Sharma');

    // Logout clears active session and redirects to /
    await user.click(screen.getByRole('button', { name: /log out/i }));
    await waitFor(() => {
      expect(screen.getByText('Welcome Screen')).toBeInTheDocument();
    });
    expect(localStorage.getItem('acaderix_active_student')).toBeNull();
    expect(JSON.parse(localStorage.getItem('acaderix_saved_students'))).toHaveLength(1);
  });

  it('redirects unauthenticated users away from protected routes', () => {
    renderWithProviders(
      <Routes>
        <Route path="/" element={<div>Public Home</div>} />
        <Route
          path="/student"
          element={
            <ProtectedRoute>
              <div>Secret Student Area</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      { initialEntries: ['/student'] }
    );

    expect(screen.getByText('Public Home')).toBeInTheDocument();
    expect(screen.queryByText('Secret Student Area')).not.toBeInTheDocument();
  });

  it('detects duplicate roll numbers and warns before overwriting', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'acaderix_saved_students',
      JSON.stringify([
        {
          fullName: 'Priya Verma',
          rollNumber: 'S-202',
          academicYear: '2nd Year',
          instituteName: 'DTU',
          mobileNumber: '9999999999'
        }
      ])
    );

    renderWithProviders(<StudentRegistration />, { initialEntries: ['/register'] });

    await user.type(screen.getByLabelText(/full name/i), 'Someone Else');
    await user.type(screen.getByLabelText(/student roll number/i), 'S-202');
    await user.selectOptions(screen.getByLabelText(/academic year/i), '1st Year');
    await user.type(screen.getByLabelText(/mobile number/i), '8888888888');
    await user.type(screen.getByLabelText(/college \/ institute name/i), 'IIIT');

    await user.click(screen.getByRole('button', { name: /enter student dashboard/i }));

    expect(
      screen.getByText(/roll number S-202 is already registered/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resume S-202/i })).toBeInTheDocument();
  });
});
