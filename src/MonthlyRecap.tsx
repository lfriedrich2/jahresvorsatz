import { ArrowDownRight, ArrowUpRight, CalendarCheck, ChevronLeft, ChevronRight, CircleCheck, CircleX, Sparkles } from 'lucide-react';
import type { Activity, Goal } from './types';
import { isMonthInFuture, localMonthKey, trackingCutoffDate } from './dateUtils';

const months = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
type Props = { goals: Goal[]; activities: Activity[]; month: string; setMonth: (month: number) => void; goalValue: (goalId: number, month: string) => number };
export default function MonthlyRecap({ goals, activities, month, setMonth, goalValue }: Props) {
  const monthIndex = Number(month.slice(5)) - 1;
  const now = new Date();
  const nowKey = localMonthKey(now);
  const future = isMonthInFuture(month, now);
  const closed = month < nowKey;
  const cutoff = trackingCutoffDate(2027, now);
  const monthActivities = activities.filter(a => a.date.startsWith(month) && a.date <= cutoff);
  const previous = monthIndex > 0 ? `2027-${String(monthIndex).padStart(2, '0')}` : '';
  const previousMonthDays = monthIndex > 0 ? new Date(2027, monthIndex, 0).getDate() : 0;
  const comparisonDays = month === nowKey ? Math.min(now.getDate(), previousMonthDays) : previousMonthDays;
  const compareAvailable = Boolean(previous) && !future;
  const previousCount = compareAvailable
    ? activities.filter(a => a.date.startsWith(previous) && Number(a.date.slice(8, 10)) <= comparisonDays).length
    : 0;
  const reached = goals.filter(g => goalValue(g.id!, month) >= g.monthlyTarget);
  const remaining = goals.filter(g => goalValue(g.id!, month) < g.monthlyTarget);
  const topFocus = [...remaining].sort((a, b) => goalValue(a.id!, month) / Math.max(a.monthlyTarget, 1) - goalValue(b.id!, month) / Math.max(b.monthlyTarget, 1))[0];
  const difference = monthActivities.length - previousCount;
  return <section className="panel recap-panel">
    <div className="recap-head"><div><div className="section-kicker">MONATLICHER RÜCKBLICK</div><h2>{months[monthIndex]} 2027</h2></div><div className="month-arrows"><button className="icon-button" disabled={monthIndex===0} onClick={()=>setMonth(Math.max(0,monthIndex-1))} aria-label="Vorheriger Monat"><ChevronLeft size={17}/></button><button className="icon-button" disabled={monthIndex===11} onClick={()=>setMonth(Math.min(11,monthIndex+1))} aria-label="Nächster Monat"><ChevronRight size={17}/></button></div></div>
    {!closed && <div className="recap-preview"><CalendarCheck size={16}/><span>{future ? 'Dieser Monat hat noch nicht begonnen. Die Übersicht aktualisiert sich mit deinen Einträgen.' : 'Der Monat läuft noch. Deine Übersicht wird laufend aktualisiert und noch offene Ziele werden nicht als verfehlt gewertet.'}</span></div>}
    <div className="recap-summary"><div><strong>{goals.length ? Math.min(100, Math.floor(goals.reduce((sum,g)=>sum+Math.min(goalValue(g.id!,month)/Math.max(g.monthlyTarget,1),1),0)/goals.length*100)) : 0}%</strong><span>Monatsfortschritt</span></div><div><strong>{monthActivities.length}</strong><span>Aktivitäten</span></div><div><strong>{reached.length} / {goals.length}</strong><span>Ziele erreicht</span></div><div className="recap-compare"><span>{compareAvailable ? 'Zum Vormonat' : 'Vergleich'}</span><b className={difference>=0?'positive':'negative'}>{compareAvailable ? <>{difference>=0?<ArrowUpRight size={14}/>:<ArrowDownRight size={14}/>} {difference>=0?'+':''}{difference} Aktivitäten</> : 'Noch kein Vergleich'}</b></div></div>
    <div className="recap-columns"><div className="recap-list"><h3><CircleCheck size={15}/> {closed?'Erreichte Ziele':'Aktueller Stand'}</h3>{reached.length ? reached.map(g=><div key={g.id}><span>{g.name}</span><b>{goalValue(g.id!,month)} / {g.monthlyTarget} {g.unit}</b></div>) : <p>{goals.length === 0 ? 'Lege Vorsätze an, um hier deinen Monatsfortschritt zu sehen.' : closed?'In diesem Monat wurde noch kein Ziel vollständig erreicht. Jeder neue Monat ist ein neuer Anfang.':'Noch kein Monatsziel vollständig erreicht – du hast Zeit.'}</p>}</div><div className="recap-list"><h3><CircleX size={15}/> {closed?'Nicht erreicht':'Noch offen'}</h3>{remaining.length ? remaining.slice(0,4).map(g=><div key={g.id}><span>{g.name}</span><b>{goalValue(g.id!,month)} / {g.monthlyTarget} {g.unit}</b></div>) : <p>{goals.length ? 'Alle Monatsziele sind erreicht. Großartig!' : 'Noch keine Vorsätze angelegt.'}</p>}</div></div>
    <div className="recap-motivation"><Sparkles size={16}/><span>{goals.length === 0 ? 'Erstelle deinen ersten Vorsatz, um hier deinen Fortschritt zu verfolgen.' : closed ? remaining.length===0 ? 'Du hast alle Monatsziele erreicht. Feiere, was du geschafft hast!' : `Nächsten Monat lohnt sich ein kleiner Fokus auf ${topFocus?.name??'deine Vorsätze'}. Regelmäßigkeit entsteht Schritt für Schritt.` : topFocus ? `Dein nächster kleiner Schritt: ${topFocus.name} – noch ${Math.max(0,topFocus.monthlyTarget-goalValue(topFocus.id!,month))} ${topFocus.unit} bis zum Monatsziel.` : 'Alle Ziele für diesen Monat erreicht. Nimm dir Zeit, den Erfolg zu genießen.'}</span></div>
  </section>;
}
