import React from 'react';
import { CheckCircle2, Circle, Trash2 } from 'lucide-react';

/**
 * Memoized revision task item row used in StudentRevision.
 */
export const RevisionTaskItem = React.memo(function RevisionTaskItem({
  task,
  onToggle,
  onDelete
}) {
  return (
    <div className={`task-row ${task.completed ? 'done' : ''}`}>
      <button
        type="button"
        className="check-btn"
        onClick={() => onToggle(task.id)}
        title="Toggle task status"
        aria-label={task.completed ? `Mark "${task.title}" pending` : `Mark "${task.title}" completed`}
        aria-pressed={task.completed}
      >
        {task.completed ? (
          <CheckCircle2 size={18} className="text-success" aria-hidden="true" />
        ) : (
          <Circle size={18} className="text-muted" aria-hidden="true" />
        )}
      </button>

      <div className="task-text-col">
        <span className={`task-title ${task.completed ? 'line-through' : ''}`}>
          {task.title}
        </span>
        <div className="task-meta">
          <span className="task-subj">{task.subject}</span>
          <span className={`task-badge priority-${task.priority}`}>
            {task.priority}
          </span>
          <span className="task-date">{task.dueDate}</span>
        </div>
      </div>

      <button
        type="button"
        className="delete-btn"
        onClick={() => onDelete(task.id)}
        title="Delete task"
        aria-label={`Delete task "${task.title}"`}
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>
  );
});

export default RevisionTaskItem;
