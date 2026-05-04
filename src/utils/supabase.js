import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/* ── Auth ──────────────────────────────────────── */
export const authAPI = {
  register: (email, password, name) =>
    supabase.auth.signUp({ email, password, options: { data: { name } } }),
  login: (email, password) =>
    supabase.auth.signInWithPassword({ email, password }),
  logout: () => supabase.auth.signOut(),
  session: () => supabase.auth.getSession(),
};

/* ── Leads ─────────────────────────────────────── */
export const leadsAPI = {
  list: async (filters = {}) => {
    let q = supabase.from('leads').select('*, categories(name,color,icon)').order('created_at', { ascending: false });
    if (filters.search) q = q.or(`name.ilike.%${filters.search}%,headline.ilike.%${filters.search}%,company.ilike.%${filters.search}%,search_keyword.ilike.%${filters.search}%,search_title.ilike.%${filters.search}%`);
    if (filters.status) q = q.eq('status', filters.status);
    if (filters.category_id) q = q.eq('category_id', filters.category_id);
    if (filters.keyword) q = q.ilike('search_keyword', `%${filters.keyword}%`);
    return q;
  },
  get: (id) => supabase.from('leads').select('*, categories(*), interactions(*), reminders(*)').eq('id', id).single(),
  create: (data) => supabase.from('leads').insert(data).select().single(),
  update: (id, data) => supabase.from('leads').update(data).eq('id', id),
  delete: (id) => supabase.from('leads').delete().eq('id', id),
  bulkUpdateCategory: (ids, category_id) => supabase.from('leads').update({ category_id }).in('id', ids),
};

/* ── Interactions ──────────────────────────────── */
export const interactionsAPI = {
  create: (data) => supabase.from('interactions').insert(data),
  list: (lead_id) => supabase.from('interactions').select('*').eq('lead_id', lead_id).order('sent_at', { ascending: false }),
};

/* ── Categories ────────────────────────────────── */
export const categoriesAPI = {
  list: () => supabase.from('categories').select('*, leads(count)').order('created_at'),
  create: (data) => supabase.from('categories').insert(data).select().single(),
  update: (id, data) => supabase.from('categories').update(data).eq('id', id),
  delete: async (id) => {
    await supabase.from('leads').update({ category_id: null }).eq('category_id', id);
    return supabase.from('categories').delete().eq('id', id);
  },
};

/* ── Reminders ─────────────────────────────────── */
export const remindersAPI = {
  list: () => supabase.from('reminders').select('*, leads(id,name,status,headline,category_id)').eq('done', false).order('due_at'),
  create: (data) => supabase.from('reminders').insert(data),
  done: (id) => supabase.from('reminders').update({ done: true }).eq('id', id),
};

/* ── Analytics ─────────────────────────────────── */
export const analyticsAPI = {
  overview: async () => {
    const [{ data: leads }, { data: interactions }] = await Promise.all([
      supabase.from('leads').select('status'),
      supabase.from('interactions').select('id', { count: 'exact' }),
    ]);
    const breakdown = {};
    (leads || []).forEach(l => { breakdown[l.status] = (breakdown[l.status] || 0) + 1; });
    return {
      totalLeads: leads?.length || 0,
      totalInteractions: interactions?.length || 0,
      statusBreakdown: breakdown,
      clients: breakdown.client || 0,
      active_leads: breakdown.lead || 0,
      connected: breakdown.connected || 0,
      prospects: breakdown.prospect || 0,
    };
  },
};

/* ── Claude AI (via Vercel serverless proxy) ────── */
// Calls /api/claude (our own Vercel function) instead of
// Anthropic directly — fixes CORS browser block.

async function claude(prompt) {
  const res = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, max_tokens: 700 }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Proxy error: ${res.status}`);
  let content = (data.content || '').trim();
  content = content.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(content);
}

// Alias so all callers below work unchanged
const gpt = claude;

export const aiAPI = {
  comments: (postContent, authorName, authorTitle) => gpt(
    `You are a LinkedIn expert. Generate 3 comment options for this post.
Post by ${authorName||'someone'} (${authorTitle||'professional'}): "${postContent.slice(0,800)}"
Return ONLY raw JSON (no markdown): {"comments":[{"type":"Insightful","text":"..."},{"type":"Contrarian","text":"..."},{"type":"Question","text":"..."}]}
Rules: each under 250 chars, no "Great post!", reference something specific, sound human.`
  ),

  message: (prospect, stage) => {
    const guide = { greeting:'Warm greeting after connecting. Reference their work. End with a soft question. No pitch.', followup_1:'Follow-up 3 days later. Share a relevant insight. No pitch yet.', followup_2:'Second follow-up. Hint at how you might help.', offer:'Soft service offer focused on THEIR problem. One clear ask.', call_booking:'Ask for 15-min call. Low pressure. Say what they get from it.' };
    return gpt(`Write a LinkedIn DM. Name:${prospect.name} Title:${prospect.headline||''} Company:${prospect.company||''}
Stage:${stage} Goal:${guide[stage]||'Follow up'}
Return ONLY raw JSON: {"message":"..."}
Rules: under 290 chars, first name only, human tone, no "I hope this finds you well".`);
  },

  connectionNote: (prospect) => gpt(
    `Write a LinkedIn connection request note. Person: ${prospect.name}, ${prospect.headline||''} at ${prospect.company||''}
Return ONLY raw JSON: {"note":"..."}
Rules: max 280 chars, personal, no "I came across your profile".`
  ),

  profileAnalysis: (profileData) => gpt(
    `Analyze this LinkedIn profile. Name:${profileData.name} Headline:${profileData.headline||'none'} About:${(profileData.about||'').slice(0,400)}
Return ONLY raw JSON: {"score":72,"headline_suggestion":"...","about_suggestion":"...","key_improvements":["...","...","..."],"banner_idea":"...","content_angle":"..."}`, 0.7
  ),

  searchStrategy: (goal, audience) => gpt(
    `LinkedIn search strategy. Goal:${goal} Target:${audience}
Return ONLY raw JSON: {"keywords":["..."],"job_titles":["..."],"industries":["..."],"boolean_search":"...","engagement_tip":"..."}`, 0.7
  ),
};

/* ── Lead Scoring ──────────────────────────────────── */
export function scoreLead(lead) {
  let score = 0;
  const interactions = lead.interactions?.length || 0;
  const daysSince = lead.last_engaged
    ? Math.floor((Date.now() - new Date(lead.last_engaged)) / 86400000)
    : 999;

  // Status score
  const statusScore = { prospect:5, connected:15, warm:30, interested:50, lead:70, client:100 };
  score += statusScore[lead.status] || 0;

  // Interaction frequency
  score += Math.min(interactions * 5, 25);

  // Recency
  if (daysSince <= 1)  score += 20;
  else if (daysSince <= 3)  score += 12;
  else if (daysSince <= 7)  score += 6;
  else if (daysSince > 30) score -= 10;

  // Has headline/company (profile quality)
  if (lead.headline) score += 5;
  if (lead.company)  score += 5;

  score = Math.max(0, Math.min(100, score));

  if (score >= 65) return { score, label: 'Hot 🔥',  cls: 'score-hot',  color: '#F87171' };
  if (score >= 35) return { score, label: 'Warm 🙂', cls: 'score-warm', color: '#FBBF24' };
  return              { score, label: 'Cold ❄️',  cls: 'score-cold', color: '#60A5FA' };
}
