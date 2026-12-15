import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, Home } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function NotFoundPage() {
  const { currentUser } = useAuth();
  const homePath = currentUser ? '/student' : '/';

  return (
    <main className="not-found-page-wrapper">
      <div className="not-found-box">
        <div className="not-found-icon-wrap">
          <FileQuestion size={56} className="text-primary" aria-hidden="true" />
        </div>
        <span className="error-code-badge">404 Error</span>
        <h1 className="not-found-title">Page Not Found</h1>
        <p className="not-found-desc">
          The requested URL does not match any page in the Acaderix Student Portal.
        </p>

        <div className="not-found-actions">
          <Link to={homePath} className="btn btn-primary">
            <Home size={18} aria-hidden="true" />
            <span>Return to {currentUser ? 'Dashboard' : 'Home'}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default NotFoundPage;
