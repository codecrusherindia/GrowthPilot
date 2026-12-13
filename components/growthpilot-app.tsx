'use client'

import type { FormEvent, ReactNode } from 'react'
import useSWR from 'swr'
import { useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Bell, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, CircleHelp, Clipboard, Clock3, Command,
  FileText, Filter, Flame, FolderKanban, Gauge, Globe2, Grid2X2, LayoutDashboard, Lightbulb,
  ListTodo, Mail, Menu, MessageSquareText, MoreHorizontal, Plus, Search, Send, Settings2, Sparkles,
  Target, Users, X, Zap,
} from 'lucide-react'
import type { Activity as ActivityItem, Campaign, ContentItem, FollowUp, Lead, LeadStatus, WorkspaceState } from '@/lib/growthpilot-data'
import { seedWorkspace } from '@/lib/growthpilot-data'

type View = 'Dashboard' | 'AI Copilot' | 'Leads' | 'Follow-ups' | 'Campaigns' | 'Content Studio' | 'Social Calendar' | 'Analytics' | 'Settings'
type WorkspaceResponse = { state: WorkspaceState; updatedAt: string | Date }
const fetcher = async (url: string): Promise<WorkspaceResponse> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load your Monsoon Growth workspace.')
  return response.json()
}
const navigation: { label: View; icon: typeof LayoutDashboard; section: 'main' | 'workspace' }[] = [
  { label: 'Dashboard', icon: LayoutDashboard, section: 'main' },
  { label: 'AI Copilot', icon: Sparkles, section: 'main' },
  { label: 'Leads', icon: Users, section: 'workspace' },
  { label: 'Follow-ups', icon: ListTodo, section: 'workspace' },
  { label: 'Campaigns', icon: Target, section: 'workspace' },
  { label: 'Content Studio', icon: FileText, section: 'workspace' },
  { label: 'Social Calendar', icon: CalendarDays, section: 'workspace' },
  { label: 'Analytics', icon: BarChart3, section: 'workspace' },
  { label: 'Settings', icon: Settings2, section: 'workspace' },
]
const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const makeId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const stageOrder: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won']

function IconButton({ children, label, onClick }: { children: ReactNode; label: string; onClick?: () => void }) {
  return <button aria-label={label} title={label} onClick={onClick} className="icon-button">{children}</button>
}

function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'blue' | 'green' | 'amber' | 'violet' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

function Avatar({ name, size = 'normal' }: { name: string; size?: 'normal' | 'small' }) {
  const initials = name.split(' ').map((part) => part[0]).slice(0, 2).join('')
  return <span className={`avatar avatar-${size}`} aria-label={name}>{initials}</span>
}

export function GrowthPilotApp() {
  const { data, error, isLoading, mutate } = useSWR<WorkspaceResponse>('/api/workspace', fetcher, { revalidateOnFocus: false, shouldRetryOnError: false })
  const [view, setView] = useState<View>('Dashboard')
  const [search, setSearch] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const state = data?.state ?? seedWorkspace
  const selectedLead = state.leads.find((lead) => lead.id === selectedLeadId) ?? null
  const metrics = useMemo(() => {
    const openLeads = state.leads.filter((lead) => lead.status !== 'Won')
    const wonLeads = state.leads.filter((lead) => lead.status === 'Won')
    const activeCampaigns = state.campaigns.filter((campaign) => campaign.status === 'Active')
    const totalReach = state.campaigns.reduce((total, campaign) => total + campaign.reach, 0)
    const totalConversions = state.campaigns.reduce((total, campaign) => total + campaign.conversions, 0)
    return {
      openLeads,
      wonLeads,
      pipeline: openLeads.reduce((total, lead) => total + lead.value, 0),
      wonValue: wonLeads.reduce((total, lead) => total + lead.value, 0),
      conversionRate: state.leads.length ? Math.round((wonLeads.length / state.leads.length) * 100) : 0,
      activeCampaigns: activeCampaigns.length,
      totalReach,
      totalConversions,
    }
  }, [state])

  async function saveWorkspace(nextState: WorkspaceState, successMessage = 'Changes saved to Monsoon Growth workspace') {
    const next = { ...(data ?? { state, updatedAt: new Date().toISOString() }), state: nextState }
    try {
      await mutate(async () => {
        const response = await fetch('/api/workspace', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nextState) })
        if (!response.ok) throw new Error('Save failed')
        return { ...next, updatedAt: new Date().toISOString() }
      }, { optimisticData: next, rollbackOnError: true, revalidate: false })
      setToast(successMessage)
    } catch {
      setToast('Could not save changes. Please try again.')
    }
    window.setTimeout(() => setToast(''), 3000)
  }

  async function askCopilot(question: string) {
    const context = JSON.stringify({ leads: state.leads, campaigns: state.campaigns, followUps: state.followUps.map(({ title, due, status, leadId }) => ({ title, due, status, leadId })) })
    const response = await fetch('/api/copilot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, context }) })
    const payload = await response.json()
    if (!response.ok) throw new Error(payload.error || 'Copilot is unavailable')
    return payload as { answer: string; mode: string }
  }

  function appendActivity(item: Omit<ActivityItem, 'id' | 'time'>, nextState = state) {
    return { ...nextState, activities: [{ ...item, id: makeId('ac'), time: 'Just now' }, ...nextState.activities].slice(0, 40) }
  }

  function renderContent() {
    if (isLoading) return <LoadingState />
    if (error && !data) return <ErrorState onRetry={() => mutate()} />
    const props = { state, metrics, saveWorkspace, askCopilot, setView, setSelectedLeadId, search, setSearch }
    switch (view) {
      case 'AI Copilot': return <CopilotView {...props} />
      case 'Leads': return <LeadsView {...props} />
      case 'Follow-ups': return <FollowUpsView {...props} />
      case 'Campaigns': return <CampaignsView {...props} />
      case 'Content Studio': return <ContentStudioView {...props} />
      case 'Social Calendar': return <CalendarView {...props} />
      case 'Analytics': return <AnalyticsView {...props} />
      case 'Settings': return <SettingsView state={state} saveWorkspace={saveWorkspace} />
      default: return <DashboardView {...props} />
    }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row"><div className="brand-mark"><Sparkles size={17} /></div><span className="brand-name">growthpilot</span><span className="brand-ai">AI</span><IconButton label="Collapse navigation" onClick={() => setSidebarOpen(false)}><ChevronLeft size={16} /></IconButton></div>
        <button className="workspace-switcher" onClick={() => setView('Settings')}>
          <span className="workspace-logo">MG</span><span className="workspace-copy"><strong>{state.workspaceName ?? 'Monsoon Growth Studio'}</strong><small>Agency workspace</small></span><ChevronsUpDown size={15} className="muted-icon" />
        </button>
        <nav className="side-nav" aria-label="Main navigation">
          <p className="nav-section-label">WORKSPACE</p>
          {navigation.filter((item) => item.section === 'main').map((item) => <NavItem key={item.label} item={item} active={view === item.label} onClick={() => { setView(item.label); setSidebarOpen(false) }} />)}
          <p className="nav-section-label nav-section-spaced">GROWTH TOOLS</p>
          {navigation.filter((item) => item.section === 'workspace').map((item) => <NavItem key={item.label} item={item} active={view === item.label} onClick={() => { setView(item.label); setSidebarOpen(false) }} badge={item.label === 'Follow-ups' ? state.followUps.filter((followUp) => followUp.status !== 'Sent').length : undefined} />)}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-title"><Zap size={14} /><span>Growth plan</span><span className="plan-pill">DEMO</span></div><div className="plan-progress"><span /></div><p>Workspace data is stored securely in Neon.</p></div>
          <button className="profile-button" onClick={() => setView('Settings')}><Avatar name="Aarushi Mehta" size="small" /><span className="profile-copy"><strong>Aarushi Mehta</strong><small>Workspace owner</small></span><MoreHorizontal size={17} /></button>
        </div>
      </aside>

      <main className="main-column">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button><div className="breadcrumb"><span>{state.workspaceName ?? 'Monsoon Growth Studio'}</span><ChevronRight size={13} /><strong>{view}</strong></div></div>
          <div className="topbar-actions"><label className="global-search"><Search size={16} /><input aria-label="Search workspace" placeholder="Search leads, campaigns..." value={search} onChange={(event) => { setSearch(event.target.value); if (event.target.value) setView('Leads') }} /><kbd>⌘ K</kbd></label><IconButton label="Notifications"><Bell size={17} /></IconButton><span className="topbar-avatar"><Avatar name="Aarushi Mehta" size="small" /></span></div>
        </header>
        <div className="content-area">
          <div className="demo-ribbon"><span className="demo-pulse" /> DEMO WORKSPACE <span>·</span> Fictional records for product exploration <button onClick={() => setView('Settings')}>About demo <ArrowRight size={12} /></button></div>
          {renderContent()}
        </div>
      </main>
      {toast && <div className={`toast ${toast.startsWith('Could not') ? 'toast-error' : ''}`} role="status"><CheckCircle2 size={16} />{toast}</div>}
      {selectedLead && <LeadDrawer lead={selectedLead} state={state} saveWorkspace={saveWorkspace} close={() => setSelectedLeadId(null)} />}
    </div>
  )
}

