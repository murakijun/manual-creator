import { useRef, useState, useEffect, useCallback } from 'react';
import { Undo2, Check, X, Square } from 'lucide-react';

interface Rect { x: number; y: number; w: number; h: number }

interface Props {
  src: string;
  onApply: (newSrc: string) => void;
  onCancel: () => void;
}

export default function ImageAnnotator({ src, onApply, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [rects, setRects] = useState<Rect[]>([]);
  const [current, setCurrent] = useState<Rect | null>(null);
  const dragging = useRef(false);
  const start = useRef({ x: 0, y: 0 });

  // 画像を一度だけロード
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
      setImgLoaded(true);
    };
    img.src = src;
  }, [src]);

  // キャンバス再描画
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const lineW = Math.max(3, Math.round(imgSize.w / 400));
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = lineW;

    [...rects, ...(current ? [current] : [])].forEach(({ x, y, w, h }) => {
      ctx.strokeRect(x, y, w, h);
    });
  }, [imgLoaded, rects, current, imgSize]);

  // キャンバス上の座標を取得（CSS拡縮を考慮）
  const canvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };

  const onMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const p = canvasPos(e);
    dragging.current = true;
    start.current = p;
    setCurrent({ x: p.x, y: p.y, w: 0, h: 0 });
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return;
    const p = canvasPos(e);
    setCurrent({
      x: Math.min(p.x, start.current.x),
      y: Math.min(p.y, start.current.y),
      w: Math.abs(p.x - start.current.x),
      h: Math.abs(p.y - start.current.y),
    });
  }, []);

  const onMouseUp = useCallback((_e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    setCurrent((cur) => {
      if (cur && cur.w > 4 && cur.h > 4) {
        setRects((prev) => [...prev, cur]);
      }
      return null;
    });
  }, []);

  const undo = () => setRects((prev) => prev.slice(0, -1));

  const apply = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onApply(canvas.toDataURL('image/png'));
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-900">
      {/* ツールバー */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 py-2 flex items-center gap-3">
        <Square size={16} className="text-red-500" />
        <span className="text-sm font-medium text-gray-700">
          ドラッグして赤枠を描く
        </span>
        <span className="text-xs text-gray-400">
          {imgSize.w > 0 && `${imgSize.w} × ${imgSize.h} px`}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={undo}
            disabled={rects.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-40"
          >
            <Undo2 size={14} />
            元に戻す ({rects.length})
          </button>
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200"
          >
            <X size={14} />
            キャンセル
          </button>
          <button
            onClick={apply}
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
          >
            <Check size={14} />
            確定して適用
          </button>
        </div>
      </div>

      {/* キャンバスエリア — 1:1ピクセルでスクロール表示 */}
      <div className="flex-1 overflow-auto p-6 flex items-start justify-center">
        {imgLoaded ? (
          <canvas
            ref={canvasRef}
            width={imgSize.w}
            height={imgSize.h}
            style={{
              cursor: 'crosshair',
              display: 'block',
              // 1:1ピクセル（縮尺そのまま）
              width: imgSize.w,
              height: imgSize.h,
              userSelect: 'none',
            }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          />
        ) : (
          <div className="text-white text-sm">読み込み中...</div>
        )}
      </div>
    </div>
  );
}
