pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const state = {
  pdfDoc: null,
  pdfBytes: null,
  originalFileName: "document.pdf",
  currentPage: 1,
  scale: 1.25,
  tool: "select",
  // Normalized (0..1) annotations keyed by page number
  annotations: {},
  isDrawingHighlight: false,
  highlightStart: null,
  draftHighlight: null,
  draggingItem: null,
  selectedItem: null,
  pendingSignature: null,
  dragOffset: { x: 0, y: 0 },
  pageTextItems: {},
  pageBaseSizes: {},
};

const fileInput = document.getElementById("fileInput");
const mergeBtn = document.getElementById("mergeBtn");
const mergeFileInput = document.getElementById("mergeFileInput");
const mergeModal = document.getElementById("mergeModal");
const mergeDropZone = document.getElementById("mergeDropZone");
const mergeFileList = document.getElementById("mergeFileList");
const clearMergeBtn = document.getElementById("clearMergeBtn");
const cancelMergeBtn = document.getElementById("cancelMergeBtn");
const confirmMergeBtn = document.getElementById("confirmMergeBtn");
const fileNameEl = document.getElementById("fileName");
const emptyState = document.getElementById("emptyState");
const canvasWrapper = document.getElementById("canvasWrapper");
const pdfCanvas = document.getElementById("pdfCanvas");
const ctx = pdfCanvas.getContext("2d");
const overlayCanvas = document.getElementById("overlayCanvas");
const overlayCtx = overlayCanvas.getContext("2d");

const prevPageBtn = document.getElementById("prevPageBtn");
const nextPageBtn = document.getElementById("nextPageBtn");
const pageInfoEl = document.getElementById("pageInfo");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomInfoEl = document.getElementById("zoomInfo");
const toolSelectBtn = document.getElementById("toolSelectBtn");
const toolTextBtn = document.getElementById("toolTextBtn");
const toolHighlightBtn = document.getElementById("toolHighlightBtn");
const signBtn = document.getElementById("signBtn");
const imageBtn = document.getElementById("imageBtn");
const imageInput = document.getElementById("imageInput");
const undoBtn = document.getElementById("undoBtn");
const exportBtn = document.getElementById("exportBtn");
const toolButtons = [toolSelectBtn, toolTextBtn, toolHighlightBtn];

const signatureModal = document.getElementById("signatureModal");
const signatureCanvas = document.getElementById("signatureCanvas");
const sigCtx = signatureCanvas.getContext("2d");
const clearSigBtn = document.getElementById("clearSigBtn");
const cancelSigBtn = document.getElementById("cancelSigBtn");
const saveSigBtn = document.getElementById("saveSigBtn");
let isSigning = false;

async function openPdfFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
    alert("Please drop a valid PDF file.");
    return;
  }

  fileNameEl.textContent = file.name;
  state.originalFileName = file.name;
  const arrayBuffer = await file.arrayBuffer();
  state.pdfBytes = new Uint8Array(arrayBuffer);
  state.pdfDoc = await pdfjsLib.getDocument({ data: state.pdfBytes.slice() }).promise;
  state.currentPage = 1;
  state.annotations = {};
  state.pageTextItems = {};
  state.pageBaseSizes = {};
  state.selectedItem = null;

  emptyState.classList.add("hidden");
  canvasWrapper.classList.remove("hidden");

  updateControls();
  updateSelectionToolbar();
  await renderPage(state.currentPage);
}

fileInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  await openPdfFile(file);
});