function NavItem({ item, active, onClick, badge }: { item: (typeof navigation)[number]; active: boolean; onClick: () => void; badge?: number }) {
  const Icon = item.icon
  return <button className={`nav-item ${active ? 'nav-active' : ''}`} onClick={onClick}><Icon size={17} strokeWidth={active ? 2.2 : 1.8} /><span>{item.label}</span>{badge ? <span className="nav-badge">{badge}</span> : null}</button>
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>
}

function Button({ children, variant = 'primary', onClick, disabled = false, icon, type = 'button' }: { children: ReactNode; variant?: 'primary' | 'secondary' | 'ghost'; onClick?: () => void; disabled?: boolean; icon?: ReactNode; type?: 'button' | 'submit' }) {
  return <button type={type} className={`button button-${variant}`} onClick={onClick} disabled={disabled}>{icon}{children}</button>
}

function LoadingState() {
  return <div className="loading-state"><div className="loading-mark"><Sparkles size={18} /></div><strong>Opening your workspace</strong><span>Syncing Monsoon Growth demo data from Neon…</span></div>
}
function ErrorState({ onRetry }: { onRetry: () => void }) {
  return <div className="error-state"><div className="error-icon"><Globe2 size={19} /></div><h2>We couldn’t load this workspace</h2><p>Your changes are not lost. Check the Neon connection and try again.</p><Button onClick={onRetry}>Try again</Button></div>
}

function DashboardView({ state, metrics, setView, setSelectedLeadId }: ViewProps) {
  const nextLead = [...metrics.openLeads].sort((a, b) => b.score - a.score)[0]
  return <>
    <PageHeading eyebrow="WEDNESDAY, 17 JUNE 2026" title="Good morning, Aarushi" description="Here’s the latest on your growth engine." action={<Button variant="secondary" icon={<CalendarDays size={15} />}>This month <ChevronDown size={14} /></Button>} />
    <div className="stat-grid">
      <StatCard label="Open pipeline" value={money(metrics.pipeline)} change="Across active opportunities" icon={<FolderKanban size={17} />} trend="up" />
      <StatCard label="Qualified leads" value={String(metrics.openLeads.filter((lead) => ['Qualified', 'Proposal'].includes(lead.status)).length)} change={`${metrics.openLeads.length} open opportunities`} icon={<Users size={17} />} trend="up" />
      <StatCard label="Won this period" value={money(metrics.wonValue)} change={`${metrics.wonLeads.length} converted lead${metrics.wonLeads.length === 1 ? '' : 's'}`} icon={<Target size={17} />} trend="positive" />
      <StatCard label="Campaign conversions" value={String(metrics.totalConversions)} change={`${metrics.activeCampaigns} active campaign${metrics.activeCampaigns === 1 ? '' : 's'}`} icon={<Zap size={17} />} trend="neutral" />
    </div>
    <div className="dashboard-grid">
      <section className="panel pipeline-panel"><div className="panel-heading"><div><h2>Pipeline overview</h2><p>Lead count by current stage</p></div><button className="text-action" onClick={() => setView('Leads')}>View leads <ArrowRight size={14} /></button></div><PipelineChart leads={state.leads} /></section>
      <section className="panel trend-panel"><div className="panel-heading"><div><h2>Lead activity</h2><p>New records this month</p></div><span className="panel-chip"><Activity size={13} /> Demo data</span></div><ActivityChart /></section>
      <section className="panel insights-panel"><div className="panel-heading"><div className="title-with-icon"><span className="insight-icon"><Sparkles size={15} /></span><div><h2>Growth insights</h2><p>Based on your workspace records</p></div></div><Badge tone="violet">AI assist</Badge></div><div className="insight-copy"><strong>{nextLead ? `${nextLead.name} is ready for a thoughtful next step` : 'Start with your next opportunity'}</strong><p>{nextLead ? `${nextLead.company} has a ${nextLead.score}/100 score and ${money(nextLead.value)} potential value. A proposal follow-up is already in your drafts.` : 'Add a lead to get a record-aware recommendation.'}</p></div><button className="insight-link" onClick={() => setView('AI Copilot')}>Ask GrowthPilot <ArrowRight size={14} /></button></section>
      <section className="panel actions-panel"><div className="panel-heading"><div><h2>Priority actions</h2><p>A clear next move for today</p></div><span className="count-bubble">3</span></div><ActionRow icon={<Mail size={15} />} tone="blue" title="Review proposal follow-up" subtitle="Aarav Mehta · Paper Boat Creative" onClick={() => setView('Follow-ups')} /><ActionRow icon={<Clock3 size={15} />} tone="amber" title="Reach out to Ananya Iyer" subtitle="Qualified lead · 86 score" onClick={() => setView('Follow-ups')} /><ActionRow icon={<Target size={15} />} tone="green" title="Finish the summer campaign brief" subtitle="Draft · Email + Instagram" onClick={() => setView('Campaigns')} /></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>What’s happening across the workspace</p></div><button className="text-action" onClick={() => setView('Analytics')}>Activity report <ArrowRight size={14} /></button></div><ActivityList activities={state.activities.slice(0, 4)} /></section>
    </div>
    <div className="data-footnote"><span className="demo-pulse" /> Demo metrics use sample records and are not live business results.</div>
  </>
}

