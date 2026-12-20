import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';
import { validateLogin, validateRegister, fieldErrorsFromApi } from '../utils/validation.js';

function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((errs) => ({ ...errs, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clientErrors = isRegister ? validateRegister(values) : validateLogin(values);
    if (Object.keys(clientErrors).length) return setErrors(clientErrors);

    setSubmitting(true);
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setErrors(fieldErrorsFromApi(err.details));
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  const field = (name, label, type = 'text', extra = {}) => (
    <FormField id={name} label={label} error={errors[name]} hint={extra.hint}>
      {(a11y) => (
        <input
          name={name}
          type={type}
          value={values[name]}
          onChange={handleChange}
          autoComplete={extra.autoComplete}
          {...a11y}
        />
      )}
    </FormField>
  );

  return (
    <div className="auth-page">
      <div className="auth-intro">
        <h1>
          App<span>Track</span>
        </h1>
        <p>Every internship and job application in one place, from wishlist to offer, with deadlines you won't miss.</p>
      </div>
      <form className="card form auth-card" onSubmit={handleSubmit} noValidate>
        <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
        <Alert>{formError}</Alert>
        {isRegister && field('name', 'Name', 'text', { autoComplete: 'name' })}
        {field('email', 'Email', 'email', { autoComplete: 'email' })}
        {field('password', 'Password', 'password', {
          autoComplete: isRegister ? 'new-password' : 'current-password',
          hint: isRegister ? 'At least 8 characters, with a letter and a number.' : undefined,
        })}
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
        </button>
        <p className="auth-switch">
          {isRegister ? (
            <>
              Already have an account? <Link to="/login">Log in</Link>
            </>
          ) : (
            <>
              New here? <Link to="/register">Create an account</Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}

export const LoginPage = () => <AuthForm mode="login" />;
export const RegisterPage = () => <AuthForm mode="register" />;
