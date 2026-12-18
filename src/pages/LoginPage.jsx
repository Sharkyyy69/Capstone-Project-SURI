import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import useAuthStore from '../store/useAuthStore';
import BackButton from '../components/BackButton';
import AuthLayout, { Notice, linkButton, primaryButton } from '../components/AuthLayout';
import FormField, { PasswordToggle } from '../components/FormField';
import { homePathFor } from '../lib/roles';
import { collectErrors, normalizeEmail, requirePassword, validateEmail } from '../../shared/validation.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, setAuth } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });
  const [stage, setStage] = useState('credentials'); // 'credentials' | 'otp'
  const [pendingEmail, setPendingEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');

  useEffect(() => {
    if (token) navigate(homePathFor(useAuthStore.getState().user), { replace: true });
  }, [token, navigate]);

  // Pre-fill email and show success banner if coming from registration
  const fromRegistration = location.state?.registered;
  const registeredEmail = location.state?.email || '';
  useEffect(() => {
    if (fromRegistration && registeredEmail) {
      setForm((f) => ({ ...f, email: registeredEmail }));
    }
  }, [fromRegistration, registeredEmail]);

  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  };

  // Step 1 — verify credentials, trigger OTP send
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const errors = collectErrors({
      email: validateEmail(form.email),
      password: requirePassword(form.password),
    });
    setFieldErrors(errors || {});
    if (errors) return;

    setLoading(true);
    try {
      await api.post('/auth/login', {
        email: normalizeEmail(form.email),
        password: form.password,
      });
      setPendingEmail(normalizeEmail(form.email));
      setStage('otp');
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors) {
        setFieldErrors(serverErrors);
        if (serverErrors.password) setForm((c) => ({ ...c, password: '' }));
      } else if (!err.response) {
        setError('Cannot reach the server. Check your connection and try again.');
      } else {
        setError(err.response.data?.message || 'Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 2 — verify OTP, receive token
  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if (!otpCode.trim()) { setError('Enter the verification code.'); return; }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/verify-login', {
        email: pendingEmail,
        code: otpCode.trim(),
      });
      setAuth(data.user, data.token, rememberMe);
      navigate(homePathFor(data.user), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/login', {
        email: form.email,
        password: form.password,
      });
      setError('');
    } catch {
      setError('Could not resend the code. Please go back and sign in again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={stage === 'otp' ? 'Enter your code' : 'Sign in'}
      subtitle={stage === 'otp' ? `We sent a 6-digit code to ${pendingEmail}.` : 'Welcome back. Sign in to check products and see your history.'}
      back={<BackButton to="/" label="Home" />}
      footer={(
        <p>
          New to SURI? <Link to="/register" className={linkButton}>Create an account</Link>
        </p>
      )}
    >
      {fromRegistration && stage === 'credentials' && (
        <Notice tone="success">Account created. Sign in with your new email and password.</Notice>
      )}
      {error && <Notice>{error}</Notice>}

      {stage === 'credentials' ? (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField
            type="email"
            name="email"
            label="Email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            error={fieldErrors.email}
          />
          <FormField
            type={showPassword ? 'text' : 'password'}
            name="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            error={fieldErrors.password}
            trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />}
          />

          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-5 w-5 accent-[rgb(var(--leaf))]"
              />
              Stay signed in
            </label>
            <Link to="/forgot-password" className={linkButton}>Forgot password?</Link>
          </div>

          <button type="submit" disabled={loading} className={primaryButton}>
            {loading ? 'Sending code…' : 'Sign in'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <FormField
            type="text"
            name="loginOtp"
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputClassName="text-center text-2xl font-bold tracking-[0.5em]"
          />
          <button type="submit" disabled={loading} className={primaryButton}>
            {loading ? 'Checking code…' : 'Sign in'}
          </button>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => { setStage('credentials'); setOtpCode(''); setError(''); }}
              className="font-semibold text-muted hover:text-ink"
            >
              Use a different email
            </button>
            <button type="button" onClick={handleResendOtp} disabled={loading} className={linkButton}>
              Send a new code
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
