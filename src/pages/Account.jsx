import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authClient, useSession } from '../lib/authClient.js';
import { useStore } from '../context/StoreContext.jsx';
import { clearLocalUserData } from '../lib/signOut.js';

function describeDevice(ua = '') {
  const browser =
    /Edg\//.test(ua) ? 'Edge' :
    /OPR\//.test(ua) ? 'Opera' :
    /Chrome\//.test(ua) ? 'Chrome' :
    /Firefox\//.test(ua) ? 'Firefox' :
    /Safari\//.test(ua) ? 'Safari' :
    /curl|node|undici/i.test(ua) ? 'Script / API client' : 'Unknown browser';
  const os =
    /Windows/.test(ua) ? 'Windows' :
    /Android/.test(ua) ? 'Android' :
    /iPhone|iPad/.test(ua) ? 'iOS' :
    /Mac OS X/.test(ua) ? 'macOS' :
    /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} on ${os}` : browser;
}

const fmt = (d) => new Date(d).toLocaleString();

export default function Account() {
  const { data: current } = useSession();
  const { notify } = useStore();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState(null);
  const [sessionsError, setSessionsError] = useState(null);

  const loadSessions = useCallback(async () => {
    const { data, error } = await authClient.listSessions();
    if (error) setSessionsError(error.message);
    else setSessions([...data].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  if (!current) return null;
  const { user, session } = current;

  const revoke = async (s) => {
    const { error } = await authClient.revokeSession({ token: s.token });
    if (error) return notify(error.message);
    notify('Device signed out');
    loadSessions();
  };

  const revokeOthers = async () => {
    const { error } = await authClient.revokeOtherSessions();
    if (error) return notify(error.message);
    notify('Signed out of all other devices');
    loadSessions();
  };

  const signOut = async () => {
    await authClient.signOut();
    clearLocalUserData();
    notify('Signed out');
    navigate('/');
  };

  const others = sessions?.filter((s) => s.id !== session.id) ?? [];

  return (
    <>
      <h1>Your account</h1>
      <div className="account-grid">
        <ProfileCard user={user} notify={notify} />
        <PasswordCard notify={notify} onDone={loadSessions} />

        <section className="panel span-2">
          <div className="panel-head">
            <h2>Active sessions</h2>
            {others.length > 0 && (
              <button className="btn ghost" onClick={revokeOthers}>Sign out all other devices</button>
            )}
          </div>
          <p className="muted small">
            Devices currently signed in to your account. Sessions expire after 7 days without use.
          </p>
          {sessionsError ? (
            <div className="alert">{sessionsError}</div>
          ) : !sessions ? (
            <p className="muted">Loading…</p>
          ) : (
            <ul className="session-list">
              {sessions.map((s) => {
                const isCurrent = s.id === session.id;
                return (
                  <li key={s.id} className="session">
                    <div>
                      <strong>{describeDevice(s.userAgent)}</strong>
                      {isCurrent && <span className="pill">This device</span>}
                      <div className="muted small">
                        {s.ipAddress ? `${s.ipAddress} · ` : ''}Signed in {fmt(s.createdAt)} · Expires {fmt(s.expiresAt)}
                      </div>
                    </div>
                    {isCurrent ? (
                      <button className="btn outline" onClick={signOut}>Sign out</button>
                    ) : (
                      <button className="btn ghost" onClick={() => revoke(s)}>Sign out device</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function ProfileCard({ user, notify }) {
  const [name, setName] = useState(user.name);
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === user.name) return;
    setBusy(true);
    const { error } = await authClient.updateUser({ name: name.trim() });
    setBusy(false);
    notify(error ? error.message : 'Name updated');
  };

  return (
    <section className="panel">
      <h2>Profile</h2>
      <form onSubmit={save} className="auth-form">
        <label className="field">
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </label>
        <label className="field">
          <span>Email</span>
          <input value={user.email} disabled />
        </label>
        <p className="muted small">Member since {new Date(user.createdAt).toLocaleDateString()}</p>
        <button className="btn" disabled={busy || !name.trim() || name.trim() === user.name}>
          Save
        </button>
      </form>
    </section>
  );
}

function PasswordCard({ notify, onDone }) {
  const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.newPassword.length < 8) return setError('New password must be at least 8 characters.');
    if (form.newPassword !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    const { error } = await authClient.changePassword({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
      revokeOtherSessions: true, // a password change signs out every other device
    });
    setBusy(false);
    if (error) return setError(error.message || 'Could not change password.');
    setForm(EMPTY);
    notify('Password changed. Other devices were signed out.');
    onDone();
  };

  return (
    <section className="panel">
      <h2>Change password</h2>
      <form onSubmit={submit} className="auth-form">
        <label className="field">
          <span>Current password</span>
          <input type="password" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" required />
        </label>
        <label className="field">
          <span>New password</span>
          <input type="password" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" required />
        </label>
        <label className="field">
          <span>Confirm new password</span>
          <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" required />
        </label>
        {error && <div className="alert" role="alert">{error}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
    </section>
  );
}
