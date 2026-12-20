// Client-side checks mirror the server's rules so users get instant feedback.
// The server still validates everything; these are for convenience only.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRegister({ name, email, password }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test((email ?? '').trim())) errors.email = 'Enter a valid email address';
  if (!password || password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = 'Password must contain a letter and a number';
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL_RE.test((email ?? '').trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateApplication(values) {
  const errors = {};
  if (!values.company?.trim()) errors.company = 'Company is required';
  else if (values.company.trim().length > 100) errors.company = 'Keep it under 100 characters';
  if (!values.role?.trim()) errors.role = 'Role is required';
  else if (values.role.trim().length > 100) errors.role = 'Keep it under 100 characters';
  if (values.jobUrl && !/^https?:\/\/\S+\.\S+/.test(values.jobUrl.trim()))
    errors.jobUrl = 'Link must start with http:// or https://';
  if (values.notes && values.notes.length > 2000) errors.notes = 'Notes can be at most 2000 characters';
  return errors;
}

// Converts server validation details ([{ field, message }]) into { field: message }.
export function fieldErrorsFromApi(details) {
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, { field, message }) => {
    if (field && !acc[field]) acc[field] = message;
    return acc;
  }, {});
}
