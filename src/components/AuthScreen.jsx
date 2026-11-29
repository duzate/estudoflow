import React, { useState } from 'react';
import { BookOpen, LoaderCircle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabase.js';

export default function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) {
        setMessage('Conta criada. Confirme seu e-mail para entrar.');
      }
    } catch (error) {
      setMessage(error.message || 'Não foi possível autenticar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card glass-panel">
        <div className="auth-mark"><BookOpen size={25} /></div>
        <h1>Estudo<span>Flow</span></h1>
        <p className="auth-subtitle">Entre para manter seus estudos sincronizados.</p>
        {!isSupabaseConfigured ? (
          <div className="auth-message" role="alert">
            Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env.local</code> e na Vercel.
          </div>
        ) : (
          <form onSubmit={submit} className="auth-form">
            <label>E-mail<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Senha<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {message && <p className="auth-message" role="status">{message}</p>}
            <button className="btn btn-primary auth-submit" disabled={busy}>
              {busy && <LoaderCircle size={16} className="auth-spinner" />}
              {mode === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
            <button type="button" className="auth-switch" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>
              {mode === 'login' ? 'Ainda não tem conta? Criar conta' : 'Já tem conta? Entrar'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
