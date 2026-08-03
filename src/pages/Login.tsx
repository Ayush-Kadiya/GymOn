import { useState, type FormEvent } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { user, loading } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to="/me" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setInfo('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.');
    if (password.length < 6) return setErr('Password must be at least 6 characters.');
    setBusy(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) setInfo('Account created. You can sign in now.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const demo = async () => {
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: 'demo@gymon.com', password: 'password123' });
    if (error) setErr(error.message);
    setBusy(false);
  };

  return (
    <div className="grid min-h-[calc(100vh-80px)] lg:grid-cols-2">
      <div className="grain relative hidden overflow-hidden border-r-4 border-bone lg:block">
        <img src="/seed/snap3.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-12">
          <Flame className="h-14 w-14 text-volt" />
          <p className="mt-6 font-display text-8xl leading-[0.85] tracking-tight">
            EARN<br />YOUR<br /><span className="text-volt">STREAK.</span>
          </p>
          <p className="mt-6 max-w-sm font-mono text-xs leading-relaxed tracking-widest text-bone/60">
            MEMBERS ONLY BEYOND THIS DOOR. LOG IN TO SNAP, COMPETE AND CLIMB THE BOARD.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-16 sm:px-10">
        <div className="w-full max-w-md">
          <Link to="/" className="font-mono text-[10px] tracking-[0.4em] text-volt">← BACK TO FLOOR</Link>
          <h1 className="mt-5 font-display text-7xl leading-none tracking-tight">
            {isSignUp ? 'JOIN' : 'BACK IN'}<br />
            <span className="text-volt">{isSignUp ? 'GYMON' : 'AT GYMON'}</span>
          </h1>

          <form onSubmit={submit} className="mt-10 space-y-4">
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">EMAIL</label>
              <input className="field" type="email" value={email} placeholder="you@email.com"
                onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">PASSWORD</label>
              <input className="field" type="password" value={password} placeholder="min 6 characters"
                onChange={(e) => setPassword(e.target.value)} />
            </div>
            {err && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{err}</p>}
            {info && <p className="border-2 border-volt bg-volt/10 p-3 font-mono text-[11px] text-volt">{info}</p>}
            <button type="submit" disabled={busy} className="btn-volt w-full justify-center text-sm">
              {busy ? 'WORKING…' : isSignUp ? 'CREATE MEMBERSHIP' : 'SIGN IN'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <span className="h-1 flex-1 bg-bone/20" />
            <span className="font-mono text-[10px] tracking-[0.3em] text-bone/40">OR</span>
            <span className="h-1 flex-1 bg-bone/20" />
          </div>

          <button onClick={() => signInWithGoogle('GymOn')} className="btn-outline w-full justify-center text-sm">
            CONTINUE WITH GOOGLE
          </button>
          <button onClick={demo} disabled={busy} className="mt-3 w-full border-2 border-volt/50 py-3 font-mono text-[11px] tracking-[0.25em] text-volt hover:bg-volt hover:text-ink">
            USE DEMO MEMBER (demo@gymon.com)
          </button>

          <p className="mt-8 font-mono text-[11px] tracking-widest text-bone/50">
            {isSignUp ? 'ALREADY A MEMBER?' : 'NO MEMBERSHIP YET?'}{' '}
            <button onClick={() => { setIsSignUp(!isSignUp); setErr(''); setInfo(''); }} className="text-volt underline decoration-2 underline-offset-4">
              {isSignUp ? 'SIGN IN' : 'SIGN UP'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
