import React, { useRef, useCallback } from 'react';
import { ManualStep } from '../types';
import { Trash2, ChevronUp, ChevronDown, ImagePlus, X } from 'lucide-react';

interface Props {
  step: ManualStep;
  isFirst: boolean;
  isLast: boolean;
  onChange: (updated: ManualStep) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export default function StepCard({
  step,
  isFirst,
  isLast,
  onChange,
  onDelete,
  onMoveUp,
  onMoveDown,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const readFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      onChange({ ...step, screenshot: e.target?.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      dropZoneRef.current?.classList.remove('border-blue-400', 'bg-blue-50');
      const file = e.dataTransfer.files?.[0];
      if (file) readFile(file);
    },
    [step]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    dropZoneRef.current?.classList.add('border-blue-400', 'bg-blue-50');
  };

  const handleDragLeave = () => {
    dropZoneRef.current?.classList.remove('border-blue-400', 'bg-blue-50');
  };

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = Array.from(e.clipboardData.items);
      const imageItem = items.find((item) => item.type.startsWith('image/'));
      if (imageItem) {
        const file = imageItem.getAsFile();
        if (file) readFile(file);
      }
    },
    [step]
  );

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="bg-blue-600 text-white text-sm font-bold rounded-full w-7 h-7 flex items-center justify-center">
            {step.order}
          </span>
          <input
            type="text"
            value={step.title}
            onChange={(e) => onChange({ ...step, title: e.target.value })}
            placeholder="ステップタイトル（任意）"
            className="border border-gray-200 rounded px-2 py-1 text-sm w-64 focus:outline-none focus:border-blue-400"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onMoveUp}
            disabled={isFirst}
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30"
            title="上へ移動"
          >
            <ChevronUp size={16} />
          </button>
          <button
            onClick={onMoveDown}
            disabled={isLast}
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30"
            title="下へ移動"
          >
            <ChevronDown size={16} />
          </button>
          <button
            onClick={onDelete}
            className="p-1 rounded hover:bg-red-50 text-red-500"
            title="削除"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="flex gap-4">
        {/* スクリーンショットエリア */}
        <div className="flex-shrink-0 w-1/2">
          {step.screenshot ? (
            <div className="relative">
              <img
                src={step.screenshot}
                alt="スクリーンショット"
                className="w-full rounded border border-gray-200 object-contain max-h-48"
              />
              <button
                onClick={() => onChange({ ...step, screenshot: undefined })}
                className="absolute top-1 right-1 bg-white border border-gray-300 rounded-full p-0.5 hover:bg-red-50 text-red-500"
                title="画像を削除"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <div
              ref={dropZoneRef}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onPaste={handlePaste}
              tabIndex={0}
              className="border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center gap-2 cursor-pointer min-h-[120px] focus:outline-none focus:border-blue-400 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={28} className="text-gray-400" />
              <p className="text-xs text-gray-500 text-center">
                クリック・ドロップ<br />またはCtrl+Vで貼り付け
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          )}
        </div>

        {/* 説明文 */}
        <div className="flex-1">
          <textarea
            value={step.description}
            onChange={(e) => onChange({ ...step, description: e.target.value })}
            placeholder="操作手順の説明を入力..."
            rows={5}
            className="w-full border border-gray-200 rounded px-3 py-2 text-sm resize-none focus:outline-none focus:border-blue-400"
          />
        </div>
      </div>
    </div>
  );
}
