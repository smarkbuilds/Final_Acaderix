import React from 'react';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { SubjectProvider } from '../context/SubjectContext';
import { createAppStore } from '../redux/store';
import { getInitialRevisionState } from '../utils/revisionStorage';

export function renderWithProviders(
  ui,
  { initialEntries = ['/'], store = createAppStore(getInitialRevisionState()) } = {}
) {
  function Wrapper({ children }) {
    return (
      <Provider store={store}>
        <AuthProvider>
          <SubjectProvider>
            <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
          </SubjectProvider>
        </AuthProvider>
      </Provider>
    );
  }

  return {
    store,
    ...render(ui, { wrapper: Wrapper })
  };
}
