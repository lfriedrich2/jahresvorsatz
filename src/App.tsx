import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Activity as ActivityIcon, ArrowDownRight, ArrowRight, ArrowUpRight, Award, BarChart3, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Dumbbell, Footprints, Heart, Leaf, Menu, MoreHorizontal, Plus, Salad, Settings, ShieldCheck, Sparkles, Target, Timer, Trophy, X, Zap, CupSoda, Pencil, Trash2, Download, Upload, Flame, TrendingUp, type LucideIcon } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { deleteLocalActivitiesByMonth, deleteLocalActivity, deleteLocalGoal, loadLocalData, replaceLocalData, saveLocalActivity, saveLocalGoal, saveLocalSettings } from './localStore';
import type { Activity, AppSettings, Category, Goal } from './types';
import MonthlyRecap from './MonthlyRecap';
import { elapsedMonthsInYear, isMonthInFuture, localIsoDate, trackingCutoffDate } from './dateUtils';

const iconMap: Record<string, LucideIcon> = { dumbbell: Dumbbell, timer: Timer, footprints: Footprints, salad: Salad, activity: ActivityIcon, 'cup-soda': CupSoda, heart: Heart, leaf: Leaf, target: Target, zap: Zap };
const categories: Category[] = ['Fitness', 'Gesundheit', 'Ernährung', 'Beziehung', 'Persönliche Entwicklung', 'Sonstiges'];
const monthNames = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 }, { id: 'goals', label: 'Meine Jahresvorsätze', icon: Target }, { id: 'log', label: 'Aktivitäten eintragen', icon: Plus }, { id: 'calendar', label: 'Kalender', icon: CalendarDays }, { id: 'stats', label: 'Statistiken', icon: TrendingUp }, { id: 'settings', label: 'Einstellungen', icon: Settings },
];
const currentIso = () => new Date().getFullYear() === 2027 ? localIsoDate() : '2027-01-01';
const isFutureMonth = (month: string) => isMonthInFuture(month);
const monthKey = (date: string) => date.slice(0, 7);
const pct = (value: number, target: number) => target > 0 ? Math.round((value / target) * 100) : 0;
const formatNumber = (n: number) => new Intl.NumberFormat('de-DE').format(n);
const dateLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });

function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ id: 'main', year: 2027, displayName: 'Mein Jahr', dailyReminder: false });
  const [page, setPage] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modal, setModal] = useState<'goal' | 'activity' | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [activityInitialDate, setActivityInitialDate] = useState('2027-01-01');
  const [activeMonth, setActiveMonth] = useState(() => new Date().getFullYear() === 2027 ? new Date().getMonth() : 0);
  const [filterCategory, setFilterCategory] = useState('Alle');
  const [toast, setToast] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadLocalData();
      setGoals(data.goals);
      setActivities(data.activities);
      setSettings(data.settings);
      setToast('');
    } catch (error) {
      setToast(error instanceof Error ? `Laden fehlgeschlagen: ${error.message}` : 'Lokale Daten konnten nicht geladen werden');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 2600); return () => window.clearTimeout(t); }, [toast]);

  const currentMonth = `2027-${String(activeMonth + 1).padStart(2, '0')}`;
  const trackingCutoff = trackingCutoffDate(2027);
  const trackedActivities = activities.filter(a => a.date <= trackingCutoff);
  const monthActivities = trackedActivities.filter(a => monthKey(a.date) === currentMonth);
  const activeGoals = goals;
  const goalValue = (goalId: number, month: string) => trackedActivities.filter(a => a.goalId === goalId && monthKey(a.date) === month).reduce((s, a) => s + a.amount, 0);
  const yearCompletion = activeGoals.length ? Math.round(activeGoals.reduce((s, g) => s + Math.min(1, trackedActivities.filter(a => a.goalId === g.id && a.date.startsWith('2027')).reduce((n, a) => n + a.amount, 0) / (g.monthlyTarget * 12)) / activeGoals.length, 0) * 100) : 0;
  const monthlyCompletion = activeGoals.length ? Math.min(100, Math.floor(activeGoals.reduce((s, g) => s + Math.min(goalValue(g.id!, currentMonth) / Math.max(g.monthlyTarget, 1), 1), 0) / activeGoals.length * 100)) : 0;
  const finishedGoals = activeGoals.filter(g => goalValue(g.id!, currentMonth) >= g.monthlyTarget).length;
  const chartData = monthNames.map((name, i) => {
    const key = `2027-${String(i + 1).padStart(2, '0')}`;
    const entries = trackedActivities.filter(a => monthKey(a.date) === key);
    const future = isFutureMonth(key);
    const progress = activeGoals.length && !future ? Math.floor(activeGoals.reduce((sum, g) => sum + Math.min(goalValue(g.id!, key) / Math.max(g.monthlyTarget, 1), 1), 0) / activeGoals.length * 100) : null;
    return { month: name.slice(0, 3), progress, activities: future ? null : entries.length };
  });
  const monthlyGoalStats = activeGoals.map(g => ({ ...g, value: goalValue(g.id!, currentMonth), progress: pct(goalValue(g.id!, currentMonth), g.monthlyTarget) }));
  const recentActivities = [...activities].sort((a,b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0)).slice(0, 5);
  const activityLookup = useMemo(() => new Map(goals.map(g => [g.id!, g])), [goals]);

  const navigate = (id: string) => { setPage(id); setMobileOpen(false); };
  const openGoal = (goal?: Goal) => { setEditingGoal(goal ?? null); setModal('goal'); };
  const openActivity = (activity?: Activity, day?: string) => { setEditingActivity(activity ?? null); setActivityInitialDate(activity?.date ?? day ?? currentIso()); setModal('activity'); };
  const flash = (message: string) => setToast(message);
  const saveGoal = async (goal: Goal) => { try { await saveLocalGoal(goal); await refresh(); setModal(null); flash(goal.id ? 'Vorsatz aktualisiert' : 'Neuer Vorsatz angelegt'); } catch (error) { flash(error instanceof Error ? `Speichern fehlgeschlagen: ${error.message}` : 'Vorsatz konnte nicht gespeichert werden'); } };
  const removeGoal = async (goal: Goal) => { if (!window.confirm(`„${goal.name}“ und alle zugehörigen Aktivitäten löschen?`)) return; try { await deleteLocalGoal(goal.id!); await refresh(); flash('Vorsatz gelöscht'); } catch (error) { flash(error instanceof Error ? `Löschen fehlgeschlagen: ${error.message}` : 'Vorsatz konnte nicht gelöscht werden'); } };
  const saveActivity = async (activity: Activity) => { try { await saveLocalActivity(activity); await refresh(); setModal(null); flash(activity.id ? 'Aktivität aktualisiert' : 'Aktivität gespeichert'); } catch (error) { flash(error instanceof Error ? `Speichern fehlgeschlagen: ${error.message}` : 'Aktivität konnte nicht gespeichert werden'); } };
  const deleteActivity = async (activity: Activity) => { if (!window.confirm('Diesen Eintrag wirklich löschen?')) return; try { await deleteLocalActivity(activity.id!); await refresh(); setModal(null); flash('Aktivität gelöscht'); } catch (error) { flash(error instanceof Error ? `Löschen fehlgeschlagen: ${error.message}` : 'Aktivität konnte nicht gelöscht werden'); } };
  const deleteActivitiesForMonth = async (month: string) => {
    const count = activities.filter(activity => monthKey(activity.date) === month).length;
    if (count === 0) return;
    const monthName = monthNames[Number(month.slice(5, 7)) - 1];
    if (!window.confirm(`Alle ${count} Aktivitäten aus ${monthName} 2027 endgültig löschen?`)) return;
    try {
      const deletedCount = await deleteLocalActivitiesByMonth(month);
      await refresh();
      flash(`${deletedCount} Aktivitäten aus ${monthName} gelöscht`);
    } catch (error) {
      flash(error instanceof Error ? `Löschen fehlgeschlagen: ${error.message}` : 'Aktivitäten konnten nicht gelöscht werden');
    }
  };

  const exportData = async () => { const data = { version: 1, exportedAt: new Date().toISOString(), goals, activities, settings }; const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'momentum-jahresvorsatz-2027.json'; a.click(); URL.revokeObjectURL(url); flash('Export erstellt'); };
  const importData = async (file?: File) => { if (!file) return; try { const parsed = JSON.parse(await file.text()); if (!Array.isArray(parsed.goals) || !Array.isArray(parsed.activities)) throw new Error('Ungültiges Format'); if (!window.confirm('Import ersetzt die aktuell gespeicherten Vorsätze und Aktivitäten. Fortfahren?')) return; await replaceLocalData(parsed.goals, parsed.activities, parsed.settings ?? settings); await refresh(); flash('Daten erfolgreich importiert'); } catch (error) { flash(error instanceof Error ? `Import fehlgeschlagen: ${error.message}` : 'Import fehlgeschlagen: JSON-Datei prüfen'); } };

  if (loading) return <div className="loading-screen"><div className="brand-mark"><Sparkles size={21}/></div><span>Momentum wird vorbereitet …</span></div>;

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label="Menü schließen" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Sparkles size={21}/></div><div className="brand-name">momentum<span>PERSONAL TRACKER</span></div><button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Schließen"><X size={18}/></button></div>
      <div className="year-switch"><span className="year-dot"/> <span>DEIN JAHR</span><strong>2027</strong><ChevronDown size={14}/></div>
      <nav className="navigation" aria-label="Hauptnavigation">{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${page === item.id ? 'nav-active' : ''}`} onClick={() => navigate(item.id)}><Icon size={18}/><span>{item.label}</span>{item.id === 'log' && <span className="nav-shortcut">+</span>}</button>; })}</nav>
      <div className="sidebar-bottom"><div className="streak-card"><div className="streak-icon"><Flame size={18}/></div><div><strong>Dranbleiben zählt.</strong><p>Jeder kleine Schritt bringt dich weiter.</p></div><ArrowUpRight size={15}/></div><div className="profile-row"><div className="avatar">{settings.displayName.slice(0,1).toUpperCase()}</div><div><b>{settings.displayName}</b><span>Dein persönlicher Bereich</span></div><MoreHorizontal size={19} className="profile-more"/></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Menü öffnen"><Menu size={21}/></button><div className="breadcrumb">2027 <span>/</span> <b>{navItems.find(n => n.id === page)?.label}</b></div><div className="topbar-actions"><div className="year-pill"><span className="pulse-dot"/> Dein persönliches Jahr</div><button className="avatar top-avatar" title="Einstellungen" onClick={() => navigate('settings')}>{settings.displayName.slice(0,1).toUpperCase()}</button></div></header>
      <div className="content">
        {page === 'dashboard' && <Dashboard goals={goals} activeGoals={activeGoals} monthlyGoalStats={monthlyGoalStats} monthActivities={monthActivities} recentActivities={recentActivities} activityLookup={activityLookup} month={activeMonth} setMonth={setActiveMonth} yearCompletion={yearCompletion} monthlyCompletion={monthlyCompletion} finishedGoals={finishedGoals} chartData={chartData} onAdd={() => openActivity()} onEditGoal={openGoal} onNavigate={navigate} goalValue={goalValue} />}
        {page === 'goals' && <GoalsPage goals={goals} onAdd={() => openGoal()} onEdit={openGoal} onDelete={removeGoal} goalValue={goalValue} month={currentMonth} filter={filterCategory} setFilter={setFilterCategory} />}
        {page === 'log' && <ActivityPage goals={goals} activities={activities} activityLookup={activityLookup} month={currentMonth} onAdd={() => openActivity()} onEdit={openActivity} onDelete={deleteActivity} onDeleteMonth={deleteActivitiesForMonth} />}
        {page === 'calendar' && <CalendarPage month={activeMonth} setMonth={setActiveMonth} activities={activities} activityLookup={activityLookup} onAdd={openActivity} onEdit={openActivity} />}
        {page === 'stats' && <><StatsPage goals={goals} activities={trackedActivities} chartData={chartData} currentMonth={currentMonth} goalValue={goalValue} activeGoals={activeGoals} elapsedMonths={elapsedMonthsInYear(2027)} /><MonthlyRecap goals={activeGoals} activities={trackedActivities} month={currentMonth} setMonth={setActiveMonth} goalValue={goalValue} /></>}
        {page === 'achievements' && <AchievementsPage goals={goals} activities={trackedActivities} goalValue={goalValue} />}
        {page === 'settings' && <SettingsPage settings={settings} save={async s => { try { await saveLocalSettings(s); setSettings(s); flash('Einstellungen gespeichert'); } catch (error) { flash(error instanceof Error ? `Speichern fehlgeschlagen: ${error.message}` : 'Einstellungen konnten nicht gespeichert werden'); } }} exportData={exportData} importData={importData} />}
      </div>
    </main>
    {modal === 'goal' && <GoalModal goal={editingGoal} close={() => setModal(null)} save={saveGoal} />}
    {modal === 'activity' && <ActivityModal goals={goals} activity={editingActivity} initialDate={activityInitialDate} close={() => { setModal(null); }} save={saveActivity} remove={deleteActivity} />}
    {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
  </div>;
}

type DashboardProps = { goals: Goal[]; activeGoals: Goal[]; monthlyGoalStats: (Goal & {value:number;progress:number})[]; monthActivities: Activity[]; recentActivities: Activity[]; activityLookup: Map<number,Goal>; month: number; setMonth:(m:number)=>void; yearCompletion:number; monthlyCompletion:number; finishedGoals:number; chartData:{month:string;progress:number|null;activities:number|null}[]; onAdd:()=>void; onEditGoal:(g?:Goal)=>void; onNavigate:(s:string)=>void; goalValue:(id:number,month:string)=>number };
function Dashboard(p: DashboardProps) {
  const monthKeyCurrent = `2027-${String(p.month+1).padStart(2,'0')}`;
  const monthLabel = monthNames[p.month];
  return <>
    <div className="page-heading"><div><div className="eyebrow">DEINE MONATSZIELE · 2027</div><div className="month-heading-line"><h1>{monthLabel} <em>2027</em></h1>{p.activeGoals.length > 0 && p.finishedGoals === p.activeGoals.length && <span className="month-congrats"><Sparkles size={16}/> Glückwunsch, du hast es geschafft!!!</span>}</div><p>Trage ein, was du heute geschafft hast.</p></div><button className="button button-primary" onClick={p.onAdd}><Plus size={17}/> Eintragen</button></div>
    <section className="panel month-panel simple-month-panel"><div className="panel-head"><div><div className="section-kicker">MONATSFORTSCHRITT</div><h2>{p.finishedGoals} von {p.activeGoals.length} Zielen geschafft</h2></div><div className="month-arrows"><button className="icon-button" onClick={()=>p.setMonth(Math.max(0,p.month-1))} disabled={p.month===0} aria-label="Vorheriger Monat"><ChevronLeft size={17}/></button><button className="icon-button" onClick={()=>p.setMonth(Math.min(11,p.month+1))} disabled={p.month===11} aria-label="Nächster Monat"><ChevronRight size={17}/></button></div></div><div className="month-score"><strong>{p.monthlyCompletion}<small>%</small></strong><span>Monatsziele erledigt</span><div className="bar-track"><div className="bar-fill" style={{width:`${Math.min(p.monthlyCompletion,100)}%`}}/></div></div></section>
    <div className="section-title-row"><div><div className="section-kicker">JEDEN MONAT GLEICH</div><h2>Deine Vorsätze</h2></div><button className="text-link" onClick={()=>p.onNavigate('goals')}>Bearbeiten <ArrowRight size={15}/></button></div>
    <div className="goal-grid">{p.monthlyGoalStats.map(g=><GoalCard key={g.id} goal={g} value={g.value} progress={g.progress} month={monthKeyCurrent} onClick={()=>p.onEditGoal(g)} />)}</div>
    <section className="panel simple-recent-panel"><div className="panel-head"><div><div className="section-kicker">ZULETZT</div><h2>Letzte Aktivitäten</h2></div><button className="text-link" onClick={()=>p.onNavigate('log')}>Alle Einträge <ArrowRight size={15}/></button></div>{p.recentActivities.length? p.recentActivities.slice(0,3).map(a=>{const goal=p.activityLookup.get(a.goalId);return <div className="recent-row" key={a.id}><div className="recent-mark" style={{background:`${goal?.color??'#b5f36d'}18`,color:goal?.color??'#b5f36d'}}><ActivityIcon size={15}/></div><div><b>{goal?.name??'Vorsatz'}</b><span>{dateLabel(a.date)} · {a.amount} {goal?.unit}</span></div></div>}) : <p className="empty-compact">Noch keine Einträge in diesem Jahr.</p>}</section>
  </>;
}
function GoalCard({goal,value,progress,month,onClick}:{goal:Goal;value:number;progress:number;month:string;onClick:()=>void}) { const I=iconMap[goal.icon]??Target; const future=isFutureMonth(month); const status=future?'Geplant':progress>=100?'Erreicht':progress>=50?'Auf Kurs':'Gefährdet'; return <button className="goal-card" onClick={onClick}><div className="goal-card-top"><div className="goal-icon" style={{background:`${goal.color}18`,color:goal.color}}><I size={20}/></div><span className={`status-pill ${status==='Erreicht'?'status-done':status==='Gefährdet'?'status-risk':''}`}><i/>{status}</span></div><h3>{goal.name}</h3><p>{goal.monthlyTarget} {goal.unit} <span>· monatlich</span></p><div className="goal-progress-line"><div className="bar-track"><div className="bar-fill" style={{width:`${Math.min(progress,100)}%`,background:goal.color}}/></div><b style={{color:goal.color}}>{progress}%</b></div><div className="goal-card-bottom"><span>{formatNumber(value)} <i>/ {formatNumber(goal.monthlyTarget)} {goal.unit}</i></span><ArrowUpRight size={15}/></div></button>; }

function GoalsPage({goals,onAdd,onEdit,onDelete,goalValue,month,filter,setFilter}:{goals:Goal[];onAdd:()=>void;onEdit:(g?:Goal)=>void;onDelete:(g:Goal)=>void;goalValue:(id:number,month:string)=>number;month:string;filter:string;setFilter:(s:string)=>void}) {
  const filtered=goals.filter(g=>filter==='Alle'||g.category===filter);
  return <><div className="page-heading"><div><div className="eyebrow">DEINE ROUTINE, DEINE REGELN</div><h1>Meine <em>Vorsätze</em></h1><p>Gestalte Ziele, die zu deinem Leben passen.</p></div><button className="button button-primary" onClick={onAdd}><Plus size={17}/> Neuer Vorsatz</button></div><div className="filter-row"><div className="filter-chips">{['Alle',...categories].map(c=><button key={c} className={`filter-chip ${filter===c?'filter-active':''}`} onClick={()=>setFilter(c)}>{c}{c==='Alle'&&<span>{goals.length}</span>}</button>)}</div><span className="muted-count">{filtered.length} Vorsätze</span></div><div className="goal-manage-grid">{filtered.map(g=>{const I=iconMap[g.icon]??Target;const value=goalValue(g.id!,month);const progress=pct(value,g.monthlyTarget);return <article className="manage-card" key={g.id}><div className="manage-card-head"><div className="goal-icon" style={{background:`${g.color}18`,color:g.color}}><I size={20}/></div><div className="manage-actions"><button className="icon-button" title="Bearbeiten" onClick={()=>onEdit(g)}><Pencil size={15}/></button><button className="icon-button danger-hover" title="Löschen" onClick={()=>onDelete(g)}><Trash2 size={15}/></button></div></div><span className="category-label">{g.category}</span><h3>{g.name}</h3><p className="manage-description">{g.description||'Ein Vorsatz für dein bestes Jahr.'}</p><div className="manage-progress"><div className="bar-track"><div className="bar-fill" style={{width:`${Math.min(progress,100)}%`,background:g.color}}/></div><b style={{color:g.color}}>{progress}%</b></div><div className="manage-footer"><span>{formatNumber(value)} / {formatNumber(g.monthlyTarget)} {g.unit}</span>{' '}<span>{progress>=100?'Monatsziel erreicht':'Monatsziel'}</span></div></article>})}</div>{!filtered.length&&<div className="empty-state"><div className="empty-icon"><Target size={22}/></div><b>Noch keine Vorsätze</b><span>Lege deinen ersten Vorsatz für 2027 an.</span><button className="button button-primary" onClick={onAdd}><Plus size={16}/> Vorsatz erstellen</button></div>}</>;
}

function ActivityPage({goals,activities,activityLookup,month,onAdd,onEdit,onDelete,onDeleteMonth}:{goals:Goal[];activities:Activity[];activityLookup:Map<number,Goal>;month:string;onAdd:()=>void;onEdit:(a:Activity)=>void;onDelete:(a:Activity)=>void;onDeleteMonth:(month:string)=>void}) {
  const [selected,setSelected] = useState('Alle');
  const [deleteMonth,setDeleteMonth] = useState(month);
  const filtered = [...activities].sort((a,b) => b.date.localeCompare(a.date)).filter(a => selected === 'Alle' || String(a.goalId) === selected);
  const monthActivityCount = activities.filter(activity => monthKey(activity.date) === deleteMonth).length;
  return <>
    <div className="page-heading"><div><div className="eyebrow">DEIN PROTOKOLL</div><h1>Aktivitäten</h1><p>Eintragen geht schnell: Vorsatz auswählen, Anzahl eingeben, fertig.</p></div><button className="button button-primary" onClick={onAdd}><Plus size={17}/> Eintragen</button></div>
    <div className="list-toolbar"><div><div className="section-kicker">ALLE EINTRÄGE</div><h2>{activities.length} Aktivitäten</h2></div><select className="input-select compact-select" value={selected} onChange={e=>setSelected(e.target.value)}><option value="Alle">Alle Vorsätze</option>{goals.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
    <div className="panel activity-list">{filtered.length ? filtered.map(a => { const g = activityLookup.get(a.goalId); const I = iconMap[g?.icon ?? 'target'] ?? Target; return <div className="activity-item" key={a.id}><div className="activity-item-icon" style={{background:`${g?.color??'#b5f36d'}18`,color:g?.color??'#b5f36d'}}><I size={18}/></div><div className="activity-item-main"><b>{g?.name??'Gelöschter Vorsatz'}</b><span>{dateLabel(a.date)}{a.note?` · ${a.note}`:''}</span></div><strong className="activity-amount">{a.amount}<small> {g?.unit}</small></strong><button className="icon-button" title="Bearbeiten" onClick={()=>onEdit(a)}><Pencil size={15}/></button><button className="icon-button danger-hover" title="Löschen" onClick={()=>onDelete(a)}><Trash2 size={15}/></button></div>}) : <div className="empty-state"><div className="empty-icon"><ActivityIcon size={22}/></div><b>Noch keine Aktivitäten</b><span>Dein erster Eintrag dauert nur einen Moment.</span><button className="button button-primary" onClick={onAdd}><Plus size={16}/> Jetzt eintragen</button></div>}</div>
    <section className="panel activity-bulk-panel" aria-labelledby="bulk-delete-title">
      <div className="activity-bulk-copy"><div className="section-kicker">MONAT AUFRÄUMEN</div><h2 id="bulk-delete-title">Aktivitäten gesammelt löschen</h2><p>Alle Einträge des ausgewählten Monats werden entfernt.</p></div>
      <div className="activity-bulk-controls">
        <select className="input-select" aria-label="Monat zum Löschen auswählen" value={deleteMonth} onChange={event=>setDeleteMonth(event.target.value)}>
          {monthNames.map((name,index)=><option key={name} value={`2027-${String(index+1).padStart(2,'0')}`}>{name} 2027</option>)}
        </select>
        <button className="button button-danger" onClick={()=>onDeleteMonth(deleteMonth)} disabled={monthActivityCount===0}><Trash2 size={15}/>{monthActivityCount===0?'Keine Aktivitäten':`Alle ${monthActivityCount} löschen`}</button>
      </div>
    </section>
  </>;
}

function CalendarPage({month,setMonth,activities,activityLookup,onAdd,onEdit}:{month:number;setMonth:(m:number)=>void;activities:Activity[];activityLookup:Map<number,Goal>;onAdd:(a?:Activity,d?:string)=>void;onEdit:(a:Activity)=>void}) { const [picked,setPicked]=useState('');const first=new Date(2027,month,1).getDay();const offset=(first+6)%7;const days=new Date(2027,month+1,0).getDate();const cells=Array.from({length:offset+days},(_,i)=>i<offset?0:i-offset+1);const dayActivities=(day:number)=>activities.filter(a=>a.date===`2027-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`);const selectedActivities=picked?activities.filter(a=>a.date===picked):[];const dateStr=(day:number)=>`2027-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;return <><div className="page-heading"><div><div className="eyebrow">EIN JAHR IN MOMENTEN</div><h1>Dein <em>Kalender</em></h1><p>Jeder Punkt erzählt von einem Schritt, den du gemacht hast.</p></div><button className="button button-primary" onClick={()=>onAdd(undefined,picked||currentIso())}><Plus size={17}/> Aktivität eintragen</button></div><div className="calendar-layout"><section className="panel calendar-panel"><div className="calendar-head"><div><div className="section-kicker">PERSÖNLICHER ÜBERBLICK</div><h2>{monthNames[month]} <span>2027</span></h2></div><div className="month-arrows"><button className="icon-button" disabled={month===0} onClick={()=>{setMonth(Math.max(0,month-1));setPicked('')}} aria-label="Vorheriger Monat"><ChevronLeft size={18}/></button><button className="icon-button" disabled={month===11} onClick={()=>{setMonth(Math.min(11,month+1));setPicked('')}} aria-label="Nächster Monat"><ChevronRight size={18}/></button></div></div><div className="calendar-grid weekday-row">{['MO','DI','MI','DO','FR','SA','SO'].map(d=><span key={d}>{d}</span>)}</div><div className="calendar-grid date-grid">{cells.map((day,i)=>day===0?<div key={`blank${i}`} className="calendar-empty"/>:<button key={day} className={`calendar-day ${picked===dateStr(day)?'day-selected':''} ${dayActivities(day).length?'has-events':''}`} onClick={()=>setPicked(dateStr(day))}><span>{day}</span><div className="day-dots">{dayActivities(day).slice(0,3).map(a=><i key={a.id} style={{background:activityLookup.get(a.goalId)?.color??'var(--lime)'}}/>)}</div><small>{dayActivities(day).length?`${dayActivities(day).length} Aktivität${dayActivities(day).length>1?'en':''}`:''}</small></button>)}</div><div className="calendar-legend">{Array.from(new Map(activities.filter(a=>a.date.startsWith(`2027-${String(month+1).padStart(2,'0')}`)).map(a=>[a.goalId,activityLookup.get(a.goalId)])).values()).filter((g):g is Goal=>Boolean(g)).slice(0,5).map(g=><span key={g.id}><i style={{background:g.color}}/>{g.name}</span>)}</div></section><section className="panel day-panel"><div className="section-kicker">{picked?'AUSGEWÄHLTER TAG':'DEIN MONAT'}</div><h2>{picked?new Date(`${picked}T12:00:00`).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}):'Aktive Tage'}</h2><p className="day-panel-intro">{picked?'Deine dokumentierten Momente.':'Alle Aktivitäten in diesem Monat.'}</p>{picked?selectedActivities.length?selectedActivities.map(a=>{const g=activityLookup.get(a.goalId);const I=iconMap[g?.icon??'target']??Target;return <button className="day-activity" key={a.id} onClick={()=>onEdit(a)}><span className="day-activity-icon" style={{color:g?.color}}><I size={17}/></span><span><b>{g?.name}</b><small>{a.note||'Aktivität dokumentiert'}</small></span><strong>+{a.amount}<small>{g?.unit}</small></strong></button>}):<div className="day-empty"><CalendarDays size={21}/><span>Für diesen Tag gibt es noch keine Einträge.</span></div>:<div className="month-totals"><div><b>{activities.filter(a=>a.date.startsWith(`2027-${String(month+1).padStart(2,'0')}`)).length}</b><span>Aktivitäten</span></div><div><b>{new Set(activities.filter(a=>a.date.startsWith(`2027-${String(month+1).padStart(2,'0')}`)).map(a=>a.date)).size}</b><span>Aktive Tage</span></div></div>}<button className="button button-secondary full-button" onClick={()=>onAdd(undefined,picked||currentIso())}><Plus size={16}/> Für diesen Tag eintragen</button></section></div></>; }

