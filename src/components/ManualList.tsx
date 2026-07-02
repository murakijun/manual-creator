import { useState, useRef } from 'react';
import { Manual, CATEGORIES } from '../types';
import {
  Plus, Search, Edit2, Trash2, Copy, BookOpen, Calendar, Tag,
  FileSpreadsheet, Loader2, CheckSquare, Square,
  Download, Upload, FileJson, Check, AlertCircle,
} from 'lucide-react';
import { exportMultipleToExcel } from '../utils/excelExport';
import { exportManualsJson, importManualsJson } from '../utils/storage';

interface Props {
  manuals: Manual[];
  onNew: () => void;
  onEdit: (manual: Manual) => void;
  onDelete: (id: string) => void;
  onDuplicate: (manual: Manual) => void;
  onImported: () => void; // インポート後に一覧を再読み込みするコールバック
}

const CATEGORY_COLORS: Record<string, string> = {
  'PC操作': 'bg-blue-100 text-blue-700',
  'ダウンロード': 'bg-green-100 text-green-700',
  'ソフトウェア設定': 'bg-purple-100 text-purple-700',
  'その他': 'bg-gray-100 text-gray-600',
};

type Toast = { type: 'success' | 'error'; message: string };

export default function ManualList({ manuals, onNew, onEdit, onDelete, onDuplicate, onImported }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('すべて');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const showToast = (t: Toast) => {
    setToast(t);
    setTimeout(() => setToast(null), 4000);
  };

  const filtered = manuals.filter((m) => {
    const matchCat = category === 'すべて' || m.category === category;
    const q = search.toLowerCase();
    return matchCat && (!q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q));
  });

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const toggleSelectAll = () =>
    setSelectedIds(
      selectedIds.size === filtered.length && filtered.length > 0
        ? new Set()
        : new Set(filtered.map((m) => m.id))
    );

  const clearSelection = () => setSelectedIds(new Set());

  // ---- Excel出力 ----
  const handleBulkExcel = async () => {
    const targets = manuals.filter((m) => selectedIds.has(m.id));
    if (!targets.length) return;
    const cats = [...new Set(targets.map((m) => m.category))];
    const filename = cats.length === 1 ? `${cats[0]}_マニュアル集.xlsx` : 'マニュアル集.xlsx';
    setExporting(true);
    try {
      await exportMultipleToExcel(targets, filename);
    } catch (e) {
      console.error(e);
      alert('Excel出力に失敗しました。');
    } finally {
      setExporting(false);
    }
  };

  // ---- JSON書き出し ----
  const handleExportJson = (all: boolean) => {
    const targets = all ? manuals : manuals.filter((m) => selectedIds.has(m.id));
    if (!targets.length) return;
    const cats = [...new Set(targets.map((m) => m.category))];
    const name = all
      ? `マニュアル全件_${today()}.json`
      : cats.length === 1
        ? `${cats[0]}_マニュアル_${today()}.json`
        : `マニュアル_${today()}.json`;
    exportManualsJson(targets, name);
  };

  // ---- JSON読み込み ----
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setImporting(true);
    try {
      const { added, skipped } = await importManualsJson(file);
      onImported();
      const msg = skipped > 0
        ? `${added}件インポートしました（${skipped}件は既に存在するためスキップ）`
        : `${added}件インポートしました`;
      showToast({ type: 'success', message: msg });
    } catch (err) {
      showToast({ type: 'error', message: err instanceof Error ? err.message : 'インポートに失敗しました' });
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = (id: string, title: string) => {
    if (confirm(`「${title}」を削除しますか？`)) {
      onDelete(id);
      setSelectedIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
    }
  };

  const allFilteredSelected = filtered.length > 0 && filtered.every((m) => selectedIds.has(m.id));

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* トースト通知 */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white transition-all ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      {/* ヘッダー */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <BookOpen size={24} className="text-blue-600" />
            <h1 className="text-xl font-bold text-gray-800">マニュアル作成システム</h1>
          </div>
          <div className="flex items-center gap-2">
            {/* JSON読み込み */}
            <button
              onClick={() => importRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm text-gray-600 disabled:opacity-50"
              title="JSONファイルからインポート"
            >
              {importing ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
              インポート
            </button>
            <input ref={importRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />

            {/* 全件書き出し */}
            <button
              onClick={() => handleExportJson(true)}
              disabled={manuals.length === 0}
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm text-gray-600 disabled:opacity-40"
              title="すべてのマニュアルをJSONで書き出し"
            >
              <Download size={15} />
              全件書き出し
            </button>

            {/* 新規作成 */}
            <button
              onClick={onNew}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              <Plus size={16} />
              新規作成
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* フィルタ・検索・全選択 */}
        <div className="flex gap-3 mb-6 flex-wrap items-center">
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
                  category === cat ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          {filtered.length > 0 && (
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 ml-auto"
            >
              {allFilteredSelected ? <CheckSquare size={15} className="text-blue-600" /> : <Square size={15} />}
              {allFilteredSelected ? '選択解除' : 'すべて選択'}
            </button>
          )}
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
            {filtered.map((manual) => {
              const selected = selectedIds.has(manual.id);
              return (
                <div
                  key={manual.id}
                  className={`bg-white border rounded-lg p-5 shadow-sm hover:shadow-md transition-all ${selected ? 'border-blue-400 ring-1 ring-blue-300' : 'border-gray-200'}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <button onClick={() => toggleSelect(manual.id)} className="flex-shrink-0 mt-0.5 mr-2" title={selected ? '選択解除' : '選択'}>
                      {selected ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} className="text-gray-300 hover:text-gray-500" />}
                    </button>
                    <h3 className="font-semibold text-gray-800 text-base leading-tight flex-1 mr-2">
                      {manual.title || '（タイトルなし）'}
                    </h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${CATEGORY_COLORS[manual.category] ?? 'bg-gray-100 text-gray-600'}`}>
                      {manual.category}
                    </span>
                  </div>

                  {manual.description && (
                    <p className="text-sm text-gray-500 mb-3 line-clamp-2 ml-6">{manual.description}</p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-gray-400 mb-4 ml-6">
                    <span className="flex items-center gap-1"><Tag size={12} />{manual.steps.length}ステップ</span>
                    <span className="flex items-center gap-1"><Calendar size={12} />{manual.updatedAt.slice(0, 10)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button onClick={() => onEdit(manual)} className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm font-medium">
                      <Edit2 size={14} />編集
                    </button>
                    <button onClick={() => onDuplicate(manual)} className="flex items-center gap-1 px-3 py-1.5 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 text-sm" title="複製">
                      <Copy size={14} />
                    </button>
                    <button onClick={() => handleDelete(manual.id, manual.title)} className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 text-sm" title="削除">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 選択時フローティングバー */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-center pb-4 px-4 pointer-events-none">
          <div className="bg-white border border-gray-200 rounded-xl shadow-xl px-5 py-3 flex items-center gap-3 pointer-events-auto flex-wrap justify-center">
            <span className="text-sm font-medium text-gray-700">
              <span className="text-blue-600 font-bold">{selectedIds.size}</span> 件選択中
            </span>
            <button onClick={clearSelection} className="text-sm text-gray-400 hover:text-gray-600">選択解除</button>
            <div className="w-px h-5 bg-gray-200" />

            {/* 選択分JSON書き出し */}
            <button
              onClick={() => handleExportJson(false)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
            >
              <FileJson size={15} />
              JSON書き出し
            </button>

            {/* 選択分Excel出力 */}
            <button
              onClick={handleBulkExcel}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60 text-sm font-medium"
            >
              {exporting ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
              まとめてExcel出力
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function today() {
  return new Date().toISOString().slice(0, 10);
}