function StatCard({ label, value, change, icon, trend }: { label: string; value: string; change: string; icon: ReactNode; trend: 'up' | 'positive' | 'neutral' }) {
  return <section className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><div className="stat-value">{value}</div><div className="stat-bottom">{trend !== 'neutral' && <span className={`trend-icon trend-${trend}`}>{trend === 'positive' ? <ArrowUpRight size={13} /> : <ArrowUpRight size={13} />}</span>}<span>{change}</span></div></section>
}
function PipelineChart({ leads }: { leads: Lead[] }) {
  const values = stageOrder.map((stage) => ({ stage, count: leads.filter((lead) => lead.status === stage).length }))
  const max = Math.max(...values.map((item) => item.count), 1)
  const colors = ['#a6afbd', '#8290a7', '#6579a8', '#5866b8', '#2c8a68']
  return <div className="pipeline-chart"><div className="chart-total"><strong>{leads.length}</strong><span>total leads</span></div><div className="pipeline-bars">{values.map((item, index) => <div className="stage-column" key={item.stage}><strong>{item.count}</strong><div className="stage-bar-track"><span style={{ height: `${Math.max((item.count / max) * 100, 6)}%`, backgroundColor: colors[index] }} /></div><span className="stage-name">{item.stage}</span></div>)}</div></div>
}
function ActivityChart() {
  const heights = [26, 36, 31, 49, 42, 61, 56, 68, 54, 83, 74, 92]
  return <div className="activity-chart"><div className="chart-y-labels"><span>24</span><span>16</span><span>8</span><span>0</span></div><div className="chart-bars-wrap"><div className="chart-grid-lines"><i /><i /><i /><i /></div><div className="chart-bars">{heights.map((height, index) => <div className="chart-bar" key={index} style={{ height: `${height}%` }} />)}</div><div className="chart-x-labels"><span>1 Jun</span><span>7 Jun</span><span>14 Jun</span><span>17 Jun</span></div></div></div>
}
function ActionRow({ icon, tone, title, subtitle, onClick }: { icon: ReactNode; tone: string; title: string; subtitle: string; onClick: () => void }) {
  return <button className="action-row" onClick={onClick}><span className={`action-icon action-${tone}`}>{icon}</span><span className="action-copy"><strong>{title}</strong><small>{subtitle}</small></span><ArrowRight size={15} className="row-arrow" /></button>
}
function ActivityList({ activities }: { activities: ActivityItem[] }) {
  const iconByKind = { lead: <Users size={14} />, campaign: <Target size={14} />, content: <FileText size={14} />, task: <Check size={14} /> }
  return <div className="activity-list">{activities.map((item) => <div className="activity-row" key={item.id}><span className={`activity-mark activity-${item.kind}`}>{iconByKind[item.kind]}</span><span className="activity-copy"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="activity-time">{item.time}</span></div>)}</div>
}

type ViewProps = {
  state: WorkspaceState
  metrics: { openLeads: Lead[]; wonLeads: Lead[]; pipeline: number; wonValue: number; conversionRate: number; activeCampaigns: number; totalReach: number; totalConversions: number }
  saveWorkspace: (state: WorkspaceState, message?: string) => Promise<void>
  askCopilot: (question: string) => Promise<{ answer: string; mode: string }>
  setView: (view: View) => void
  setSelectedLeadId: (id: string | null) => void
  search: string
  setSearch: (search: string) => void
}

function LeadsView({ state, saveWorkspace, setSelectedLeadId, search, setSearch }: ViewProps) {
  const [stage, setStage] = useState('All stages')
  const [source, setSource] = useState('All sources')
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const filtered = state.leads.filter((lead) => `${lead.name} ${lead.company} ${lead.email}`.toLowerCase().includes(search.toLowerCase()) && (stage === 'All stages' || lead.status === stage) && (source === 'All sources' || lead.source === source))
  function createLead(event: FormEvent) {
    event.preventDefault()
    if (!name.trim() || !company.trim() || !email.includes('@')) return
    const lead: Lead = { id: makeId('ld'), name: name.trim(), company: company.trim(), email: email.trim(), source: 'Website', status: 'New', score: 50, value: 5000, lastActivity: 'Just now', notes: 'New lead added to the Monsoon Growth demo workspace.' }
    const activity: ActivityItem = { id: makeId('ac'), title: 'New lead added', detail: `${lead.name} · ${lead.company}`, time: 'Just now', kind: 'lead' }
    void saveWorkspace({ ...state, leads: [lead, ...state.leads], activities: [activity, ...state.activities] }, 'Lead added to workspace')
    setName(''); setCompany(''); setEmail(''); setShowForm(false)
  }
  return <>
    <PageHeading eyebrow="CUSTOMER RELATIONSHIPS" title="Leads" description="Keep every opportunity moving, from first hello to signed." action={<Button onClick={() => setShowForm((open) => !open)} icon={<Plus size={15} />}>Add lead</Button>} />
    {showForm && <form className="inline-form lead-form" onSubmit={createLead}><label>Full name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Jamie Lee" /></label><label>Company<input required value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company name" /></label><label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="jamie@company.com" /></label><div className="form-buttons"><Button type="submit">Save lead</Button><Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button></div></form>}
    <div className="leads-summary"><div className="leads-summary-main"><span className="summary-count">{filtered.length}</span><span>contacts</span><span className="summary-sep" /><span className="summary-secondary">{money(state.leads.reduce((total, lead) => total + (lead.status === 'Won' ? 0 : lead.value), 0))} open pipeline</span></div><div className="filter-toolbar"><label className="table-search"><Search size={15} /><input aria-label="Search leads" placeholder="Find a lead..." value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="filter-select"><Filter size={14} /><select value={stage} onChange={(event) => setStage(event.target.value)} aria-label="Filter by pipeline stage"><option>All stages</option>{stageOrder.map((value) => <option key={value}>{value}</option>)}</select></label><label className="filter-select"><select value={source} onChange={(event) => setSource(event.target.value)} aria-label="Filter by lead source"><option>All sources</option>{['Website', 'Referral', 'LinkedIn', 'Webinar', 'Instagram'].map((value) => <option key={value}>{value}</option>)}</select></label></div></div>
    <div className="panel table-panel"><div className="table-overflow"><table className="leads-table"><thead><tr><th>Contact</th><th>Pipeline stage</th><th>Lead score</th><th>Potential value</th><th>Source</th><th>Last activity</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map((lead) => <tr key={lead.id} onClick={() => setSelectedLeadId(lead.id)}><td><div className="lead-cell"><Avatar name={lead.name} size="small" /><span><strong>{lead.name}</strong><small>{lead.company}</small></span></div></td><td><StageBadge stage={lead.status} /></td><td><Score value={lead.score} /></td><td className="value-cell">{money(lead.value)}</td><td><span className="source-label">{lead.source}</span></td><td className="last-activity">{lead.lastActivity}</td><td><button className="row-more" aria-label={`Open ${lead.name} profile`} onClick={(event) => { event.stopPropagation(); setSelectedLeadId(lead.id) }}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="empty-state"><Search size={20} /><strong>No matching leads</strong><span>Try a different search or clear your filters.</span></div>}</div></div>
    <div className="table-footer"><span>Showing {filtered.length} of {state.leads.length} leads</span><span className="score-help"><CircleHelp size={13} /> Scores are explainable estimates based on engagement and fit.</span></div>
  </>
}

