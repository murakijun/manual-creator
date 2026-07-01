import { useState } from 'react';
import { Manual } from '../types';
import { exportToExcel } from '../utils/excelExport';
import { exportToPdf, exportToPdfFromDom } from '../utils/pdfExport';
import { FileSpreadsheet, FileText, Loader2, ChevronDown } from 'lucide-react';

interface Props {
  manual: Manual;
  previewRef?: React.RefObject<HTMLDivElement | null>;
}

export default function ExportPanel({ manual, previewRef }: Props) {
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);
  const [pdfMode, setPdfMode] = useState<'structured' | 'dom'>('structured');
  const [showPdfMenu, setShowPdfMenu] = useState(false);

  const handleExcel = async () => {
    setExporting('excel');
    try {
      await exportToExcel(manual);
    } catch (e) {
      console.error(e);
      alert('Excel出力に失敗しました。');
    } finally {
      setExporting(null);
    }
  };

  const handlePdf = async () => {
    setExporting('pdf');
    try {
      if (pdfMode === 'dom' && previewRef?.current) {
        await exportToPdfFromDom(manual, previewRef.current);
      } else {
        await exportToPdf(manual, document.body);
      }
    } catch (e) {
      console.error(e);
      alert('PDF出力に失敗しました。');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handleExcel}
        disabled={exporting !== null || manual.steps.length === 0}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
      >
        {exporting === 'excel' ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <FileSpreadsheet size={16} />
        )}
        Excel出力
      </button>

      <div className="relative">
        <div className="flex">
          <button
            onClick={handlePdf}
            disabled={exporting !== null || manual.steps.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-l-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium"
          >
            {exporting === 'pdf' ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <FileText size={16} />
            )}
            PDF出力
          </button>
          <button
            onClick={() => setShowPdfMenu((v) => !v)}
            disabled={exporting !== null}
            className="px-2 py-2 bg-red-700 text-white rounded-r-lg hover:bg-red-800 disabled:opacity-50 border-l border-red-500"
          >
            <ChevronDown size={14} />
          </button>
        </div>
        {showPdfMenu && (
          <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[160px]">
            <button
              onClick={() => { setPdfMode('structured'); setShowPdfMenu(false); }}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${pdfMode === 'structured' ? 'font-bold text-blue-600' : ''}`}
            >
              構造化PDF（推奨）
            </button>
            <button
              onClick={() => { setPdfMode('dom'); setShowPdfMenu(false); }}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 ${pdfMode === 'dom' ? 'font-bold text-blue-600' : ''}`}
            >
              プレビューキャプチャ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
