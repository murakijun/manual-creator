import ExcelJS from 'exceljs';
import { Manual } from '../types';

export async function exportToExcel(manual: Manual): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'マニュアル作成システム';
  workbook.created = new Date();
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

  // 列幅設定（文字数単位）
  sheet.getColumn('A').width = 55;
  sheet.getColumn('B').width = 50;

  let rowIndex = manual.description ? 5 : 4;

  for (const step of manual.steps) {
    // ステップタイトル行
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

    const imgRowStart = rowIndex;

    if (step.screenshot) {
      // base64文字列をそのまま渡す（ArrayBufferへの変換不要）
      const base64Data = step.screenshot.replace(/^data:image\/\w+;base64,/, '');
      const extension = step.screenshot.startsWith('data:image/png') ? 'png' : 'jpeg';

      // 画像の実寸を取得してセル高さを計算
      const { w, h } = await getImageSize(step.screenshot);
      // A列幅 ≒ 55 * 7px = 385px に収まる高さ
      const colWidthPx = 385;
      const scaledH = (h / w) * colWidthPx;
      // Excel行高さ: 1pt = 1.333px
      const rowHeightPt = Math.min(scaledH / 1.333, 300);

      sheet.getRow(imgRowStart).height = rowHeightPt;

      const imageId = workbook.addImage({
        base64: base64Data,
        extension,
      });

      // tl=左上セル位置(0-indexed)、ext=表示サイズ(px)
      sheet.addImage(imageId, {
        tl: { col: 0, row: imgRowStart - 1 } as ExcelJS.Anchor,
        ext: { width: colWidthPx, height: scaledH > 400 ? 400 : scaledH },
        editAs: 'oneCell',
      });
    } else {
      sheet.getRow(imgRowStart).height = 20;
      sheet.getCell(`A${imgRowStart}`).value = '（スクリーンショットなし）';
      sheet.getCell(`A${imgRowStart}`).font = { italic: true, color: { argb: 'FF999999' } };
    }

    // 説明文（B列）
    const descCell = sheet.getCell(`B${imgRowStart}`);
    descCell.value = step.description;
    descCell.alignment = { wrapText: true, vertical: 'top' };
    descCell.font = { size: 11 };

    rowIndex = imgRowStart + 1;
    rowIndex++; // 区切り空行
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${manual.title}_マニュアル.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getImageSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 400, h: 300 });
    img.src = src;
  });
}
