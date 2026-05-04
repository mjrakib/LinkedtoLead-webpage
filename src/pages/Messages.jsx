import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { remindersAPI, leadsAPI, interactionsAPI, aiAPI } from '../utils/supabase';
import { Link } from 'react-router-dom';
import { Sparkles, Copy, Check, Clock, Zap } from 'lucide-react';
import { useToast } from '../store';

const stCls = s => ({prospect:'st-prospect',connected:'st-connected',warm:'st-warm',interested:'st-interested',lead:'st-lead',client:'st-client'}[s]||'st-prospect');
const STAGE_FOR = { connected:'greeting', warm:'followup_1', interested:'followup_2', lead:'offer', prospect:'greeting' };
const TONES = ['professional','friendly','casual','authority','sales'];

export default function Messages() {
  const { show } = useToast();
  const qc = useQueryClient();
  const [drafts,  setDrafts]  = useState({});
  const [loading, setLoading] = useState({});
  const [copied,  setCopied]  = useState({});
  const [tones,   setTones]   = useState({});

  const { data: remRes }  = useQuery({ queryKey:['reminders'],         queryFn: remindersAPI.list,                        refetchInterval:60000 });
  const { data: connRes } = useQuery({ queryKey:['leads','connected'], queryFn: ()=>leadsAPI.list({status:'connected'})                       });

  const doneMut = useMutation({ mutationFn: id=>remindersAPI.done(id),           onSuccess:()=>qc.invalidateQueries(['reminders']) });
  const intMut  = useMutation({ mutationFn: data=>interactionsAPI.create(data)                                                     });

  const reminders      = remRes?.data  || [];
  const connectedLeads = (connRes?.data||[]).slice(0,8);
  const dueSoon        = reminders.filter(r=>new Date(r.due_at)<=new Date(Date.now()+3*86400000));

  async function gen(leadId, leadData, stage, key) {
    setLoading(p=>({...p,[key]:true}));
    try {
      const tone = tones[key] || 'professional';
      const name = leadData?.name || leadData?.leads?.name;
      const headline = leadData?.headline || leadData?.leads?.headline || '';
      const res = await aiAPI.message({ name, headline, company:'', toneInstruction:`Write in a ${tone} tone.` }, stage);
      setDrafts(p=>({...p,[key]:res.message}));
    } catch { show('AI failed — check Claude key','error'); }
    setLoading(p=>({...p,[key]:false}));
  }

  function copyLog(leadId, key, stage) {
    const msg = drafts[key];
    if (!msg) return;
    navigator.clipboard.writeText(msg);
    setCopied(p=>({...p,[key]:true}));
    intMut.mutate({ lead_id:leadId, type:stage, content:msg, ai_generated:true });
    show('Copied & logged!');
    setTimeout(()=>setCopied(p=>({...p,[key]:false})),2000);
  }

  function MessageCard({ leadId, leadData, stage, keyPrefix }) {
    const key = `${keyPrefix}-${leadId}`;
    return (
      <div className="card p-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-900 flex items-center justify-center text-sm font-bold text-indigo-400 flex-shrink-0">
            {(leadData?.name||'?')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-sm font-bold text-white">{leadData?.name}</span>
              <span className={`badge ${stCls(leadData?.status)}`}>{leadData?.status}</span>
            </div>
            <p className="text-xs text-gray-600 mb-3">{leadData?.headline||leadData?.company||'—'}</p>

            {/* Tone selector */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {TONES.map(t => (
                <button key={t} onClick={()=>setTones(p=>({...p,[key]:t}))}
                  className={`text-[10px] px-2 py-1 rounded-lg border transition-all capitalize
                    ${(tones[key]||'professional')===t
                      ? 'border-indigo-500 bg-indigo-900 text-indigo-400'
                      : 'border-gray-800 text-gray-600 hover:border-gray-700 hover:text-gray-400'}`}>
                  {t}
                </button>
              ))}
            </div>

            {drafts[key] && (
              <div className="bg-indigo-900 border border-indigo-800 rounded-xl p-3 text-xs text-gray-300 mb-3 leading-relaxed break-words">{drafts[key]}</div>
            )}
            <div className="flex flex-wrap gap-2">
              {!drafts[key]
                ? <button onClick={()=>gen(leadId, leadData, stage, key)} disabled={loading[key]} className="btn btn-pri text-xs py-1.5">
                    {loading[key]
                      ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                      : <><Sparkles size={11}/> Generate with Claude</>}
                  </button>
                : <>
                    <button onClick={()=>copyLog(leadId, key, stage)} className="btn btn-green text-xs py-1.5">
                      {copied[key]?<><Check size={11}/> Logged!</>:<><Copy size={11}/> Copy & Log</>}
                    </button>
                    <button onClick={()=>gen(leadId, leadData, stage, key)} className="btn btn-sec text-xs py-1.5">↺ Regenerate</button>
                  </>
              }
              <Link to={`/leads/${leadId}`} className="btn btn-ghost text-xs py-1.5">View Lead</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl anim-fade-up">
      <h1 className="text-xl font-bold text-white mb-1" style={{fontFamily:'Space Grotesk'}}>Messages</h1>
      <p className="text-sm text-gray-500 mb-6">AI-drafted messages ready to send. Review → copy → paste in LinkedIn.</p>

      {dueSoon.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <Clock size={14} className="text-amber-400"/> Due Soon ({dueSoon.length})
          </h2>
          <div className="space-y-3">
            {dueSoon.map(r => {
              const stage = STAGE_FOR[r.leads?.status] || 'followup_1';
              return (
                <div key={r.id} className="relative">
                  <MessageCard leadId={r.leads?.id} leadData={r.leads} stage={stage} keyPrefix="rem"/>
                  <button onClick={()=>doneMut.mutate(r.id)}
                    className="absolute top-3 right-3 btn btn-ghost text-xs py-1 text-gray-600">Dismiss</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Zap size={14} className="text-indigo-400"/> Send Greeting to New Connections
        </h2>
        {connectedLeads.length===0
          ? <div className="card p-10 text-center">
              <div className="text-3xl mb-3">🤝</div>
              <div className="text-white font-semibold mb-1">No connected leads yet</div>
              <div className="text-gray-500 text-sm">When prospects accept your connection request, they appear here</div>
            </div>
          : <div className="space-y-3">
              {connectedLeads.map(l => (
                <MessageCard key={l.id} leadId={l.id} leadData={l} stage="greeting" keyPrefix="conn"/>
              ))}
            </div>
        }
      </div>
    </div>
  );
}
