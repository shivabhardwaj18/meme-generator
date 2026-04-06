(function () {
  "use strict";

  const MAX_DISPLAY_WIDTH = 800;
  const PADDING_RATIO = 0.04;
  const FONT_FAMILY =
    'Impact, "Arial Black", "Helvetica Neue", Helvetica, sans-serif';
  /** Not white per .cursor/rules/styling-mdc.mdc */
  const TOP_TEXT_FILL = "#ffca28";

  const imageInput = document.getElementById("image-input");
  const textTop = document.getElementById("text-top");
  const textBottom = document.getElementById("text-bottom");
  const fontSizeInput = document.getElementById("font-size");
  const fontSizeValue = document.getElementById("font-size-value");
  const downloadBtn = document.getElementById("download-btn");
  const canvas = document.getElementById("meme-canvas");
  const ctx = canvas.getContext("2d");
  const canvasHint = document.getElementById("canvas-hint");
  const assetPicker = document.getElementById("asset-picker");
  const templateGrid = document.getElementById("template-grid");

  /** @type {HTMLImageElement | null} */
  let templateImage = null;
  /** @type {HTMLButtonElement | null} */
  let selectedAssetTile = null;

  function scaleToMaxWidth(naturalWidth, naturalHeight) {
    if (naturalWidth <= MAX_DISPLAY_WIDTH) {
      return { width: naturalWidth, height: naturalHeight };
    }
    const scale = MAX_DISPLAY_WIDTH / naturalWidth;
    return {
      width: Math.round(naturalWidth * scale),
      height: Math.round(naturalHeight * scale),
    };
  }

  function breakOversizedWord(ctx, word, maxWidth) {
    const parts = [];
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
  }

  function wrapParagraph(ctx, words, maxWidth) {
    const lines = [];
    let line = "";
    for (const word of words) {
      const test = line ? line + " " + word : word;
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
        const parts = breakOversizedWord(ctx, word, maxWidth);
        for (let j = 0; j < parts.length; j++) {
          if (j < parts.length - 1) lines.push(parts[j]);
          else line = parts[j];
        }
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function getWrappedLines(ctx, text, maxWidth) {
    const trimmed = text.trim();
    if (!trimmed) return [];
    const blocks = trimmed.split(/\n/);
    const all = [];
    for (const block of blocks) {
      const words = block.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;
      all.push(...wrapParagraph(ctx, words, maxWidth));
    }
    return all;
  }

  function drawOutlinedLinesDown(lines, xCenter, startY, lineHeight, fillColor) {
    const strokeW = Math.max(2, Math.round(fontSizeInput.valueAsNumber / 8));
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
  }

  function syncFontSizeControl() {
    const v = fontSizeInput.valueAsNumber;
    const min = Number(fontSizeInput.min);
    const max = Number(fontSizeInput.max);
    const pct = max === min ? 0 : ((v - min) / (max - min)) * 100;
    fontSizeValue.textContent = String(v);
    const wrap = fontSizeInput.closest(".field-size");
    if (wrap) wrap.style.setProperty("--range-pct", pct + "%");
  }

  function redraw() {
    syncFontSizeControl();
    if (!templateImage || !templateImage.complete) {
      return;
    }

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
    const topLines = getWrappedLines(ctx, textTop.value, maxTextW);
    const bottomLines = getWrappedLines(ctx, textBottom.value, maxTextW);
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
      drawOutlinedLinesDown(bottomLines, cx, bottomStartY, lineHeight, "#fff");
    }
  }

  function setHintVisible(visible) {
    canvasHint.classList.toggle("is-hidden", !visible);
  }

  function setTemplateFromImage(img) {
    templateImage = img;
    downloadBtn.disabled = false;
    setHintVisible(false);
    redraw();
  }

  function clearSelectedAssetTile() {
    if (selectedAssetTile) {
      selectedAssetTile.classList.remove("is-selected");
      selectedAssetTile = null;
    }
  }

  function selectAssetTile(tile) {
    clearSelectedAssetTile();
    selectedAssetTile = tile;
    if (tile) tile.classList.add("is-selected");
  }

  function loadAssetTemplate(filename, tile) {
    const img = new Image();
    img.onload = () => {
      imageInput.value = "";
      selectAssetTile(tile);
      setTemplateFromImage(img);
    };
    img.onerror = () => {
      alert("Could not load template: " + filename);
    };
    img.src = "assets/" + filename;
  }

  async function initAssetTemplates() {
    if (!templateGrid || !assetPicker) return;
    try {
      const res = await fetch("assets/templates.json", { cache: "no-store" });
      if (!res.ok) return;
      const list = await res.json();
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
        tile.setAttribute("aria-label", "Use template " + safe);
        const thumb = document.createElement("img");
        thumb.src = "assets/" + safe;
        thumb.alt = "";
        thumb.loading = "lazy";
        tile.appendChild(thumb);
        tile.addEventListener("click", () => loadAssetTemplate(safe, tile));
        frag.appendChild(tile);
      }

      if (!frag.childNodes.length) return;
      templateGrid.appendChild(frag);
      assetPicker.hidden = false;
    } catch {
      /* file:// or missing manifest */
    }
  }

  imageInput.addEventListener("change", () => {
    clearSelectedAssetTile();
    const file = imageInput.files && imageInput.files[0];
    if (!file) {
      templateImage = null;
      downloadBtn.disabled = true;
      setHintVisible(true);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setTemplateFromImage(img);
      img.onerror = () => {
        templateImage = null;
        downloadBtn.disabled = true;
        setHintVisible(true);
        alert("Could not load image.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  textTop.addEventListener("input", () => {
    if (templateImage) redraw();
  });
  textBottom.addEventListener("input", () => {
    if (templateImage) redraw();
  });
  fontSizeInput.addEventListener("input", () => {
    redraw();
  });

  downloadBtn.addEventListener("click", () => {
    if (!templateImage) return;

    const runDownload = (blob) => {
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
  });

  syncFontSizeControl();
  initAssetTemplates();
})();
