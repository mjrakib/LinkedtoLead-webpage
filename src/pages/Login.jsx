import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store';
import { Zap, ArrowRight } from 'lucide-react';

function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name:'', email:'', password:'' });
  const [err,  setErr]  = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault(); setErr(''); setLoading(true);
    try {
      if (isLogin) { await login(form.email, form.password); navigate('/dashboard'); }
      else {
        await register(form.email, form.password, form.name);
        setErr('✓ Check your email to confirm your account, then sign in.');
        setLoading(false); return;
      }
    } catch(e) { setErr(e.message || 'Something went wrong.'); }
    setLoading(false);
  }
  const f = k => e => setForm(p=>({...p,[k]:e.target.value}));

  return (
    <div className="min-h-screen bg-[#0F0F14] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"/>

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-indigo-500/30">
            <Zap size={24} className="text-white" fill="white"/>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1" style={{fontFamily:'Space Grotesk'}}>LinkedtoLead</h1>
          <p className="text-gray-500 text-sm">Turn LinkedIn into a Lead Machine</p>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-bold text-white mb-1">{isLogin?'Welcome back':'Get started free'}</h2>
          <p className="text-gray-500 text-xs mb-5">{isLogin?'Sign in to your workspace':'No credit card required'}</p>

          <form onSubmit={submit} className="space-y-3">
            {!isLogin && (
              <div><label className="lbl">Full Name</label>
                <input className="inp" type="text" placeholder="Rahim Hossain" value={form.name} onChange={f('name')} required/>
              </div>
            )}
            <div><label className="lbl">Email</label>
              <input className="inp" type="email" placeholder="you@email.com" value={form.email} onChange={f('email')} required/>
            </div>
            <div><label className="lbl">Password</label>
              <input className="inp" type="password" placeholder="••••••••" value={form.password} onChange={f('password')} required minLength={6}/>
            </div>
            {err && <p className={`text-xs ${err.startsWith('✓')?'text-emerald-400':'text-red-400'}`}>{err}</p>}
            <button type="submit" disabled={loading}
              className="btn btn-pri w-full justify-center py-2.5 mt-1">
              {loading ? <span className="thinking-dots"><span>.</span><span>.</span><span>.</span></span>
                       : <>{isLogin?'Sign In':'Create Account'} <ArrowRight size={14}/></>}
            </button>
          </form>
          <p className="text-center text-xs text-gray-600 mt-4">
            {isLogin ? <>No account? <Link to="/register" className="text-indigo-400 font-semibold hover:text-indigo-300">Sign up free</Link></>
                     : <>Already have an account? <Link to="/login" className="text-indigo-400 font-semibold hover:text-indigo-300">Sign in</Link></>}
          </p>
        </div>

        <p className="text-center text-xs text-gray-600 mt-4">
          By signing up you agree to our Terms of Service
        </p>
      </div>
    </div>
  );
}

export function Login()    { return <AuthPage mode="login"/>; }
export function Register() { return <AuthPage mode="register"/>; }
export default Login;
