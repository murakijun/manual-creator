import { useState } from 'react';
import { Manual, CATEGORIES } from '../types';
import { Plus, Search, Edit2, Trash2, Copy, BookOpen, Calendar, Tag } from 'lucide-react';

interface Props {
  manuals: Manual[];
  onNew: () => void;
  onEdit: (manual: Manual) => void;
  onDelete: (id: string) => void;
  onDuplicate: (manual: Manual) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  'PC操作': 'bg-blue-100 text-blue-700',
  'ダウンロード': 'bg-green-100 text-green-700',
  'ソフトウェア設定': 'bg-purple-100 text-purple-700',
  'その他': 'bg-gray-100 text-gray-600',
};

export default function ManualList({ manuals, onNew, onEdit, onDelete, onDuplicate }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('すべて');

  const filtered = manuals.filter((m) => {
    const matchCat = category === 'すべて' || m.category === category;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const handleDelete = (id: string, title: string) => {
    if (confirm(`「${title}」を削除しますか？`)) {
      onDelete(id);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen size={24} className="text-blue-600" />
            <h1 className="text-xl font-bold text-gray-800">マニュアル作成システム</h1>
          </div>
          <button
            onClick={onNew}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            <Plus size={16} />
            新規作成
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* フィルタ・検索 */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="タイトル・概要で検索..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {['すべて', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  category === cat
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* カード一覧 */}
        {filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <BookOpen size={48} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg">
              {manuals.length === 0
                ? 'マニュアルがありません。「新規作成」から始めましょう。'
                : '条件に一致するマニュアルが見つかりません。'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((manual) => (
              <div
                key={manual.id}
                className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-800 text-base leading-tight flex-1 mr-2">
                    {manual.title || '（タイトルなし）'}
                  </h3>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${
                      CATEGORY_COLORS[manual.category] ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {manual.category}
                  </span>
                </div>

                {manual.description && (
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                    {manual.description}
                  </p>
                )}

                <div className="flex items-center gap-3 text-xs text-gray-400 mb-4">
                  <span className="flex items-center gap-1">
                    <Tag size={12} />
                    {manual.steps.length}ステップ
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    {manual.updatedAt.slice(0, 10)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onEdit(manual)}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm font-medium"
                  >
                    <Edit2 size={14} />
                    編集
                  </button>
                  <button
                    onClick={() => onDuplicate(manual)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 text-sm"
                    title="複製"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(manual.id, manual.title)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 text-sm"
                    title="削除"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
