import React, { useState } from 'react';
import { api } from '../lib/api.js';
import { toast, Icon } from '../ui.jsx';
export function Login({ done, theme }) {
  const token = new URLSearchParams(location.search).get('reset'),
    [forgot, setForgot] = useState(false),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    try {
      if (token) {
        await api('reset', 'POST', { ...body, token });
        toast('Password changed. Sign in now.');
        setTimeout(() => (location.href = '/'), 1500);
      } else if (forgot) {
        toast((await api('forgot', 'POST', body)).message);
        setForgot(false);
      } else {
        const r = await api('login', 'POST', body);
        sessionStorage.token = r.token;
        done(r.user);
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="gate">
      <header className="masthead">
        <img src="/logo.png" alt="College logo" />
        <div>
          <h1>Sangameshwar College, Solapur</h1>
          <p>Autonomous college, accredited by NAAC with ‘A’ grade</p>
        </div>
        {theme}
      </header>
      <main className="campus">
        <img className="mark" src="/logo.png" alt="" />
        <section className="intro">
          <h2>College activity register</h2>
          <p>For department heads and administrators to record and report college activities.</p>
        </section>
        <form onSubmit={submit}>
          <h2>
            {token ? 'Choose a new password' : forgot ? 'Reset your password' : 'Sign in'}
          </h2>
          {!token && (
            <label>
              Username
              <input name="username" autoComplete="username" required />
            </label>
          )}
          {!forgot && (
            <label>
              {token ? 'New password' : 'Password'}
              <span className="pw">
                <input name="password" type={show ? 'text' : 'password'} required />
                <button
                  type="button"
                  className="link"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  onClick={() => setShow(!show)}
                >
                  <Icon n="eye" />
                </button>
              </span>
            </label>
          )}
          <button disabled={busy}>
            {busy
              ? 'Please wait…'
              : token
                ? 'Change password'
                : forgot
                  ? 'Send reset link'
                  : 'Sign in'}
          </button>
          {!token && (
            <button type="button" className="link" onClick={() => setForgot(!forgot)}>
              {forgot ? 'Back to sign in' : 'Forgot password?'}
            </button>
          )}
        </form>
      </main>
      <footer>Sangameshwar College, Solapur - 413 001, Maharashtra</footer>
    </div>
  );
}
