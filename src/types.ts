export type Category = 'Fitness' | 'Gesundheit' | 'Ernährung' | 'Beziehung' | 'Persönliche Entwicklung' | 'Sonstiges';
export type Goal = {
  id?: number;
  name: string;
  description: string;
  category: Category;
  unit: string;
  monthlyTarget: number;
  active: boolean;
  icon: string;
  color: string;
  createdAt: string;
};
export type Activity = {
  id?: number;
  goalId: number;
  amount: number;
  note: string;
  date: string;
  createdAt: string;
};
export type AppSettings = { id: 'main'; year: number; displayName: string; dailyReminder: boolean };