function StageBadge({ stage }: { stage: LeadStatus }) {
  const tone = stage === 'Won' ? 'green' : stage === 'Proposal' ? 'violet' : stage === 'Qualified' ? 'blue' : stage === 'Contacted' ? 'amber' : 'neutral'
  return <Badge tone={tone}><span className="status-dot" />{stage}</Badge>
}
function Score({ value }: { value: number }) {
  const tone = value >= 80 ? 'score-high' : value >= 65 ? 'score-medium' : 'score-low'
  return <span className={`score ${tone}`}><span className="score-track"><i style={{ width: `${value}%` }} /></span><strong>{value}</strong></span>
}

function LeadDrawer({ lead, state, saveWorkspace, close }: { lead: Lead; state: WorkspaceState; saveWorkspace: ViewProps['saveWorkspace']; close: () => void }) {
  const [notes, setNotes] = useState(lead.notes)
  const [stage, setStage] = useState<LeadStatus>(lead.status)
  const [saved, setSaved] = useState(false)
  const followUps = state.followUps.filter((item) => item.leadId === lead.id)
  function updateLead() {
    const updated = { ...lead, notes, status: stage, lastActivity: 'Just now' }
    const activity: ActivityItem = { id: makeId('ac'), title: `Lead updated to ${stage}`, detail: `${lead.name} · ${lead.company}`, time: 'Just now', kind: 'lead' }
    void saveWorkspace({ ...state, leads: state.leads.map((item) => item.id === lead.id ? updated : item), activities: [activity, ...state.activities] }, 'Lead profile updated')
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }
  return <div className="drawer-backdrop" onClick={close}><aside className="lead-drawer" onClick={(event) => event.stopPropagation()} aria-label={`${lead.name} lead profile`}><div className="drawer-header"><span className="eyebrow">LEAD PROFILE</span><IconButton label="Close profile" onClick={close}><X size={17} /></IconButton></div><div className="drawer-person"><Avatar name={lead.name} /><div><h2>{lead.name}</h2><p>{lead.company}</p></div></div><div className="drawer-info"><span><Mail size={14} />{lead.email}</span><span><Globe2 size={14} />{lead.source} lead</span><span><Clock3 size={14} />Last active {lead.lastActivity}</span></div><div className="drawer-score"><div><span>Explainable lead score</span><CircleHelp size={14} /></div><Score value={lead.score} /><p>Score is an estimate for demo prioritization, not a prediction of a confirmed outcome.</p></div><div className="drawer-section"><label htmlFor="lead-stage">Pipeline stage</label><select id="lead-stage" value={stage} onChange={(event) => setStage(event.target.value as LeadStatus)}>{stageOrder.map((item) => <option key={item}>{item}</option>)}</select></div><div className="drawer-section"><label htmlFor="lead-notes">Notes</label><textarea id="lead-notes" value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} /></div><div className="drawer-section"><div className="drawer-section-heading"><label>Activity history</label><button className="text-action">View all <ArrowRight size={13} /></button></div><div className="drawer-history"><div className="history-mark"><Activity size={13} /></div><div><strong>{lead.lastActivity.includes('Today') ? 'Discovery call completed' : 'Lead activity recorded'}</strong><small>{lead.lastActivity} · Monsoon Growth Digital</small></div></div>{followUps.map((item) => <div className="drawer-history" key={item.id}><div className="history-mark history-mail"><Mail size={13} /></div><div><strong>{item.title}</strong><small>{item.status} · {item.due}</small></div></div>)}</div><div className="drawer-footer"><Button onClick={updateLead} icon={saved ? <Check size={15} /> : null}>{saved ? 'Saved' : 'Save changes'}</Button></div></aside></div>
}

function CopilotView({ state, askCopilot }: ViewProps) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<{ question: string; answer: string; mode: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(value = question) {
    if (!value.trim() || busy) return
    setQuestion(''); setBusy(true); setError('')
    try { const response = await askCopilot(value); setMessages((current) => [...current, { question: value, ...response }]) }
    catch { setError('The Copilot is taking a moment. Try again.') }
    finally { setBusy(false) }
  }
  const suggestions = ['Which lead should I follow up with first?', 'How is our campaign pipeline doing?', 'Summarize the highest-scoring opportunities']
  return <>
    <PageHeading eyebrow="YOUR GROWTH PARTNER" title="AI Copilot" description="Ask questions about your real workspace records and find the next useful move." action={<Badge tone="violet"><Sparkles size={12} /> AI assist</Badge>} />
    <div className="copilot-layout"><section className="panel copilot-chat"><div className="chat-topline"><div className="copilot-avatar"><Sparkles size={17} /></div><div><strong>GrowthPilot Copilot</strong><span>Workspace-aware · Never sends or publishes</span></div><Badge tone="violet">AI assist</Badge></div><div className="chat-body">{messages.length === 0 ? <div className="chat-welcome"><div className="welcome-orb"><Sparkles size={22} /></div><h2>Let’s find your next move.</h2><p>I can answer questions using the Monsoon Growth workspace records and suggest practical next steps.</p><div className="suggestion-list">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => void submit(suggestion)}>{suggestion}<ArrowUpRight size={14} /></button>)}</div></div> : <div className="message-list">{messages.map((message, index) => <div className="message-pair" key={`${message.question}-${index}`}><div className="user-message">{message.question}</div><div className="assistant-message"><div className="assistant-line"><div className="copilot-avatar small"><Sparkles size={13} /></div><Badge tone={message.mode === 'AI assisted' ? 'violet' : 'amber'}>{message.mode}</Badge></div><p>{message.answer}</p></div></div>)}{busy && <div className="assistant-message"><span className="thinking-dots"><i /><i /><i /></span></div>}</div>}{error && <p className="form-error">{error}</p>}</div><form className="chat-composer" onSubmit={(event) => { event.preventDefault(); void submit() }}><textarea aria-label="Ask GrowthPilot a question" placeholder="Ask about a lead, campaign, or opportunity..." value={question} onChange={(event) => setQuestion(event.target.value)} rows={2} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); void submit() } }} /><div className="composer-footer"><span><Command size={12} /> Return to send · Shift + Return for new line</span><button className="send-button" disabled={!question.trim() || busy} aria-label="Send question"><Send size={15} /></button></div></form></section><aside className="copilot-side"><section className="panel context-panel"><div className="panel-heading"><div><h2>Workspace context</h2><p>Data available to the Copilot</p></div><span className="context-lock"><Check size={13} /></span></div><div className="context-row"><Users size={15} /><span>Lead records</span><strong>{state.leads.length}</strong></div><div className="context-row"><Target size={15} /><span>Campaigns</span><strong>{state.campaigns.length}</strong></div><div className="context-row"><Mail size={15} /><span>Follow-up drafts</span><strong>{state.followUps.length}</strong></div><p className="context-note">Only the active Monsoon Growth demo workspace is included with each question.</p></section><section className="ai-note"><Lightbulb size={17} /><div><strong>Built for useful, safe answers</strong><p>Recommendations are grounded in these sample records. Review drafts before sending; the Copilot never takes action on your behalf.</p></div></section></aside></div>
  </>
}

