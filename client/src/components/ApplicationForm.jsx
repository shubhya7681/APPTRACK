import { useState } from 'react';
import FormField from './FormField.jsx';
import Alert from './Alert.jsx';
import { STATUSES, JOB_TYPES, WORK_MODES } from '../utils/constants.js';
import { validateApplication, fieldErrorsFromApi } from '../utils/validation.js';
import { toDateInput } from '../utils/format.js';

const EMPTY = {
  company: '',
  role: '',
  status: 'applied',
  jobType: 'internship',
  workMode: 'onsite',
  location: '',
  jobUrl: '',
  stipend: '',
  appliedDate: '',
  deadline: '',
  notes: '',
};

function toFormValues(application) {
  if (!application) return EMPTY;
  return Object.fromEntries(
    Object.keys(EMPTY).map((key) => {
      const value = application[key];
      if (key === 'appliedDate' || key === 'deadline') return [key, toDateInput(value)];
      return [key, value ?? EMPTY[key]];
    })
  );
}

export default function ApplicationForm({ initial, onSubmit, submitLabel = 'Save', onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clientErrors = validateApplication(values);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...values, company: values.company.trim(), role: values.role.trim(), jobUrl: values.jobUrl.trim() };
      await onSubmit(payload);
    } catch (err) {
      setErrors(fieldErrorsFromApi(err.details));
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  const input = (name, props = {}) => (a11y) => (
    <input name={name} value={values[name]} onChange={handleChange} {...a11y} {...props} />
  );
  const select = (name, options) => (a11y) => (
    <select name={name} value={values[name]} onChange={handleChange} {...a11y}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <Alert>{formError}</Alert>

      <div className="form-grid">
        <FormField id="company" label="Company" error={errors.company} required>
          {input('company', { placeholder: 'e.g. Frigga Cloud', autoFocus: !initial })}
        </FormField>
        <FormField id="role" label="Role" error={errors.role} required>
          {input('role', { placeholder: 'e.g. Software Developer Intern' })}
        </FormField>
        <FormField id="status" label="Status" error={errors.status}>
          {select('status', STATUSES)}
        </FormField>
        <FormField id="jobType" label="Job type" error={errors.jobType}>
          {select('jobType', JOB_TYPES)}
        </FormField>
        <FormField id="workMode" label="Work mode" error={errors.workMode}>
          {select('workMode', WORK_MODES)}
        </FormField>
        <FormField id="location" label="Location" error={errors.location}>
          {input('location', { placeholder: 'e.g. Pune' })}
        </FormField>
        <FormField id="stipend" label="Stipend / salary" error={errors.stipend}>
          {input('stipend', { placeholder: 'e.g. 15,000/month' })}
        </FormField>
        <FormField id="jobUrl" label="Job link" error={errors.jobUrl}>
          {input('jobUrl', { type: 'url', placeholder: 'https://…' })}
        </FormField>
        <FormField
          id="appliedDate"
          label="Applied on"
          error={errors.appliedDate}
          hint="Left empty, it is set to today once the status is past Wishlist."
        >
          {input('appliedDate', { type: 'date' })}
        </FormField>
        <FormField id="deadline" label="Next deadline" error={errors.deadline} hint="OA, interview or application deadline.">
          {input('deadline', { type: 'date' })}
        </FormField>
      </div>

      <FormField id="notes" label="Notes" error={errors.notes} hint={`${values.notes.length}/2000`}>
        {(a11y) => (
          <textarea
            name="notes"
            rows={4}
            value={values.notes}
            onChange={handleChange}
            placeholder="Referral, interview topics, contacts…"
            {...a11y}
          />
        )}
      </FormField>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
