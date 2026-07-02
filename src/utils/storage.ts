import { Manual } from '../types';

const STORAGE_KEY = 'manual-creator-data';

/** 指定したマニュアルをJSONファイルとして書き出す */
export function exportManualsJson(manuals: Manual[], filename?: string): void {
  const json = JSON.stringify(manuals, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `マニュアル_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** JSONファイルを読み込んでマニュアルをインポートする（重複IDはスキップ） */
export function importManualsJson(
  file: File
): Promise<{ added: number; skipped: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const raw = JSON.parse(e.target?.result as string);
        const incoming: Manual[] = Array.isArray(raw) ? raw : [raw];

        // 最低限の構造チェック
        const valid = incoming.filter(
          (m) => m && typeof m.id === 'string' && typeof m.title === 'string' && Array.isArray(m.steps)
        );
        if (valid.length === 0) throw new Error('有効なマニュアルデータが見つかりません');

        const existing = loadManuals();
        const existingIds = new Set(existing.map((m) => m.id));
        const toAdd = valid.filter((m) => !existingIds.has(m.id));

        saveManuals([...existing, ...toAdd]);
        resolve({ added: toAdd.length, skipped: valid.length - toAdd.length });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('JSONの解析に失敗しました'));
      }
    };
    reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました'));
    reader.readAsText(file, 'utf-8');
  });
}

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
