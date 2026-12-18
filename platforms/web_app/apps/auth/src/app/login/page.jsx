'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';

export default function LoginPage() {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = new FormData(event.currentTarget);
    
    console.log('Attempting login with:', form.get('email'));
    
    const result = await signIn('credentials', {
      email: form.get('email'),
      password: form.get('password'),
      redirect: false,
    });
    
    console.log('Login result:', result);
    
    if (result?.code === 'account-deactivated') {
      setError('This account has been deactivated after three incorrect password attempts. Contact an administrator to restore access.');
    } else if (result?.error) {
      setError('Email or password is incorrect.');
    } else if (result?.ok) {
      window.location.assign('/');
    } else {
      setError('Login failed. Please try again.');
    }
    setPending(false);
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f4f8f6', fontFamily: 'sans-serif' }}>
      <form onSubmit={submit} style={{ width: 'min(390px, 100%)', padding: 28, border: '1px solid #e0eae5', borderRadius: 8, background: 'white' }}>
        <p style={{ margin: '0 0 6px', color: '#14786d', fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>AFYA KAKUMA</p>
        <h1 style={{ margin: '0 0 22px', color: '#203d38', fontSize: 24 }}>Staff sign in</h1>
        {error && <p role="alert" style={{ color: '#a54136', fontSize: 13 }}>{error}</p>}
        <label style={{ display: 'block', marginBottom: 14, color: '#405752', fontSize: 13 }}>Email<input name="email" type="email" autoComplete="username" required style={inputStyle} /></label>
        <label style={{ display: 'block', marginBottom: 20, color: '#405752', fontSize: 13 }}>Password<input name="password" type="password" autoComplete="current-password" required style={inputStyle} /></label>
        <button type="submit" disabled={pending} style={{ width: '100%', height: 42, border: 0, borderRadius: 5, color: 'white', background: '#087f78', fontWeight: 700 }}>{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}

const inputStyle = { display: 'block', width: '100%', height: 40, marginTop: 6, padding: '0 10px', border: '1px solid #d7e2dd', borderRadius: 4, fontSize: 14 };