const workspaceEl = document.querySelector(".workspace");
workspaceEl.addEventListener("dragover", (e) => {
  e.preventDefault();
  workspaceEl.classList.add("drag-over");
});
workspaceEl.addEventListener("dragleave", (e) => {
  if (!workspaceEl.contains(e.relatedTarget)) {
    workspaceEl.classList.remove("drag-over");
  }
});
workspaceEl.addEventListener("drop", async (e) => {
  e.preventDefault();
  workspaceEl.classList.remove("drag-over");
  const files = Array.from(e.dataTransfer.files || []);
  const pdfFile = files.find((f) => f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf");
  if (pdfFile) {
    await openPdfFile(pdfFile);
  }
});

prevPageBtn.addEventListener("click", async () => {
  if (!state.pdfDoc || state.currentPage <= 1) return;
  state.currentPage -= 1;
  updateControls();
  await renderPage(state.currentPage);
});

nextPageBtn.addEventListener("click", async () => {
  if (!state.pdfDoc || state.currentPage >= state.pdfDoc.numPages) return;
  state.currentPage += 1;
  updateControls();
  await renderPage(state.currentPage);
});

zoomOutBtn.addEventListener("click", async () => {
  if (!state.pdfDoc) return;
  state.scale = Math.max(0.5, +(state.scale - 0.25).toFixed(2));
  updateControls();
  await renderPage(state.currentPage);
});

zoomInBtn.addEventListener("click", async () => {
  if (!state.pdfDoc) return;
  state.scale = Math.min(2.5, +(state.scale + 0.25).toFixed(2));
  updateControls();
  await renderPage(state.currentPage);
});

function getPageAnnotations(pageNumber = state.currentPage) {
  if (!state.annotations[pageNumber]) {
    state.annotations[pageNumber] = [];
  }
  return state.annotations[pageNumber];
}

toolButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.tool = btn.dataset.tool;
    toolButtons.forEach((b) => b.classList.toggle("active", b === btn));
    overlayCanvas.className = "";
    if (state.tool === "text") overlayCanvas.classList.add("tool-text");
    if (state.tool === "highlight") overlayCanvas.classList.add("tool-highlight");
  });
});

undoBtn.addEventListener("click", () => {
  const list = getPageAnnotations();
  if (list.length === 0) return;
  list.pop();
  updateControls();
  renderOverlay();
});

overlayCanvas.addEventListener("mousedown", (e) => {
  if (!state.pdfDoc) return;
  const rect = overlayCanvas.getBoundingClientRect();
  const normX = (e.clientX - rect.left) / rect.width;
  const normY = (e.clientY - rect.top) / rect.height;

  if (state.pendingSignature) {
    const w = 0.25;
    const h = 0.11;
    const sigItem = {
      type: "signature",
      x: Math.max(0, Math.min(1 - w, normX - w / 2)),
      y: Math.max(0, Math.min(1 - h, normY - h / 2)),
      w,
      h,
      dataUrl: state.pendingSignature.dataUrl,
      img: state.pendingSignature.img,
    };
    state.pendingSignature = null;
    getPageAnnotations().push(sigItem);
    state.selectedItem = sigItem;
    toolSelectBtn.click();
    updateControls();
    renderOverlay();
    updateSelectionToolbar();
    return;
  }

  if (state.tool === "select") {
    const hit = findDraggableAnnotation(normX, normY);
    state.selectedItem = hit;
    if (hit) {
      state.draggingItem = hit;
      state.dragOffset = { x: normX - hit.x, y: normY - hit.y };
    }
    renderOverlay();
    updateSelectionToolbar();
    return;
  }

  if (state.tool === "text") {
    openInlineTextInput(normX, normY, rect);
    return;
  }

  if (state.tool === "highlight") {
    state.isDrawingHighlight = true;
    state.highlightStart = { x: normX, y: normY };
    state.draftHighlight = { x: normX, y: normY, w: 0, h: 0 };
  }
});

overlayCanvas.addEventListener("mousemove", (e) => {
  const rect = overlayCanvas.getBoundingClientRect();
  const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

  if (state.draggingItem) {
    state.draggingItem.x = Math.max(0, Math.min(0.95, normX - state.dragOffset.x));
    state.draggingItem.y = Math.max(0, Math.min(0.95, normY - state.dragOffset.y));
    renderOverlay();
    updateSelectionToolbar();
    return;
  }

  if (!state.isDrawingHighlight || !state.highlightStart) return;

  state.draftHighlight = {
    x: Math.min(state.highlightStart.x, normX),
    y: Math.min(state.highlightStart.y, normY),
    w: Math.abs(normX - state.highlightStart.x),
    h: Math.abs(normY - state.highlightStart.y),
  };
  renderOverlay();
});

window.addEventListener("mouseup", () => {
  state.draggingItem = null;
  if (!state.isDrawingHighlight) return;
  state.isDrawingHighlight = false;
  if (state.draftHighlight && state.draftHighlight.w > 0.005 && state.draftHighlight.h > 0.005) {
    getPageAnnotations().push({
      type: "highlight",
      ...state.draftHighlight,
      color: "rgba(250, 204, 21, 0.4)",
    });
    updateControls();
  }
  state.highlightStart = null;
  state.draftHighlight = null;
  renderOverlay();
});

