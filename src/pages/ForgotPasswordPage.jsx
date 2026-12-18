import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import BackButton from '../components/BackButton';
import AuthLayout, { Notice, primaryButton } from '../components/AuthLayout';
import FormField from '../components/FormField';
import {
  PASSWORD_HINT,
  PASSWORD_MAX,
  collectErrors,
  normalizeEmail,
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from '../../shared/validation.js';

const initialForm = {
  email: '',
  code: '',
  password: '',
  confirmPassword: '',
};

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [step, setStep] = useState('request');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  };

  // Validates locally first; returns false (and shows the errors) if anything is wrong.
  const checkFields = (checks) => {
    const errors = collectErrors(checks);
    setFieldErrors(errors || {});
    return !errors;
  };

  const handleRequestCode = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!checkFields({ email: validateEmail(form.email) })) return;

    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', {
        email: normalizeEmail(form.email),
      });

      setMessage(
        data.message,
      );
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send the reset code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    const valid = checkFields({
      code: form.code.trim() ? '' : 'Enter the reset code from your email.',
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    });
    if (!valid) return;

    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: normalizeEmail(form.email),
        code: form.code.trim(),
        password: form.password,
      });

      setMessage(data.message);
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset your password.');
    } finally {
      setIsLoading(false);
    }
  };

  const showRequestForm = step === 'request';

  return (
    <AuthLayout
      title={showRequestForm ? 'Reset your password' : 'Choose a new password'}
      subtitle={showRequestForm ? 'Enter your email and we will send you a reset code.' : 'Enter the code from your email, then your new password.'}
      back={<BackButton to="/login" label="Sign in" />}
    >
      {error && <Notice>{error}</Notice>}
      {message && <Notice tone="success">{message}</Notice>}

      {showRequestForm ? (
        <form onSubmit={handleRequestCode} className="space-y-4" noValidate>
          <FormField
            type="email"
            name="email"
            label="Email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            error={fieldErrors.email}
          />
          <button type="submit" disabled={isLoading} className={primaryButton}>
            {isLoading ? 'Sending…' : 'Send reset code'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
          <FormField
            type="text"
            name="code"
            label="Reset code"
            inputMode="numeric"
            value={form.code}
            onChange={handleChange}
            autoComplete="one-time-code"
            error={fieldErrors.code}
          />
          <FormField
            type="password"
            name="password"
            label="New password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            error={fieldErrors.password}
            hint={PASSWORD_HINT}
          />
          <FormField
            type="password"
            name="confirmPassword"
            label="Type the new password again"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            error={fieldErrors.confirmPassword}
          />
          <button type="submit" disabled={isLoading} className={primaryButton}>
            {isLoading ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
