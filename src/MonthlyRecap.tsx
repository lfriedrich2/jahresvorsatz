import { ArrowDownRight, ArrowUpRight, CalendarCheck, ChevronLeft, ChevronRight, CircleCheck, CircleX, Sparkles } from 'lucide-react';
import type { Activity, Goal } from './types';

const months = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
type Props = { goals: Goal[]; activities: Activity[]; month: string; setMonth: (month: number) => void; goalValue: (goalId: number, month: string) => number };
export default function MonthlyRecap({ goals, activities, month, setMonth, goalValue }: Props) {
  const monthIndex = Number(month.slice(5)) - 1;
  const nowKey = new Date().toISOString().slice(0, 7);
  const closed = month < nowKey;
  const monthActivities = activities.filter(a => a.date.startsWith(month));
  const previous = monthIndex > 0 ? `2027-${String(monthIndex).padStart(2, '0')}` : '';
  const previousCount = previous ? activities.filter(a => a.date.startsWith(previous)).length : 0;
  const reached = goals.filter(g => goalValue(g.id!, month) >= g.monthlyTarget);
  const remaining = goals.filter(g => goalValue(g.id!, month) < g.monthlyTarget);
  const topFocus = [...remaining].sort((a, b) => goalValue(a.id!, month) / a.monthlyTarget - goalValue(b.id!, month) / b.monthlyTarget)[0];
  const difference = monthActivities.length - previousCount;
  return <section className="panel recap-panel">
    <div className="recap-head"><div><div className="section-kicker">MONATLICHER RÜCKBLICK</div><h2>{months[monthIndex]} 2027</h2></div><div className="month-arrows"><button className="icon-button" disabled={monthIndex===0} onClick={()=>setMonth(Math.max(0,monthIndex-1))} aria-label="Vorheriger Monat"><ChevronLeft size={17}/></button><button className="icon-button" disabled={monthIndex===11} onClick={()=>setMonth(Math.min(11,monthIndex+1))} aria-label="Nächster Monat"><ChevronRight size={17}/></button></div></div>
    {!closed && <div className="recap-preview"><CalendarCheck size={16}/><span>Der Monat läuft noch. Deine Übersicht wird laufend aktualisiert und noch offene Ziele werden nicht als verfehlt gewertet.</span></div>}
    <div className="recap-summary"><div><strong>{goals.length ? Math.min(100, Math.floor(goals.reduce((sum,g)=>sum+Math.min(goalValue(g.id!,month)/Math.max(g.monthlyTarget,1),1),0)/goals.length*100)) : 0}%</strong><span>Monatsfortschritt</span></div><div><strong>{monthActivities.length}</strong><span>Aktivitäten</span></div><div><strong>{reached.length} / {goals.length}</strong><span>Ziele erreicht</span></div><div className="recap-compare"><span>{previous ? 'Zum Vormonat' : 'Vergleich'}</span><b className={difference>=0?'positive':'negative'}>{previous ? <>{difference>=0?<ArrowUpRight size={14}/>:<ArrowDownRight size={14}/>} {difference>=0?'+':''}{difference} Aktivitäten</> : 'Noch kein Vormonat'}</b></div></div>
    <div className="recap-columns"><div className="recap-list"><h3><CircleCheck size={15}/> {closed?'Erreichte Ziele':'Aktueller Stand'}</h3>{reached.length ? reached.map(g=><div key={g.id}><span>{g.name}</span><b>{goalValue(g.id!,month)} / {g.monthlyTarget} {g.unit}</b></div>) : <p>{closed?'In diesem Monat wurde noch kein Ziel vollständig erreicht. Jeder neue Monat ist ein neuer Anfang.':'Noch kein Monatsziel vollständig erreicht – du hast Zeit.'}</p>}</div><div className="recap-list"><h3><CircleX size={15}/> {closed?'Nicht erreicht':'Noch offen'}</h3>{remaining.length ? remaining.slice(0,4).map(g=><div key={g.id}><span>{g.name}</span><b>{goalValue(g.id!,month)} / {g.monthlyTarget} {g.unit}</b></div>) : <p>Alle Monatsziele sind erreicht. Großartig!</p>}</div></div>
    <div className="recap-motivation"><Sparkles size={16}/><span>{closed ? remaining.length===0 ? 'Du hast alle aktiven Monatsziele erreicht. Feiere, was du geschafft hast!' : `Nächsten Monat lohnt sich ein kleiner Fokus auf ${topFocus?.name??'deine Vorsätze'}. Regelmäßigkeit entsteht Schritt für Schritt.` : topFocus ? `Dein nächster kleiner Schritt: ${topFocus.name} – noch ${Math.max(0,topFocus.monthlyTarget-goalValue(topFocus.id!,month))} ${topFocus.unit} bis zum Monatsziel.` : 'Alle Ziele für diesen Monat erreicht. Nimm dir Zeit, den Erfolg zu genießen.'}</span></div>
  </section>;
}
