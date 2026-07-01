import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Manual } from '../types';

/**
 * ブラウザのフォントレンダリングをそのままキャプチャしてPDF化。
 * jsPDFのテキスト描画を使わないため日本語文字化けなし。
 */
export async function exportToPdf(manual: Manual): Promise<void> {
  // A4 横幅をpxで再現（96dpi換算: 210mm ≒ 794px）
  const A4_WIDTH_PX = 794;
  const PADDING = 40;

  const container = document.createElement('div');
  container.style.cssText = [
    'position:fixed',
    'left:-9999px',
    'top:0',
    `width:${A4_WIDTH_PX}px`,
    'background:#ffffff',
    `padding:${PADDING}px`,
    'box-sizing:border-box',
    'font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif',
    'color:#1a1a1a',
    'font-size:14px',
    'line-height:1.6',
  ].join(';');

  // ---- ヘッダー ----
  const headerHtml = `
    <div style="border-bottom:3px solid #2563eb;padding-bottom:16px;margin-bottom:28px;">
      <h1 style="font-size:22px;font-weight:bold;margin:0 0 6px 0;color:#1e3a5f;">
        ${escHtml(manual.title)}
      </h1>
      <p style="font-size:11px;color:#666;margin:0;">
        カテゴリ: ${escHtml(manual.category)}　作成日: ${manual.createdAt.slice(0, 10)}
      </p>
      ${manual.description
        ? `<p style="font-size:13px;color:#444;margin:10px 0 0 0;white-space:pre-wrap;">${escHtml(manual.description)}</p>`
        : ''}
    </div>
  `;

  // ---- ステップ ----
  const stepsHtml = manual.steps.map((step) => {
    const label = step.title
      ? `ステップ ${step.order}: ${escHtml(step.title)}`
      : `ステップ ${step.order}`;

    return `
      <div style="margin-bottom:28px;">
        <div style="
          background:#e8f0fe;
          border-left:4px solid #2563eb;
          padding:6px 14px;
          margin-bottom:14px;
          border-radius:0 4px 4px 0;
        ">
          <span style="font-size:14px;font-weight:bold;color:#1e3a5f;">${label}</span>
        </div>
        <div style="display:flex;gap:16px;align-items:flex-start;">
          ${step.screenshot
            ? `<div style="flex:0 0 auto;max-width:58%;">
                <img src="${step.screenshot}"
                  style="max-width:100%;height:auto;border:1px solid #e5e7eb;border-radius:4px;display:block;" />
               </div>`
            : ''}
          ${step.description
            ? `<div style="flex:1;font-size:13px;line-height:1.75;color:#333;white-space:pre-wrap;word-break:break-all;">
                ${escHtml(step.description)}
               </div>`
            : ''}
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = headerHtml + stepsHtml;
  document.body.appendChild(container);

  // 画像のロード完了を待つ
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) { resolve(); return; }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  );

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      width: A4_WIDTH_PX,
      windowWidth: A4_WIDTH_PX + PADDING * 2,
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();   // 210mm
    const pageH = pdf.internal.pageSize.getHeight();  // 297mm

    // canvas全体をA4幅に収める
    const imgW = pageW;
    const imgH = (canvas.height / canvas.width) * pageW;
    const imgData = canvas.toDataURL('image/png');

    let heightLeft = imgH;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
    heightLeft -= pageH;

    while (heightLeft > 0) {
      position -= pageH;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
      heightLeft -= pageH;
    }

    pdf.save(`${manual.title}_マニュアル.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

// 後方互換のため同じ関数をエクスポート
export const exportToPdfFromDom = exportToPdf;

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
