import { Manual } from '../types';

const STORAGE_KEY = 'manual-creator-data';

export function loadManuals(): Manual[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Manual[];
  } catch {
    return [];
  }
}

export function saveManuals(manuals: Manual[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(manuals));
}

export function saveManual(manual: Manual): void {
  const manuals = loadManuals();
  const idx = manuals.findIndex((m) => m.id === manual.id);
  if (idx >= 0) {
    manuals[idx] = manual;
  } else {
    manuals.push(manual);
  }
  saveManuals(manuals);
}

export function deleteManual(id: string): void {
  const manuals = loadManuals().filter((m) => m.id !== id);
  saveManuals(manuals);
}
