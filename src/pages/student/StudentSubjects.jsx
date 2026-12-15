import React, { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Plus, Trash2, ArrowRight, Search, X } from 'lucide-react';
import { useSubjects } from '../../hooks/useSubjects';
import FormField from '../../components/common/FormField';

export function StudentSubjects() {
  const { subjects, addSubject, removeSubject } = useSubjects();

  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    instructor: '',
    credits: '3',
    description: '',
    topicsText: ''
  });
  const [errors, setErrors] = useState({});

  const validateSubjectForm = useCallback(() => {
    const errs = {};
    const cleanCode = formData.code.trim().toUpperCase();
    const cleanName = formData.name.trim();
    const creditsNum = Number(formData.credits);

    if (!cleanCode) {
      errs.code = 'Subject code is required (e.g. CS-301).';
    } else if (cleanCode.length < 2) {
      errs.code = 'Subject code must be at least 2 characters.';
    } else if (subjects.some((s) => s.code.toUpperCase() === cleanCode)) {
      errs.code = `Subject code "${cleanCode}" already exists.`;
    }

    if (!cleanName) {
      errs.name = 'Subject title is required.';
    } else if (cleanName.length < 2) {
      errs.name = 'Subject title must be at least 2 characters.';
    }

    if (
      formData.credits === '' ||
      !Number.isFinite(creditsNum) ||
      !Number.isInteger(creditsNum) ||
      creditsNum < 1 ||
      creditsNum > 10
    ) {
      errs.credits = 'Credits must be a whole number between 1 and 10.';
    }

    return errs;
  }, [formData, subjects]);

  const handleFormChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  }, []);

  const handleCreateSubject = (e) => {
    e.preventDefault();
    const errs = validateSubjectForm();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    // Parse optional user-entered units (one per line), deduplicating blank lines
    const parsedTopics = formData.topicsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((title, idx) => ({
        id: `t-${Date.now()}-${idx}`,
        title,
        completed: false
      }));

    addSubject({
      code: formData.code,
      name: formData.name,
      instructor: formData.instructor,
      credits: formData.credits,
      description: formData.description,
      topics: parsedTopics
    });

    setFormData({
      code: '',
      name: '',
      instructor: '',
      credits: '3',
      description: '',
      topicsText: ''
    });
    setErrors({});
    setIsAddModalOpen(false);
  };

  const handleRemoveSubject = useCallback(
    (subjectId) => {
      removeSubject(subjectId);
    },
    [removeSubject]
  );

  const filteredSubjects = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return subjects;
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(query) ||
        s.code.toLowerCase().includes(query) ||
        (s.instructor || '').toLowerCase().includes(query)
    );
  }, [subjects, searchTerm]);

  return (
    <div className="page-simple-container">
      {/* Header Bar */}
      <div className="page-simple-header">
        <div>
          <h2>My Subjects</h2>
          <p>Add your own subjects and track syllabus progress dynamically.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setIsAddModalOpen(true)}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      {subjects.length > 0 && (
        <div className="search-bar-simple">
          <div className="search-box-wrap">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="text"
              className="search-input-field"
              placeholder="Search by code, title, or instructor..."
              aria-label="Search subjects"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="btn-clear-search"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="search-count-label">
            {filteredSubjects.length} of {subjects.length} Subjects
          </span>
        </div>
      )}

      {/* Subjects Grid */}
      {subjects.length === 0 ? (
        <div className="empty-box-simple">
          <BookOpen size={36} className="text-muted" aria-hidden="true" />
          <h3>No Subjects Added Yet</h3>
          <p>Only the subjects you add will appear here. Click below to add your first subject.</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add First Subject</span>
          </button>
        </div>
      ) : (
        <div className="subjects-simple-grid">
          {filteredSubjects.map((subject) => {
            const completedTopics = subject.topics.filter((t) => t.completed).length;
            const totalTopics = subject.topics.length;

            return (
              <article key={subject.id} className="subject-box-card">
                <div className="subject-card-head">
                  <span className="code-badge">{subject.code}</span>
                  <span className="credits-text">{subject.credits} Credits</span>
                </div>

                <h3>{subject.name}</h3>
                {subject.instructor && (
                  <p className="instructor-sub">Instructor: {subject.instructor}</p>
                )}
                {subject.description && (
                  <p className="subject-desc-short">{subject.description}</p>
                )}

                {/* Progress */}
                <div className="subject-progress-box">
                  <div className="progress-text-row">
                    <span>Syllabus Progress</span>
                    <strong>{subject.progress}%</strong>
                  </div>
                  <div className="progress-bar-simple">
                    <div
                      className="progress-bar-inner"
                      style={{ width: `${subject.progress}%` }}
                    ></div>
                  </div>
                  <span className="topics-subtext">
                    {totalTopics === 0
                      ? 'No syllabus units added yet'
                      : `${completedTopics} of ${totalTopics} units completed`}
                  </span>
                </div>

                {/* Actions */}
                <div className="subject-actions-row">
                  <Link
                    to={`/student/subjects/${subject.id}`}
                    className="btn btn-primary btn-xs"
                  >
                    <span>Manage Syllabus</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    className="btn-delete-plain"
                    onClick={() => handleRemoveSubject(subject.id)}
                    title={`Remove ${subject.name}`}
                    aria-label={`Remove ${subject.name}`}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {subjects.length > 0 && filteredSubjects.length === 0 && (
        <div className="empty-box-simple">
          <p>No subjects found matching &quot;{searchTerm}&quot;.</p>
        </div>
      )}

      {/* Add Subject Modal */}
      {isAddModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsAddModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-subject-modal-title"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="add-subject-modal-title">Add New Subject</h3>
              <button
                type="button"
                className="btn-close"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateSubject} noValidate>
              <div className="modal-body">
                <FormField
                  id="code"
                  name="code"
                  label="Subject Code"
                  placeholder="e.g. CS-301"
                  value={formData.code}
                  onChange={handleFormChange}
                  error={errors.code}
                  maxLength={20}
                  required
                />

                <FormField
                  id="name"
                  name="name"
                  label="Subject Title"
                  placeholder="e.g. Data Structures"
                  value={formData.name}
                  onChange={handleFormChange}
                  error={errors.name}
                  maxLength={80}
                  required
                />

                <div className="form-grid-2col">
                  <FormField
                    id="instructor"
                    name="instructor"
                    label="Instructor Name (Optional)"
                    placeholder="e.g. Prof. Sharma"
                    value={formData.instructor}
                    onChange={handleFormChange}
                    maxLength={60}
                  />

                  <FormField
                    id="credits"
                    name="credits"
                    label="Credits"
                    type="number"
                    min={1}
                    max={10}
                    step={1}
                    value={formData.credits}
                    onChange={handleFormChange}
                    error={errors.credits}
                    required
                  />
                </div>

                <FormField
                  id="description"
                  name="description"
                  label="Short Description (Optional)"
                  type="textarea"
                  placeholder="Optional summary of this subject..."
                  value={formData.description}
                  onChange={handleFormChange}
                  rows={2}
                  maxLength={240}
                />

                <FormField
                  id="topicsText"
                  name="topicsText"
                  label="Syllabus Units / Topics (Optional — one per line)"
                  type="textarea"
                  placeholder={"Arrays & Linked Lists\nTrees & Graphs\nDynamic Programming"}
                  value={formData.topicsText}
                  onChange={handleFormChange}
                  rows={3}
                  helpText="You can also add or remove units later inside the subject page."
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentSubjects;
