import React from 'react';
import { CheckCircle2, Circle, Trash2 } from 'lucide-react';

/**
 * Memoized syllabus unit row supporting keyboard navigation (Enter/Space) and deletion.
 */
export const TopicRow = React.memo(function TopicRow({
  topic,
  index,
  onToggle,
  onDelete
}) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(topic.id);
    }
  };

  return (
    <div
      className={`topic-row-simple ${topic.completed ? 'completed' : ''}`}
      onClick={() => onToggle(topic.id)}
      role="button"
      tabIndex={0}
      aria-pressed={topic.completed}
      onKeyDown={handleKeyDown}
    >
      <div className="topic-check">
        {topic.completed ? (
          <CheckCircle2 size={18} className="text-success" aria-hidden="true" />
        ) : (
          <Circle size={18} className="text-muted" aria-hidden="true" />
        )}
      </div>
      <div className="topic-title-col">
        <span className="unit-tag">Unit {index + 1}</span>
        <span className="topic-name">{topic.title}</span>
      </div>
      <span className={`status-text ${topic.completed ? 'done' : 'pending'}`}>
        {topic.completed ? 'Completed' : 'Pending'}
      </span>
      <button
        type="button"
        className="delete-btn"
        title={`Delete ${topic.title}`}
        aria-label={`Delete ${topic.title}`}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(topic.id);
        }}
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>
  );
});

export default TopicRow;
