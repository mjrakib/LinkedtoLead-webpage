import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leadsAPI, categoriesAPI, interactionsAPI, remindersAPI, aiAPI, scoreLead } from '../utils/supabase';
import { ArrowLeft, ExternalLink, Sparkles, Copy, Check, Clock, MessageSquare, Zap, Brain } from 'lucide-react';
import { useToast } from '../store';

const stCls = s => ({prospect:'st-prospect',connected:'st-connected',warm:'st-warm',interested:'st-interested',lead:'st-lead',client:'st-client'}[s]||'st-prospect');
const STATUSES = ['prospect','connected','warm','interested','lead','client'];
const STAGES   = [
  { key:'greeting',     label:'Greeting'    },
  { key:'followup_1',   label:'Follow Up 1' },
  { key:'followup_2',   label:'Follow Up 2' },
  { key:'offer',        label:'Offer'       },
  { key:'call_booking', label:'Book Call'   },
];
const TONES = [
  { key:'professional', label:'Professional', icon:'👔' },
  { key:'friendly',     label:'Friendly',     icon:'😊' },
  { key:'casual',       label:'Casual',       icon:'✌️'  },
  { key:'authority',    label:'Authority',    icon:'🎯' },
  { key:'sales',        label:'Sales',        icon:'💰' },
];
const INT_ICONS = { comment:'💬', connection_request:'🤝', greeting:'👋', followup:'📩', followup_1:'📩', followup_2:'📩', offer:'💼', call_booking:'📞' };