function StatsPage({ goals, activities, chartData, currentMonth, goalValue, activeGoals, elapsedMonths }: { goals: Goal[]; activities: Activity[]; chartData: { month: string; progress: number | null; activities: number | null }[]; currentMonth: string; goalValue: (id: number, month: string) => number; activeGoals: Goal[]; elapsedMonths: number }) {
  const yearValue = (goal: Goal) => activities
    .filter(activity => activity.goalId === goal.id && activity.date.startsWith('2027'))
    .reduce((sum, activity) => sum + activity.amount, 0);
  const total = activeGoals.length
    ? Math.round(activeGoals.reduce((sum, goal) => sum + Math.min(yearValue(goal) / Math.max(goal.monthlyTarget * 12, 1), 1), 0) / activeGoals.length * 100)
    : 0;
  const goalStats = activeGoals.map(goal => ({
    goal,
    total: yearValue(goal),
    months: Array.from({ length: elapsedMonths }, (_, index) => index)
      .filter(index => goalValue(goal.id!, `2027-${String(index + 1).padStart(2, '0')}`) >= goal.monthlyTarget).length,
  }));
  const best = [...goalStats].sort((a, b) => b.months - a.months)[0];
  const weak = [...goalStats].sort((a, b) => a.months - b.months)[0];
  const monthly = monthNames.map((name, index) => {
    const month = `2027-${String(index + 1).padStart(2, '0')}`;
    return {
      month: name.slice(0, 3),
      value: isFutureMonth(month) ? null : activities.filter(activity => activity.date.startsWith(month)).length,
    };
  });

  return <>
    <div className="page-heading"><div><div className="eyebrow">DEINE ZAHLEN, DEIN WEG</div><h1>Deine <em>Statistiken</em></h1><p>Erkenne Muster. Feiere Fortschritte. Wachse weiter.</p></div><div className="year-pill"><span className="pulse-dot"/> Auswertung 2027</div></div>
    <div className="stats-summary-grid">
      <div className="panel stat-highlight"><span className="section-kicker">GESAMTFORTSCHRITT 2027</span><strong>{total}<small>%</small></strong><div className="bar-track"><div className="bar-fill" style={{ width: `${total}%` }}/></div><span>Gleichmäßig nach Vorsätzen gewichtet</span></div>
      <div className="panel insight-card"><div className="insight-icon lime"><TrendingUp size={18}/></div><span>REGELMÄSSIG DABEI</span><b>{elapsedMonths ? best?.goal.name ?? 'Noch offen' : 'Noch ausstehend'}</b><small>{elapsedMonths ? `${best?.months ?? 0} von ${elapsedMonths} bisherigen Monaten im Ziel` : 'Das Trackingjahr startet im Januar 2027'}</small></div>
      <div className="panel insight-card"><div className="insight-icon orange"><ArrowDownRight size={18}/></div><span>HIER IST POTENZIAL</span><b>{elapsedMonths ? weak?.goal.name ?? 'Noch offen' : 'Noch ausstehend'}</b><small>{elapsedMonths ? `${weak?.months ?? 0} von ${elapsedMonths} bisherigen Monaten im Ziel` : 'Noch keine Monate zu bewerten'}</small></div>
    </div>
    <div className="stats-charts-grid">
      <section className="panel chart-panel"><div className="panel-head"><div><div className="section-kicker">KONSISTENZ IM JAHRESVERLAUF</div><h2>Monatliche Zielerreichung</h2></div></div><div className="chart-wrap large-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><defs><linearGradient id="statsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b5f36d" stopOpacity={0.25}/><stop offset="100%" stopColor="#b5f36d" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#282b28" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#777d76', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: '#777d76', fontSize: 11 }} tickFormatter={value => `${value}%`} domain={[0, 100]}/><Tooltip contentStyle={{ background: '#1c1f1b', border: '1px solid #353a32', borderRadius: 12, color: '#f4f4ef' }} formatter={value => [`${value}%`, 'Erreicht']}/><Area type="monotone" dataKey="progress" stroke="#b5f36d" strokeWidth={2.5} fill="url(#statsFill)"/></AreaChart></ResponsiveContainer></div></section>
      <section className="panel chart-panel"><div className="panel-head"><div><div className="section-kicker">AKTIVITÄTEN PRO MONAT</div><h2>Dein Rhythmus</h2></div></div><div className="chart-wrap large-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#282b28" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#777d76', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: '#777d76', fontSize: 11 }} allowDecimals={false}/><Tooltip contentStyle={{ background: '#1c1f1b', border: '1px solid #353a32', borderRadius: 12, color: '#f4f4ef' }}/><Bar dataKey="value" name="Aktivitäten" fill="#b5f36d" radius={[5, 5, 0, 0]} maxBarSize={28}/></BarChart></ResponsiveContainer></div></section>
    </div>
    <section className="panel progress-table"><div className="panel-head"><div><div className="section-kicker">DETAILLIERTER ZIELVERLAUF</div><h2>Vorsatz für Vorsatz</h2></div><span className="table-unit">Monatsziel · {monthNames[Number(currentMonth.slice(5)) - 1]}</span></div><div className="table-header"><span>VORSATZ</span><span>JAHRESFORTSCHRITT</span><span>MONATSFORTSCHRITT</span><span>ERREICHTE MONATE</span></div>{goals.map(goal => {
      const yearTarget = goal.monthlyTarget * 12;
      const totalForGoal = yearValue(goal);
      const monthTotal = goalValue(goal.id!, currentMonth);
      const Icon = iconMap[goal.icon] ?? Target;
      const reachedMonths = goalStats.find(stat => stat.goal.id === goal.id)?.months ?? 0;
      return <div className="table-row" key={goal.id}><div className="table-goal"><span style={{ color: goal.color, background: `${goal.color}18` }}><Icon size={16}/></span><b>{goal.name}</b></div><div className="table-progress"><span>{formatNumber(totalForGoal)} <small>/ {formatNumber(yearTarget)}</small></span><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(pct(totalForGoal, yearTarget), 100)}%`, background: goal.color }}/></div></div><div className="table-month">{pct(monthTotal, goal.monthlyTarget)}% <small>({formatNumber(monthTotal)} / {formatNumber(goal.monthlyTarget)} {goal.unit})</small></div><span className="table-months">{reachedMonths} / 12</span></div>;
    })}</section>
  </>;
}

function AchievementsPage({goals,activities,goalValue}:{goals:Goal[];activities:Activity[];goalValue:(id:number,month:string)=>number}) { const definitions=[{title:'Erster Schritt',desc:'Dokumentiere deine erste Aktivität.',icon:Zap,check:activities.length>=1,progress:Math.min(activities.length,1),target:1},{title:'Monatsziel erreicht',desc:'Erreiche 100 % eines Monatsziels.',icon:Target,check:goals.some(g=>Array.from({length:12},(_,i)=>goalValue(g.id!,`2027-${String(i+1).padStart(2,'0')}`)>=g.monthlyTarget).some(Boolean)),progress:goals.reduce((n,g)=>n+Array.from({length:12},(_,i)=>goalValue(g.id!,`2027-${String(i+1).padStart(2,'0')}`)>=g.monthlyTarget).filter(Boolean).length,0),target:1},{title:'100 Aktivitäten',desc:'Halte 100 persönliche Momente fest.',icon:ActivityIcon,check:activities.length>=100,progress:activities.length,target:100},{title:'5.000 Liegestütze',desc:'Sammle 5.000 Wiederholungen.',icon:Dumbbell,check:activities.filter(a=>goals.find(g=>g.id===a.goalId)?.name.toLowerCase().includes('liegestütz')).reduce((n,a)=>n+a.amount,0)>=5000,progress:activities.filter(a=>goals.find(g=>g.id===a.goalId)?.name.toLowerCase().includes('liegestütz')).reduce((n,a)=>n+a.amount,0),target:5000},{title:'50 Workouts',desc:'Absolviere 50 Trainingseinheiten.',icon:Flame,check:activities.filter(a=>goals.find(g=>g.id===a.goalId)?.name.toLowerCase().includes('workout')).reduce((n,a)=>n+a.amount,0)>=50,progress:activities.filter(a=>goals.find(g=>g.id===a.goalId)?.name.toLowerCase().includes('workout')).reduce((n,a)=>n+a.amount,0),target:50},{title:'Drei Monate in Folge',desc:'Erreiche ein Ziel drei Monate hintereinander.',icon:Award,check:goals.some(g=>{let streak=0;for(let i=0;i<12;i++){if(goalValue(g.id!,`2027-${String(i+1).padStart(2,'0')}`)>=g.monthlyTarget){streak++;if(streak>=3)return true;}else streak=0;}return false;}),progress:Math.max(0,...goals.map(g=>{let streak=0,max=0;for(let i=0;i<12;i++){if(goalValue(g.id!,`2027-${String(i+1).padStart(2,'0')}`)>=g.monthlyTarget){streak++;max=Math.max(max,streak);}else streak=0;}return max;})),target:3}];const earned=definitions.filter(d=>d.check).length;return <><div className="page-heading"><div><div className="eyebrow">JEDER ERFOLG VERDIENT EINEN MOMENT</div><h1>Deine <em>Erfolge</em></h1><p>Die kleinen Siege sind die großen Meilensteine.</p></div><div className="achievement-count"><Trophy size={18}/><b>{earned} / {definitions.length}</b><span>freigeschaltet</span></div></div><div className="achievement-banner"><div className="achievement-big-icon"><Trophy size={28}/></div><div><span>DEINE SAMMLUNG</span><h2>Du bist auf dem Weg.</h2><p>Mit jedem Eintrag kommst du deinen nächsten Erfolgen näher.</p></div><div className="achievement-banner-score"><b>{earned}</b><span>ERFOLGE</span></div></div><div className="achievement-grid">{definitions.map((d,i)=>{const I=d.icon;const progress=Math.min(d.progress/d.target*100,100);return <article className={`achievement-card ${d.check?'achievement-earned':''}`} key={d.title}><div className={`achievement-medal ${d.check?'':'medal-locked'}`}><I size={22}/>{d.check&&<span><Check size={11}/></span>}</div><div className="achievement-card-body"><span className="achievement-index">MEILENSTEIN {String(i+1).padStart(2,'0')}</span><h3>{d.title}</h3><p>{d.desc}</p><div className="bar-track"><div className="bar-fill" style={{width:`${progress}%`}}/></div><div className="achievement-progress">{d.check?<b>Freigeschaltet</b>:<span>{formatNumber(d.progress)} / {formatNumber(d.target)}</span>}<span>{Math.round(progress)}%</span></div></div></article>})}</div></>; }

function SettingsPage({settings,save,exportData,importData}:{settings:AppSettings;save:(s:AppSettings)=>void;exportData:()=>void;importData:(f?:File)=>void}) { const [name,setName] = useState(settings.displayName);
const [reminder,setReminder] = useState(settings.dailyReminder);
const [storageStatus,setStorageStatus] = useState<'checking'|'granted'|'not-granted'|'unsupported'>('checking');
useEffect(() => { setName(settings.displayName); setReminder(settings.dailyReminder); }, [settings]);
useEffect(() => {
  if (!navigator.storage?.persisted) { setStorageStatus('unsupported'); return; }
  void navigator.storage.persisted().then(persisted => setStorageStatus(persisted ? 'granted' : 'not-granted')).catch(() => setStorageStatus('not-granted'));
}, []);
const protectStorage = async () => {
  if (!navigator.storage?.persist) { setStorageStatus('unsupported'); return; }
  try { setStorageStatus(await navigator.storage.persist() ? 'granted' : 'not-granted'); }
  catch { setStorageStatus('not-granted'); }
};
return <>
  <div className="page-heading"><div><div className="eyebrow">DEIN MOMENTUM, DEINE EINSTELLUNGEN</div><h1>Dein <em>Bereich</em></h1><p>Verwalte deine persönlichen Einstellungen und sichere deine Daten.</p></div></div>
  <div className="settings-layout">
    <div className="settings-main">
      <section className="panel settings-card">
        <div className="settings-card-head">
          <div className="settings-icon"><Settings size={19}/></div>
          <div><h2>Persönliche Angaben</h2><p>So wird dein Bereich auf dich abgestimmt.</p></div>
        </div>
        <label className="form-label">Anzeigename<input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="Dein Name"/></label>
        <div className="settings-row">
          <div><b>Tägliche Erinnerung</b><span>Erinnere mich daran, Fortschritte einzutragen.</span></div>
          <button className={`toggle ${reminder?'toggle-on':''}`} onClick={()=>setReminder(!reminder)} role="switch" aria-checked={reminder}><i/></button>
        </div>
        <button className="button button-primary" onClick={()=>save({...settings,displayName:name.trim()||'Mein Jahr',dailyReminder:reminder})}><Check size={16}/> Einstellungen speichern</button>
      </section>
      <section className="panel settings-card">
        <div className="settings-card-head">
          <div className="settings-icon blue"><ShieldCheck size={19}/></div>
          <div><h2>Deine Daten</h2><p>Alle Daten liegen lokal in diesem Browser auf deinem Gerät.</p></div>
        </div>
        <div className="privacy-note"><ShieldCheck size={17}/><span>Deine Einträge liegen in der IndexedDB dieses Browsers. Sie bleiben normalerweise auch nach Neustarts, ohne Internet und bei App-Updates erhalten.</span></div>
        <div className="settings-row">
          <div><b>{storageStatus === 'granted' ? 'Speicherschutz aktiv' : storageStatus === 'unsupported' ? 'Speicherschutz nicht verfügbar' : 'Speicher vor Bereinigung schützen'}</b><span>{storageStatus === 'granted' ? 'Der Browser soll die App-Daten nicht automatisch wegen Speicherplatzmangels löschen.' : storageStatus === 'unsupported' ? 'Dieser Browser bietet keine Anfrage für dauerhaften Speicher an.' : 'Bitte den Browser, die App-Daten nicht automatisch zu entfernen.'}</span></div>
          {storageStatus !== 'granted' && storageStatus !== 'unsupported' && <button className="button button-secondary" onClick={() => void protectStorage()} disabled={storageStatus === 'checking'}>Schutz aktivieren</button>}
        </div>
        <div className="data-actions">
          <button className="button button-secondary" onClick={exportData}><Download size={16}/> JSON exportieren</button>
          <label className="button button-secondary upload-button"><Upload size={16}/> JSON importieren<input type="file" accept="application/json,.json" onChange={e=>{void importData(e.target.files?.[0]);e.currentTarget.value=''}}/></label>
        </div>
      </section>
      <div className="settings-footnote"><CircleHelp size={15}/> Für echte Sicherheit regelmäßig JSON exportieren und außerhalb des Handys sichern. Der Browser-Speicherschutz kann Datenverlust bei manueller Löschung oder Deinstallation nicht verhindern. Ein Import ersetzt alle aktuellen Daten.</div>
    </div>
    <aside className="panel settings-aside">
      <div className="aside-orbit"><div><Sparkles size={24}/></div></div>
      <span>DEIN JAHR 2027</span>
      <h3>Fortschritt, der<br/>dir gehört.</h3>
      <p>Ein ruhiger Ort für deine Ziele, Routinen und all die kleinen Dinge, die dich weiterbringen.</p>
      <div className="aside-meta"><span>Momentum</span><span>Version 1.1.3</span></div>
    </aside>
  </div>
</>; }

function GoalModal({goal,close,save}:{goal:Goal|null;close:()=>void;save:(g:Goal)=>void}) { const [name,setName]=useState(goal?.name??'');const [description,setDescription]=useState(goal?.description??'');const [category,setCategory]=useState<Category>(goal?.category??'Fitness');const [unit,setUnit]=useState(goal?.unit??'Einheiten');const [target,setTarget]=useState(String(goal?.monthlyTarget??1));const [icon,setIcon]=useState(goal?.icon??'target');const [color,setColor]=useState(goal?.color??'#b5f36d');const colors=['#b5f36d','#a18cff','#ff9b73','#5dd5ad','#f5bc57','#7fa7ff','#f080a8'];const submit=(e:FormEvent)=>{e.preventDefault();if(!name.trim()||Number(target)<=0)return;save({id:goal?.id,name:name.trim(),description:description.trim(),category,unit:unit.trim()||'Einheiten',monthlyTarget:Number(target),active:goal?.active??true,icon,color,createdAt:goal?.createdAt??currentIso()})};return <ModalShell title={goal?'Vorsatz bearbeiten':'Neuen Vorsatz erstellen'} subtitle="Ein Ziel, das sich richtig nach dir anfühlt." close={close}><form onSubmit={submit}><label className="form-label">Name des Vorsatzes<input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="z. B. Täglich spazieren gehen" autoFocus required/></label><label className="form-label">Beschreibung <span className="optional">OPTIONAL</span><textarea className="input textarea" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Was möchtest du erreichen?" rows={2}/></label><div className="form-two"><label className="form-label">Kategorie<select className="input-select" value={category} onChange={e=>setCategory(e.target.value as Category)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label className="form-label">Monatliches Ziel<input type="number" min="1" className="input" value={target} onChange={e=>setTarget(e.target.value)} required/></label></div><div className="form-two"><label className="form-label">Einheit<input className="input" value={unit} onChange={e=>setUnit(e.target.value)} placeholder="z. B. Einheiten" required/></label><label className="form-label">Symbol<select className="input-select" value={icon} onChange={e=>setIcon(e.target.value)}>{Object.entries(iconMap).map(([k])=><option key={k} value={k}>{k==='dumbbell'?'Hantel':k==='timer'?'Timer':k==='footprints'?'Laufen':k==='salad'?'Ernährung':k==='cup-soda'?'Shake':k==='heart'?'Herz':k==='leaf'?'Blatt':k==='activity'?'Aktivität':'Ziel'}</option>)}</select></label></div><div className="form-label">Akzentfarbe<div className="color-picker">{colors.map(c=><button type="button" key={c} className={`color-swatch ${color===c?'color-selected':''}`} style={{background:c}} onClick={()=>setColor(c)} aria-label={`Farbe ${c}`}/>)}</div></div><div className="modal-actions"><button type="button" className="button button-secondary" onClick={close}>Abbrechen</button><button type="submit" className="button button-primary"><Check size={16}/>{goal?'Änderungen speichern':'Vorsatz erstellen'}</button></div></form></ModalShell>; }
function ActivityModal({goals,activity,initialDate,close,save,remove}:{goals:Goal[];activity:Activity|null;initialDate:string;close:()=>void;save:(a:Activity)=>void;remove:(a:Activity)=>void}) { const [goalId,setGoalId]=useState(activity?String(activity.goalId):'');const [amount,setAmount]=useState(activity?String(activity.amount):'');const [date,setDate]=useState(activity?.date??initialDate);const selected=goals.find(g=>g.id===Number(goalId));const monthStart=`${date.slice(0,7)}-01`;const monthEnd=`${date.slice(0,7)}-${String(new Date(Number(date.slice(0,4)),Number(date.slice(5,7)),0).getDate()).padStart(2,'0')}`;const submit=(e:FormEvent)=>{e.preventDefault();if(!selected||Number(amount)<=0)return;save({id:activity?.id,goalId:Number(goalId),amount:Number(amount),date,note:activity?.note??'',createdAt:activity?.createdAt??new Date().toISOString()})};return <ModalShell title={activity?'Eintrag bearbeiten':'Aktivität eintragen'} subtitle="Wähle deinen Vorsatz, die Anzahl und den Tag." close={close}><form onSubmit={submit}><label className="form-label">Aktivität<select autoFocus className="input-select" value={goalId} onChange={e=>setGoalId(e.target.value)} required>
        <option value="" disabled>Aktivität auswählen</option>{goals.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
      </select></label>
      <div className="activity-amount-wrap"><label className="form-label">Anzahl<input type="number" min="0.01" step="any" className="input amount-input" style={{fontSize:16}} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Menge eingeben" required/></label><span className="unit-chip">{selected?.unit??'Einheiten'}</span></div>
      <label className="form-label">Tag<input type="date" className="input" min={monthStart} max={monthEnd} value={date} onChange={e=>setDate(e.target.value)} required/></label>
      <div className="modal-actions">{activity&&<button type="button" className="button button-danger" onClick={()=>remove(activity)}><Trash2 size={15}/> Löschen</button>}<button type="button" className="button button-secondary" onClick={close}>Abbrechen</button><button type="submit" className="button button-primary"><Check size={16}/> Speichern</button></div>
    </form>
  </ModalShell>; }
function ModalShell({title,subtitle,close,children}:{title:string;subtitle:string;close:()=>void;children:React.ReactNode}) { useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')close()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[close]);return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal-card"><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button" onClick={close} aria-label="Schließen"><X size={18}/></button></div>{children}</div></div>; }

export default App;
