import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { SubjectProvider } from '../context/SubjectContext';
import { createAppStore } from '../redux/store';
import { getInitialRevisionState } from '../utils/revisionStorage';

function renderFullApp(initialPath = '/') {
  window.history.pushState({}, '', initialPath);
  const store = createAppStore(getInitialRevisionState());
  return render(
    <Provider store={store}>
      <AuthProvider>
        <SubjectProvider>
          <App />
        </SubjectProvider>
      </AuthProvider>
    </Provider>
  );
}

describe('App Lazy Routing, Saved Profiles, and 404 Handling', () => {
  it('renders lazy-loaded WelcomePage and resumes a saved student profile into StudentLayout', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'acaderix_saved_students',
      JSON.stringify([
        {
          fullName: 'Meera Nair',
          rollNumber: 'S-808',
          academicYear: '3rd Year',
          instituteName: 'IIIT Hyderabad',
          mobileNumber: '9876501234'
        }
      ])
    );

    renderFullApp('/');

    await waitFor(() => {
      expect(screen.getByText('Meera Nair')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /meera nair/i }));

    await waitFor(() => {
      expect(screen.getByText(/good (morning|afternoon|evening), meera nair!/i)).toBeInTheDocument();
    });
    expect(screen.getByText('IIIT Hyderabad')).toBeInTheDocument();
    const sidebarNav = screen.getByRole('complementary', { name: /student portal navigation/i });
    expect(within(sidebarNav).getByRole('link', { name: /my subjects/i })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: /revision tasks/i })).toBeInTheDocument();
    expect(within(sidebarNav).getByRole('link', { name: /ai quiz generator/i })).toBeInTheDocument();
  });

  it('renders NotFoundPage for invalid routes', async () => {
    renderFullApp('/does-not-exist');

    await waitFor(() => {
      expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /return to home/i })).toBeInTheDocument();
  });

  it('supports direct nested URL refresh when authenticated', async () => {
    localStorage.setItem(
      'acaderix_active_student',
      JSON.stringify({
        fullName: 'Rohan Das',
        rollNumber: 'S-404',
        academicYear: '2nd Year',
        instituteName: 'NIT Trichy'
      })
    );

    renderFullApp('/student/revision');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Revision Tasks' })).toBeInTheDocument();
    });
  });
});
