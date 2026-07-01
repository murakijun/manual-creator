import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Manual } from '../types';

export async function exportToPdf(manual: Manual, _previewElement: HTMLElement): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;
  let curY = margin;

  // ---- タイトル ----
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text(manual.title, margin, curY);
  curY += 8;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100);
  pdf.text(
    `カテゴリ: ${manual.category}　作成日: ${manual.createdAt.slice(0, 10)}`,
    margin,
    curY
  );
  curY += 6;

  if (manual.description) {
    pdf.setTextColor(60);
    pdf.setFontSize(11);
    const descLines = pdf.splitTextToSize(manual.description, contentW);
    pdf.text(descLines, margin, curY);
    curY += descLines.length * 5 + 4;
  }

  pdf.setTextColor(0);

  // ---- ステップ ----
  for (const step of manual.steps) {
    if (curY + 40 > pageH - margin) {
      pdf.addPage();
      curY = margin;
    }

    // ステップタイトル
    pdf.setFillColor(232, 240, 254);
    pdf.rect(margin, curY, contentW, 8, 'F');
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    const label = step.title
      ? `Step ${step.order}: ${step.title}`
      : `Step ${step.order}`;
    pdf.text(label, margin + 2, curY + 5.5);
    curY += 10;

    // スクリーンショット
    if (step.screenshot) {
      // 画像サイズ計算
      const maxImgW = contentW * 0.65;
      const maxImgH = 80;

      // 仮のimgで縦横比取得
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const ratio = img.height / img.width;
          let imgW = maxImgW;
          let imgH = imgW * ratio;
          if (imgH > maxImgH) {
            imgH = maxImgH;
            imgW = imgH / ratio;
          }

          if (curY + imgH + 4 > pageH - margin) {
            pdf.addPage();
            curY = margin;
          }

          const ext = step.screenshot!.startsWith('data:image/png') ? 'PNG' : 'JPEG';
          pdf.addImage(step.screenshot!, ext, margin, curY, imgW, imgH);

          // 説明文（画像の右側または下側）
          const descX = margin + imgW + 4;
          const descW = contentW - imgW - 4;
          if (descW > 20 && step.description) {
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            const lines = pdf.splitTextToSize(step.description, descW);
            pdf.text(lines, descX, curY + 5);
          }

          curY += imgH + 6;

          if (descW <= 20 && step.description) {
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            const lines = pdf.splitTextToSize(step.description, contentW);
            if (curY + lines.length * 5 > pageH - margin) {
              pdf.addPage();
              curY = margin;
            }
            pdf.text(lines, margin, curY);
            curY += lines.length * 5 + 4;
          }

          resolve();
        };
        img.src = step.screenshot!;
      });
    } else if (step.description) {
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      const lines = pdf.splitTextToSize(step.description, contentW);
      if (curY + lines.length * 5 > pageH - margin) {
        pdf.addPage();
        curY = margin;
      }
      pdf.text(lines, margin, curY);
      curY += lines.length * 5 + 4;
    }

    curY += 6; // ステップ間隔
  }

  pdf.save(`${manual.title}_マニュアル.pdf`);
}

// html2canvas ベースのPDF出力（代替）
export async function exportToPdfFromDom(
  manual: Manual,
  element: HTMLElement
): Promise<void> {
  const canvas = await html2canvas(element, { scale: 2, useCORS: true });
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW;
  const imgH = (canvas.height * pageW) / canvas.width;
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
}
