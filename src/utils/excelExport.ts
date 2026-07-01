import ExcelJS from 'exceljs';
import { Manual } from '../types';

const IMG_ROWS = 15;
const ROW_HEIGHT_PT = 15;

/** 1枚のシートにマニュアル内容を書き込む共通ロジック */
async function fillSheet(
  workbook: ExcelJS.Workbook,
  sheet: ExcelJS.Worksheet,
  manual: Manual
): Promise<void> {
  sheet.getColumn('A').width = 52;
  sheet.getColumn('B').width = 45;

  // ヘッダー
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

  for (const step of manual.steps) {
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

    const imgRowStart = rowIndex;
    const imgRowEnd = rowIndex + IMG_ROWS - 1;

    for (let r = imgRowStart; r <= imgRowEnd; r++) {
      sheet.getRow(r).height = ROW_HEIGHT_PT;
    }

    if (step.screenshot) {
      const base64Data = step.screenshot.replace(/^data:image\/\w+;base64,/, '');
      const extension = step.screenshot.startsWith('data:image/png') ? 'png' : 'jpeg';
      const imageId = workbook.addImage({ base64: base64Data, extension });
      sheet.addImage(imageId, `A${imgRowStart}:A${imgRowEnd}`);
    } else {
      sheet.getCell(`A${imgRowStart}`).value = '（スクリーンショットなし）';
      sheet.getCell(`A${imgRowStart}`).font = { italic: true, color: { argb: 'FF999999' } };
    }

    sheet.mergeCells(`B${imgRowStart}:B${imgRowEnd}`);
    const descCell = sheet.getCell(`B${imgRowStart}`);
    descCell.value = step.description || '';
    descCell.alignment = { wrapText: true, vertical: 'top', indent: 1 };
    descCell.font = { size: 11 };

    rowIndex = imgRowEnd + 2;
  }
}

/** Excelシート名に使えない文字を除去し31文字以内に収める */
function toSheetName(title: string, usedNames: Set<string>): string {
  let name = (title || '無題').replace(/[\\\/\*\?\:\[\]]/g, '_').slice(0, 31);
  if (!usedNames.has(name)) {
    usedNames.add(name);
    return name;
  }
  for (let i = 2; i < 1000; i++) {
    const suffix = `(${i})`;
    const candidate = name.slice(0, 31 - suffix.length) + suffix;
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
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

/** 単体マニュアルを Excel 出力 */
export async function exportToExcel(manual: Manual): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'マニュアル作成システム';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('マニュアル');
  await fillSheet(workbook, sheet, manual);

  const buffer = await workbook.xlsx.writeBuffer();
  downloadBuffer(buffer, `${manual.title}_マニュアル.xlsx`);
}

/** 複数マニュアルを 1 ファイル・シート別で Excel 出力 */
export async function exportMultipleToExcel(manuals: Manual[], filename: string): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'マニュアル作成システム';
  workbook.created = new Date();

  const usedNames = new Set<string>();
  for (const manual of manuals) {
    const sheetName = toSheetName(manual.title, usedNames);
    const sheet = workbook.addWorksheet(sheetName);
    await fillSheet(workbook, sheet, manual);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  downloadBuffer(buffer, filename);
}
