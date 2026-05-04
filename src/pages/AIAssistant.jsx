import { useState } from 'react';
import { aiAPI } from '../utils/supabase';
import { Sparkles, Copy, Check, User, MessageSquare, Zap } from 'lucide-react';
import { useToast } from '../store';

const TONES = [
  { key:'professional', label:'Professional', icon:'👔', desc:'Formal, credible, expert' },
  { key:'friendly',     label:'Friendly',     icon:'😊', desc:'Warm, personable, approachable' },
  { key:'casual',       label:'Casual',       icon:'✌️',  desc:'Relaxed, natural, conversational' },
  { key:'authority',    label:'Authority',    icon:'🎯', desc:'Confident, commanding, direct' },
  { key:'sales',        label:'Sales',        icon:'💰', desc:'Persuasive, value-focused' },
];

export default function AIAssistant() {
  const { show } = useToast();
  const [tab, setTab] = useState('comments');
  const [tone, setTone] = useState('professional');

  const [post,     setPost]     = useState('');
  const [author,   setAuthor]   = useState('');
  const [authorT,  setAuthorT]  = useState('');
  const [comments, setComments] = useState(null);
  const [loadC,    setLoadC]    = useState(false);
  const [copiedC,  setCopiedC]  = useState(null);

  const [pf,       setPf]       = useState({ name:'', headline:'', about:'', experience:'' });
  const [analysis, setAnalysis] = useState(null);
  const [loadP,    setLoadP]    = useState(false);

  async function genComments() {
    if (!post.trim()) return;
    setLoadC(true); setComments(null);
    try {
      // Inject tone into prompt via author context
      const r = await aiAPI.comments(post, author, `${authorT} [Write in a ${tone} tone]`);
      setComments(r.comments);
    } catch { show('AI failed — check Claude key in Vercel env vars','error'); }
    setLoadC(false);
  }

  async function analyzeProfile() {
    setLoadP(true); setAnalysis(null);
    try { const r = await aiAPI.profileAnalysis(pf); setAnalysis(r); }
    catch { show('AI failed — check Claude key in Vercel env vars','error'); }
    setLoadP(false);
  }

  function copyC(text, i) {
    navigator.clipboard.writeText(text);
    setCopiedC(i); show('Copied!');
    setTimeout(()=>setCopiedC(null),2000);
  }

  const f = k => e => setPf(p=>({...p,[k]:e.target.value}));

  return (
    <div className="p-4 sm:p-6 max-w-3xl anim-fade-up">
      <h1 className="text-xl font-bold text-white mb-1 flex items-center gap-2" style={{fontFamily:'Space Grotesk'}}>
        <Sparkles size={18} className="text-indigo-400"/> AI Tools
      </h1>
      <p className="text-sm text-gray-500 mb-5">Powered by Claude AI — generate comments, messages, and profile optimizations</p>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[['comments','💬 Comment Generator'],['profile','✦ Profile Optimizer']].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)}
            className={`btn text-xs ${tab===k?'btn-pri':'btn-sec'}`}>{l}
          </button>
        ))}
      </div>

      {/* Voice Tone */}
      <div className="card p-4 mb-5">
        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Voice Tone</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {TONES.map(t=>(
            <button key={t.key} onClick={()=>setTone(t.key)}
              className={`p-3 rounded-xl border text-left transition-all ${tone===t.key?'border-indigo-500 bg-indigo-900':'border-gray-800 hover:border-gray-700'}`}>
              <div className="text-base mb-1">{t.icon}</div>
              <div className={`text-xs font-bold ${tone===t.key?'text-indigo-400':'text-gray-400'}`}>{t.label}</div>
              <div className="text-[10px] text-gray-600 mt-0.5">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Comment Generator */}
      {tab==='comments' && (
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2"><MessageSquare size={14} className="text-indigo-400"/> Post Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div><label className="lbl">Author Name</label><input className="inp" placeholder="Sarah Chen" value={author} onChange={e=>setAuthor(e.target.value)}/></div>
              <div><label className="lbl">Author Title</label><input className="inp" placeholder="VP Marketing at Stripe" value={authorT} onChange={e=>setAuthorT(e.target.value)}/></div>
            </div>
            <div>
              <label className="lbl">LinkedIn Post Content</label>
              <textarea className="inp resize-none" rows={5} placeholder="Paste the LinkedIn post content here…" value={post} onChange={e=>setPost(e.target.value)}/>
            </div>
            <button onClick={genComments} disabled={loadC||!post.trim()} className="btn btn-pri text-xs mt-4">
              {loadC
                ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                : <><Sparkles size={12}/> Generate 3 {TONES.find(t=>t.key===tone)?.label} Comments</>}
            </button>
          </div>
          {comments && (
            <div className="space-y-3">
              {comments.map((c,i)=>(
                <div key={i} className="card-hover p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-bold text-indigo-400">{c.type}</span>
                    <span className="text-[10px] text-gray-600">{c.text?.length}/250 chars</span>
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">{c.text}</p>
                  <button onClick={()=>copyC(c.text,i)} className="mt-3 flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                    {copiedC===i?<><Check size={11}/> Copied!</>:<><Copy size={11}/> Copy</>}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile Optimizer */}
      {tab==='profile' && (
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2"><User size={14} className="text-indigo-400"/> Your Profile</h2>
            <div className="space-y-3">
              <div><label className="lbl">Your Name</label><input className="inp" placeholder="Your name" value={pf.name} onChange={f('name')}/></div>
              <div><label className="lbl">Current Headline</label><input className="inp" placeholder="e.g. Freelance Copywriter | B2B Content" value={pf.headline} onChange={f('headline')}/></div>
              <div><label className="lbl">About Section</label><textarea className="inp resize-none" rows={4} placeholder="Paste your current About section…" value={pf.about} onChange={f('about')}/></div>
              <div><label className="lbl">Latest Experience</label><input className="inp" placeholder="e.g. CEO at MyStartup · 2 years" value={pf.experience} onChange={f('experience')}/></div>
            </div>
            <button onClick={analyzeProfile} disabled={loadP} className="btn btn-pri text-xs mt-4">
              {loadP
                ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                : <><Sparkles size={12}/> Analyze & Optimize</>}
            </button>
          </div>
          {analysis && (
            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-4 p-4 bg-indigo-900 rounded-xl">
                <div className="text-4xl font-bold text-indigo-400" style={{fontFamily:'Space Grotesk'}}>{analysis.score}</div>
                <div>
                  <div className="text-sm font-bold text-white">Profile Score</div>
                  <div className="text-xs text-gray-500">out of 100</div>
                </div>
                <div className="flex-1">
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-700" style={{width:`${analysis.score}%`}}/>
                  </div>
                </div>
              </div>
              {[
                {label:'✦ Headline Suggestion', val:analysis.headline_suggestion},
                {label:'📝 About Section',       val:analysis.about_suggestion  },
                {label:'🖼 Banner Idea',          val:analysis.banner_idea       },
                {label:'📣 Content Angle',        val:analysis.content_angle     },
              ].filter(i=>i.val).map(item=>(
                <div key={item.label}>
                  <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">{item.label}</div>
                  <div className="text-sm text-gray-300 bg-gray-900 rounded-xl p-3 border-l-2 border-indigo-500 leading-relaxed">{item.val}</div>
                </div>
              ))}
              {analysis.key_improvements && (
                <div>
                  <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">🎯 Key Improvements</div>
                  <ul className="space-y-2">
                    {analysis.key_improvements.map((imp,i)=>(
                      <li key={i} className="text-sm text-gray-300 flex gap-2.5">
                        <span className="text-indigo-400 flex-shrink-0 mt-0.5">→</span>{imp}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
