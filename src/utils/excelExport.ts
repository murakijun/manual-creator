import ExcelJS from 'exceljs';
import { Manual } from '../types';

export async function exportToExcel(manual: Manual): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('マニュアル');

  // ---- ヘッダー ----
  sheet.mergeCells('A1:B1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = manual.title;
  titleCell.font = { bold: true, size: 16 };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 30;

  sheet.mergeCells('A2:B2');
  const catCell = sheet.getCell('A2');
  catCell.value = `カテゴリ: ${manual.category}　作成日: ${manual.createdAt.slice(0, 10)}`;
  catCell.font = { size: 10, color: { argb: 'FF666666' } };
  sheet.getRow(2).height = 18;

  if (manual.description) {
    sheet.mergeCells('A3:B3');
    const descCell = sheet.getCell('A3');
    descCell.value = manual.description;
    descCell.font = { size: 11 };
    descCell.alignment = { wrapText: true };
    sheet.getRow(3).height = 24;
  }

  // 列幅設定
  sheet.getColumn('A').width = 60; // 画像列
  sheet.getColumn('B').width = 50; // 説明列

  let rowIndex = manual.description ? 5 : 4;

  for (const step of manual.steps) {
    // ステップ番号タイトル行
    const titleRow = sheet.getRow(rowIndex);
    sheet.mergeCells(`A${rowIndex}:B${rowIndex}`);
    const stepTitleCell = sheet.getCell(`A${rowIndex}`);
    const label = step.title
      ? `ステップ ${step.order}: ${step.title}`
      : `ステップ ${step.order}`;
    stepTitleCell.value = label;
    stepTitleCell.font = { bold: true, size: 12 };
    stepTitleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE8F0FE' },
    };
    titleRow.height = 22;
    rowIndex++;

    // 画像行
    const imgRowStart = rowIndex;
    const IMG_ROW_HEIGHT = 150; // px → Excel行高さ(pt換算)

    if (step.screenshot) {
      // base64 → Buffer
      const base64Data = step.screenshot.replace(/^data:image\/\w+;base64,/, '');
      const extension = step.screenshot.startsWith('data:image/png') ? 'png' : 'jpeg';
      const binaryStr = atob(base64Data);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const imgBuffer = bytes.buffer as ArrayBuffer;

      const imageId = workbook.addImage({
        buffer: imgBuffer,
        extension,
      });

      // 行高さ設定（1pt ≒ 0.75px → EMUで指定するため行高px指定）
      sheet.getRow(imgRowStart).height = IMG_ROW_HEIGHT * 0.75;

      sheet.addImage(imageId, {
        tl: { col: 0, row: imgRowStart - 1 } as ExcelJS.Anchor,
        br: { col: 1, row: imgRowStart } as ExcelJS.Anchor,
        editAs: 'oneCell',
      });
    } else {
      sheet.getRow(imgRowStart).height = 20;
      sheet.getCell(`A${imgRowStart}`).value = '（スクリーンショットなし）';
      sheet.getCell(`A${imgRowStart}`).font = { italic: true, color: { argb: 'FF999999' } };
    }

    // 説明列
    const descCell = sheet.getCell(`B${imgRowStart}`);
    descCell.value = step.description;
    descCell.alignment = { wrapText: true, vertical: 'top' };
    descCell.font = { size: 11 };

    rowIndex = imgRowStart + 1;

    // 区切り空行
    rowIndex++;
  }

  // ダウンロード
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${manual.title}_マニュアル.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
