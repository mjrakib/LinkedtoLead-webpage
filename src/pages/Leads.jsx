import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leadsAPI, categoriesAPI, scoreLead } from '../utils/supabase';
import { Link } from 'react-router-dom';
import { Search, Trash2, Filter, Flame, Zap } from 'lucide-react';
import { useToast } from '../store';

const stCls = s => ({prospect:'st-prospect',connected:'st-connected',warm:'st-warm',interested:'st-interested',lead:'st-lead',client:'st-client'}[s]||'st-prospect');
const STATUSES = ['prospect','connected','warm','interested','lead','client'];

export default function Leads() {
  const { show } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [catId,  setCatId]  = useState('');
  const [selected, setSelected] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  const { data: leadsRes, isLoading } = useQuery({
    queryKey: ['leads', search, status, catId],
    queryFn:  () => leadsAPI.list({ search:search||undefined, status:status||undefined, category_id:catId||undefined }),
  });
  const { data: catsRes } = useQuery({ queryKey:['categories'], queryFn: categoriesAPI.list });
  const leads = leadsRes?.data || [];
  const cats  = catsRes?.data  || [];

  const delMut = useMutation({
    mutationFn: id => leadsAPI.delete(id),
    onSuccess:  () => { qc.invalidateQueries(['leads']); show('Lead deleted'); },
  });
  const bulkCatMut = useMutation({
    mutationFn: ({ ids, category_id }) => leadsAPI.bulkUpdateCategory(ids, category_id),
    onSuccess:  () => { qc.invalidateQueries(['leads']); setSelected([]); show('Category updated'); },
  });

  function toggleAll(e) { setSelected(e.target.checked ? leads.map(l=>l.id) : []); }
  function toggle(id)   { setSelected(p => p.includes(id) ? p.filter(x=>x!==id) : [...p,id]); }

  return (
    <div className="p-4 sm:p-6 anim-fade-up">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-white" style={{fontFamily:'Space Grotesk'}}>Leads</h1>
          <p className="text-sm text-gray-500 mt-0.5">{leads.length} total leads in your pipeline</p>
        </div>
        <div className="flex gap-2">
          {selected.length > 0 && (
            <select className="inp text-xs w-44" defaultValue=""
              onChange={e=>{ if(e.target.value) bulkCatMut.mutate({ids:selected, category_id:e.target.value}); }}>
              <option value="">Move {selected.length} to…</option>
              {cats.map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
          )}
          <button onClick={()=>setShowFilters(p=>!p)} className="btn btn-sec text-xs"><Filter size={13}/> Filters</button>
        </div>
      </div>

      {/* Search */}
      <div className="space-y-2 mb-5">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"/>
          <input className="inp pl-9" placeholder="Search name, company, title, keyword…"
            value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 gap-2">
            <select className="inp text-sm" value={status} onChange={e=>setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
            <select className="inp text-sm" value={catId} onChange={e=>setCatId(e.target.value)}>
              <option value="">All categories</option>
              {cats.map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Mobile cards */}
      <div className="block sm:hidden space-y-2">
        {isLoading && <div className="text-center py-10 text-gray-600 text-sm">Loading…</div>}
        {!isLoading && leads.length===0 && (
          <div className="card p-10 text-center">
            <div className="text-3xl mb-3">🚀</div>
            <div className="text-white font-semibold mb-1">No leads yet</div>
            <div className="text-gray-500 text-sm">Install the extension and visit LinkedIn profiles to start adding leads</div>
          </div>
        )}
        {leads.map(l => {
          const score = scoreLead(l);
          return (
            <div key={l.id} className="card p-4">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={selected.includes(l.id)} onChange={()=>toggle(l.id)} className="mt-1"/>
                <div className="w-9 h-9 rounded-xl bg-indigo-900 flex items-center justify-center text-sm font-bold text-indigo-400 flex-shrink-0">
                  {l.name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <Link to={`/leads/${l.id}`} className="text-sm font-bold text-white truncate hover:text-indigo-400 transition-colors">{l.name}</Link>
                    <span className={`badge flex-shrink-0 ${stCls(l.status)}`}>{l.status}</span>
                  </div>
                  <div className="text-xs text-gray-500 truncate">{l.headline||l.company||'—'}</div>
                  <div className="flex items-center gap-2 mt-1.5">
                    {l.categories && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{background:l.categories.color+'25',color:l.categories.color}}>
                        {l.categories.icon} {l.categories.name}
                      </span>
                    )}
                    <span className={`badge text-[10px] ${score.cls}`}>{score.label}</span>
                  </div>
                </div>
                <button onClick={()=>{if(confirm('Delete?'))delMut.mutate(l.id);}}
                  className="p-1.5 text-gray-700 hover:text-red-400 flex-shrink-0 transition-colors">
                  <Trash2 size={14}/>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900">
                <th className="w-8 p-3"><input type="checkbox" onChange={toggleAll}/></th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider">Name</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider">Title / Company</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider hidden lg:table-cell">Category</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider">Status</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider hidden lg:table-cell">Score</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={7} className="text-center py-10 text-gray-600 text-sm">Loading…</td></tr>}
              {!isLoading && leads.length===0 && (
                <tr><td colSpan={7} className="text-center py-12">
                  <div className="text-3xl mb-3">🚀</div>
                  <div className="text-white font-semibold mb-1">No leads yet</div>
                  <div className="text-gray-500 text-sm">Use the extension on LinkedIn to start adding prospects</div>
                </td></tr>
              )}
              {leads.map(l => {
                const score = scoreLead(l);
                return (
                  <tr key={l.id} className="border-b border-gray-800 hover:bg-gray-900 transition-colors">
                    <td className="p-3"><input type="checkbox" checked={selected.includes(l.id)} onChange={()=>toggle(l.id)}/></td>
                    <td className="p-3">
                      <Link to={`/leads/${l.id}`} className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-indigo-900 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
                          {l.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-white hover:text-indigo-400 transition-colors">{l.name}</div>
                          {l.location && <div className="text-xs text-gray-600">{l.location}</div>}
                        </div>
                      </Link>
                    </td>
                    <td className="p-3">
                      <div className="text-xs text-gray-400 truncate max-w-[160px]">{l.company||'—'}</div>
                      <div className="text-xs text-gray-600 truncate max-w-[160px]">{l.headline||'—'}</div>
                    </td>
                    <td className="p-3 hidden lg:table-cell">
                      {l.categories
                        ? <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{background:l.categories.color+'25',color:l.categories.color}}>{l.categories.icon} {l.categories.name}</span>
                        : <span className="text-gray-700 text-xs">—</span>}
                    </td>
                    <td className="p-3"><span className={`badge ${stCls(l.status)}`}>{l.status}</span></td>
                    <td className="p-3 hidden lg:table-cell">
                      <span className={`badge ${score.cls} text-xs`}>{score.label}</span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Link to={`/leads/${l.id}`} className="btn btn-sec text-xs py-1 px-2.5">View</Link>
                        <button onClick={()=>{if(confirm('Delete?'))delMut.mutate(l.id);}} className="btn btn-danger text-xs py-1 px-2"><Trash2 size={12}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