function updateControls() {
  const hasDoc = Boolean(state.pdfDoc);
  const total = hasDoc ? state.pdfDoc.numPages : 0;

  pageInfoEl.textContent = hasDoc ? `${state.currentPage} / ${total}` : "0 / 0";
  zoomInfoEl.textContent = `${Math.round(state.scale * 100)}%`;

  prevPageBtn.disabled = !hasDoc || state.currentPage <= 1;
  nextPageBtn.disabled = !hasDoc || state.currentPage >= total;
  zoomOutBtn.disabled = !hasDoc || state.scale <= 0.5;
  zoomInBtn.disabled = !hasDoc || state.scale >= 2.5;
  toolButtons.forEach((btn) => {
    btn.disabled = !hasDoc;
  });
  signBtn.disabled = !hasDoc;
  imageInput.disabled = !hasDoc;
  imageBtn.classList.toggle("disabled", !hasDoc);
  undoBtn.disabled = !hasDoc || getPageAnnotations().length === 0;
  exportBtn.disabled = !hasDoc;
}

function getAnnotationBounds(item, width, height) {
  if (item.type === "signature") {
    return {
      x: item.x * width,
      y: item.y * height,
      w: item.w * width,
      h: item.h * height,
    };
  }
  if (item.type === "text") {
    const pxSize = Math.round(item.fontSize * state.scale);
    overlayCtx.save();
    overlayCtx.font = `${pxSize}px system-ui, sans-serif`;
    const textW = Math.max(24, overlayCtx.measureText(item.text).width);
    overlayCtx.restore();
    return {
      x: item.x * width,
      y: item.y * height,
      w: textW,
      h: pxSize * 1.2,
    };
  }
  return null;
}

function findDraggableAnnotation(normX, normY) {
  const width = parseFloat(overlayCanvas.style.width) || 1;
  const height = parseFloat(overlayCanvas.style.height) || 1;
  const px = normX * width;
  const py = normY * height;
  const list = getPageAnnotations();
  for (let i = list.length - 1; i >= 0; i--) {
    const bounds = getAnnotationBounds(list[i], width, height);
    if (
      bounds &&
      px >= bounds.x - 4 &&
      px <= bounds.x + bounds.w + 4 &&
      py >= bounds.y - 4 &&
      py <= bounds.y + bounds.h + 4
    ) {
      return list[i];
    }
  }
  return null;
}

overlayCanvas.addEventListener("dblclick", (e) => {
  if (!state.pdfDoc || state.tool !== "select") return;
  const rect = overlayCanvas.getBoundingClientRect();
  const normX = (e.clientX - rect.left) / rect.width;
  const normY = (e.clientY - rect.top) / rect.height;
  const hit = findDraggableAnnotation(normX, normY);
  if (hit && hit.type === "text") {
    state.selectedItem = hit;
    updateSelectionToolbar();
    openInlineTextInput(hit.x, hit.y, rect, hit);
  }
});

window.addEventListener("keydown", (e) => {
  if (!state.selectedItem) return;
  if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) {
    return;
  }
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    deleteSelectedItem();
  }
});

function deleteSelectedItem() {
  if (!state.selectedItem) return;
  const list = getPageAnnotations();
  const idx = list.indexOf(state.selectedItem);
  if (idx !== -1) {
    list.splice(idx, 1);
  }
  state.selectedItem = null;
  updateControls();
  renderOverlay();
  updateSelectionToolbar();
}