function FollowUpsView({ state, saveWorkspace, askCopilot }: ViewProps) {
  const [selectedId, setSelectedId] = useState(state.followUps[0]?.id ?? '')
  const [tone, setTone] = useState('Warm and professional')
  const [channel, setChannel] = useState<'Email' | 'LinkedIn' | 'SMS'>('Email')
  const [draft, setDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [leadId, setLeadId] = useState(state.leads[0]?.id ?? '')
  const selected = state.followUps.find((item) => item.id === selectedId)
  const currentBody = draft ?? selected?.body ?? ''
  async function generate() {
    const lead = state.leads.find((item) => item.id === (selected?.leadId ?? leadId))
    if (!lead) { setNotice('Add a lead before generating a contextual follow-up.'); return }
    setBusy(true); setNotice('')
    try {
      const result = await askCopilot(`Write a concise ${channel} follow-up message in a ${tone.toLowerCase()} tone for ${lead.name} at ${lead.company}. Their stage is ${lead.status}, opportunity value is ${money(lead.value)}, lead score is ${lead.score}/100, and notes are: ${lead.notes}. Include a subject line only for Email. Return only the message copy. Do not claim anything was sent.`)
      setDraft(result.answer)
      setNotice(`Draft generated with ${result.mode.toLowerCase()} support. Review before sending.`)
    } catch { setNotice('Could not generate the draft. Try again.') }
    finally { setBusy(false) }
  }
  function saveDraft() {
    if (!currentBody.trim()) return
    const lead = state.leads.find((item) => item.id === (selected?.leadId ?? leadId))
    const saved: FollowUp = selected
      ? { ...selected, body: currentBody, tone, channel }
      : { id: makeId('fu'), leadId: lead?.id ?? leadId, title: `${channel} follow-up`, channel, tone, body: currentBody, due: 'Today', status: 'Draft' }
    const followUps = selected ? state.followUps.map((item) => item.id === selected.id ? saved : item) : [saved, ...state.followUps]
    const activity: ActivityItem = { id: makeId('ac'), title: 'Follow-up draft saved', detail: `${lead?.name ?? 'Lead'} · ${channel}`, time: 'Just now', kind: 'task' }
    void saveWorkspace({ ...state, followUps, activities: [activity, ...state.activities] }, 'Follow-up saved as a draft')
    setSelectedId(saved.id); setDraft(saved.body); setNotice('Saved to drafts. Nothing has been sent.')
  }
  return <>
    <PageHeading eyebrow="RELATIONSHIP MOMENTS" title="Follow-up assistant" description="Write a relevant next message, review it, then save a draft for your team." action={<Badge tone="amber">Drafts only</Badge>} />
    <div className="followup-layout"><section className="panel followup-list"><div className="list-panel-header"><div><h2>Follow-up queue</h2><p>{state.followUps.length} saved drafts</p></div><button className="icon-button small-add" aria-label="Create a new follow-up" onClick={() => { setSelectedId(''); setDraft(''); setNotice('') }}><Plus size={16} /></button></div>{state.followUps.length ? state.followUps.map((item) => { const lead = state.leads.find((record) => record.id === item.leadId); return <button key={item.id} className={`followup-list-row ${selectedId === item.id ? 'followup-selected' : ''}`} onClick={() => { setSelectedId(item.id); setDraft(item.body); setTone(item.tone); setChannel(item.channel); setNotice('') }}><span className="followup-list-top"><span className="followup-kind"><Mail size={13} />{item.channel}</span><Badge tone={item.status === 'Ready' ? 'blue' : 'neutral'}>{item.status}</Badge></span><strong>{item.title}</strong><span>{lead?.name ?? 'Lead record'}</span><small><Clock3 size={12} />{item.due}</small></button> }) : <div className="empty-mini">No follow-ups yet. Start a draft with the editor.</div>}</section><section className="panel followup-editor"><div className="editor-top"><div><div className="eyebrow">{selected ? 'EDIT SAVED DRAFT' : 'NEW DRAFT'}</div><h2>{selected?.title ?? 'Create a follow-up'}</h2></div><Badge tone="amber">Not sent</Badge></div><div className="editor-controls"><label>Lead<select value={selected?.leadId ?? leadId} onChange={(event) => setLeadId(event.target.value)} disabled={!!selected}>{state.leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} · {lead.company}</option>)}</select></label><label>Channel<select value={channel} onChange={(event) => setChannel(event.target.value as typeof channel)}><option>Email</option><option>LinkedIn</option><option>SMS</option></select></label><label>Tone<select value={tone} onChange={(event) => setTone(event.target.value)}><option>Warm and professional</option><option>Helpful and concise</option><option>Casual</option><option>Direct and confident</option></select></label></div><div className="draft-context"><Sparkles size={14} /><span>Context: lead stage, score, value, and notes</span><button className="text-action" onClick={() => setNotice('Context is included from the selected lead profile.')}>Details</button></div><label className="draft-label" htmlFor="followup-copy">Message draft</label><textarea id="followup-copy" className="draft-textarea" rows={13} value={currentBody} onChange={(event) => setDraft(event.target.value)} placeholder="Generate a contextual message or start writing here…" />{notice && <div className="inline-notice">{notice}</div>}<div className="editor-bottom"><Button variant="secondary" onClick={() => void generate()} disabled={busy} icon={<Sparkles size={15} />}>{busy ? 'Generating…' : 'Generate draft'}</Button><div><Button variant="ghost" onClick={async () => { if (currentBody) { await navigator.clipboard.writeText(currentBody); setNotice('Draft copied to clipboard.') } }} icon={<Clipboard size={15} />}>Copy</Button><Button onClick={saveDraft} disabled={!currentBody.trim()} icon={<Check size={15} />}>Save draft</Button></div></div></section></div>
  </>
}

