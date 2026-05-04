import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Kanban, MessageSquare,
  Sparkles, Tag, BarChart2, Search, LogOut, Menu, X, Zap
} from 'lucide-react';
import { useAuth } from '../store';

const nav = [
  { to:'/dashboard',  icon:LayoutDashboard, label:'Dashboard'   },
  { to:'/pipeline',   icon:Kanban,          label:'Pipeline'    },
  { to:'/leads',      icon:Users,           label:'Leads'       },
  { to:'/search',     icon:Search,          label:'Search'      },
  { to:'/messages',   icon:MessageSquare,   label:'Messages'    },
  { to:'/ai',         icon:Sparkles,        label:'AI Tools'    },
  { to:'/categories', icon:Tag,             label:'Categories'  },
  { to:'/analytics',  icon:BarChart2,       label:'Analytics'   },
];

function SidebarContent({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  async function handleLogout() { await logout(); navigate('/login'); onClose?.(); }

  return (
    <aside className="w-56 bg-[#0F0F14] border-r border-white/5 flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Zap size={16} className="text-white" fill="white"/>
          </div>
          <div>
            <div className="text-sm font-bold text-white" style={{fontFamily:'Space Grotesk'}}>LinkedtoLead</div>
            <div className="text-[10px] text-indigo-400 font-medium">Pro Workspace</div>
          </div>
        </div>
        {onClose && <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300 md:hidden"><X size={15}/></button>}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest px-3 mb-2">Workspace</div>
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} onClick={onClose}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={15}/><span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 pb-4 border-t border-white/5 pt-3">
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-white/5 cursor-pointer group transition-all">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {(user?.user_metadata?.name||user?.email||'U')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-gray-200 truncate">{user?.user_metadata?.name||'User'}</div>
            <div className="text-[10px] text-gray-500 truncate">{user?.email}</div>
          </div>
          <button onClick={handleLogout} className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-red-400 p-1">
            <LogOut size={13}/>
          </button>
        </div>
      </div>
    </aside>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex h-screen overflow-hidden bg-[#0F0F14]">
      <div className="hidden md:flex flex-shrink-0"><SidebarContent/></div>
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={()=>setOpen(false)}/>
          <div className="relative z-10"><SidebarContent onClose={()=>setOpen(false)}/></div>
        </div>
      )}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-[#0F0F14] border-b border-white/5 flex-shrink-0">
          <button onClick={()=>setOpen(true)} className="p-1.5 text-gray-400 hover:bg-white/5 rounded-lg"><Menu size={18}/></button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-indigo-500 flex items-center justify-center"><Zap size={12} className="text-white"/></div>
            <span className="text-sm font-bold text-white" style={{fontFamily:'Space Grotesk'}}>LinkedtoLead</span>
          </div>
        </div>
        <main className="flex-1 overflow-y-auto"><Outlet/></main>
      </div>
    </div>
  );
}