function updateSelectionToolbar() {
  let toolbar = canvasWrapper.querySelector(".selection-toolbar");
  if (!state.selectedItem) {
    if (toolbar) toolbar.remove();
    return;
  }

  const width = parseFloat(overlayCanvas.style.width) || 0;
  const height = parseFloat(overlayCanvas.style.height) || 0;
  const bounds = getAnnotationBounds(state.selectedItem, width, height);
  if (!bounds) {
    if (toolbar) toolbar.remove();
    return;
  }

  if (!toolbar) {
    toolbar = document.createElement("div");
    toolbar.className = "selection-toolbar";
    canvasWrapper.appendChild(toolbar);
  }

  toolbar.innerHTML = "";
  const item = state.selectedItem;

  if (item.type === "text") {
    const smallerBtn = document.createElement("button");
    smallerBtn.textContent = "A-";
    smallerBtn.title = "Decrease font size";
    smallerBtn.onclick = () => {
      item.fontSize = Math.max(8, item.fontSize - 2);
      renderOverlay();
      updateSelectionToolbar();
    };

    const largerBtn = document.createElement("button");
    largerBtn.textContent = "A+";
    largerBtn.title = "Increase font size";
    largerBtn.onclick = () => {
      item.fontSize = Math.min(72, item.fontSize + 2);
      renderOverlay();
      updateSelectionToolbar();
    };

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.title = "Edit text";
    editBtn.onclick = () => {
      const rect = overlayCanvas.getBoundingClientRect();
      openInlineTextInput(item.x, item.y, rect, item);
    };

    toolbar.append(smallerBtn, largerBtn, editBtn);
  } else if (item.type === "signature") {
    const smallerBtn = document.createElement("button");
    smallerBtn.textContent = "-";
    smallerBtn.title = "Shrink signature";
    smallerBtn.onclick = () => {
      item.w = Math.max(0.05, item.w * 0.85);
      item.h = Math.max(0.02, item.h * 0.85);
      renderOverlay();
      updateSelectionToolbar();
    };

    const largerBtn = document.createElement("button");
    largerBtn.textContent = "+";
    largerBtn.title = "Enlarge signature";
    largerBtn.onclick = () => {
      item.w = Math.min(0.9, item.w * 1.15);
      item.h = Math.min(0.9, item.h * 1.15);
      renderOverlay();
      updateSelectionToolbar();
    };

    toolbar.append(smallerBtn, largerBtn);
  }

  const delBtn = document.createElement("button");
  delBtn.textContent = "Delete";
  delBtn.className = "danger";
  delBtn.title = "Delete";
  delBtn.onclick = deleteSelectedItem;
  toolbar.appendChild(delBtn);

  const topPos = bounds.y - 38;
  toolbar.style.left = `${Math.max(4, bounds.x)}px`;
  toolbar.style.top = `${topPos >= 4 ? topPos : bounds.y + bounds.h + 6}px`;
}

signBtn.addEventListener("click", () => {
  sigCtx.clearRect(0, 0, signatureCanvas.width, signatureCanvas.height);
  signatureModal.classList.remove("hidden");
});

clearSigBtn.addEventListener("click", () => {
  sigCtx.clearRect(0, 0, signatureCanvas.width, signatureCanvas.height);
});

cancelSigBtn.addEventListener("click", () => {
  signatureModal.classList.add("hidden");
});

signatureCanvas.addEventListener("mousedown", (e) => {
  isSigning = true;
  const rect = signatureCanvas.getBoundingClientRect();
  sigCtx.beginPath();
  sigCtx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  sigCtx.lineWidth = 2.5;
  sigCtx.lineCap = "round";
  sigCtx.strokeStyle = "#111827";
});

signatureCanvas.addEventListener("mousemove", (e) => {
  if (!isSigning) return;
  const rect = signatureCanvas.getBoundingClientRect();
  sigCtx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
  sigCtx.stroke();
});

window.addEventListener("mouseup", () => {
  isSigning = false;
});

saveSigBtn.addEventListener("click", () => {
  const dataUrl = signatureCanvas.toDataURL("image/png");
  const img = new Image();
  img.onload = () => {
    const sigItem = {
      type: "signature",
      x: 0.35,
      y: 0.65,
      w: 0.25,
      h: 0.11,
      dataUrl,
      img,
    };
    getPageAnnotations().push(sigItem);
    signatureModal.classList.add("hidden");
    state.selectedItem = sigItem;
    toolSelectBtn.click();
    updateControls();
    renderOverlay();
    updateSelectionToolbar();
  };
  img.src = dataUrl;
});

imageInput.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  imageInput.value = "";
  if (!file) return;
  if (!state.pdfDoc) {
    alert("Please open a PDF file first.");
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      canvas.getContext("2d").drawImage(img, 0, 0);
      const pngDataUrl = canvas.toDataURL("image/png");

      const pageW = parseFloat(overlayCanvas.style.width) || 600;
      const pageH = parseFloat(overlayCanvas.style.height) || 800;
      const w = 0.25;
      const h = Math.min(0.6, (w * pageW * (canvas.height / canvas.width)) / pageH);

      const imgItem = {
        type: "signature",
        x: 0.35,
        y: 0.35,
        w,
        h,
        dataUrl: pngDataUrl,
        img,
      };
      getPageAnnotations().push(imgItem);
      state.selectedItem = imgItem;
      toolSelectBtn.click();
      updateControls();
      renderOverlay();
      updateSelectionToolbar();
    } catch (err) {
      console.error("Insert image failed:", err);
      alert("Insert image failed: " + (err && err.message ? err.message : err));
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    alert("Could not load the selected image.");
  };
  img.src = objectUrl;
});