function CampaignsView({ state, saveWorkspace, askCopilot }: ViewProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [audience, setAudience] = useState('')
  const [channel, setChannel] = useState('Email + Instagram')
  const [goal, setGoal] = useState('')
  const [copy, setCopy] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  async function generateCopy() {
    if (!name.trim() || !audience.trim() || !goal.trim()) { setNotice('Add a campaign name, audience, and measurable goal first.'); return }
    setBusy(true); setNotice('')
    try {
      const response = await askCopilot(`Create a concise campaign strategy for “${name}”. Target audience: ${audience}. Channel: ${channel}. Measurable goal: ${goal}. Provide a short 2-sentence strategy and 2-3 lines of marketing copy with a clear CTA. Label all targets as planned goals, not achieved outcomes. Keep it grounded in the Monsoon Growth small-agency context.`)
      setCopy(response.answer); setNotice(`Campaign outline generated with ${response.mode.toLowerCase()} support. Edit before saving.`)
    } catch { setNotice('Could not generate a campaign outline. Try again.') }
    finally { setBusy(false) }
  }
  function createCampaign(event: FormEvent) {
    event.preventDefault()
    const campaign: Campaign = { id: makeId('cp'), name: name.trim(), audience: audience.trim(), channel, goal: goal.trim(), status: 'Draft', reach: 0, conversions: 0, copy: copy.trim(), createdAt: '17 Jun 2026' }
    const activity: ActivityItem = { id: makeId('ac'), title: 'Campaign brief saved', detail: campaign.name, time: 'Just now', kind: 'campaign' }
    void saveWorkspace({ ...state, campaigns: [campaign, ...state.campaigns], activities: [activity, ...state.activities] }, 'Campaign brief saved as a draft')
    setName(''); setAudience(''); setGoal(''); setCopy(''); setNotice(''); setShowCreate(false)
  }
  const statusCounts = { Active: state.campaigns.filter((item) => item.status === 'Active').length, Draft: state.campaigns.filter((item) => item.status === 'Draft').length, Completed: state.campaigns.filter((item) => item.status === 'Completed').length }
  return <>
    <PageHeading eyebrow="PLAN WITH INTENT" title="Campaigns" description="Build a strategy around a clear audience, message, and measurable goal." action={<Button onClick={() => setShowCreate((value) => !value)} icon={<Plus size={15} />}>New campaign</Button>} />
    <div className="campaign-overview"><div className="campaign-stat"><span className="campaign-stat-icon active-stat"><Activity size={16} /></span><div><strong>{statusCounts.Active}</strong><span>Active campaigns</span></div></div><div className="campaign-stat"><span className="campaign-stat-icon draft-stat"><FileText size={16} /></span><div><strong>{statusCounts.Draft}</strong><span>Drafts in progress</span></div></div><div className="campaign-stat"><span className="campaign-stat-icon completed-stat"><CheckCircle2 size={16} /></span><div><strong>{statusCounts.Completed}</strong><span>Completed</span></div></div></div>
    {showCreate && <form className="panel campaign-form" onSubmit={createCampaign}><div className="form-head"><div><h2>Campaign brief</h2><p>Start with the audience and outcome. Generated work stays a draft.</p></div><IconButton label="Close campaign form" onClick={() => setShowCreate(false)}><X size={16} /></IconButton></div><div className="campaign-input-grid"><label>Campaign name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Fall open house" /></label><label>Target audience<input required value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="Who should this reach?" /></label><label>Primary channel<select value={channel} onChange={(event) => setChannel(event.target.value)}><option>Email + Instagram</option><option>Email</option><option>Instagram</option><option>LinkedIn</option><option>Paid social</option></select></label><label>Measurable goal<input required value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="e.g. Book 10 consultations" /></label></div><label className="campaign-copy-label">Strategy and copy<textarea rows={5} value={copy} onChange={(event) => setCopy(event.target.value)} placeholder="Generate a campaign outline or write your own…" /></label>{notice && <p className="inline-notice">{notice}</p>}<div className="form-buttons"><Button variant="secondary" disabled={busy} onClick={() => void generateCopy()} icon={<Sparkles size={15} />}>{busy ? 'Generating…' : 'Generate strategy + copy'}</Button><Button type="submit" disabled={!name.trim() || !audience.trim() || !goal.trim()}>Save campaign draft</Button></div></form>}
    <div className="campaign-grid">{state.campaigns.map((campaign) => <CampaignCard key={campaign.id} campaign={campaign} state={state} saveWorkspace={saveWorkspace} />)}</div>
  </>
}
function CampaignCard({ campaign, state, saveWorkspace }: { campaign: Campaign; state: WorkspaceState; saveWorkspace: ViewProps['saveWorkspace'] }) {
  const rate = campaign.reach ? Math.round((campaign.conversions / campaign.reach) * 1000) / 10 : 0
  const tone = campaign.status === 'Active' ? 'green' : campaign.status === 'Completed' ? 'blue' : 'amber'
  return <article className="panel campaign-card"><div className="campaign-card-top"><Badge tone={tone}><span className="status-dot" />{campaign.status}</Badge><button className="row-more" aria-label={`More options for ${campaign.name}`} onClick={() => { const nextStatus = campaign.status === 'Draft' ? 'Active' : campaign.status === 'Active' ? 'Completed' : 'Draft'; const updated = state.campaigns.map((item) => item.id === campaign.id ? { ...item, status: nextStatus as Campaign['status'] } : item); void saveWorkspace({ ...state, campaigns: updated }, `Campaign marked ${nextStatus.toLowerCase()}`) }}><MoreHorizontal size={17} /></button></div><h2>{campaign.name}</h2><p className="campaign-audience"><Users size={14} />{campaign.audience}</p><div className="campaign-copy">{campaign.copy || 'No strategy copy yet. Add an audience, channel, and goal to generate an editable brief.'}</div><div className="campaign-tags"><span><Globe2 size={13} />{campaign.channel}</span><span><Target size={13} />{campaign.goal}</span></div><div className="campaign-metrics"><div><strong>{campaign.reach.toLocaleString()}</strong><span>Reach</span></div><div><strong>{campaign.conversions.toLocaleString()}</strong><span>Conversions</span></div><div><strong>{rate}%</strong><span>Conv. rate</span></div></div><div className="campaign-card-bottom"><span>Updated {campaign.createdAt}</span><span className="demo-label">DEMO DATA</span></div></article>
}

function ContentStudioView({ state, saveWorkspace, askCopilot }: ViewProps) {
  const [kind, setKind] = useState('Social post')
  const [platform, setPlatform] = useState('LinkedIn')
  const [topic, setTopic] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  async function generate() {
    if (!topic.trim()) { setNotice('Add a topic or key message to get started.'); return }
    setBusy(true); setNotice('')
    try { const result = await askCopilot(`Draft a ${kind.toLowerCase()} for ${platform} about “${topic}” for a small-business marketing agency. Use a clear hook, helpful specifics, natural voice, and a relevant CTA. Do not invent performance claims. Return only editable copy.`); setBody(result.answer); setNotice(`Editable draft generated with ${result.mode.toLowerCase()} support.`) }
    catch { setNotice('Could not generate content. Try again.') }
    finally { setBusy(false) }
  }
  function save() {
    if (!body.trim() || !topic.trim()) return
    const item: ContentItem = { id: makeId('ct'), title: topic.trim(), kind, platform, scheduled: 'Jun 24, 2026', status: 'Draft', body: body.trim() }
    const activity: ActivityItem = { id: makeId('ac'), title: 'Content draft saved', detail: `${item.title} · ${platform}`, time: 'Just now', kind: 'content' }
    void saveWorkspace({ ...state, content: [item, ...state.content], activities: [activity, ...state.activities] }, 'Content saved as a draft')
    setTopic(''); setBody(''); setNotice('')
  }
  function updateContent(item: ContentItem, status: ContentItem['status']) {
    const content = state.content.map((entry) => entry.id === item.id ? { ...entry, status } : entry)
    void saveWorkspace({ ...state, content }, `Content marked ${status.toLowerCase()}`)
  }
  return <>
    <PageHeading eyebrow="MAKE SOMETHING MEANINGFUL" title="Content Studio" description="Create useful, editable content for the channels your audience uses." action={<Badge tone="amber">Drafts only</Badge>} />
    <div className="studio-layout"><section className="panel studio-composer"><div className="studio-form-head"><span className="studio-icon"><FileText size={17} /></span><div><h2>Start a new piece</h2><p>Set the format and the idea. You stay in control of the final copy.</p></div></div><div className="studio-fields"><label>Format<select value={kind} onChange={(event) => setKind(event.target.value)}><option>Social post</option><option>Email</option><option>Ad copy</option><option>Blog outline</option></select></label><label>Platform<select value={platform} onChange={(event) => setPlatform(event.target.value)}><option>LinkedIn</option><option>Instagram</option><option>Email</option><option>Facebook</option><option>Blog</option></select></label></div><label className="studio-topic">Topic or key message<input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. How local brands build lasting customer habits" /></label><Button variant="secondary" disabled={busy} onClick={() => void generate()} icon={<Sparkles size={15} />}>{busy ? 'Creating draft…' : 'Generate content'}</Button><label className="studio-topic studio-copy-label" htmlFor="studio-copy">Your editable draft<textarea id="studio-copy" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Your generated draft will appear here. You can also write from scratch." rows={9} /></label>{notice && <p className="inline-notice">{notice}</p>}<div className="studio-save-row"><span><span className="demo-pulse" /> Nothing is published automatically</span><Button onClick={save} disabled={!body.trim() || !topic.trim()} icon={<Check size={15} />}>Save draft</Button></div></section><section className="studio-library"><div className="library-heading"><div><h2>Saved content</h2><p>{state.content.length} pieces in your studio</p></div><span className="library-filter"><Filter size={14} /> All content</span></div>{state.content.map((item) => <article className="panel content-card" key={item.id}><div className="content-card-head"><span className="content-type"><FileText size={14} />{item.kind}</span><Badge tone={item.status === 'Scheduled' ? 'blue' : item.status === 'Published' ? 'green' : 'neutral'}>{item.status}</Badge></div><h3>{item.title}</h3><p className="content-preview">{item.body}</p><div className="content-card-footer"><span>{item.platform} · {item.scheduled}</span>{item.status === 'Draft' && <button className="text-action" onClick={() => updateContent(item, 'Scheduled')}>Mark scheduled <ArrowRight size={13} /></button>}{item.status === 'Scheduled' && <button className="text-action" onClick={() => updateContent(item, 'Published')}>Mark published <ArrowRight size={13} /></button>}</div></article>)}</section></div>
  </>
}

function CalendarView({ state, saveWorkspace }: ViewProps) {
  const [offset, setOffset] = useState(0)
  const base = new Date(2026, 5, 15 + offset * 7)
  const days = Array.from({ length: 7 }, (_, index) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + index))
  const label = `${days[0].toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} – ${days[6].toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}`
  const scheduled = state.content.filter((item) => item.status !== 'Draft')
  return <>
    <PageHeading eyebrow="PUBLISH WITH A PLAN" title="Social calendar" description="Review the content schedule and keep every channel in sync." action={<Button variant="secondary" onClick={() => setOffset(0)} icon={<CalendarDays size={15} />}>Today</Button>} />
    <section className="panel calendar-panel"><div className="calendar-toolbar"><div className="calendar-title"><button className="icon-button" aria-label="Previous week" onClick={() => setOffset((value) => value - 1)}><ChevronLeft size={16} /></button><button className="icon-button" aria-label="Next week" onClick={() => setOffset((value) => value + 1)}><ChevronRight size={16} /></button><h2>{label}</h2><Badge tone="neutral">Week</Badge></div><div className="calendar-legend"><span><i className="legend-blue" />Scheduled</span><span><i className="legend-gray" />Draft</span><span><i className="legend-green" />Published</span></div></div><div className="calendar-grid">{days.map((day) => { const dateLabel = day.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }); const items = state.content.filter((item) => item.scheduled.includes(dateLabel)); return <div className={`calendar-day ${day.toDateString() === new Date(2026, 5, 17).toDateString() ? 'calendar-today' : ''}`} key={dateLabel}><div className="calendar-day-head"><span>{day.toLocaleDateString('en-IN', { weekday: 'short' })}</span><strong>{day.getDate()}</strong></div><div className="calendar-day-items">{items.map((item) => <button key={item.id} className={`calendar-item calendar-${item.status.toLowerCase()}`} onClick={() => { if (item.status === 'Draft') { const content = state.content.map((record) => record.id === item.id ? { ...record, status: 'Scheduled' as const } : record); void saveWorkspace({ ...state, content }, 'Content scheduled') } else if (item.status === 'Scheduled') { const content = state.content.map((record) => record.id === item.id ? { ...record, status: 'Published' as const } : record); void saveWorkspace({ ...state, content }, 'Content marked published in demo calendar') } }}><span className="calendar-platform">{item.platform}</span><strong>{item.title}</strong><small>{item.status === 'Draft' ? 'Click to schedule' : item.status === 'Scheduled' ? 'Click to mark published' : 'Published in demo'}</small></button>)}</div><button className="calendar-add" aria-label={`Add content for ${dateLabel}`} onClick={() => { const item = { id: makeId('ct'), title: 'New content idea', kind: 'Social post', platform: 'LinkedIn', scheduled: dateLabel, status: 'Draft' as const, body: 'Add a useful idea for your audience, then edit or generate the copy in Content Studio.' }; void saveWorkspace({ ...state, content: [...state.content, item] }, 'Calendar draft added') }}><Plus size={13} />Add idea</button></div>})}</div><div className="calendar-footnote"><span><CalendarDays size={14} />{scheduled.length} items scheduled or marked published</span><span>Click a draft to schedule it; no external publishing connection is enabled.</span></div></section>
  </>
}

