import Dexie, { type Table } from 'dexie';
import type { Activity, AppSettings, Goal } from './types';

class MomentumDB extends Dexie {
  goals!: Table<Goal, number>;
  activities!: Table<Activity, number>;
  settings!: Table<AppSettings, string>;
  constructor() {
    super('momentum-2027');
    this.version(1).stores({ goals: '++id, name, category, active', activities: '++id, goalId, date', settings: 'id' });
  }
}
export const db = new MomentumDB();

export const starterGoals: Goal[] = [
  { name: 'Liegestütze', description: 'Kraft aufbauen, Wiederholung für Wiederholung.', category: 'Fitness', unit: 'Wiederholungen', monthlyTarget: 1000, active: true, icon: 'dumbbell', color: '#b5f36d', createdAt: '2027-01-01' },
  { name: 'Plank', description: 'Stabilität und Core-Kraft trainieren.', category: 'Fitness', unit: 'Minuten', monthlyTarget: 30, active: true, icon: 'timer', color: '#a18cff', createdAt: '2027-01-01' },
  { name: 'Joggen', description: 'Regelmäßig rausgehen und laufen.', category: 'Fitness', unit: 'Einheiten', monthlyTarget: 2, active: true, icon: 'footprints', color: '#ff9b73', createdAt: '2027-01-01' },
  { name: 'Gesund kochen', description: 'Mit frischen Zutaten für mich sorgen.', category: 'Ernährung', unit: 'Mahlzeiten', monthlyTarget: 2, active: true, icon: 'salad', color: '#5dd5ad', createdAt: '2027-01-01' },
  { name: 'Workouts', description: 'Kraft und Ausdauer in die Woche bringen.', category: 'Fitness', unit: 'Einheiten', monthlyTarget: 4, active: true, icon: 'activity', color: '#f5bc57', createdAt: '2027-01-01' },
  { name: 'Protein Shakes', description: 'Meine Regeneration gut unterstützen.', category: 'Ernährung', unit: 'Shakes', monthlyTarget: 4, active: true, icon: 'cup-soda', color: '#7fa7ff', createdAt: '2027-01-01' },
  { name: 'Sport mit Freundin', description: 'Gemeinsam aktiv sein und Zeit teilen.', category: 'Beziehung', unit: 'Aktivitäten', monthlyTarget: 1, active: true, icon: 'heart', color: '#f080a8', createdAt: '2027-01-01' },
];

let initialization: Promise<void> | undefined;
export function initializeDB() {
  initialization ??= (async () => {
    await db.transaction('rw', db.goals, db.settings, async () => {
      const existing = await db.goals.toArray();
      for (const starter of starterGoals) {
        const duplicates = existing.filter(goal => goal.name === starter.name && goal.category === starter.category && goal.unit === starter.unit && goal.monthlyTarget === starter.monthlyTarget && goal.createdAt === starter.createdAt).sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
        for (const duplicate of duplicates.slice(1)) await db.goals.delete(duplicate.id!);
      }
      if ((await db.goals.count()) === 0) await db.goals.bulkAdd(starterGoals);
      if (!(await db.settings.get('main'))) await db.settings.put({ id: 'main', year: 2027, displayName: 'Mein Jahr', dailyReminder: false });
    });
  })();
  return initialization;
}