exportBtn.addEventListener("click", async () => {
  if (!state.pdfBytes) return;

  try {
    const pdfDoc = await PDFLib.PDFDocument.load(state.pdfBytes);
    const pages = pdfDoc.getPages();
    const font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const pageAnnotations = state.annotations[i + 1] || [];
      const { width, height } = page.getSize();

      for (const item of pageAnnotations) {
        if (item.type === "highlight") {
          const rectW = item.w * width;
          const rectH = item.h * height;
          const pdfX = item.x * width;
          const pdfY = height - item.y * height - rectH;
          page.drawRectangle({
            x: pdfX,
            y: pdfY,
            width: rectW,
            height: rectH,
            color: PDFLib.rgb(0.98, 0.8, 0.08),
            opacity: 0.4,
          });
        } else if (item.type === "text") {
          const fontSize = item.fontSize || 14;
          const pdfX = item.x * width;
          const pdfY = height - item.y * height - fontSize;
          if (/^[\x00-\x7F]*$/.test(item.text)) {
            page.drawText(item.text, {
              x: pdfX,
              y: pdfY,
              size: fontSize,
              font,
              color: PDFLib.rgb(0, 0, 0),
            });
          } else {
            const textPng = renderTextToPng(item.text, fontSize, item.color || "#000000");
            const pngImage = await pdfDoc.embedPng(textPng.dataUrl);
            page.drawImage(pngImage, {
              x: pdfX,
              y: height - item.y * height - textPng.heightPt,
              width: textPng.widthPt,
              height: textPng.heightPt,
            });
          }
        } else if (item.type === "signature" && item.dataUrl) {
          const pngImage = await pdfDoc.embedPng(item.dataUrl);
          const sigW = item.w * width;
          const sigH = item.h * height;
          const pdfX = item.x * width;
          const pdfY = height - item.y * height - sigH;
          page.drawImage(pngImage, {
            x: pdfX,
            y: pdfY,
            width: sigW,
            height: sigH,
          });
        }
      }
    }

    const exportedBytes = await pdfDoc.save();
    const defaultName = state.originalFileName.replace(/\.pdf$/i, "") + "-edited.pdf";
    await savePdfWithPrompt(exportedBytes, defaultName);
  } catch (err) {
    if (err && err.name === "AbortError") return;
    console.error("Export PDF failed:", err);
    alert("Export PDF failed: " + (err && err.message ? err.message : err));
  }
});