function AnalyticsView({ state, metrics }: ViewProps) {
  const byStage = stageOrder.map((stage) => ({ stage, count: state.leads.filter((lead) => lead.status === stage).length, value: state.leads.filter((lead) => lead.status === stage).reduce((total, lead) => total + lead.value, 0) }))
  const max = Math.max(...byStage.map((item) => item.count), 1)
  const channelTotals = ['Email', 'Instagram', 'LinkedIn', 'Email + Instagram'].map((channel) => ({ channel, campaigns: state.campaigns.filter((campaign) => campaign.channel.includes(channel)), count: state.campaigns.filter((campaign) => campaign.channel.includes(channel)).length })).filter((item) => item.count)
  const conversion = metrics.totalReach ? Math.round(metrics.totalConversions / metrics.totalReach * 1000) / 10 : 0
  return <>
    <PageHeading eyebrow="MEASURE WHAT MOVES" title="Analytics" description="Metrics are calculated directly from the records in this workspace." action={<Badge tone="amber">Sample data</Badge>} />
    <div className="analytics-kpis"><StatCard label="Total leads" value={String(state.leads.length)} change={`${metrics.wonLeads.length} won opportunities`} icon={<Users size={17} />} trend="up" /><StatCard label="Open pipeline value" value={money(metrics.pipeline)} change={`${metrics.openLeads.length} active opportunities`} icon={<FolderKanban size={17} />} trend="up" /><StatCard label="Lead conversion" value={`${metrics.conversionRate}%`} change="Won leads ÷ total leads" icon={<Gauge size={17} />} trend="positive" /><StatCard label="Campaign conversion" value={`${conversion}%`} change={`${metrics.totalConversions} conversions ÷ ${metrics.totalReach.toLocaleString()} reach`} icon={<Target size={17} />} trend="neutral" /></div>
    <div className="analytics-grid"><section className="panel funnel-panel"><div className="panel-heading"><div><h2>Lead funnel</h2><p>Contacts and potential value by stage</p></div><Badge tone="neutral">{state.leads.length} leads</Badge></div><div className="funnel-list">{byStage.map((item, index) => <div className="funnel-row" key={item.stage}><div className="funnel-meta"><span>{item.stage}</span><strong>{item.count} <small>· {money(item.value)}</small></strong></div><div className="funnel-track"><span style={{ width: `${Math.max((item.count / max) * 100, item.count ? 10 : 0)}%`, backgroundColor: ['#9aa6b6', '#8797ae', '#7186ad', '#626fb4', '#338967'][index] }} /></div></div>)}</div><div className="funnel-total"><span>Open pipeline</span><strong>{money(metrics.pipeline)}</strong></div></section><section className="panel campaign-performance"><div className="panel-heading"><div><h2>Campaign performance</h2><p>Recorded campaign metrics, including demo seeds</p></div><Badge tone="amber">Not live</Badge></div><div className="performance-table"><div className="performance-header"><span>Campaign</span><span>Reach</span><span>Conversions</span><span>Rate</span></div>{state.campaigns.map((campaign) => <div className="performance-row" key={campaign.id}><span><strong>{campaign.name}</strong><small>{campaign.channel}</small></span><span>{campaign.reach.toLocaleString()}</span><span>{campaign.conversions}</span><span>{campaign.reach ? `${Math.round(campaign.conversions / campaign.reach * 1000) / 10}%` : '—'}</span></div>)}</div></section><section className="panel source-panel"><div className="panel-heading"><div><h2>Campaign channel mix</h2><p>Campaigns by selected channel</p></div></div>{channelTotals.length ? <div className="channel-list">{channelTotals.map((item) => <div className="channel-row" key={item.channel}><span className="channel-dot" /><span>{item.channel}</span><strong>{item.count}</strong></div>)}</div> : <div className="empty-mini">Add campaigns to see the channel mix.</div>}<div className="source-note"><Lightbulb size={14} /> Live channel attribution is not connected. These counts reflect saved campaign settings.</div></section></div>
  </>
}

