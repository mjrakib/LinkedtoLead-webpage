import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { leadsAPI, categoriesAPI, aiAPI, scoreLead } from '../utils/supabase';
import { Search, Sparkles, X, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../store';

const stCls = s => ({prospect:'st-prospect',connected:'st-connected',warm:'st-warm',interested:'st-interested',lead:'st-lead',client:'st-client'}[s]||'st-prospect');
const TITLE_CHIPS  = ['CEO','Founder','Co-Founder','CMO','CTO','VP Sales','VP Marketing','Head of Growth','Director','Manager','Consultant','Agency Owner'];
const INDUSTRY_CHIPS = ['SaaS','Fintech','E-commerce','Healthcare','EdTech','Marketing Agency','Consulting','Real Estate','HR Tech'];

export default function SearchPage() {
  const { show } = useToast();
  const [q,          setQ]          = useState('');
  const [status,     setStatus]     = useState('');
  const [catId,      setCatId]      = useState('');
  const [titleTags,  setTitleTags]  = useState([]);
  const [indTags,    setIndTags]    = useState([]);
  const [titleInput, setTitleInput] = useState('');
  const [indInput,   setIndInput]   = useState('');
  const [triggered,  setTriggered]  = useState(false);

  const [goal,     setGoal]     = useState('');
  const [audience, setAudience] = useState('');
  const [strategy, setStrategy] = useState(null);
  const [loadAI,   setLoadAI]   = useState(false);

  const { data: cRes } = useQuery({ queryKey:['categories'], queryFn: categoriesAPI.list });
  const cats = cRes?.data || [];

  const { data, refetch, isFetching } = useQuery({
    queryKey: ['search-leads', q, status, catId, titleTags.join(','), indTags.join(',')],
    queryFn: () => {
      const searchStr = [q, ...titleTags, ...indTags].filter(Boolean).join(' ') || undefined;
      return leadsAPI.list({ search:searchStr, status:status||undefined, category_id:catId||undefined });
    },
    enabled: triggered,
  });
  const leads = data?.data || [];

  function addTag(val, list, setList, setInput) {
    const v = val.trim();
    if (v && !list.includes(v)) setList(p => [...p, v]);
    setInput('');
  }
  function removeTag(val, list, setList) { setList(list.filter(x => x!==val)); }
  function doSearch() { setTriggered(true); refetch(); }
  function clearAll() { setQ(''); setStatus(''); setCatId(''); setTitleTags([]); setIndTags([]); setTriggered(false); }

  async function getStrategy() {
    if (!goal||!audience) { show('Fill in both fields first','error'); return; }
    setLoadAI(true); setStrategy(null);
    try { const r = await aiAPI.searchStrategy(goal, audience); setStrategy(r); }
    catch { show('AI failed — check Claude key','error'); }
    setLoadAI(false);
  }

  function applyStrategy() {
    if (!strategy) return;
    setTitleTags(strategy.job_titles||[]);
    setIndTags(strategy.industries||[]);
    if (strategy.keywords?.length) setQ(strategy.keywords.join(' '));
    show('AI strategy applied to filters!');
  }

  const hasFilters = q||status||catId||titleTags.length||indTags.length;

  return (
    <div className="p-4 sm:p-6 anim-fade-up">
      <h1 className="text-xl font-bold text-white mb-1" style={{fontFamily:'Space Grotesk'}}>Prospect Search</h1>
      <p className="text-sm text-gray-500 mb-5">Search your leads by any filter combination, or use AI to build a targeting strategy</p>

      <div className="flex flex-col xl:flex-row gap-5">
        {/* Filters */}
        <div className="flex-1 space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2"><Search size={14} className="text-indigo-400"/> Search Filters</h2>
              {hasFilters && <button onClick={clearAll} className="text-xs text-gray-600 hover:text-red-400 flex items-center gap-1 transition-colors"><X size={11}/>Clear all</button>}
            </div>

            <div className="mb-3">
              <label className="lbl">Search anything</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"/>
                <input className="inp pl-9" placeholder="Name, company, headline, location…"
                  value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doSearch()}/>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div>
                <label className="lbl">Status</label>
                <select className="inp" value={status} onChange={e=>setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  {['prospect','connected','warm','interested','lead','client'].map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="lbl">Category</label>
                <select className="inp" value={catId} onChange={e=>setCatId(e.target.value)}>
                  <option value="">All categories</option>
                  {cats.map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
            </div>

            {/* Title tags */}
            <div className="mb-4">
              <label className="lbl">Job Titles</label>
              {titleTags.length>0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {titleTags.map(t=>(
                    <span key={t} className="inline-flex items-center gap-1 text-xs bg-indigo-900 text-indigo-400 px-2.5 py-1 rounded-full font-semibold">
                      {t}<button onClick={()=>removeTag(t,titleTags,setTitleTags)} className="hover:text-red-400 transition-colors"><X size={10}/></button>
                    </span>
                  ))}
                </div>
              )}
              <input className="inp" placeholder="Type a title and press Enter…" value={titleInput}
                onChange={e=>setTitleInput(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&addTag(titleInput,titleTags,setTitleTags,setTitleInput)}/>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {TITLE_CHIPS.filter(t=>!titleTags.includes(t)).slice(0,8).map(t=>(
                  <button key={t} onClick={()=>addTag(t,titleTags,setTitleTags,setTitleInput)}
                    className="text-[10px] px-2.5 py-1 rounded-full border border-gray-800 text-gray-500 hover:border-indigo-500 hover:text-indigo-400 transition-all">
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Industry tags */}
            <div className="mb-5">
              <label className="lbl">Industries</label>
              {indTags.length>0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {indTags.map(t=>(
                    <span key={t} className="inline-flex items-center gap-1 text-xs bg-emerald-900 text-emerald-400 px-2.5 py-1 rounded-full font-semibold">
                      {t}<button onClick={()=>removeTag(t,indTags,setIndTags)} className="hover:text-red-400 transition-colors"><X size={10}/></button>
                    </span>
                  ))}
                </div>
              )}
              <input className="inp" placeholder="Type an industry and press Enter…" value={indInput}
                onChange={e=>setIndInput(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&addTag(indInput,indTags,setIndTags,setIndInput)}/>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {INDUSTRY_CHIPS.filter(t=>!indTags.includes(t)).slice(0,6).map(t=>(
                  <button key={t} onClick={()=>addTag(t,indTags,setIndTags,setIndInput)}
                    className="text-[10px] px-2.5 py-1 rounded-full border border-gray-800 text-gray-500 hover:border-emerald-500 hover:text-emerald-400 transition-all">
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={doSearch} disabled={isFetching} className="btn btn-pri w-full justify-center">
              {isFetching ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                          : <><Search size={13}/> Search Leads</>}
            </button>
          </div>

          {/* Results */}
          {triggered && (
            <div className="card overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                <span className="text-sm font-semibold text-white">
                  {isFetching ? 'Searching…' : `${leads.length} result${leads.length!==1?'s':''}`}
                </span>
                {leads.length>0 && <span className="text-xs text-gray-600">Click to view lead</span>}
              </div>
              {leads.length===0&&!isFetching&&(
                <div className="p-10 text-center text-gray-600 text-sm">No leads match your filters</div>
              )}
              <div className="divide-y divide-gray-800">
                {leads.map(l => {
                  const score = scoreLead(l);
                  return (
                    <Link to={`/leads/${l.id}`} key={l.id} className="flex items-center gap-3 px-4 py-3.5 hover:bg-gray-900 transition-colors">
                      <div className="w-9 h-9 rounded-xl bg-indigo-900 flex items-center justify-center text-sm font-bold text-indigo-400 flex-shrink-0">
                        {l.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-white">{l.name}</div>
                        <div className="text-xs text-gray-500 truncate">{l.headline}{l.company?` · ${l.company}`:''}{l.location?` · ${l.location}`:''}</div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {l.categories&&<span className="text-[10px] px-2 py-0.5 rounded-full font-semibold hidden sm:inline" style={{background:l.categories.color+'25',color:l.categories.color}}>{l.categories.icon} {l.categories.name}</span>}
                        <span className={`badge ${score.cls} text-[10px]`}>{score.label}</span>
                        <span className={`badge ${stCls(l.status)}`}>{l.status}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* AI Strategy sidebar */}
        <div className="xl:w-72 space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
              <Sparkles size={14} className="text-indigo-400"/> AI Targeting Strategy
            </h3>
            <p className="text-xs text-gray-500 mb-4 leading-relaxed">Describe your goal — Claude will suggest the best job titles, keywords, and industries to target.</p>
            <div className="space-y-2 mb-4">
              <div><label className="lbl">Your Goal</label><input className="inp text-sm" placeholder="e.g. Sell LinkedIn ghostwriting" value={goal} onChange={e=>setGoal(e.target.value)}/></div>
              <div><label className="lbl">Target Audience</label><input className="inp text-sm" placeholder="e.g. B2B SaaS founders" value={audience} onChange={e=>setAudience(e.target.value)}/></div>
            </div>
            <button onClick={getStrategy} disabled={loadAI} className="btn btn-pri text-xs w-full justify-center">
              {loadAI ? <span className="thinking-dots text-white"><span>●</span><span>●</span><span>●</span></span>
                      : <><Sparkles size={11}/> Get Claude Strategy</>}
            </button>

            {strategy && (
              <div className="mt-4 space-y-3">
                {[
                  { label:'Job Titles', data:strategy.job_titles,  color:'#818CF8', bg:'#1e1b4b' },
                  { label:'Keywords',   data:strategy.keywords,    color:'#34D399', bg:'#064e3b' },
                  { label:'Industries', data:strategy.industries,  color:'#FBBF24', bg:'#451a03' },
                ].map(s => s.data?.length>0 && (
                  <div key={s.label}>
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{s.label}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {s.data.map(t=><span key={t} className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{background:s.bg,color:s.color}}>{t}</span>)}
                    </div>
                  </div>
                ))}
                {strategy.boolean_search && (
                  <div>
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">LinkedIn Boolean Search</div>
                    <div className="bg-gray-900 rounded-xl p-2.5 text-[10px] font-mono text-gray-400 break-all border border-gray-800">{strategy.boolean_search}</div>
                  </div>
                )}
                {strategy.engagement_tip && (
                  <div className="bg-indigo-900 rounded-xl p-3 text-[11px] text-indigo-300 leading-relaxed border border-indigo-800">
                    💡 {strategy.engagement_tip}
                  </div>
                )}
                <button onClick={applyStrategy} className="btn btn-sec text-xs w-full justify-center">Apply to Filters</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
