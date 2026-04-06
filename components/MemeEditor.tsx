"use client";

import { id } from "@instantdb/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "@/lib/db";

const MAX_DISPLAY_WIDTH = 800;
const PADDING_RATIO = 0.04;
const FONT_FAMILY =
  'Impact, "Arial Black", "Helvetica Neue", Helvetica, sans-serif';
const TOP_TEXT_FILL = "#ffca28";

type MemeEditorProps = {
  userId: string | undefined;
  profileId: string | undefined;
};

export function MemeEditor({ userId, profileId }: MemeEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fontSizeInputRef = useRef<HTMLInputElement>(null);
  const fontSizeValueRef = useRef<HTMLSpanElement>(null);
  const fieldSizeRef = useRef<HTMLDivElement>(null);
  const canvasHintRef = useRef<HTMLParagraphElement>(null);
  const assetPickerRef = useRef<HTMLDivElement>(null);
  const templateGridRef = useRef<HTMLDivElement>(null);
  const selectedTileRef = useRef<HTMLButtonElement | null>(null);

  const textTopRef = useRef<HTMLTextAreaElement>(null);
  const textBottomRef = useRef<HTMLTextAreaElement>(null);

  const [templateImage, setTemplateImage] = useState<HTMLImageElement | null>(
    null
  );
  const [downloadDisabled, setDownloadDisabled] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const syncFontSizeControl = useCallback(() => {
    const fontSizeInput = fontSizeInputRef.current;
    const fontSizeValue = fontSizeValueRef.current;
    const wrap = fieldSizeRef.current;
    if (!fontSizeInput || !fontSizeValue || !wrap) return;
    const v = fontSizeInput.valueAsNumber;
    const min = Number(fontSizeInput.min);
    const max = Number(fontSizeInput.max);
    const pct = max === min ? 0 : ((v - min) / (max - min)) * 100;
    fontSizeValue.textContent = String(v);
    wrap.style.setProperty("--range-pct", `${pct}%`);
  }, []);

  const redraw = useCallback(() => {
    syncFontSizeControl();
    const canvas = canvasRef.current;
    const textTop = textTopRef.current;
    const textBottom = textBottomRef.current;
    const fontSizeInput = fontSizeInputRef.current;
    if (!canvas || !textTop || !textBottom || !fontSizeInput) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !templateImage || !templateImage.complete) return;

    const scaleToMaxWidth = (naturalWidth: number, naturalHeight: number) => {
      if (naturalWidth <= MAX_DISPLAY_WIDTH) {
        return { width: naturalWidth, height: naturalHeight };
      }
      const scale = MAX_DISPLAY_WIDTH / naturalWidth;
      return {
        width: Math.round(naturalWidth * scale),
        height: Math.round(naturalHeight * scale),
      };
    };

    const breakOversizedWord = (word: string, maxWidth: number) => {
      const parts: string[] = [];
      let chunk = "";
      for (let i = 0; i < word.length; i++) {
        const ch = word[i];
        const next = chunk + ch;
        if (ctx.measureText(next).width <= maxWidth) {
          chunk = next;
        } else {
          if (chunk) parts.push(chunk);
          chunk = ch;
          if (ctx.measureText(chunk).width > maxWidth) {
            parts.push(chunk);
            chunk = "";
          }
        }
      }
      if (chunk) parts.push(chunk);
      return parts;
    };

    const wrapParagraph = (words: string[], maxWidth: number) => {
      const lines: string[] = [];
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
          line = test;
          continue;
        }
        if (line) {
          lines.push(line);
          line = "";
        }
        if (ctx.measureText(word).width <= maxWidth) {
          line = word;
        } else {
          const parts = breakOversizedWord(word, maxWidth);
          for (let j = 0; j < parts.length; j++) {
            if (j < parts.length - 1) lines.push(parts[j]);
            else line = parts[j];
          }
        }
      }
      if (line) lines.push(line);
      return lines;
    };

    const getWrappedLines = (text: string, maxWidth: number) => {
      const trimmed = text.trim();
      if (!trimmed) return [];
      const blocks = trimmed.split(/\n/);
      const all: string[] = [];
      for (const block of blocks) {
        const words = block.trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) continue;
        all.push(...wrapParagraph(words, maxWidth));
      }
      return all;
    };

    const drawOutlinedLinesDown = (
      lines: string[],
      xCenter: number,
      startY: number,
      lineHeight: number,
      fillColor: string
    ) => {
      const strokeW = Math.max(
        2,
        Math.round(fontSizeInput.valueAsNumber / 8)
      );
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.lineWidth = strokeW;
      ctx.strokeStyle = "#000";
      ctx.fillStyle = fillColor;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const y = startY + i * lineHeight;
        ctx.strokeText(line, xCenter, y);
        ctx.fillText(line, xCenter, y);
      }
    };

    const { width, height } = scaleToMaxWidth(
      templateImage.naturalWidth,
      templateImage.naturalHeight
    );
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(templateImage, 0, 0, width, height);

    const fontSize = fontSizeInput.valueAsNumber;
    ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`;

    const pad = Math.max(8, Math.round(Math.min(width, height) * PADDING_RATIO));
    const maxTextW = width - pad * 2;
    const topLines = getWrappedLines(textTop.value, maxTextW);
    const bottomLines = getWrappedLines(textBottom.value, maxTextW);
    const cx = width / 2;

    const baseLineHeight = fontSize * 1.15;
    const availH = height - pad * 2;
    const nTop = topLines.length;
    const nBot = bottomLines.length;
    let lineHeight = baseLineHeight;
    if (nTop > 0 && nBot > 0) {
      const needH = nTop * baseLineHeight + nBot * baseLineHeight;
      if (needH > availH) {
        lineHeight = availH / (nTop + nBot);
      }
    }

    if (topLines.length) {
      drawOutlinedLinesDown(topLines, cx, pad, lineHeight, TOP_TEXT_FILL);
    }
    if (bottomLines.length) {
      const blockH = bottomLines.length * lineHeight;
      const bottomStartY = height - pad - blockH;
      drawOutlinedLinesDown(
        bottomLines,
        cx,
        bottomStartY,
        lineHeight,
        "#fff"
      );
    }
  }, [syncFontSizeControl, templateImage]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  useEffect(() => {
    syncFontSizeControl();
  }, [syncFontSizeControl]);

  const setHintVisible = (visible: boolean) => {
    canvasHintRef.current?.classList.toggle("is-hidden", !visible);
  };

  const setTemplateFromImage = useCallback((img: HTMLImageElement) => {
    setTemplateImage(img);
    setDownloadDisabled(false);
    setHintVisible(false);
  }, []);

  const clearSelectedAssetTile = () => {
    if (selectedTileRef.current) {
      selectedTileRef.current.classList.remove("is-selected");
      selectedTileRef.current = null;
    }
  };

  const loadAssetTemplate = (filename: string, tile: HTMLButtonElement) => {
    const img = new Image();
    img.onload = () => {
      if (imageInputRef.current) imageInputRef.current.value = "";
      clearSelectedAssetTile();
      selectedTileRef.current = tile;
      tile.classList.add("is-selected");
      setTemplateFromImage(img);
    };
    img.onerror = () => {
      alert(`Could not load template: ${filename}`);
    };
    img.src = `/assets/${filename}`;
  };

  useEffect(() => {
    const grid = templateGridRef.current;
    const picker = assetPickerRef.current;
    if (!grid || !picker) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/assets/templates.json", { cache: "no-store" });
        if (!res.ok) return;
        const list: unknown = await res.json();
        if (!Array.isArray(list) || list.length === 0) return;
        const allowed = /\.(jpe?g|png|gif|webp|avif|bmp)$/i;
        const frag = document.createDocumentFragment();
        for (const name of list) {
          if (typeof name !== "string" || !allowed.test(name.trim())) continue;
          const safe = name.trim().replace(/[\\/]/g, "");
          const tile = document.createElement("button");
          tile.type = "button";
          tile.className = "template-tile";
          tile.setAttribute("role", "listitem");
          tile.setAttribute("aria-label", `Use template ${safe}`);
          const thumb = document.createElement("img");
          thumb.src = `/assets/${safe}`;
          thumb.alt = "";
          thumb.loading = "lazy";
          tile.appendChild(thumb);
          tile.addEventListener("click", () => loadAssetTemplate(safe, tile));
          frag.appendChild(tile);
        }
        if (!frag.childNodes.length || cancelled) return;
        grid.appendChild(frag);
        picker.hidden = false;
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setTemplateFromImage]);

  const onImageChange = () => {
    clearSelectedAssetTile();
    const file = imageInputRef.current?.files?.[0];
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!file) {
      setTemplateImage(null);
      setDownloadDisabled(true);
      setHintVisible(true);
      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setTemplateFromImage(img);
      img.onerror = () => {
        setTemplateImage(null);
        setDownloadDisabled(true);
        setHintVisible(true);
        alert("Could not load image.");
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const onDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !templateImage) return;
    const runDownload = (blob: Blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "meme.png";
      a.click();
      URL.revokeObjectURL(url);
    };
    canvas.toBlob(
      (blob) => {
        if (blob) runDownload(blob);
        else {
          const data = canvas.toDataURL("image/png");
          const a = document.createElement("a");
          a.href = data;
          a.download = "meme.png";
          a.click();
        }
      },
      "image/png",
      1
    );
  };

  const onPublish = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !templateImage || !userId || !profileId) return;
    setPublishError(null);
    setPublishing(true);
    try {
      const blob: Blob | null = await new Promise((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/png", 1);
      });
      if (!blob) {
        setPublishError("Could not export PNG.");
        return;
      }
      const file = new File([blob], `meme-${id()}.png`, { type: "image/png" });
      const memeId = id();
      const path = `${userId}/memes/${memeId}.png`;
      const { data: uploadData } = await db.storage.uploadFile(path, file, {
        contentType: "image/png",
        contentDisposition: "inline",
      });
      await db.transact([
        db.tx.memes[memeId].update({
          createdAt: Date.now(),
          title: "",
        }),
        db.tx.memes[memeId].link({ author: profileId, image: uploadData.id }),
      ]);
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "body" in e
          ? String((e as { body?: { message?: string } }).body?.message)
          : e instanceof Error
            ? e.message
            : "Publish failed.";
      setPublishError(msg || "Publish failed.");
    } finally {
      setPublishing(false);
    }
  };

  const canPublish = Boolean(userId && profileId && templateImage);

  return (
    <>
      <aside className="drawer" aria-label="Editor controls">
        <section className="sheet">
          <h2 className="sheet__title">
            <span className="sheet__num">1</span> Image
          </h2>
          <p className="sheet__note">
            Presets load from <code className="code">public/assets/templates.json</code>.
          </p>
          <div className="dropzone">
            <label htmlFor="image-input" className="dropzone__label">
              Upload
            </label>
            <div className="dropzone__slot">
              <input
                ref={imageInputRef}
                id="image-input"
                type="file"
                accept="image/*"
                className="dropzone__input"
                onChange={onImageChange}
              />
            </div>
          </div>
          <div ref={assetPickerRef} className="asset-picker" hidden>
            <p className="dropzone__label">Presets</p>
            <p className="asset-picker__hint">
              Thumbnails are served from <code className="code">/assets</code>.
            </p>
            <div
              ref={templateGridRef}
              className="template-grid"
              id="template-grid"
              role="list"
              aria-label="Preset templates"
            />
          </div>
        </section>

        <section className="sheet">
          <h2 className="sheet__title">
            <span className="sheet__num">2</span> Text
          </h2>
          <div className="pair">
            <div className="field field-top-text">
              <label htmlFor="text-top">Top</label>
              <textarea
                ref={textTopRef}
                id="text-top"
                className="input-top-text"
                rows={2}
                placeholder="Upper caption (exports gold)"
                onInput={() => redraw()}
              />
            </div>
            <div className="field">
              <label htmlFor="text-bottom">Bottom</label>
              <textarea
                ref={textBottomRef}
                id="text-bottom"
                className="input-bottom-text"
                rows={2}
                placeholder="Lower caption (exports white)"
                onInput={() => redraw()}
              />
            </div>
          </div>
        </section>

        <section className="sheet">
          <h2 className="sheet__title">
            <span className="sheet__num">3</span> Size
          </h2>
          <div ref={fieldSizeRef} className="field field-size">
            <div className="field-size__row">
              <label htmlFor="font-size">Caption size</label>
              <span className="field-size__value" aria-live="polite">
                <span ref={fontSizeValueRef} id="font-size-value">
                  48
                </span>
                <span className="field-size__unit">px</span>
              </span>
            </div>
            <input
              ref={fontSizeInputRef}
              id="font-size"
              type="range"
              min={16}
              max={120}
              defaultValue={48}
              onInput={() => redraw()}
            />
            <div className="field-size__ticks" aria-hidden="true">
              <span>16</span>
              <span>68</span>
              <span>120</span>
            </div>
          </div>
        </section>

        <button
          type="button"
          className="btn-export"
          disabled={downloadDisabled}
          onClick={onDownload}
        >
          <span className="btn-export__main">Save PNG</span>
          <span className="btn-export__sub">Download meme.png</span>
        </button>

        <button
          type="button"
          className="btn-publish"
          disabled={!canPublish || publishing}
          onClick={() => void onPublish()}
        >
          {publishing ? "Publishing…" : "Publish to feed"}
        </button>
        {!userId && (
          <p className="sheet__note">Sign in to publish memes to the community.</p>
        )}
        {userId && !profileId && (
          <p className="sheet__note">Preparing your profile…</p>
        )}
        {publishError && (
          <p className="sheet__note" role="alert">
            {publishError}
          </p>
        )}
      </aside>

      <main className="poster" aria-label="Preview">
        <div className="poster__label">
          <span>Output</span>
          <span className="poster__rule" />
        </div>
        <div className="poster__frame">
          <canvas ref={canvasRef} id="meme-canvas" width={800} height={600} />
          <p ref={canvasHintRef} id="canvas-hint" className="canvas-hint">
            Add an image to preview your meme
          </p>
        </div>
        <p className="poster__fineprint">
          Canvas caps at 800px wide for editing; saved file matches what you see.
        </p>
      </main>
    </>
  );
}
