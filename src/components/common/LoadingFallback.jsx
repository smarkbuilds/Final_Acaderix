import React from 'react';

/**
 * Accessible loading indicator rendered while lazy-loaded route chunks resolve.
 */
export function LoadingFallback({ label = 'Loading workspace...' }) {
  return (
    <div className="route-loading-fallback" role="status" aria-live="polite">
      <div className="quiz-roundabout-spinner" aria-hidden="true"></div>
      <p>{label}</p>
    </div>
  );
}

export default LoadingFallback;
