import ExcelJS from 'exceljs';
import { Manual } from '../types';

// 列A の幅（Excel単位）と近似ピクセル幅
const COL_A_UNITS = 75;
const COL_A_PX = COL_A_UNITS * 7.5; // ≈ 562px
const COL_B_UNITS = 42;
const MAX_IMG_H_PX = 500; // 画像の最大表示高さ
const PT_PER_PX = 0.75;   // 1px = 0.75pt (96dpi換算)

/** 画像の自然サイズを取得 */
function getImageSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 400, h: 300 });
    img.src = src;
  });
}

/** 1枚のシートにマニュアル内容を書き込む */
async function fillSheet(
  workbook: ExcelJS.Workbook,
  sheet: ExcelJS.Worksheet,
  manual: Manual
): Promise<void> {
  sheet.getColumn('A').width = COL_A_UNITS;
  sheet.getColumn('B').width = COL_B_UNITS;

  // ---- ヘッダー ----
  sheet.mergeCells('A1:B1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = manual.title;
  titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
  sheet.getRow(1).height = 32;

  sheet.mergeCells('A2:B2');
  sheet.getCell('A2').value =
    `カテゴリ: ${manual.category}　　作成日: ${manual.createdAt.slice(0, 10)}`;
  sheet.getCell('A2').font = { size: 10, color: { argb: 'FF555555' } };
  sheet.getRow(2).height = 18;

  if (manual.description) {
    sheet.mergeCells('A3:B3');
    sheet.getCell('A3').value = manual.description;
    sheet.getCell('A3').font = { size: 11 };
    sheet.getCell('A3').alignment = { wrapText: true };
    sheet.getRow(3).height = 22;
  }

  let rowIndex = manual.description ? 5 : 4;

  // ---- ステップ ----
  for (const step of manual.steps) {
    // ステップタイトル行
    sheet.mergeCells(`A${rowIndex}:B${rowIndex}`);
    const stepTitle = sheet.getCell(`A${rowIndex}`);
    stepTitle.value = step.title
      ? `ステップ ${step.order}：${step.title}`
      : `ステップ ${step.order}`;
    stepTitle.font = { bold: true, size: 12, color: { argb: 'FF1E3A5F' } };
    stepTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F0FE' } };
    stepTitle.alignment = { vertical: 'middle', indent: 1 };
    sheet.getRow(rowIndex).height = 22;
    rowIndex++;

    const imgRow = rowIndex;

    if (step.screenshot) {
      // 画像の実サイズを取得してアスペクト比を維持した行高を計算
      const { w: imgW, h: imgH } = await getImageSize(step.screenshot);
      const displayH_px = Math.min(
        Math.round((imgH / imgW) * COL_A_PX),
        MAX_IMG_H_PX
      );
      const rowHeightPt = Math.max(20, Math.round(displayH_px * PT_PER_PX));

      sheet.getRow(imgRow).height = rowHeightPt;

      const base64Data = step.screenshot.replace(/^data:image\/\w+;base64,/, '');
      const extension = step.screenshot.startsWith('data:image/png') ? 'png' : 'jpeg';
      const imageId = workbook.addImage({ base64: base64Data, extension });

      // 単一行のセル範囲に画像を配置（行高がアスペクト比に合っているので縦横比が保たれる）
      sheet.addImage(imageId, `A${imgRow}:A${imgRow}`);
    } else {
      sheet.getRow(imgRow).height = 20;
      sheet.getCell(`A${imgRow}`).value = '（スクリーンショットなし）';
      sheet.getCell(`A${imgRow}`).font = { italic: true, color: { argb: 'FF999999' } };
    }

    // 説明文（B列・同じ行）
    const descCell = sheet.getCell(`B${imgRow}`);
    descCell.value = step.description || '';
    descCell.alignment = { wrapText: true, vertical: 'top', indent: 1 };
    descCell.font = { size: 11 };

    rowIndex = imgRow + 2; // 1行空けて次ステップへ
  }
}

/** Excelシート名を31文字以内に収め重複を回避 */
function toSheetName(title: string, usedNames: Set<string>): string {
  let name = (title || '無題').replace(/[\\\/\*\?\:\[\]]/g, '_').slice(0, 31);
  if (!usedNames.has(name)) { usedNames.add(name); return name; }
  for (let i = 2; i < 1000; i++) {
    const suffix = `(${i})`;
    const candidate = name.slice(0, 31 - suffix.length) + suffix;
    if (!usedNames.has(candidate)) { usedNames.add(candidate); return candidate; }
  }
  return name;
}

function downloadBuffer(buffer: ExcelJS.Buffer, filename: string): void {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportToExcel(manual: Manual): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'マニュアル作成システム';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet('マニュアル');
  await fillSheet(workbook, sheet, manual);
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBuffer(buffer, `${manual.title}_マニュアル.xlsx`);
}

export async function exportMultipleToExcel(manuals: Manual[], filename: string): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'マニュアル作成システム';
  workbook.created = new Date();
  const usedNames = new Set<string>();
  for (const manual of manuals) {
    const sheet = workbook.addWorksheet(toSheetName(manual.title, usedNames));
    await fillSheet(workbook, sheet, manual);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBuffer(buffer, filename);
}
