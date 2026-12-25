import { db, initializeDB } from './db';
import type { Activity, AppSettings, Goal } from './types';

export type LocalData = { goals: Goal[]; activities: Activity[]; settings: AppSettings };

export async function loadLocalData(): Promise<LocalData> {
  await initializeDB();
  const [goals, activities, settings] = await Promise.all([
    db.goals.toArray(),
    db.activities.toArray(),
    db.settings.get('main'),
  ]);
  const restoredGoals = goals.map(goal => goal.active ? goal : { ...goal, active: true });
  if (restoredGoals.some((goal, index) => goal.active !== goals[index].active)) await db.goals.bulkPut(restoredGoals);
  return {
    goals: restoredGoals,
    activities,
    settings: settings ?? { id: 'main', year: 2027, displayName: 'Mein Jahr', dailyReminder: false },
  };
}

export async function saveLocalGoal(goal: Goal) {
  if (goal.id === undefined) await db.goals.add(goal);
  else await db.goals.put(goal);
}

export async function deleteLocalGoal(id: number) {
  await db.transaction('rw', db.goals, db.activities, async () => {
    await db.activities.where('goalId').equals(id).delete();
    await db.goals.delete(id);
  });
}

export async function saveLocalActivity(activity: Activity) {
  if (activity.id === undefined) await db.activities.add(activity);
  else await db.activities.put(activity);
}

export async function deleteLocalActivity(id: number) {
  await db.activities.delete(id);
}

export async function deleteLocalActivitiesByMonth(month: string) {
  return db.activities.where('date').startsWith(month).delete();
}

export async function saveLocalSettings(settings: AppSettings) {
  await db.settings.put(settings);
}

export async function replaceLocalData(goals: Goal[], activities: Activity[], settings: AppSettings) {
  await db.transaction('rw', db.goals, db.activities, db.settings, async () => {
    await db.goals.clear();
    await db.activities.clear();
    await db.goals.bulkAdd(goals);
    await db.activities.bulkAdd(activities);
    await db.settings.put(settings);
  });
}
