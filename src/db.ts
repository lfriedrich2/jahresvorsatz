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

let initialization: Promise<void> | undefined;
export function initializeDB() {
  initialization ??= (async () => {
    await db.transaction('rw', db.settings, async () => {
      if (!(await db.settings.get('main'))) await db.settings.put({ id: 'main', year: 2027, displayName: 'Mein Jahr', dailyReminder: false });
    });
  })();
  return initialization;
}
