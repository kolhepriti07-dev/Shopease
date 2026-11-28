import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { authClient, safeRedirect, useSession } from '../lib/authClient.js';
import { useStore } from '../context/StoreContext.jsx';

/** Sign-in and sign-up share one form; `mode` is "login" or "register". */
export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const navigate = useNavigate();
  const { notify } = useStore();
  const { data: session, isPending } = useSession();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!isPending && session) return <Navigate to={redirect} replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const otherLink = `${isRegister ? '/login' : '/register'}${
    redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''
  }`;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (isRegister && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    const { error } = isRegister
      ? await authClient.signUp.email({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        })
      : await authClient.signIn.email({
          email: form.email.trim(),
          password: form.password,
          rememberMe: true,
        });
    setBusy(false);

    if (error) {
      setError(
        error.status === 429
          ? 'Too many attempts. Please wait a minute and try again.'
          : error.message || 'Something went wrong. Please try again.'
      );
      return;
    }
    notify(isRegister ? 'Welcome to ShopEase!' : 'Signed in');
    navigate(redirect, { replace: true });
  };

  return (
    <div className="auth-card">
      <h1>{isRegister ? 'Create your account' : 'Sign in'}</h1>
      <p className="muted">
        {isRegister ? 'Already have an account? ' : 'New to ShopEase? '}
        <Link to={otherLink} className="text-link">
          {isRegister ? 'Sign in' : 'Create an account'}
        </Link>
      </p>

      <form onSubmit={submit} className="auth-form">
        {isRegister && (
          <label className="field">
            <span>Name</span>
            <input value={form.name} onChange={set('name')} autoComplete="name" required maxLength={100} />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={form.password}
            onChange={set('password')}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            minLength={isRegister ? 8 : undefined}
            required
          />
          {isRegister && <small className="muted">At least 8 characters</small>}
        </label>

        {error && <div className="alert" role="alert">{error}</div>}

        <button className="btn block" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
