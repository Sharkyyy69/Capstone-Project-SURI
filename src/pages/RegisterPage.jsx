import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import useAuthStore from '../store/useAuthStore';
import BackButton from '../components/BackButton';
import AuthLayout, { Notice, linkButton, primaryButton } from '../components/AuthLayout';
import FormField, { PasswordToggle } from '../components/FormField';
import {
  NAME_CHARS_ERROR,
  NAME_MAX,
  PASSWORD_HINT,
  PASSWORD_MAX,
  normalizeEmail,
  normalizeName,
  stripInvalidNameChars,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
} from '../../shared/validation.js';

const FIELDS = ['name', 'email', 'password', 'confirmPassword'];

const validators = {
  name: (form) => validateName(form.name),
  email: (form) => validateEmail(form.email),
  password: (form) => validatePassword(form.password),
  confirmPassword: (form) => validateConfirmPassword(form.password, form.confirmPassword),
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [verificationCode, setVerificationCode] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [stage, setStage] = useState('form');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      navigate('/dashboard', { replace: true });
    }
  }, [token, navigate]);

  const handleChange = (event) => {
    const { name, value: raw } = event.target;
    const value = name === 'name' ? stripInvalidNameChars(raw) : raw;
    const nextForm = { ...form, [name]: value };

    setForm(nextForm);
    setError('');
    setFieldErrors((current) => {
      const next = { ...current };
      if (value !== raw) {
        next.name = NAME_CHARS_ERROR;
      } else if (current[name]) {
        // Re-check live once a field has shown an error, so it clears as soon as it's fixed.
        next[name] = validators[name](nextForm);
      }
      if (name === 'password' && current.confirmPassword) {
        next.confirmPassword = validators.confirmPassword(nextForm);
      }
      return next;
    });
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    if (!form[name]) return; // don't nag about empty fields until submit
    setFieldErrors((current) => ({ ...current, [name]: validators[name](form) }));
  };

  // Used by both "Continue" and "Resend code".
  const requestVerificationCode = async (fallbackMessage) => {
    setLoading(true);
    setError('');
    setInfo('');

    try {
      const { data } = await api.post('/auth/register', {
        name: normalizeName(form.name),
        email: normalizeEmail(form.email),
        password: form.password,
      });
      setPendingEmail(data.email);
      return data;
    } catch (err) {
      // Show server-side problems next to the field they belong to; fall back to the banner.
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && stage === 'form') {
        setFieldErrors((current) => ({ ...current, ...serverErrors }));
      } else {
        setError(err.response?.data?.message || fallbackMessage);
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    const errors = Object.fromEntries(FIELDS.map((field) => [field, validators[field](form)]));
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    const data = await requestVerificationCode('Unable to create account.');
    if (data) {
      setStage('verification');
      setInfo('A 6-digit verification code has been sent to your email.');
    }
  };

  const handleResend = async () => {
    const data = await requestVerificationCode('Unable to resend verification code.');
    if (data) {
      setInfo('A new verification code has been sent to your email.');
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post('/auth/verify-registration', {
        email: pendingEmail,
        code: verificationCode.trim(),
      });

      // Account created — send to login with a success message
      navigate('/login', { replace: true, state: { registered: true, email: pendingEmail } });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to verify your account.');
    } finally {
      setLoading(false);
    }
  };

  const passwordType = showPassword ? 'text' : 'password';

  return (
    <AuthLayout
      title={stage === 'verification' ? 'Check your email' : 'Create an account'}
      subtitle={stage === 'verification' ? `Enter the 6-digit code we sent to ${pendingEmail}.` : 'It takes a minute. You will need access to your email.'}
      back={<BackButton to="/login" label="Sign in" />}
      footer={(
        <p>
          Already have an account? <Link to="/login" className={linkButton}>Sign in</Link>
        </p>
      )}
    >
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="success">{info}</Notice>}

      {stage === 'form' ? (
        <form onSubmit={handleRegister} className="space-y-4" noValidate>
          <FormField
            type="text"
            name="name"
            label="Full name"
            value={form.name}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="name"
            maxLength={NAME_MAX}
            error={fieldErrors.name}
          />
          <FormField
            type="email"
            name="email"
            label="Email"
            value={form.email}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="email"
            error={fieldErrors.email}
          />
          <FormField
            type={passwordType}
            name="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            error={fieldErrors.password}
            hint={PASSWORD_HINT}
            trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />}
          />
          <FormField
            type={passwordType}
            name="confirmPassword"
            label="Type the password again"
            value={form.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            error={fieldErrors.confirmPassword}
          />
          <button type="submit" disabled={loading} className={primaryButton}>
            {loading ? 'Sending code…' : 'Continue'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <FormField
            type="text"
            name="verificationCode"
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={verificationCode}
            onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputClassName="text-center text-2xl font-bold tracking-[0.5em]"
            required
          />
          <button type="submit" disabled={loading} className={primaryButton}>
            {loading ? 'Checking code…' : 'Create account'}
          </button>
          <button type="button" onClick={handleResend} className={`${linkButton} block w-full text-center`}>
            Send a new code
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
