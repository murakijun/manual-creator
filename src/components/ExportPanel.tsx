import { useState } from 'react';
import { Manual } from '../types';
import { exportToExcel } from '../utils/excelExport';
import { exportToPdf } from '../utils/pdfExport';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';

interface Props {
  manual: Manual;
}

export default function ExportPanel({ manual }: Props) {
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);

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
      await exportToPdf(manual);
    } catch (e) {
      console.error(e);
      alert('PDF出力に失敗しました。');
    } finally {
      setExporting(null);
    }
  };

  const disabled = exporting !== null || manual.steps.length === 0;

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handleExcel}
        disabled={disabled}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
      >
        {exporting === 'excel' ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
        Excel出力
      </button>

      <button
        onClick={handlePdf}
        disabled={disabled}
        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium"
      >
        {exporting === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
        PDF出力
      </button>
    </div>
  );
}