async function renderPage(pageNumber) {
  if (!state.pdfDoc) return;

  const page = await state.pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: state.scale });
  const dpr = window.devicePixelRatio || 1;

  pdfCanvas.width = Math.floor(viewport.width * dpr);
  pdfCanvas.height = Math.floor(viewport.height * dpr);
  pdfCanvas.style.width = `${viewport.width}px`;
  pdfCanvas.style.height = `${viewport.height}px`;

  overlayCanvas.width = Math.floor(viewport.width * dpr);
  overlayCanvas.height = Math.floor(viewport.height * dpr);
  overlayCanvas.style.width = `${viewport.width}px`;
  overlayCanvas.style.height = `${viewport.height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise;

  if (!state.pageTextItems[pageNumber]) {
    const baseViewport = page.getViewport({ scale: 1 });
    state.pageBaseSizes[pageNumber] = {
      width: baseViewport.width,
      height: baseViewport.height,
    };
    const textContent = await page.getTextContent();
    state.pageTextItems[pageNumber] = textContent.items
      .filter((item) => item.str && item.str.trim())
      .map((item) => {
        const tx = item.transform;
        const fontSize = Math.hypot(tx[0], tx[1]) || Math.hypot(tx[2], tx[3]) || 12;
        return {
          x: tx[4],
          y: tx[5],
          fontSize: Math.max(8, Math.min(48, Math.round(fontSize))),
        };
      });
  }

  renderOverlay();
}

function estimateNearbyFontSize(normX, normY) {
  const items = state.pageTextItems[state.currentPage];
  const base = state.pageBaseSizes[state.currentPage];
  if (!items || items.length === 0 || !base) return 14;

  const pdfX = normX * base.width;
  const pdfY = (1 - normY) * base.height;

  let bestItem = null;
  let bestDist = Infinity;
  for (const item of items) {
    const dx = item.x - pdfX;
    const dy = item.y - pdfY;
    const dist = Math.hypot(dx, dy);
    if (dist < bestDist) {
      bestDist = dist;
      bestItem = item;
    }
  }

  return bestItem && bestDist < 220 ? bestItem.fontSize : 14;
}

function openInlineTextInput(normX, normY, rect, existingItem = null) {
  const existing = canvasWrapper.querySelector(".inline-text-input");
  if (existing) existing.remove();

  const fontSize = existingItem ? existingItem.fontSize : estimateNearbyFontSize(normX, normY);
  const input = document.createElement("input");
  input.type = "text";
  input.className = "inline-text-input";
  input.placeholder = "Type here...";
  if (existingItem) {
    input.value = existingItem.text;
  }
  input.style.left = `${normX * rect.width}px`;
  input.style.top = `${normY * rect.height}px`;
  input.style.fontSize = `${Math.round(fontSize * state.scale)}px`;

  let committed = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    const val = input.value.trim();
    input.remove();
    if (existingItem) {
      if (val) {
        existingItem.text = val;
      } else {
        const list = getPageAnnotations();
        const idx = list.indexOf(existingItem);
        if (idx !== -1) list.splice(idx, 1);
        if (state.selectedItem === existingItem) state.selectedItem = null;
      }
      updateControls();
      renderOverlay();
      updateSelectionToolbar();
    } else if (val) {
      const newItem = {
        type: "text",
        x: normX,
        y: normY,
        text: val,
        fontSize,
        color: "#000000",
      };
      getPageAnnotations().push(newItem);
      state.selectedItem = newItem;
      toolSelectBtn.click();
      updateControls();
      renderOverlay();
      updateSelectionToolbar();
    }
  };

  input.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      commit();
    } else if (ev.key === "Escape") {
      committed = true;
      input.remove();
    }
  });
  input.addEventListener("blur", commit);

  canvasWrapper.appendChild(input);
  requestAnimationFrame(() => input.focus());
}

function renderOverlay() {
  const width = parseFloat(overlayCanvas.style.width) || 0;
  const height = parseFloat(overlayCanvas.style.height) || 0;
  overlayCtx.clearRect(0, 0, width, height);

  const list = getPageAnnotations();
  for (const item of list) {
    if (item.type === "highlight") {
      overlayCtx.fillStyle = item.color;
      overlayCtx.fillRect(item.x * width, item.y * height, item.w * width, item.h * height);
    } else if (item.type === "text") {
      overlayCtx.fillStyle = item.color;
      overlayCtx.font = `${Math.round(item.fontSize * state.scale)}px system-ui, sans-serif`;
      overlayCtx.textBaseline = "top";
      overlayCtx.fillText(item.text, item.x * width, item.y * height);
    } else if (item.type === "signature" && item.img) {
      overlayCtx.drawImage(item.img, item.x * width, item.y * height, item.w * width, item.h * height);
    }

    if (item === state.selectedItem) {
      const bounds = getAnnotationBounds(item, width, height);
      if (bounds) {
        overlayCtx.save();
        overlayCtx.strokeStyle = "#2563eb";
        overlayCtx.lineWidth = 1.5;
        overlayCtx.setLineDash([4, 3]);
        overlayCtx.strokeRect(bounds.x - 3, bounds.y - 3, bounds.w + 6, bounds.h + 6);
        overlayCtx.restore();
      }
    }
  }

  if (state.draftHighlight) {
    overlayCtx.fillStyle = "rgba(250, 204, 21, 0.35)";
    overlayCtx.fillRect(
      state.draftHighlight.x * width,
      state.draftHighlight.y * height,
      state.draftHighlight.w * width,
      state.draftHighlight.h * height
    );
  }
}

function renderTextToPng(text, fontSizePt, color) {
  const scale = 3;
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d");
  c.font = `${fontSizePt * scale}px system-ui, -apple-system, "Microsoft YaHei", sans-serif`;
  const metrics = c.measureText(text);
  const wPx = Math.ceil(metrics.width) + 4 * scale;
  const hPx = Math.ceil(fontSizePt * 1.25 * scale);
  canvas.width = wPx;
  canvas.height = hPx;
  c.font = `${fontSizePt * scale}px system-ui, -apple-system, "Microsoft YaHei", sans-serif`;
  c.fillStyle = color;
  c.textBaseline = "top";
  c.fillText(text, 0, 0);
  return {
    dataUrl: canvas.toDataURL("image/png"),
    widthPt: wPx / scale,
    heightPt: hPx / scale,
  };
}

const mergeQueue = [];

function renderMergeList() {
  mergeFileList.innerHTML = "";
  mergeQueue.forEach((file, idx) => {
    const li = document.createElement("li");
    const nameSpan = document.createElement("span");
    nameSpan.textContent = `${idx + 1}. ${file.name}`;
    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.onclick = () => {
      mergeQueue.splice(idx, 1);
      renderMergeList();
    };
    li.append(nameSpan, removeBtn);
    mergeFileList.appendChild(li);
  });
  confirmMergeBtn.disabled = mergeQueue.length < 2;
}

mergeBtn.addEventListener("click", () => {
  renderMergeList();
  mergeModal.classList.remove("hidden");
});

clearMergeBtn.addEventListener("click", () => {
  mergeQueue.length = 0;
  renderMergeList();
});

cancelMergeBtn.addEventListener("click", () => {
  mergeModal.classList.add("hidden");
});

mergeFileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  mergeFileInput.value = "";
  if (files.length === 0) return;
  mergeQueue.push(...files);
  renderMergeList();
});

mergeDropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  mergeDropZone.classList.add("drag-over");
});
mergeDropZone.addEventListener("dragleave", () => {
  mergeDropZone.classList.remove("drag-over");
});
mergeDropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  mergeDropZone.classList.remove("drag-over");
  const files = Array.from(e.dataTransfer.files || []).filter(
    (f) => f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf"
  );
  if (files.length > 0) {
    mergeQueue.push(...files);
    renderMergeList();
  }
});

confirmMergeBtn.addEventListener("click", async () => {
  if (mergeQueue.length < 2) return;

  try {
    const mergedPdf = await PDFLib.PDFDocument.create();
    for (const file of mergeQueue) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const srcDoc = await PDFLib.PDFDocument.load(bytes);
      const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    const mergedBytes = await mergedPdf.save();
    await savePdfWithPrompt(mergedBytes, "merged.pdf");

    mergeQueue.length = 0;
    renderMergeList();
    mergeModal.classList.add("hidden");
  } catch (err) {
    if (err && err.name === "AbortError") return;
    console.error("Merge PDF failed:", err);
    alert("Merge PDF failed: " + (err && err.message ? err.message : err));
  }
});

async function savePdfWithPrompt(bytes, defaultName) {
  if (typeof window.showSaveFilePicker === "function") {
    const handle = await window.showSaveFilePicker({
      suggestedName: defaultName,
      types: [
        {
          description: "PDF Document",
          accept: { "application/pdf": [".pdf"] },
        },
      ],
    });
    const writable = await handle.createWritable();
    await writable.write(bytes);
    await writable.close();
    maybeShowStarToast();
    return;
  }

  const inputName = window.prompt("Save PDF as:", defaultName);
  if (!inputName || !inputName.trim()) return;
  const finalName = inputName.trim().toLowerCase().endsWith(".pdf")
    ? inputName.trim()
    : inputName.trim() + ".pdf";

  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = finalName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  maybeShowStarToast();
}

function maybeShowStarToast() {
  try {
    if (localStorage.getItem("pdf_editor_star_prompted")) return;
    localStorage.setItem("pdf_editor_star_prompted", "1");
  } catch {
    return;
  }

  const toast = document.createElement("div");
  toast.className = "star-toast";
  toast.innerHTML =
    '<span>Saved! Found this useful?</span>' +
    '<a href="https://github.com/andyHuDev/pdf-editor" target="_blank" rel="noopener noreferrer">⭐ Star on GitHub</a>' +
    '<button type="button" aria-label="Close">&times;</button>';

  const close = () => toast.remove();
  toast.querySelector("button").addEventListener("click", close);
  document.body.appendChild(toast);
  setTimeout(close, 6500);
}
