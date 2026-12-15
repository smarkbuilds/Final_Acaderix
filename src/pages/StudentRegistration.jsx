import React, { useState, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookOpen, ArrowLeft, ArrowRight, UserCheck } from 'lucide-react';
import FormField from '../components/common/FormField';
import { useAuth } from '../hooks/useAuth';

export function StudentRegistration() {
  const navigate = useNavigate();
  const { loginProfile, savedStudents } = useAuth();

  const [formData, setFormData] = useState({
    fullName: '',
    rollNumber: '',
    academicYear: '',
    instituteName: '',
    mobileNumber: ''
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const yearOptions = useMemo(
    () => [
      { value: '1st Year', label: '1st Year' },
      { value: '2nd Year', label: '2nd Year' },
      { value: '3rd Year', label: '3rd Year' },
      { value: '4th Year', label: '4th Year' }
    ],
    []
  );

  const existingStudent = useMemo(() => {
    const cleanRoll = formData.rollNumber.trim().toUpperCase();
    if (!cleanRoll) return null;
    return savedStudents.find((s) => s.rollNumber === cleanRoll) || null;
  }, [formData.rollNumber, savedStudents]);

  const validateField = (name, value) => {
    let error = '';
    const trimmedVal = typeof value === 'string' ? value.trim() : '';

    switch (name) {
      case 'fullName':
        if (!trimmedVal) {
          error = 'Full name is required.';
        } else if (trimmedVal.length < 2) {
          error = 'Full name must be at least 2 characters.';
        } else if (!/[a-zA-Z]/.test(trimmedVal)) {
          error = 'Full name must include valid letters.';
        }
        break;

      case 'rollNumber':
        if (!trimmedVal) {
          error = 'Roll number is required.';
        } else if (!/^S-[A-Z0-9-]+$/i.test(trimmedVal)) {
          error = 'Roll number must begin with "S-" followed by letters or numbers (e.g. S-101).';
        }
        break;

      case 'academicYear':
        if (!trimmedVal) {
          error = 'Please select your academic year.';
        }
        break;

      case 'instituteName':
        if (!trimmedVal) {
          error = 'Institute name is required.';
        } else if (trimmedVal.length < 3) {
          error = 'Institute name must be at least 3 characters.';
        }
        break;

      case 'mobileNumber': {
        const digitsOnly = trimmedVal.replace(/\D/g, '');
        if (!trimmedVal) {
          error = 'Mobile number is required.';
        } else if (!/^[0-9]{10}$/.test(digitsOnly)) {
          error = 'Please enter a valid 10-digit mobile number.';
        }
        break;
      }

      default:
        break;
    }

    return error;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'rollNumber') {
      setConfirmOverwrite(false);
    }

    if (touched[name]) {
      const fieldError = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: fieldError }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const fieldError = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: fieldError }));
  };

  const handleResumeExisting = () => {
    if (!existingStudent) return;
    loginProfile(existingStudent);
    navigate('/student');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitLockRef.current) return;

    const newErrors = {};
    Object.keys(formData).forEach((field) => {
      const error = validateField(field, formData[field]);
      if (error) newErrors[field] = error;
    });

    setTouched({
      fullName: true,
      rollNumber: true,
      academicYear: true,
      instituteName: true,
      mobileNumber: true
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (existingStudent && !confirmOverwrite) {
      setErrors((prev) => ({
        ...prev,
        rollNumber: `Roll number ${existingStudent.rollNumber} is already registered (${existingStudent.fullName}). Resume that profile below or confirm to update its details.`
      }));
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    loginProfile({
      fullName: formData.fullName.trim(),
      rollNumber: formData.rollNumber.trim().toUpperCase(),
      academicYear: formData.academicYear,
      instituteName: formData.instituteName.trim(),
      mobileNumber: formData.mobileNumber.trim().replace(/\D/g, '')
    });

    navigate('/student');
  };

  return (
    <main className="registration-wrapper">
      <div className="registration-container">
        <div className="registration-header-nav">
          <Link to="/" className="btn-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="registration-card">
          <div className="card-top-header">
            <div className="role-avatar-badge student-avatar">
              <BookOpen size={22} aria-hidden="true" />
            </div>
            <div>
              <h1 className="registration-title">Student Registration</h1>
              <p className="registration-subtitle">
                Enter your details to open your personal student portal.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="registration-form">
            <FormField
              id="fullName"
              name="fullName"
              label="Full Name"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.fullName}
              autoComplete="name"
              maxLength={80}
              required
            />

            <FormField
              id="rollNumber"
              name="rollNumber"
              label="Student Roll Number (Must start with S-)"
              placeholder="e.g. S-101"
              value={formData.rollNumber}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.rollNumber}
              maxLength={24}
              required
              helpText="Must begin with 'S-' followed by your roll identifier."
            />

            {existingStudent && (
              <div className="duplicate-roll-notice" role="status">
                <p>
                  Found existing workspace for <strong>{existingStudent.fullName}</strong> ({existingStudent.rollNumber}).
                </p>
                <div className="duplicate-roll-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={handleResumeExisting}
                  >
                    <UserCheck size={14} aria-hidden="true" />
                    <span>Resume {existingStudent.rollNumber}</span>
                  </button>
                  <label className="overwrite-checkbox-label">
                    <input
                      type="checkbox"
                      checked={confirmOverwrite}
                      onChange={(e) => {
                        setConfirmOverwrite(e.target.checked);
                        if (e.target.checked) {
                          setErrors((prev) => ({ ...prev, rollNumber: '' }));
                        }
                      }}
                    />
                    <span>Update profile details instead</span>
                  </label>
                </div>
              </div>
            )}

            <div className="form-grid-2col">
              <FormField
                id="academicYear"
                name="academicYear"
                label="Academic Year"
                type="select"
                placeholder="-- Select Year --"
                options={yearOptions}
                value={formData.academicYear}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.academicYear}
                required
              />

              <FormField
                id="mobileNumber"
                name="mobileNumber"
                label="Mobile Number"
                type="tel"
                placeholder="10-digit mobile number"
                value={formData.mobileNumber}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.mobileNumber}
                autoComplete="tel"
                maxLength={15}
                required
              />
            </div>

            <FormField
              id="instituteName"
              name="instituteName"
              label="College / Institute Name"
              placeholder="Enter your college or institute name"
              value={formData.instituteName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.instituteName}
              maxLength={120}
              required
            />

            <div className="form-submit-row">
              <button
                type="submit"
                className="btn btn-primary full-width"
                disabled={isSubmitting}
              >
                <span>{isSubmitting ? 'Opening Workspace...' : 'Enter Student Dashboard'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

export default StudentRegistration;
