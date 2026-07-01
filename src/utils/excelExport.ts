import ExcelJS from 'exceljs';
import { Manual } from '../types';

// 画像1枚が占める行数
const IMG_ROWS = 15;
// 1行あたりの高さ (pt)
const ROW_HEIGHT_PT = 15;

export async function exportToExcel(manual: Manual): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'マニュアル作成システム';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('マニュアル');

  // ---- 列幅 ----
  sheet.getColumn('A').width = 52; // 画像列
  sheet.getColumn('B').width = 45; // 説明列

  // ---- ヘッダー ----
  sheet.mergeCells('A1:B1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = manual.title;
  titleCell.font = { bold: true, size: 16 };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
  titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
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

    const imgRowStart = rowIndex;
    const imgRowEnd = rowIndex + IMG_ROWS - 1;

    // 行高さをすべて設定
    for (let r = imgRowStart; r <= imgRowEnd; r++) {
      sheet.getRow(r).height = ROW_HEIGHT_PT;
    }

    if (step.screenshot) {
      const base64Data = step.screenshot.replace(/^data:image\/\w+;base64,/, '');
      const extension = step.screenshot.startsWith('data:image/png') ? 'png' : 'jpeg';

      const imageId = workbook.addImage({ base64: base64Data, extension });

      // 文字列範囲で画像を配置（Anchorオブジェクト不要・最も互換性が高い）
      sheet.addImage(imageId, `A${imgRowStart}:A${imgRowEnd}`);
    } else {
      sheet.getCell(`A${imgRowStart}`).value = '（スクリーンショットなし）';
      sheet.getCell(`A${imgRowStart}`).font = {
        italic: true,
        color: { argb: 'FF999999' },
      };
    }

    // 説明文：B列を IMG_ROWS 分マージして縦に表示
    sheet.mergeCells(`B${imgRowStart}:B${imgRowEnd}`);
    const descCell = sheet.getCell(`B${imgRowStart}`);
    descCell.value = step.description || '';
    descCell.alignment = { wrapText: true, vertical: 'top', indent: 1 };
    descCell.font = { size: 11 };

    rowIndex = imgRowEnd + 2; // 1行空けて次ステップへ
  }

  // ---- ダウンロード ----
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
