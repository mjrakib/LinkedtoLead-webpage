import { useQuery } from '@tanstack/react-query';
import { analyticsAPI, leadsAPI, scoreLead } from '../utils/supabase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const COLORS = ['#818CF8','#34D399','#FBBF24','#FB923C','#A78BFA','#F87171'];
const stCls = s => ({prospect:'st-prospect',connected:'st-connected',warm:'st-warm',interested:'st-interested',lead:'st-lead',client:'st-client'}[s]||'st-prospect');

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl p-3 text-xs">
      <div className="text-gray-400 mb-1">{label}</div>
      <div className="text-white font-bold">{payload[0].value} leads</div>
    </div>
  );
};

export default function Analytics() {
  const { data: stats }    = useQuery({ queryKey:['analytics'],         queryFn: analyticsAPI.overview });
  const { data: leadsRes } = useQuery({ queryKey:['leads','analytics'], queryFn: ()=>leadsAPI.list({}) });
  const leads = leadsRes?.data || [];

  const statusData = stats?.statusBreakdown
    ? Object.entries(stats.statusBreakdown).map(([name,value]) => ({ name, value }))
    : [];

  // Score distribution
  const scoreData = [
    { name:'Hot 🔥',  value: leads.filter(l => scoreLead(l).score >= 65).length },
    { name:'Warm 🙂', value: leads.filter(l => { const s=scoreLead(l).score; return s>=35&&s<65; }).length },
    { name:'Cold ❄️', value: leads.filter(l => scoreLead(l).score < 35).length },
  ];

  const metrics = [
    { label:'Total Leads',        value:stats?.totalLeads||0,        color:'#818CF8' },
    { label:'Total Interactions', value:stats?.totalInteractions||0,  color:'#34D399' },
    { label:'Clients Won',        value:stats?.clients||0,            color:'#A78BFA' },
    { label:'Active Leads',       value:stats?.active_leads||0,       color:'#FBBF24' },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-5xl anim-fade-up">
      <h1 className="text-xl font-bold text-white mb-5" style={{fontFamily:'Space Grotesk'}}>Analytics</h1>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {metrics.map(m => (
          <div key={m.label} className="card p-4">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{m.label}</div>
            <div className="text-3xl font-bold text-white" style={{fontFamily:'Space Grotesk',color:m.color}}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <div className="card p-5">
          <h2 className="text-sm font-bold text-white mb-4">Leads by Status</h2>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={statusData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
                <XAxis dataKey="name" tick={{fontSize:10, fill:'#6B7280'}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:10, fill:'#6B7280'}} axisLine={false} tickLine={false}/>
                <Tooltip content={<CustomTooltip/>}/>
                <Bar dataKey="value" radius={[6,6,0,0]}>
                  {statusData.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-[200px] text-gray-700 text-sm">No data yet</div>}
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold text-white mb-4">Lead Score Distribution</h2>
          {leads.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={scoreData} cx="50%" cy="50%" outerRadius={75} innerRadius={40} dataKey="value"
                  label={({name,value}) => value > 0 ? `${name}: ${value}` : ''} labelLine={false}
                  fontSize={10}>
                  {scoreData.map((_,i) => <Cell key={i} fill={['#F87171','#FBBF24','#60A5FA'][i]}/>)}
                </Pie>
                <Tooltip content={<CustomTooltip/>}/>
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-[200px] text-gray-700 text-sm">No data yet</div>}
        </div>
      </div>

      {/* Funnel metrics */}
      <div className="card p-5 mb-5">
        <h2 className="text-sm font-bold text-white mb-4">Conversion Funnel</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label:'Connection Rate', pct: stats?.totalLeads ? Math.round((stats.connected/stats.totalLeads)*100)||0 : 0, color:'#818CF8', desc:'Prospects → Connected' },
            { label:'Lead Rate',       pct: stats?.connected  ? Math.round((stats.active_leads/stats.connected)*100)||0  : 0, color:'#FBBF24', desc:'Connected → Lead' },
            { label:'Close Rate',      pct: stats?.active_leads ? Math.round((stats.clients/stats.active_leads)*100)||0   : 0, color:'#34D399', desc:'Lead → Client' },
          ].map(s => (
            <div key={s.label} className="bg-gray-900 rounded-xl p-4">
              <div className="text-xs text-gray-500 mb-1">{s.desc}</div>
              <div className="text-2xl font-bold mb-2" style={{color:s.color, fontFamily:'Space Grotesk'}}>{s.pct}%</div>
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{width:`${s.pct}%`, background:s.color}}/>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Leads table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h2 className="text-sm font-bold text-white">All Leads Overview</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900">
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider">Name</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider">Status</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider hidden sm:table-cell">Score</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider hidden md:table-cell">Company</th>
                <th className="text-xs font-semibold text-gray-500 text-left p-3 uppercase tracking-wider hidden md:table-cell">Added</th>
              </tr>
            </thead>
            <tbody>
              {leads.length===0 && (
                <tr><td colSpan={5} className="text-center py-10 text-gray-600 text-sm">No leads yet</td></tr>
              )}
              {leads.slice(0,20).map(l => {
                const score = scoreLead(l);
                return (
                  <tr key={l.id} className="border-b border-gray-800 hover:bg-gray-900 transition-colors">
                    <td className="p-3 text-sm font-semibold text-white">{l.name}</td>
                    <td className="p-3"><span className={`badge ${stCls(l.status)}`}>{l.status}</span></td>
                    <td className="p-3 hidden sm:table-cell"><span className={`badge ${score.cls} text-xs`}>{score.label}</span></td>
                    <td className="p-3 text-xs text-gray-500 hidden md:table-cell">{l.company||'—'}</td>
                    <td className="p-3 text-xs text-gray-600 hidden md:table-cell">{new Date(l.created_at).toLocaleDateString()}</td>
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
