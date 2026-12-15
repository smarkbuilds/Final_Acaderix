import React, { useState, useMemo, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus } from 'lucide-react';
import {
  selectAllTasks,
  selectFilteredTasks,
  selectFilter,
  addTask,
  toggleTaskComplete,
  removeTask,
  setFilter
} from '../../redux/revisionSlice';
import { useSubjects } from '../../hooks/useSubjects';
import FormField from '../../components/common/FormField';
import RevisionTaskItem from '../../components/student/RevisionTaskItem';

export function StudentRevision() {
  const dispatch = useDispatch();
  const allTasks = useSelector(selectAllTasks);
  const tasks = useSelector(selectFilteredTasks);
  const currentFilter = useSelector(selectFilter);
  const { subjects } = useSubjects();

  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    priority: 'medium',
    dueDate: 'Today'
  });
  const [error, setError] = useState('');

  const subjectOptions = useMemo(
    () =>
      subjects.map((s) => ({
        value: s.name,
        label: `${s.code} - ${s.name}`
      })),
    [subjects]
  );

  const priorityOptions = useMemo(
    () => [
      { value: 'high', label: 'High Priority' },
      { value: 'medium', label: 'Medium Priority' },
      { value: 'low', label: 'Low Priority' }
    ],
    []
  );

  const { completedCount, pendingCount } = useMemo(() => {
    const completed = allTasks.filter((t) => t.completed).length;
    return {
      completedCount: completed,
      pendingCount: allTasks.length - completed
    };
  }, [allTasks]);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  }, []);

  const handleAddTask = (e) => {
    e.preventDefault();
    const cleanTitle = formData.title.trim();
    if (!cleanTitle) {
      setError('Please enter a revision task title.');
      return;
    }
    if (cleanTitle.length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }

    dispatch(
      addTask({
        title: cleanTitle,
        subject: formData.subject || (subjects[0] ? subjects[0].name : 'General Study'),
        priority: formData.priority,
        dueDate: formData.dueDate.trim() || 'Today'
      })
    );

    setFormData({
      title: '',
      subject: '',
      priority: 'medium',
      dueDate: 'Today'
    });
    setError('');
  };

  const handleToggleTask = useCallback(
    (taskId) => {
      dispatch(toggleTaskComplete(taskId));
    },
    [dispatch]
  );

  const handleDeleteTask = useCallback(
    (taskId) => {
      dispatch(removeTask(taskId));
    },
    [dispatch]
  );

  return (
    <div className="page-simple-container">
      {/* Header */}
      <div className="page-simple-header">
        <div>
          <h2>Revision Tasks</h2>
          <p>Add and track your exam revision tasks. Everything is saved permanently.</p>
        </div>

        <div className="task-stats-row">
          <span className="stat-pill pending">Pending: {pendingCount}</span>
          <span className="stat-pill completed">Completed: {completedCount}</span>
        </div>
      </div>

      <div className="revision-two-col">
        {/* Left Column: Add Form */}
        <section className="card-simple" aria-label="Add revision task">
          <h3>Add New Task</h3>
          <p className="card-subtext">Create a revision reminder for any subject.</p>

          <form onSubmit={handleAddTask} noValidate className="task-form-simple">
            <FormField
              id="title"
              name="title"
              label="Task / Topic"
              placeholder="e.g. Solve 5 graph problems"
              value={formData.title}
              onChange={handleInputChange}
              error={error}
              maxLength={120}
              required
            />

            <FormField
              id="subject"
              name="subject"
              label="Subject"
              type="select"
              placeholder={subjects.length > 0 ? '-- Select Subject --' : 'General Study (Add subjects first)'}
              options={subjectOptions}
              value={formData.subject}
              onChange={handleInputChange}
            />

            <div className="form-grid-2col">
              <FormField
                id="priority"
                name="priority"
                label="Priority"
                type="select"
                options={priorityOptions}
                value={formData.priority}
                onChange={handleInputChange}
              />

              <FormField
                id="dueDate"
                name="dueDate"
                label="Target Date"
                placeholder="e.g. Today, Tomorrow"
                value={formData.dueDate}
                onChange={handleInputChange}
                maxLength={40}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-sm full-width">
              <Plus size={15} aria-hidden="true" />
              <span>Add Task</span>
            </button>
          </form>
        </section>

        {/* Right Column: Task List */}
        <section className="card-simple" aria-label="Revision task list">
          {/* Filter Tabs */}
          <div className="task-filters-row" role="tablist" aria-label="Filter revision tasks">
            <button
              type="button"
              role="tab"
              aria-selected={currentFilter === 'all'}
              className={`filter-btn ${currentFilter === 'all' ? 'active' : ''}`}
              onClick={() => dispatch(setFilter('all'))}
            >
              All ({allTasks.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={currentFilter === 'pending'}
              className={`filter-btn ${currentFilter === 'pending' ? 'active' : ''}`}
              onClick={() => dispatch(setFilter('pending'))}
            >
              Pending ({pendingCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={currentFilter === 'completed'}
              className={`filter-btn ${currentFilter === 'completed' ? 'active' : ''}`}
              onClick={() => dispatch(setFilter('completed'))}
            >
              Completed ({completedCount})
            </button>
          </div>

          {/* Task Rows */}
          <div className="task-items-simple">
            {tasks.map((task) => (
              <RevisionTaskItem
                key={task.id}
                task={task}
                onToggle={handleToggleTask}
                onDelete={handleDeleteTask}
              />
            ))}

            {tasks.length === 0 && (
              <p className="empty-subtext">
                {allTasks.length === 0
                  ? 'No revision tasks here yet. Add a task on the left to get started!'
                  : `No ${currentFilter} tasks found.`}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default StudentRevision;