export default function LeadDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { show } = useToast();

  const [stage,   setStage]   = useState('greeting');
  const [tone,    setTone]    = useState('professional');
  const [aiMsg,   setAiMsg]   = useState('');
  const [loading, setLoading] = useState(false);
  const [copied,  setCopied]  = useState(false);
  const [notes,   setNotes]   = useState('');
  const [savingN, setSavingN] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const { data: lRes, isLoading } = useQuery({
    queryKey: ['lead', id],
    queryFn:  () => leadsAPI.get(id),
    onSuccess: d => setNotes(d.data?.notes || ''),
  });
  const { data: cRes } = useQuery({ queryKey:['categories'], queryFn: categoriesAPI.list });
  const lead = lRes?.data;
  const cats = cRes?.data || [];

  const updMut = useMutation({
    mutationFn: data => leadsAPI.update(id, data),
    onSuccess:  () => { qc.invalidateQueries(['lead',id]); qc.invalidateQueries(['leads']); show('Saved!'); },
  });
  const intMut = useMutation({
    mutationFn: data => interactionsAPI.create(data),
    onSuccess:  () => qc.invalidateQueries(['lead',id]),
  });
  const remMut = useMutation({
    mutationFn: data => remindersAPI.create(data),
    onSuccess:  () => show('Reminder set!'),
  });

  async function genMsg() {
    setLoading(true); setAiMsg('');
    try {
      // Include tone in the prospect context
      const prospect = {
        name: lead.name, headline: lead.headline||'', company: lead.company||'',
        toneInstruction: `Write in a ${tone} tone.`
      };
      const res = await aiAPI.message(prospect, stage);
      setAiMsg(res.message || '');
    } catch { show('AI failed — check Claude key','error'); }
    setLoading(false);
  }

  async function genInsights() {
    setLoadingInsights(true);
    try {
      const prompt = `You are a LinkedIn sales coach. Analyze this prospect and give tactical sales insights.

Prospect: ${lead.name}
Title: ${lead.headline || 'unknown'}
Company: ${lead.company || 'unknown'}
Status: ${lead.status}
About: ${lead.about || 'not available'}

Return ONLY raw JSON:
{
  "pain_points": ["...", "...", "..."],
  "conversation_angle": "...",
  "best_time_to_engage": "...",
  "personalization_hook": "...",
  "likely_objection": "...",
  "closing_tip": "..."
}`;

      const res = await fetch('/api/claude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, max_tokens: 500 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Proxy error');
      let content = (data.content || '').trim()
        .replace(/^```json\s*/i,'').replace(/^```\s*/i,'').replace(/```\s*$/i,'').trim();
      setAiInsights(JSON.parse(content));
    } catch (e) { show('AI insights failed: ' + e.message, 'error'); }
    setLoadingInsights(false);
  }

  function copyAndLog() {
    navigator.clipboard.writeText(aiMsg);
    setCopied(true);
    intMut.mutate({ lead_id:id, type:stage, content:aiMsg, ai_generated:true });
    show('Copied & logged!');
    setTimeout(()=>setCopied(false),2000);
  }

  async function saveNotes() {
    setSavingN(true);
    await leadsAPI.update(id, { notes });
    setSavingN(false); show('Notes saved!');
  }

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin h-6 w-6 rounded-full border-2 border-indigo-500 border-t-transparent"/>
    </div>
  );
  if (!lead) return <div className="p-6 text-gray-500">Lead not found.</div>;

  const score = scoreLead({ ...lead, interactions: lead.interactions });
  const interactions = lead.interactions || [];
  const reminders    = (lead.reminders   || []).filter(r => !r.done);

  return (
    <div className="p-4 sm:p-6 anim-fade-up">
      <Link to="/leads" className="btn btn-ghost text-sm py-1.5 pl-1 mb-5 inline-flex text-gray-400">
        <ArrowLeft size={14}/> Back
      </Link>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Left */}
        <div className="lg:w-64 space-y-4 flex-shrink-0">
          <div className="card p-5">
            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white mb-3 shadow-xl shadow-indigo-500/20">
                {lead.name?.[0]?.toUpperCase()}
              </div>
              <h2 className="text-base font-bold text-white mb-0.5">{lead.name}</h2>
              <p className="text-xs text-gray-500">{lead.headline||'—'}</p>
              <p className="text-xs text-gray-600 mt-0.5">{lead.company}{lead.location?` · ${lead.location}`:''}</p>
              {lead.linkedin_url && (
                <a href={lead.linkedin_url} target="_blank" rel="noreferrer"
                  className="mt-2 text-xs text-indigo-400 flex items-center gap-1 hover:underline">
                  <ExternalLink size={11}/> LinkedIn Profile
                </a>
              )}
              <div className={`badge mt-3 ${score.cls}`}>{score.label} · {score.score}/100</div>
            </div>

            <div className="mb-3">
              <label className="lbl">Status</label>
              <select className="inp text-xs" value={lead.status} onChange={e=>updMut.mutate({status:e.target.value})}>
                {STATUSES.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="lbl">Category</label>
              <select className="inp text-xs" value={lead.category_id||''} onChange={e=>updMut.mutate({category_id:e.target.value||null})}>
                <option value="">No category</option>
                {cats.map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="lbl">Notes</label>
              <textarea className="inp text-xs resize-none" rows={3} value={notes}
                onChange={e=>setNotes(e.target.value)} placeholder="Private notes…"/>
              <button onClick={saveNotes} disabled={savingN} className="btn btn-sec text-xs w-full mt-2 justify-center">
                {savingN?'Saving…':'Save Notes'}
              </button>
            </div>
          </div>

          {/* Reminders */}
          <div className="card p-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5"><Clock size={12}/> Reminders</h3>
            <div className="space-y-1.5">
              {[['Tomorrow',1],['In 3 days',3],['In 7 days',7]].map(([label,days])=>(
                <button key={label} onClick={()=>remMut.mutate({lead_id:id,type:'followup',due_at:new Date(Date.now()+days*86400000).toISOString(),note:`Follow up: ${label.toLowerCase()}`,done:false})}
                  className="w-full text-left text-xs p-2.5 border border-white/5 rounded-xl hover:border-indigo-500/30 hover:text-indigo-400 text-gray-400 transition-colors">
                  {label}
                </button>
              ))}
            </div>
            {reminders.map(r=>(
              <div key={r.id} className="mt-2 text-[10px] bg-amber-500/10 text-amber-400 rounded-lg px-2.5 py-1.5 flex justify-between">
                <span>{r.note}</span><span>{new Date(r.due_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right */}
        <div className="flex-1 space-y-4 min-w-0">
          {/* AI Insights Panel */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2"><Brain size={14} className="text-purple-400"/> AI Context Panel</h3>
              {!aiInsights && (
                <button onClick={genInsights} disabled={loadingInsights} className="btn btn-sec text-xs py-1.5">
                  {loadingInsights
                    ? <span className="thinking-dots"><span>●</span><span>●</span><span>●</span></span>
                    : <><Sparkles size={11}/> Generate Insights</>}
                </button>
              )}
            </div>
            {!aiInsights && !loadingInsights && (
              <div className="text-xs text-gray-600 bg-white/3 rounded-xl p-4 text-center">
                Click "Generate Insights" to get AI-powered analysis:<br/>
                pain points, conversation angles, personalization hooks
              </div>
            )}
            {aiInsights && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key:'pain_points',         label:'Pain Points',          multi:true },
                  { key:'conversation_angle',   label:'Best Angle',           multi:false },
                  { key:'personalization_hook', label:'Personalization Hook', multi:false },
                  { key:'best_time_to_engage',  label:'Best Time to Engage',  multi:false },
                  { key:'likely_objection',     label:'Likely Objection',     multi:false },
                  { key:'closing_tip',          label:'Closing Tip',          multi:false },
                ].map(item => aiInsights[item.key] && (
                  <div key={item.key} className="bg-white/3 rounded-xl p-3">
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{item.label}</div>
                    {item.multi
                      ? (aiInsights[item.key]||[]).map((v,i)=><div key={i} className="text-xs text-gray-300 flex gap-1.5 mb-1"><span className="text-indigo-400">→</span>{v}</div>)
                      : <div className="text-xs text-gray-300 leading-relaxed">{aiInsights[item.key]}</div>
                    }
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Message Generator */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2"><Zap size={14} className="text-indigo-400"/> Generate High-Converting DM</h3>

            {/* Stage */}
            <div className="flex flex-wrap gap-2 mb-3">
              {STAGES.map(s=>(
                <button key={s.key} onClick={()=>{setStage(s.key);setAiMsg('');}}
                  className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${stage===s.key?'bg-indigo-500 text-white border-indigo-500 shadow-lg shadow-indigo-500/25':'border-white/10 text-gray-400 hover:border-indigo-500/40 hover:text-indigo-400'}`}>
                  {s.label}
                </button>
              ))}
            </div>

            {/* Tone selector */}
            <div className="mb-4">
              <label className="lbl">Voice Tone</label>
              <div className="flex flex-wrap gap-2">
                {TONES.map(t=>(
                  <button key={t.key} onClick={()=>setTone(t.key)}
                    className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${tone===t.key?'bg-purple-500/20 text-purple-300 border-purple-500/40':'border-white/5 text-gray-500 hover:border-white/15 hover:text-gray-400'}`}>
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={genMsg} disabled={loading} className="btn btn-pri text-xs mb-4">
              {loading
                ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                : <><Sparkles size={12}/> Generate {STAGES.find(s=>s.key===stage)?.label} · {TONES.find(t=>t.key===tone)?.icon}</>}
            </button>

            {aiMsg && (
              <div>
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4 text-sm text-gray-200 leading-relaxed mb-2 break-words">{aiMsg}</div>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>{aiMsg.length}/300 chars</span>
                  <button onClick={copyAndLog} className={`flex items-center gap-1 font-semibold ${copied?'text-emerald-400':'text-indigo-400 hover:text-indigo-300'}`}>
                    {copied?<><Check size={12}/> Logged!</>:<><Copy size={12}/> Copy & Log</>}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2"><MessageSquare size={14}/> Interaction Timeline</h3>
            {interactions.length===0
              ? <p className="text-sm text-gray-600 text-center py-4">No interactions yet. Generate and send messages above.</p>
              : <div className="space-y-3">
                  {interactions.map(i=>(
                    <div key={i.id} className="flex gap-3">
                      <div className="text-base flex-shrink-0">{INT_ICONS[i.type]||'📌'}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-xs font-semibold text-gray-300 capitalize">{i.type?.replace(/_/g,' ')}</span>
                          {i.ai_generated && <span className="badge bg-purple-500/15 text-purple-400 text-[10px]">Claude AI</span>}
                          <span className="text-[10px] text-gray-600 ml-auto">{new Date(i.sent_at).toLocaleDateString()}</span>
                        </div>
                        {i.content && <p className="text-xs text-gray-500 bg-white/3 rounded-xl p-2.5 break-words">{i.content}</p>}
                      </div>
                    </div>
                  ))}
                </div>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
