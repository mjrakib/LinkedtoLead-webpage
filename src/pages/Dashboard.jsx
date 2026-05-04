import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { analyticsAPI, remindersAPI, leadsAPI, interactionsAPI, aiAPI, scoreLead } from '../utils/supabase';
import { Link } from 'react-router-dom';
import { Sparkles, Users, TrendingUp, Award, Clock, Copy, Check, ArrowRight, Flame, Zap } from 'lucide-react';
import { useAuth, useToast } from '../store';
import { useState } from 'react';

const stCls = s => ({prospect:'st-prospect',connected:'st-connected',warm:'st-warm',interested:'st-interested',lead:'st-lead',client:'st-client'}[s]||'st-prospect');
const STAGE_FOR = { connected:'greeting', warm:'followup_1', interested:'followup_2', lead:'offer' };

function StatCard({ label, value, Icon, color, delta }) {
  return (
    <div className="card p-5 relative overflow-hidden group hover:border-white/10 transition-all duration-200">
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{background:`radial-gradient(circle at top right, ${color}08, transparent 70%)`}}/>
      <div className="flex items-start justify-between mb-3">
        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</div>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{background:`${color}15`}}>
          <Icon size={15} style={{color}}/>
        </div>
      </div>
      <div className="text-3xl font-bold text-white mb-1" style={{fontFamily:'Space Grotesk'}}>{value}</div>
      {delta !== undefined && (
        <div className="text-xs text-emerald-400 font-medium">↑ growing</div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { show } = useToast();
  const qc = useQueryClient();
  const [drafts,  setDrafts]  = useState({});
  const [loading, setLoading] = useState({});
  const [copied,  setCopied]  = useState({});

  const { data: analytics } = useQuery({ queryKey:['analytics'], queryFn: analyticsAPI.overview });
  const { data: remRes }    = useQuery({ queryKey:['reminders'], queryFn: remindersAPI.list, refetchInterval:60000 });
  const { data: leadsRes }  = useQuery({ queryKey:['leads','recent'], queryFn:()=>leadsAPI.list({}) });

  const reminders = remRes?.data || [];
  const allLeads  = leadsRes?.data || [];
  const recentLeads = allLeads.slice(0, 5);

  // Hot leads (scored)
  const hotLeads = allLeads
    .map(l => ({ ...l, _score: scoreLead(l) }))
    .filter(l => l._score.score >= 65)
    .slice(0, 3);

  const doneMut = useMutation({ mutationFn: id=>remindersAPI.done(id), onSuccess:()=>qc.invalidateQueries(['reminders']) });
  const intMut  = useMutation({ mutationFn: data=>interactionsAPI.create(data) });

  async function genMsg(r) {
    const key = r.id;
    setLoading(p=>({...p,[key]:true}));
    try {
      const stage = STAGE_FOR[r.leads?.status] || 'greeting';
      const res = await aiAPI.message({ name:r.leads?.name, headline:r.leads?.headline||'', company:'' }, stage);
      setDrafts(p=>({...p,[key]:res.message}));
    } catch { show('AI failed — check Claude key in Vercel env vars','error'); }
    setLoading(p=>({...p,[key]:false}));
  }

  function copyMsg(r) {
    const key = r.id;
    navigator.clipboard.writeText(drafts[key]);
    setCopied(p=>({...p,[key]:true}));
    intMut.mutate({ lead_id:r.leads?.id, type:'followup', content:drafts[key], ai_generated:true });
    show('Copied & logged!');
    setTimeout(()=>setCopied(p=>({...p,[key]:false})),2000);
  }

  const name = (user?.user_metadata?.name || user?.email?.split('@')[0] || 'there').split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="p-4 sm:p-6 max-w-7xl anim-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white mb-1" style={{fontFamily:'Space Grotesk'}}>
            {greeting}, {name} 👋
          </h1>
          <p className="text-gray-500 text-sm">
            {reminders.length > 0
              ? `You have ${reminders.length} action${reminders.length>1?'s':''} waiting today`
              : 'All caught up — great work!'}
          </p>
        </div>
        <Link to="/leads" className="btn btn-pri text-xs hidden sm:inline-flex">
          <Zap size={13}/> Add Lead
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total Leads"   value={analytics?.totalLeads||0}    Icon={Users}       color="#818CF8"/>
        <StatCard label="Connected"     value={analytics?.connected||0}     Icon={TrendingUp}  color="#34D399"/>
        <StatCard label="Active Leads"  value={analytics?.active_leads||0}  Icon={Flame}       color="#FB923C"/>
        <StatCard label="Clients"       value={analytics?.clients||0}       Icon={Award}       color="#A78BFA" delta/>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* AI Action Queue — takes 3 cols */}
        <div className="xl:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles size={14} className="text-indigo-400"/>
              AI Action Queue
            </h2>
            <span className="text-xs text-gray-500 badge bg-white/5">{reminders.length} pending</span>
          </div>

          {reminders.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="text-3xl mb-3">✨</div>
              <div className="text-white font-semibold mb-1">All caught up!</div>
              <div className="text-gray-500 text-sm">No pending actions. Add leads to get started.</div>
              <Link to="/leads" className="btn btn-pri text-xs mx-auto mt-4">
                <Zap size={12}/> Add Your First Lead
              </Link>
            </div>
          ) : reminders.slice(0,4).map(r => (
            <div key={r.id} className="card-hover p-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                  {(r.leads?.name||'?')[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-white">{r.leads?.name}</span>
                    <span className={`badge ${stCls(r.leads?.status)}`}>{r.leads?.status}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2.5">{r.note||r.type}</p>
                  {drafts[r.id] && (
                    <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 text-xs text-gray-300 mb-2.5 leading-relaxed">
                      {drafts[r.id]}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {!drafts[r.id]
                      ? <button onClick={()=>genMsg(r)} disabled={loading[r.id]} className="btn btn-pri text-xs py-1.5">
                          {loading[r.id]
                            ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                            : <><Sparkles size={11}/> Generate with Claude</>}
                        </button>
                      : <button onClick={()=>copyMsg(r)} className="btn btn-green text-xs py-1.5">
                          {copied[r.id]?<><Check size={11}/> Logged!</>:<><Copy size={11}/> Copy & Log</>}
                        </button>
                    }
                    <Link to={`/leads/${r.leads?.id}`} className="btn btn-sec text-xs py-1.5">View</Link>
                    <button onClick={()=>doneMut.mutate(r.id)} className="btn btn-ghost text-xs py-1.5">Done</button>
                  </div>
                </div>
                <div className="text-[10px] text-gray-600 flex items-center gap-1 flex-shrink-0">
                  <Clock size={10}/>{new Date(r.due_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Right column — 2 cols */}
        <div className="xl:col-span-2 space-y-4">
          {/* Hot leads */}
          {hotLeads.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                <Flame size={14} className="text-red-400"/> Hot Prospects
              </h2>
              <div className="card divide-y divide-white/5">
                {hotLeads.map(l => (
                  <Link to={`/leads/${l.id}`} key={l.id} className="flex items-center gap-3 p-3.5 hover:bg-white/3 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                      {l.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{l.name}</div>
                      <div className="text-xs text-gray-500 truncate">{l.headline||l.company||'—'}</div>
                    </div>
                    <span className={`badge ${l._score.cls} text-xs`}>{l._score.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Recent leads */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-white">Recent Leads</h2>
              <Link to="/leads" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">All <ArrowRight size={11}/></Link>
            </div>
            <div className="card divide-y divide-white/5">
              {recentLeads.length === 0
                ? <div className="p-8 text-center">
                    <div className="text-2xl mb-2">🚀</div>
                    <div className="text-sm font-semibold text-white mb-1">Start adding leads</div>
                    <div className="text-xs text-gray-500">Install the extension and visit LinkedIn profiles</div>
                  </div>
                : recentLeads.map(l => (
                  <Link to={`/leads/${l.id}`} key={l.id} className="flex items-center gap-3 p-3 hover:bg-white/3 transition-colors">
                    <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
                      {l.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{l.name}</div>
                      <div className="text-xs text-gray-500 truncate">{l.headline||l.company||'—'}</div>
                    </div>
                    <span className={`badge ${stCls(l.status)}`}>{l.status}</span>
                  </Link>
                ))
              }
            </div>
          </div>

          {/* Funnel */}
          <div className="card p-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Funnel</h3>
            {[
              { label:'Connect rate', pct:analytics?.totalLeads?Math.round((analytics.connected/analytics.totalLeads)*100)||0:0, color:'#818CF8' },
              { label:'Lead rate',    pct:analytics?.connected ?Math.round((analytics.active_leads/analytics.connected)*100)||0:0, color:'#FBBF24' },
              { label:'Close rate',  pct:analytics?.active_leads?Math.round((analytics.clients/analytics.active_leads)*100)||0:0,  color:'#34D399' },
            ].map(s => (
              <div key={s.label} className="mb-3">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-gray-500">{s.label}</span>
                  <span className="font-bold text-white">{s.pct}%</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{width:`${s.pct}%`,background:s.color}}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
