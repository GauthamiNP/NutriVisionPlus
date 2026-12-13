import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Food, FOODS_BY_ID } from './foods';

export type GoalType = 'lose' | 'maintain' | 'gain';
export type Units = 'metric' | 'imperial';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const GOALS: { id: GoalType; title: string; subtitle: string; icon: string; kcal: number }[] = [
  { id: 'lose', title: 'Lose', subtitle: 'Burn fat and get leaner', icon: 'flame-outline', kcal: 1700 },
  { id: 'maintain', title: 'Maintain', subtitle: 'Keep your current weight', icon: 'scale-outline', kcal: 2000 },
  { id: 'gain', title: 'Gain', subtitle: 'Build muscle and add weight', icon: 'trending-up-outline', kcal: 2500 },
];
export const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
export const slotTitle = (s: MealSlot) => s[0].toUpperCase() + s.slice(1);
export function slotForNow(d = new Date()): MealSlot {
  const h = d.getHours();
  if (h >= 4 && h < 11) return 'breakfast';
  if (h >= 11 && h < 16) return 'lunch';
  if (h >= 16 && h < 22) return 'dinner';
  return 'snack';
}

export type Profile = { name: string; goal: GoalType; kcalGoal: number; units: Units };
export type MealLog = {
  id: string;
  foodId: number;
  servings: number;
  slot: MealSlot;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  date: string; // yyyy-mm-dd, local
  goalKcal: number;
  loggedAt: number;
  photo?: string; // small jpeg data URI
  corrected?: boolean;
};
export type DaySummary = { date: string; kcal: number; carbs: number; protein: number; fat: number; goalKcal: number };

export const dayKey = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const keyToDate = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const K = { profile: 'nv.profile', logs: 'nv.logs', apiKey: 'nv.apiKey', welcomed: 'nv.welcomed' };

type Store = {
  loaded: boolean;
  welcomed: boolean;
  profile: Profile | null;
  logs: MealLog[];
  apiKey: string;
  todayLogs: MealLog[];
  today: { kcal: number; carbs: number; protein: number; fat: number };
  goalKcal: number;
  summaries: DaySummary[];
  streak: number;
  setWelcomed: () => void;
  saveProfile: (p: Profile) => Promise<void>;
  setApiKey: (k: string) => Promise<void>;
  logMeal: (food: Food, servings: number, slot: MealSlot, photo?: string, corrected?: boolean) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;
  resetAll: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
export const food = (id: number) => FOODS_BY_ID.get(id);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [welcomed, setW] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [apiKey, setKey] = useState('');
  const [todayKey, setTodayKey] = useState(dayKey());

  useEffect(() => {
    (async () => {
      const [p, l, k, w] = await AsyncStorage.multiGet([K.profile, K.logs, K.apiKey, K.welcomed]);
      if (p[1]) setProfile(JSON.parse(p[1]));
      if (l[1]) setLogs(JSON.parse(l[1]));
      if (k[1]) setKey(k[1]);
      setW(w[1] === '1');
      setLoaded(true);
    })();
    const t = setInterval(() => setTodayKey(dayKey()), 60_000);
    return () => clearInterval(t);
  }, []);

  const persistLogs = useCallback((next: MealLog[]) => {
    setLogs(next);
    return AsyncStorage.setItem(K.logs, JSON.stringify(next));
  }, []);

  const value = useMemo<Store>(() => {
    const todayLogs = logs.filter((l) => l.date === todayKey).sort((a, b) => a.loggedAt - b.loggedAt);
    const sum = (xs: MealLog[]) => xs.reduce((a, l) => ({ kcal: a.kcal + l.kcal, carbs: a.carbs + l.carbs, protein: a.protein + l.protein, fat: a.fat + l.fat }), { kcal: 0, carbs: 0, protein: 0, fat: 0 });
    const byDay = new Map<string, MealLog[]>();
    logs.forEach((l) => byDay.set(l.date, [...(byDay.get(l.date) ?? []), l]));
    const summaries: DaySummary[] = [...byDay.entries()].map(([date, xs]) => ({ date, ...sum(xs), goalKcal: xs[xs.length - 1].goalKcal }));
    // Streak: consecutive days with at least one meal, ending today (or yesterday if today is empty).
    let streak = 0;
    const d = keyToDate(todayKey);
    if (!byDay.has(todayKey)) d.setDate(d.getDate() - 1);
    while (byDay.has(dayKey(d))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return {
      loaded,
      welcomed,
      profile,
      logs,
      apiKey,
      todayLogs,
      today: sum(todayLogs),
      goalKcal: profile?.kcalGoal ?? 2000,
      summaries,
      streak,
      setWelcomed: () => {
        setW(true);
        AsyncStorage.setItem(K.welcomed, '1');
      },
      saveProfile: async (p) => {
        setProfile(p);
        await AsyncStorage.setItem(K.profile, JSON.stringify(p));
      },
      setApiKey: async (k) => {
        setKey(k.trim());
        await AsyncStorage.setItem(K.apiKey, k.trim());
      },
      logMeal: async (f, servings, slot, photo, corrected) => {
        const log: MealLog = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          foodId: f.id,
          servings,
          slot,
          kcal: f.kcal * servings,
          carbs: f.carbs * servings,
          protein: f.protein * servings,
          fat: f.fat * servings,
          date: dayKey(),
          goalKcal: profile?.kcalGoal ?? 2000,
          loggedAt: Date.now(),
          photo,
          corrected,
        };
        await persistLogs([...logs, log]);
      },
      deleteLog: async (id) => {
        await persistLogs(logs.filter((l) => l.id !== id));
      },
      resetAll: async () => {
        await AsyncStorage.multiRemove([K.profile, K.logs, K.welcomed]);
        setProfile(null);
        setLogs([]);
        setW(false);
      },
    };
  }, [loaded, welcomed, profile, logs, apiKey, todayKey, persistLogs]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
