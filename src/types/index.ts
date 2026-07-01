export interface ManualStep {
  id: string;
  order: number;
  title: string;
  description: string;
  screenshot?: string; // base64 PNG/JPEG
}

export interface Manual {
  id: string;
  title: string;
  category: 'PC操作' | 'ダウンロード' | 'ソフトウェア設定' | 'その他';
  description: string;
  steps: ManualStep[];
  createdAt: string;
  updatedAt: string;
}

export type Category = Manual['category'];
export const CATEGORIES: Category[] = ['PC操作', 'ダウンロード', 'ソフトウェア設定', 'その他'];
