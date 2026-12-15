import { useContext } from 'react';
import { AuthContext } from '../context/authContextValue';

/**
 * Custom hook to access authenticated student state and session actions.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
