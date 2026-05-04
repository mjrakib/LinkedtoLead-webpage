import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoriesAPI } from '../utils/supabase';
import { Plus, Trash2, Check, Tag } from 'lucide-react';
import { useToast } from '../store';
import { useAuth } from '../store';

const ICONS   = ['👤','🚀','💬','👀','⭐','🎯','💼','🔥','🌱','💡','🤝','📈','🏆','💎','⚡','🎪'];
const COLORS  = ['#818CF8','#34D399','#FBBF24','#A78BFA','#F87171','#38BDF8','#FB923C','#F472B6'];
const TYPES   = { engage_only:'Engage Only', full_funnel:'Full Funnel', watch:'Watch List', custom:'Custom' };
const TYPE_DESC = {
  engage_only: 'Comment & engage — no outreach. Build awareness.',
  full_funnel: 'Engage → Connect → Message → Offer → Client.',
  watch:       'Monitor their activity without engaging yet.',
  custom:      'Define your own custom flow.',
};
const DEFAULT_CATS = [
  { name:'Engage Only',  color:'#818CF8', icon:'💬', type:'engage_only', description:'Comment & engage — no outreach',   auto_flow:false },
  { name:'Full Funnel',  color:'#34D399', icon:'🚀', type:'full_funnel', description:'Full flow from prospect to client', auto_flow:true  },
  { name:'Watch List',   color:'#FBBF24', icon:'👀', type:'watch',       description:'Monitor, not ready to engage',      auto_flow:false },
  { name:'VIP Targets',  color:'#A78BFA', icon:'⭐', type:'custom',      description:'High-value — custom approach',       auto_flow:false },
];

export default function Categories() {
  const { show } = useToast();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [form,   setForm]   = useState({ name:'', color:'#818CF8', icon:'👤', type:'custom', description:'', auto_flow:false });

  const { data: cRes } = useQuery({ queryKey:['categories'], queryFn: categoriesAPI.list });
  const cats = cRes?.data || [];

  const createMut = useMutation({
    mutationFn: data => categoriesAPI.create({ ...data, user_id: user?.id }),
    onSuccess:  () => { qc.invalidateQueries(['categories']); setAdding(false); setForm({ name:'', color:'#818CF8', icon:'👤', type:'custom', description:'', auto_flow:false }); show('Category created!'); },
  });
  const deleteMut = useMutation({
    mutationFn: id => categoriesAPI.delete(id),
    onSuccess:  () => { qc.invalidateQueries(['categories']); show('Deleted'); },
  });

  async function seedDefaults() {
    for (const cat of DEFAULT_CATS) await categoriesAPI.create({ ...cat, user_id: user?.id });
    qc.invalidateQueries(['categories']); show('Default categories created!');
  }

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div className="p-4 sm:p-6 max-w-4xl anim-fade-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white" style={{fontFamily:'Space Grotesk'}}>Categories</h1>
          <p className="text-sm text-gray-500 mt-0.5">Organize leads into different engagement flows</p>
        </div>
        <div className="flex gap-2">
          {cats.length === 0 && <button onClick={seedDefaults} className="btn btn-sec text-xs">Seed Defaults</button>}
          <button onClick={() => setAdding(true)} className="btn btn-pri text-xs"><Plus size={13}/> New Category</button>
        </div>
      </div>

      {/* Add form */}
      {adding && (
        <div className="card p-5 mb-6 border border-indigo-500 border-opacity-30">
          <h3 className="text-sm font-bold text-white mb-4">Create Category</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
            <div><label className="lbl">Name</label><input className="inp" placeholder="e.g. Hot Prospects" value={form.name} onChange={f('name')}/></div>
            <div>
              <label className="lbl">Type</label>
              <select className="inp" value={form.type} onChange={f('type')}>
                {Object.entries(TYPES).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="mb-3"><label className="lbl">Description</label><input className="inp" placeholder="What is this category for?" value={form.description} onChange={f('description')}/></div>
          <div className="text-xs text-indigo-400 bg-indigo-900 rounded-xl p-3 mb-4">{TYPE_DESC[form.type]}</div>
          <div className="mb-4">
            <label className="lbl">Icon</label>
            <div className="flex gap-2 flex-wrap mt-1">
              {ICONS.map(ic => (
                <button key={ic} type="button" onClick={() => setForm(p => ({...p, icon:ic}))}
                  className={`w-9 h-9 text-lg rounded-xl border-2 transition-all ${form.icon===ic ? 'border-indigo-500 bg-indigo-900' : 'border-gray-800 hover:border-gray-700'}`}>
                  {ic}
                </button>
              ))}
            </div>
          </div>
          <div className="mb-5">
            <label className="lbl">Color</label>
            <div className="flex gap-2 mt-1">
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(p => ({...p, color:c}))}
                  className={`w-7 h-7 rounded-full border-2 transition-all ${form.color===c ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{background:c}}/>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => createMut.mutate(form)} disabled={!form.name} className="btn btn-pri text-xs"><Check size={12}/> Create</button>
            <button onClick={() => setAdding(false)} className="btn btn-sec text-xs">Cancel</button>
          </div>
        </div>
      )}

      {cats.length === 0 && !adding && (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-4">🗂</div>
          <div className="text-white font-bold mb-1">No categories yet</div>
          <div className="text-gray-500 text-sm mb-5">Create categories to organize your prospects into different flows</div>
          <button onClick={seedDefaults} className="btn btn-pri text-xs mx-auto">Create Default Categories</button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cats.map(cat => (
          <div key={cat.id} className="card-hover p-5 group">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={{background:cat.color+'20'}}>
                  {cat.icon}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{cat.name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{TYPES[cat.type]||cat.type}</div>
                </div>
              </div>
              <button onClick={() => { if(confirm('Delete? Leads will be uncategorized.')) deleteMut.mutate(cat.id); }}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-gray-700 hover:text-red-400">
                <Trash2 size={13}/>
              </button>
            </div>
            {cat.description && <p className="text-xs text-gray-500 mb-4 leading-relaxed">{cat.description}</p>}
            <div className="flex items-center justify-between pt-3 border-t border-gray-800">
              <div className="text-sm font-bold" style={{color:cat.color}}>
                {cat.leads?.[0]?.count||0} leads
              </div>
              <div className="flex items-center gap-2">
                {cat.auto_flow && <span className="badge bg-emerald-900 text-emerald-400 text-[10px]">Auto-flow ✓</span>}
                <div className="w-2 h-2 rounded-full" style={{background:cat.color}}/>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