function SettingsView({ state, saveWorkspace }: Pick<ViewProps, 'state' | 'saveWorkspace'>) {
  const [name, setName] = useState(state.workspaceName ?? 'Monsoon Growth Studio')
  const [saved, setSaved] = useState(false)
  return <>
    <PageHeading eyebrow="PREFERENCES" title="Settings" description="Manage workspace details and review how GrowthPilot handles your demo data." />
    <div className="settings-layout"><section className="panel settings-panel"><div className="settings-section"><span className="settings-icon"><Grid2X2 size={16} /></span><div className="settings-copy"><h2>Workspace details</h2><p>Personalize the workspace name used across your dashboard.</p></div></div><label className="setting-field">Workspace name<input value={name} onChange={(event) => setName(event.target.value)} /></label><Button onClick={() => { void saveWorkspace({ ...state, workspaceName: name.trim() || 'Monsoon Growth Studio' }, 'Workspace details saved'); setSaved(true); window.setTimeout(() => setSaved(false), 2000) }} icon={saved ? <Check size={15} /> : null}>{saved ? 'Saved' : 'Save workspace details'}</Button></section><section className="panel settings-panel"><div className="settings-section"><span className="settings-icon settings-green"><Globe2 size={16} /></span><div className="settings-copy"><h2>Demo and data</h2><p>Designed for safe, hands-on exploration.</p></div></div><div className="settings-detail"><span>Workspace</span><strong>Monsoon Growth Digital · Fictional sample records</strong></div><div className="settings-detail"><span>Persistence</span><strong>Connected Neon database</strong></div><div className="settings-detail"><span>AI mode</span><strong>AI Gateway with record-aware fallback</strong></div><div className="settings-detail"><span>External actions</span><strong>Disabled — messages and content are never sent automatically</strong></div><div className="settings-warning"><CircleHelp size={16} /><p>Sample campaign reach and conversion numbers are clearly marked demo data. Lead scores are explainable prioritization estimates only.</p></div></section><section className="panel settings-panel"><div className="settings-section"><span className="settings-icon settings-blue"><Users size={16} /></span><div className="settings-copy"><h2>Your profile</h2><p>Signed in as the demo workspace owner.</p></div></div><div className="profile-settings"><Avatar name="Aarushi Mehta" /><div><strong>Aarushi Mehta</strong><span>alex@brightwave.demo</span></div><Badge tone="blue">Owner</Badge></div></section></div>
  </>
}
