import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth, useToast } from './store';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import Leads from './pages/Leads';
import LeadDetail from './pages/LeadDetail';
import Messages from './pages/Messages';
import AIAssistant from './pages/AIAssistant';
import Categories from './pages/Categories';
import Analytics from './pages/Analytics';
import Search from './pages/Search';
import './index.css';

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });

function Guard({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center"><div className="animate-spin h-8 w-8 rounded-full border-2 border-[#0A66C2] border-t-transparent"/></div>;
  return user ? children : <Navigate to="/login" replace />;
}

function Toast() {
  const { toast } = useToast();
  if (!toast) return null;
  return <div className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white ${toast.type==='error'?'bg-red-500':'bg-gray-900'}`}>{toast.message}</div>;
}

export default function App() {
  const { init } = useAuth();
  useEffect(() => { init(); }, []);
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Guard><Layout /></Guard>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"  element={<Dashboard />} />
            <Route path="pipeline"   element={<Pipeline />} />
            <Route path="leads"      element={<Leads />} />
            <Route path="leads/:id"  element={<LeadDetail />} />
            <Route path="messages"   element={<Messages />} />
            <Route path="ai"         element={<AIAssistant />} />
            <Route path="categories" element={<Categories />} />
            <Route path="analytics"  element={<Analytics />} />
            <Route path="search"     element={<Search />} />
          </Route>
        </Routes>
        <Toast />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
