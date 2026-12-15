import React, { useState, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Plus, Sparkles } from 'lucide-react';
import { useSubjects } from '../../hooks/useSubjects';
import TopicRow from '../../components/student/TopicRow';

export function StudentSubjectDetail() {
  const { subjectId } = useParams();
  const {
    getSubjectById,
    toggleTopicCompletion,
    addTopicToSubject,
    removeTopicFromSubject
  } = useSubjects();

  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [topicError, setTopicError] = useState('');
  const subject = getSubjectById(subjectId);

  const { completedCount, totalCount } = useMemo(() => {
    if (!subject) return { completedCount: 0, totalCount: 0 };
    return {
      completedCount: subject.topics.filter((t) => t.completed).length,
      totalCount: subject.topics.length
    };
  }, [subject]);

  const handleToggleTopic = useCallback(
    (topicId) => {
      if (!subject) return;
      toggleTopicCompletion(subject.id, topicId);
    },
    [subject, toggleTopicCompletion]
  );

  const handleDeleteTopic = useCallback(
    (topicId) => {
      if (!subject) return;
      removeTopicFromSubject(subject.id, topicId);
    },
    [subject, removeTopicFromSubject]
  );

  if (!subject) {
    return (
      <div className="card-simple empty-box-simple">
        <AlertTriangle size={32} className="text-warning" aria-hidden="true" />
        <h2>Subject Not Found</h2>
        <p>No subject found with ID &quot;{subjectId}&quot;.</p>
        <Link to="/student/subjects" className="btn btn-primary btn-sm">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Return to Subjects</span>
        </Link>
      </div>
    );
  }

  const handleAddTopic = (e) => {
    e.preventDefault();
    const trimmed = newTopicTitle.trim();
    if (!trimmed) {
      setTopicError('Please enter a syllabus unit or topic title.');
      return;
    }
    if (subject.topics.some((t) => t.title.toLowerCase() === trimmed.toLowerCase())) {
      setTopicError(`"${trimmed}" is already listed in this syllabus.`);
      return;
    }

    addTopicToSubject(subject.id, trimmed);
    setNewTopicTitle('');
    setTopicError('');
  };

  return (
    <div className="page-simple-container">
      {/* Back button & Quick Quiz Link */}
      <div className="detail-top-nav">
        <Link to="/student/subjects" className="btn-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Subjects</span>
        </Link>

        <Link
          to={`/student/quiz?subject=${encodeURIComponent(subject.name)}`}
          className="btn btn-secondary btn-xs"
        >
          <Sparkles size={13} aria-hidden="true" />
          <span>Generate AI Quiz for {subject.code}</span>
        </Link>
      </div>

      {/* Main Subject Info Card */}
      <section className="card-simple" aria-label="Subject overview">
        <div className="detail-header-row">
          <div>
            <span className="code-badge">{subject.code}</span>
            <h2 className="detail-title">{subject.name}</h2>
            {subject.description && <p className="detail-desc">{subject.description}</p>}
          </div>

          <div className="detail-progress-summary">
            <span className="summary-pct">{subject.progress}%</span>
            <span className="summary-label">Progress</span>
            <div className="progress-bar-simple">
              <div
                className="progress-bar-inner"
                style={{ width: `${subject.progress}%` }}
              ></div>
            </div>
            <span className="summary-units">{completedCount} of {totalCount} units done</span>
          </div>
        </div>

        <div className="detail-meta-list">
          {subject.instructor && (
            <span>Instructor: <strong>{subject.instructor}</strong></span>
          )}
          <span>Credits: <strong>{subject.credits}</strong></span>
          <span>Last Studied: <strong>{subject.lastStudied}</strong></span>
        </div>
      </section>

      {/* Dynamic Syllabus Topics */}
      <section className="card-simple" aria-label="Syllabus units">
        <h3>Syllabus Units &amp; Topics</h3>
        <p className="card-subtext">
          Add your own syllabus units below and click any unit to mark it completed.
        </p>

        <form onSubmit={handleAddTopic} noValidate className="inline-add-topic-form">
          <input
            type="text"
            className={`form-control ${topicError ? 'input-error' : ''}`}
            placeholder="Enter a new topic or unit (e.g. Binary Search Trees)..."
            aria-label="New syllabus unit title"
            value={newTopicTitle}
            onChange={(e) => {
              setNewTopicTitle(e.target.value);
              if (topicError) setTopicError('');
            }}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={15} aria-hidden="true" />
            <span>Add Unit</span>
          </button>
        </form>

        {topicError && (
          <p className="field-error-message topic-inline-error" role="alert">
            {topicError}
          </p>
        )}

        {subject.topics.length === 0 ? (
          <div className="empty-box-compact">
            <p>No syllabus units added yet for this subject.</p>
          </div>
        ) : (
          <div className="topics-list-simple">
            {subject.topics.map((topic, index) => (
              <TopicRow
                key={topic.id}
                topic={topic}
                index={index}
                onToggle={handleToggleTopic}
                onDelete={handleDeleteTopic}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentSubjectDetail;
