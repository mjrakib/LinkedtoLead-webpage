import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leadsAPI, scoreLead } from '../utils/supabase';
import { Link } from 'react-router-dom';
import { Plus, ChevronRight } from 'lucide-react';
import { useToast } from '../store';

const STAGES = [
  { key:'prospect',   label:'Prospect',   color:'#6B7280', glow:'rgba(107,114,128,0.15)'  },
  { key:'connected',  label:'Connected',  color:'#818CF8', glow:'rgba(99,102,241,0.15)'   },
  { key:'warm',       label:'Warm',       color:'#FBBF24', glow:'rgba(245,158,11,0.15)'   },
  { key:'interested', label:'Interested', color:'#FB923C', glow:'rgba(249,115,22,0.15)'   },
  { key:'lead',       label:'Lead',       color:'#34D399', glow:'rgba(16,185,129,0.15)'   },
  { key:'client',     label:'Client',     color:'#A78BFA', glow:'rgba(167,139,250,0.15)'  },
];
const NEXT = { prospect:'connected', connected:'warm', warm:'interested', interested:'lead', lead:'client' };

export default function Pipeline() {
  const qc = useQueryClient();
  const { show } = useToast();
  const { data, isLoading } = useQuery({ queryKey:['leads','pipeline'], queryFn:()=>leadsAPI.list({}) });
  const leads = data?.data || [];

  const moveMut = useMutation({
    mutationFn: ({id,status}) => leadsAPI.update(id,{status}),
    onSuccess: () => { qc.invalidateQueries(['leads']); show('Lead moved!'); },
  });

  return (
    <div className="p-4 sm:p-6 flex flex-col anim-fade-up" style={{height:'calc(100vh - 56px)'}}>
      <div className="flex items-center justify-between mb-5 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white" style={{fontFamily:'Space Grotesk'}}>Pipeline</h1>
          <p className="text-sm text-gray-500 mt-0.5">{leads.length} leads across all stages</p>
        </div>
        <Link to="/leads" className="btn btn-pri text-xs"><Plus size={13}/> Add Lead</Link>
      </div>

      {isLoading && <div className="flex-1 flex items-center justify-center text-gray-600">Loading pipeline…</div>}

      {!isLoading && (
        <div className="flex gap-3 overflow-x-auto pb-4 flex-1 min-h-0">
          {STAGES.map(stage => {
            const stageLeads = leads.filter(l=>l.status===stage.key);
            return (
              <div key={stage.key} className="flex-shrink-0 w-48 flex flex-col min-h-0">
                {/* Column header */}
                <div className="flex items-center justify-between px-3 py-2.5 rounded-xl mb-2 flex-shrink-0 border border-white border-opacity-5"
                  style={{background:stage.glow}}>
                  <span className="text-xs font-bold" style={{color:stage.color}}>{stage.label}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{background:`${stage.color}25`,color:stage.color}}>{stageLeads.length}</span>
                </div>

                {/* Cards */}
                <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
                  {stageLeads.map(l => {
                    const score = scoreLead(l);
                    return (
                      <div key={l.id} className="card-hover p-3 group">
                        <Link to={`/leads/${l.id}`}>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                              style={{background:`${stage.color}30`,color:stage.color}}>
                              {l.name?.[0]?.toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{l.name}</div>
                              <div className="text-[10px] text-gray-600 truncate">{l.company||l.headline?.split(' ').slice(0,3).join(' ')}</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`badge text-[9px] ${score.cls}`}>{score.label}</span>
                            <span className="text-[10px] text-gray-700">
                              {l.last_engaged ? `${Math.floor((Date.now()-new Date(l.last_engaged))/86400000)}d ago` : 'New'}
                            </span>
                          </div>
                        </Link>
                        {NEXT[l.status] && (
                          <button onClick={()=>moveMut.mutate({id:l.id,status:NEXT[l.status]})}
                            className="w-full mt-2 text-[10px] py-1 border border-dashed border-gray-800 rounded-lg text-gray-700 hover:border-indigo-500 hover:text-indigo-400 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1">
                            <ChevronRight size={9}/> {NEXT[l.status]}
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {stageLeads.length===0 && (
                    <div className="text-center py-6 text-[11px] text-gray-700 border-2 border-dashed border-gray-800 rounded-xl">Empty</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
