import { useRef } from 'react';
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

function newStep(order: number): ManualStep {
  return {
    id: crypto.randomUUID(),
    order,
    title: '',
    description: '',
  };
}

export default function ManualEditor({ manual, onChange, onSave, onBack }: Props) {
  const previewRef = useRef<HTMLDivElement>(null);

  const setField = <K extends keyof Manual>(key: K, value: Manual[K]) => {
    onChange({ ...manual, [key]: value, updatedAt: new Date().toISOString() });
  };

  const addStep = () => {
    const steps = [
      ...manual.steps,
      newStep(manual.steps.length + 1),
    ];
    onChange({ ...manual, steps, updatedAt: new Date().toISOString() });
  };

  const updateStep = (id: string, updated: ManualStep) => {
    const steps = manual.steps.map((s) => (s.id === id ? updated : s));
    onChange({ ...manual, steps, updatedAt: new Date().toISOString() });
  };

  const deleteStep = (id: string) => {
    const steps = manual.steps
      .filter((s) => s.id !== id)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onChange({ ...manual, steps, updatedAt: new Date().toISOString() });
  };

  const moveStep = (id: string, dir: 'up' | 'down') => {
    const steps = [...manual.steps];
    const idx = steps.findIndex((s) => s.id === id);
    if (dir === 'up' && idx === 0) return;
    if (dir === 'down' && idx === steps.length - 1) return;
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    [steps[idx], steps[swapIdx]] = [steps[swapIdx], steps[idx]];
    const reordered = steps.map((s, i) => ({ ...s, order: i + 1 }));
    onChange({ ...manual, steps: reordered, updatedAt: new Date().toISOString() });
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
            <ExportPanel manual={manual} previewRef={previewRef} />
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

      <div className="max-w-5xl mx-auto px-4 py-6" ref={previewRef}>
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
        <div className="space-y-4">
          {manual.steps.map((step, idx) => (
            <StepCard
              key={step.id}
              step={step}
              isFirst={idx === 0}
              isLast={idx === manual.steps.length - 1}
              onChange={(updated) => updateStep(step.id, updated)}
              onDelete={() => deleteStep(step.id)}
              onMoveUp={() => moveStep(step.id, 'up')}
              onMoveDown={() => moveStep(step.id, 'down')}
            />
          ))}
        </div>

        {/* ステップ追加ボタン */}
        <button
          onClick={addStep}
          className="mt-4 w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-400 hover:text-blue-600 flex items-center justify-center gap-2 text-sm transition-colors"
        >
          <Plus size={18} />
          ステップを追加
        </button>

        {manual.steps.length === 0 && (
          <p className="text-center text-gray-400 text-sm mt-4">
            「ステップを追加」ボタンで手順を追加してください
          </p>
        )}
      </div>
    </div>
  );
}
