import { Manual, ManualStep, CATEGORIES } from '../types';
import StepCard from './StepCard';
import ExportPanel from './ExportPanel';
import { ArrowLeft, Plus, Save } from 'lucide-react';

interface Props {
  manual: Manual;
  onChange: (updated: Manual) => void;
  onSave: () => void;
  onBack: () => void;
}

function newStep(): ManualStep {
  return { id: crypto.randomUUID(), order: 0, title: '', description: '' };
}

function reorder(steps: ManualStep[]): ManualStep[] {
  return steps.map((s, i) => ({ ...s, order: i + 1 }));
}

export default function ManualEditor({ manual, onChange, onSave, onBack }: Props) {
  const update = (steps: ManualStep[]) =>
    onChange({ ...manual, steps: reorder(steps), updatedAt: new Date().toISOString() });

  const setField = <K extends keyof Manual>(key: K, value: Manual[K]) =>
    onChange({ ...manual, [key]: value, updatedAt: new Date().toISOString() });

  /** afterIndex の後ろにステップを挿入（省略時は末尾） */
  const insertStep = (afterIndex?: number) => {
    const s = [...manual.steps];
    if (afterIndex === undefined) {
      s.push(newStep());
    } else {
      s.splice(afterIndex + 1, 0, newStep());
    }
    update(s);
  };

  const updateStep = (id: string, updated: ManualStep) =>
    update(manual.steps.map((s) => (s.id === id ? updated : s)));

  const deleteStep = (id: string) =>
    update(manual.steps.filter((s) => s.id !== id));

  const moveStep = (id: string, dir: 'up' | 'down') => {
    const s = [...manual.steps];
    const idx = s.findIndex((x) => x.id === id);
    if (dir === 'up' && idx === 0) return;
    if (dir === 'down' && idx === s.length - 1) return;
    const swap = dir === 'up' ? idx - 1 : idx + 1;
    [s[idx], s[swap]] = [s[swap], s[idx]];
    update(s);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* トップバー */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-gray-600 hover:text-gray-900 text-sm"
          >
            <ArrowLeft size={16} />
            一覧に戻る
          </button>
          <div className="flex items-center gap-3">
            <ExportPanel manual={manual} />
            <button
              onClick={onSave}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              <Save size={16} />
              保存
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* マニュアル基本情報 */}
        <div className="bg-white border border-gray-200 rounded-lg p-5 mb-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 mb-3">マニュアル情報</h2>
          <div className="grid grid-cols-1 gap-3">
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">タイトル *</label>
                <input
                  type="text"
                  value={manual.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="マニュアルタイトルを入力"
                  className="w-full border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
                />
              </div>
              <div className="w-48">
                <label className="block text-xs text-gray-500 mb-1">カテゴリ</label>
                <select
                  value={manual.category}
                  onChange={(e) => setField('category', e.target.value as Manual['category'])}
                  className="w-full border border-gray-200 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">概要</label>
              <textarea
                value={manual.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="このマニュアルの概要（任意）"
                rows={2}
                className="w-full border border-gray-200 rounded px-3 py-2 text-sm resize-none focus:outline-none focus:border-blue-400"
              />
            </div>
          </div>
        </div>

        {/* ステップ一覧 */}
        {manual.steps.length === 0 ? (
          <p className="text-center text-gray-400 text-sm mb-4">
            「ステップを追加」ボタンで手順を追加してください
          </p>
        ) : (
          <div>
            {manual.steps.map((step, idx) => (
              <div key={step.id}>
                <StepCard
                  step={step}
                  isFirst={idx === 0}
                  isLast={idx === manual.steps.length - 1}
                  onChange={(updated) => updateStep(step.id, updated)}
                  onDelete={() => deleteStep(step.id)}
                  onMoveUp={() => moveStep(step.id, 'up')}
                  onMoveDown={() => moveStep(step.id, 'down')}
                />

                {/* ステップ間の挿入ボタン */}
                <div className="flex items-center gap-2 my-2">
                  <div className="flex-1 border-t border-dashed border-gray-200" />
                  <button
                    onClick={() => insertStep(idx)}
                    className="flex items-center gap-1 px-3 py-1 text-xs text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full border border-dashed border-gray-300 hover:border-blue-400 transition-colors"
                  >
                    <Plus size={12} />
                    ここにステップを追加
                  </button>
                  <div className="flex-1 border-t border-dashed border-gray-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 末尾に追加ボタン */}
        <button
          onClick={() => insertStep()}
          className="mt-2 w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-400 hover:text-blue-600 flex items-center justify-center gap-2 text-sm transition-colors"
        >
          <Plus size={18} />
          ステップを追加
        </button>
      </div>
    </div>
  );
}
