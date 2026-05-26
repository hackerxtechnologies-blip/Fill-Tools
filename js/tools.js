import {
  toast,
  downloadBlob,
  downloadText,
  formatBytes,
  readFileAsArrayBuffer,
  readFileAsText,
  loadImageFromFile,
  canvasToBlob,
  createDropzone,
  createFileList,
  hashFile,
} from "./utils.js";

/* ─── Image tools ─── */

function imageConverter(panel) {
  let file = null;
  const preview = document.createElement("img");
  preview.className = "preview-img";
  preview.hidden = true;

  createDropzone(panel, {
    accept: "image/*",
    hint: "PNG, JPG, WebP, GIF",
    onFiles: (f) => {
      file = f;
      preview.src = URL.createObjectURL(f);
      preview.hidden = false;
    },
  });
  panel.appendChild(preview);

  const row = document.createElement("div");
  row.className = "form-row";
  row.innerHTML = `
    <div class="form-group"><label>Output format</label>
      <select id="imgFmt"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select>
    </div>
    <div class="form-group"><label>Quality (JPEG/WebP)</label>
      <input type="range" id="imgQ" min="0.1" max="1" step="0.05" value="0.92" />
    </div>`;
  panel.appendChild(row);

  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Convert & download";
  btn.onclick = async () => {
    if (!file) return toast("Select an image first");
    const mime = panel.querySelector("#imgFmt").value;
    const q = +panel.querySelector("#imgQ").value;
    const img = await loadImageFromFile(file);
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    const blob = await canvasToBlob(c, mime, q);
    const ext = mime.split("/")[1].replace("jpeg", "jpg");
    downloadBlob(blob, file.name.replace(/\.[^.]+$/, "") + "." + ext);
  };
  panel.appendChild(btn);
}

function imageCompressor(panel) {
  let file = null;
  createDropzone(panel, { accept: "image/*", onFiles: (f) => (file = f) });
  const row = document.createElement("div");
  row.className = "form-row";
  row.innerHTML = `<div class="form-group"><label>Quality</label>
    <input type="range" id="cmpQ" min="0.05" max="1" step="0.05" value="0.7" /></div>
    <div class="form-group"><label>Max width (0 = original)</label>
    <input type="number" id="cmpW" min="0" value="1920" /></div>`;
  panel.appendChild(row);
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Compress";
  btn.onclick = async () => {
    if (!file) return toast("Select an image");
    const q = +panel.querySelector("#cmpQ").value;
    const maxW = +panel.querySelector("#cmpW").value;
    const img = await loadImageFromFile(file);
    let w = img.naturalWidth,
      h = img.naturalHeight;
    if (maxW > 0 && w > maxW) {
      h = Math.round((h * maxW) / w);
      w = maxW;
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(img, 0, 0, w, h);
    const blob = await canvasToBlob(c, "image/jpeg", q);
    downloadBlob(blob, file.name.replace(/\.[^.]+$/, "") + "_compressed.jpg");
  };
  panel.appendChild(btn);
}

function imageResizer(panel) {
  let file = null;
  const preview = document.createElement("img");
  preview.className = "preview-img";
  preview.hidden = true;
  createDropzone(panel, {
    accept: "image/*",
    onFiles: async (f) => {
      file = f;
      preview.src = URL.createObjectURL(f);
      preview.hidden = false;
      const img = await loadImageFromFile(f);
      panel.querySelector("#rw").value = img.naturalWidth;
      panel.querySelector("#rh").value = img.naturalHeight;
    },
  });
  panel.appendChild(preview);
  const row = document.createElement("div");
  row.className = "form-row";
  row.innerHTML = `<div class="form-group"><label>Width</label><input type="number" id="rw" min="1" value="800" /></div>
    <div class="form-group"><label>Height</label><input type="number" id="rh" min="1" value="600" /></div>
    <div class="form-group"><label><input type="checkbox" id="rLock" checked /> Keep aspect ratio</label></div>`;
  panel.appendChild(row);
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Resize & download";
  btn.onclick = async () => {
    if (!file) return toast("Select an image");
    const img = await loadImageFromFile(file);
    const c = document.createElement("canvas");
    c.width = +panel.querySelector("#rw").value;
    c.height = +panel.querySelector("#rh").value;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await canvasToBlob(c, "image/png", 1);
    downloadBlob(blob, file.name.replace(/\.[^.]+$/, "") + "_resized.png");
  };
  panel.appendChild(btn);
}

function stripMetadata(panel) {
  let file = null;
  createDropzone(panel, { accept: "image/*", onFiles: (f) => (file = f) });
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Strip EXIF & download";
  btn.onclick = async () => {
    if (!file) return toast("Select an image");
    const img = await loadImageFromFile(file);
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    const blob = await canvasToBlob(c, "image/png", 1);
    downloadBlob(blob, file.name.replace(/\.[^.]+$/, "") + "_clean.png");
    toast("Metadata removed (re-encoded without EXIF)");
  };
  panel.appendChild(btn);
  panel.insertAdjacentHTML("beforeend", '<p class="hint">Redraws the image on canvas, removing embedded EXIF and other metadata.</p>');
}

/* ─── PDF tools ─── */

function pdfMerge(panel) {
  let files = [];
  createDropzone(panel, {
    multiple: true,
    accept: ".pdf,application/pdf",
    onFiles: (list) => {
      files = [...files, ...list];
      const refresh = () =>
        createFileList(panel, files, (i) => {
          files.splice(i, 1);
          refresh();
        });
      refresh();
    },
  });
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Merge PDFs";
  btn.onclick = async () => {
    if (files.length < 2) return toast("Add at least 2 PDF files");
    if (!window.PDFLib) return toast("PDF library loading… try again");
    const merged = await PDFLib.PDFDocument.create();
    for (const f of files) {
      const bytes = await readFileAsArrayBuffer(f);
      const doc = await PDFLib.PDFDocument.load(bytes);
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }
    const out = await merged.save();
    downloadBlob(new Blob([out], { type: "application/pdf" }), "merged.pdf");
  };
  panel.appendChild(btn);
}

function pdfSplit(panel) {
  let file = null;
  createDropzone(panel, { accept: ".pdf", onFiles: (f) => (file = f) });
  const row = document.createElement("div");
  row.className = "form-row";
  row.innerHTML = `<div class="form-group"><label>Pages (e.g. 1,3-5)</label>
    <input type="text" id="splitPages" placeholder="1,3-5 or all" value="all" /></div>`;
  panel.appendChild(row);
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Extract pages";
  btn.onclick = async () => {
    if (!file || !window.PDFLib) return toast("Select a PDF");
    const spec = panel.querySelector("#splitPages").value.trim().toLowerCase();
    const bytes = await readFileAsArrayBuffer(file);
    const src = await PDFLib.PDFDocument.load(bytes);
    const total = src.getPageCount();
    let indices = [];
    if (spec === "all") {
      indices = src.getPageIndices();
    } else {
      spec.split(",").forEach((part) => {
        part = part.trim();
        if (part.includes("-")) {
          const [a, b] = part.split("-").map((n) => parseInt(n, 10) - 1);
          for (let i = a; i <= b && i < total; i++) if (i >= 0) indices.push(i);
        } else {
          const i = parseInt(part, 10) - 1;
          if (i >= 0 && i < total) indices.push(i);
        }
      });
    }
    if (!indices.length) return toast("No valid pages");
    const out = await PDFLib.PDFDocument.create();
    const pages = await out.copyPages(src, indices);
    pages.forEach((p) => out.addPage(p));
    const saved = await out.save();
    downloadBlob(new Blob([saved], { type: "application/pdf" }), "extracted.pdf");
  };
  panel.appendChild(btn);
}

function imagesToPdf(panel) {
  let files = [];
  createDropzone(panel, {
    multiple: true,
    accept: "image/*",
    onFiles: (list) => {
      files = [...files, ...list];
      createFileList(panel, files, (i) => {
        files.splice(i, 1);
        createFileList(panel, files);
      });
    },
  });
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Create PDF";
  btn.onclick = async () => {
    if (!files.length || !window.PDFLib) return toast("Add images");
    const pdf = await PDFLib.PDFDocument.create();
    for (const f of files) {
      const img = await loadImageFromFile(f);
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext("2d").drawImage(img, 0, 0);
      const png = await canvasToBlob(c, "image/png", 1);
      const bytes = new Uint8Array(await png.arrayBuffer());
      const embedded = await pdf.embedPng(bytes);
      const page = pdf.addPage([embedded.width, embedded.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    }
    const out = await pdf.save();
    downloadBlob(new Blob([out], { type: "application/pdf" }), "images.pdf");
  };
  panel.appendChild(btn);
}

/* ─── Archive ─── */

function zipCreator(panel) {
  let files = [];
  createDropzone(panel, {
    multiple: true,
    onFiles: (list) => {
      files = [...files, ...list];
      createFileList(panel, files, (i) => {
        files.splice(i, 1);
        createFileList(panel, files);
      });
    },
  });
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Create ZIP";
  btn.onclick = async () => {
    if (!files.length || !window.JSZip) return toast("Add files");
    const zip = new JSZip();
    for (const f of files) zip.file(f.name, f);
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "archive.zip");
  };
  panel.appendChild(btn);
}

/* ─── Text & data ─── */

function jsonFormatter(panel) {
  panel.innerHTML = `<div class="form-group"><label>JSON input</label>
    <textarea id="jsonIn" placeholder='{"hello": "world"}'></textarea></div>
    <div class="actions"><button class="btn btn-primary" id="jsonFmt">Format</button>
    <button class="btn btn-secondary" id="jsonMin">Minify</button>
    <button class="btn btn-secondary" id="jsonDl">Download</button></div>
    <div class="output-area" id="jsonOut" hidden></div>`;
  const out = panel.querySelector("#jsonOut");
  const run = (spaces) => {
    try {
      const parsed = JSON.parse(panel.querySelector("#jsonIn").value);
      const text = JSON.stringify(parsed, null, spaces);
      out.textContent = text;
      out.hidden = false;
      toast("Valid JSON");
    } catch (e) {
      toast("Invalid JSON: " + e.message);
    }
  };
  panel.querySelector("#jsonFmt").onclick = () => run(2);
  panel.querySelector("#jsonMin").onclick = () => run(0);
  panel.querySelector("#jsonDl").onclick = () => {
    if (out.hidden) return toast("Format JSON first");
    downloadText(out.textContent, "formatted.json", "application/json");
  };
}

function csvToJson(panel) {
  let file = null;
  createDropzone(panel, { accept: ".csv,text/csv", onFiles: (f) => (file = f) });
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Convert to JSON";
  btn.onclick = async () => {
    if (!file) return toast("Select a CSV file");
    const text = await readFileAsText(file);
    const lines = text.trim().split(/\r?\n/);
    if (!lines.length) return toast("Empty file");
    const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
    const rows = lines.slice(1).map((line) => {
      const vals = line.match(/("([^"]|"")*"|[^,]*)/g) || [];
      const obj = {};
      headers.forEach((h, i) => {
        let v = (vals[i] || "").trim().replace(/^"|"$/g, "").replace(/""/g, '"');
        obj[h] = v;
      });
      return obj;
    });
    downloadText(JSON.stringify(rows, null, 2), file.name.replace(/\.csv$/i, "") + ".json", "application/json");
  };
  panel.appendChild(btn);
}

function base64Tool(panel) {
  panel.innerHTML = `<div class="form-row">
    <button class="btn btn-secondary" data-mode="encode">Encode text</button>
    <button class="btn btn-secondary" data-mode="decode">Decode text</button>
    <button class="btn btn-secondary" data-mode="file-enc">Encode file</button>
  </div>
  <div class="form-group"><label>Input</label><textarea id="b64In"></textarea></div>
  <div id="b64Drop"></div>
  <div class="actions"><button class="btn btn-primary" id="b64Run">Run</button>
  <button class="btn btn-secondary" id="b64Copy">Copy output</button></div>
  <div class="output-area" id="b64Out"></div>`;
  let mode = "encode";
  panel.querySelectorAll("[data-mode]").forEach((b) => {
    b.onclick = () => {
      mode = b.dataset.mode;
      panel.querySelectorAll("[data-mode]").forEach((x) => x.classList.remove("btn-primary"));
      b.classList.add("btn-primary");
    };
  });
  panel.querySelector("[data-mode='encode']").classList.add("btn-primary");
  let file = null;
  createDropzone(panel.querySelector("#b64Drop"), {
    onFiles: (f) => {
      file = f;
      toast(`File loaded: ${f.name}`);
    },
  });
  const out = panel.querySelector("#b64Out");
  panel.querySelector("#b64Run").onclick = async () => {
    const inp = panel.querySelector("#b64In").value;
    try {
      if (mode === "encode") out.textContent = btoa(unescape(encodeURIComponent(inp)));
      else if (mode === "decode") out.textContent = decodeURIComponent(escape(atob(inp.trim())));
      else if (mode === "file-enc" && file) {
        const buf = await readFileAsArrayBuffer(file);
        const bytes = new Uint8Array(buf);
        let bin = "";
        bytes.forEach((b) => (bin += String.fromCharCode(b)));
        out.textContent = btoa(bin);
      } else toast("Select a file for file encode");
    } catch (e) {
      toast(e.message);
    }
  };
  panel.querySelector("#b64Copy").onclick = () => {
    navigator.clipboard.writeText(out.textContent);
    toast("Copied");
  };
}

function textCompare(panel) {
  panel.innerHTML = `<div class="split-cols">
    <div class="form-group"><label>Text A</label><textarea id="txtA"></textarea></div>
    <div class="form-group"><label>Text B</label><textarea id="txtB"></textarea></div>
  </div>
  <button class="btn btn-primary" id="cmpBtn">Compare</button>
  <div class="output-area" id="diffOut"></div>`;
  panel.querySelector("#cmpBtn").onclick = () => {
    const a = panel.querySelector("#txtA").value.split("\n");
    const b = panel.querySelector("#txtB").value.split("\n");
    const max = Math.max(a.length, b.length);
    let html = "";
    for (let i = 0; i < max; i++) {
      const la = a[i] ?? "";
      const lb = b[i] ?? "";
      if (la === lb) html += `  ${la}\n`;
      else {
        if (la) html += `- ${la}\n`;
        if (lb) html += `+ ${lb}\n`;
      }
    }
    panel.querySelector("#diffOut").textContent = html || "(identical)";
    toast(a.join("\n") === b.join("\n") ? "Texts are identical" : "Differences found");
  };
}

function wordCounter(panel) {
  panel.innerHTML = `<div class="form-group"><label>Paste text</label>
    <textarea id="wcIn" placeholder="Start typing…"></textarea></div>
    <div class="output-area" id="wcOut">Words: 0 · Characters: 0 · Lines: 0</div>`;
  const update = () => {
    const t = panel.querySelector("#wcIn").value;
    const words = t.trim() ? t.trim().split(/\s+/).length : 0;
    panel.querySelector("#wcOut").textContent =
      `Words: ${words} · Characters: ${t.length} · Lines: ${t ? t.split(/\n/).length : 0} · Bytes: ${new Blob([t]).size}`;
  };
  panel.querySelector("#wcIn").addEventListener("input", update);
}

/* ─── Utility ─── */

function fileHash(panel) {
  let file = null;
  createDropzone(panel, { onFiles: (f) => (file = f) });
  const row = document.createElement("div");
  row.className = "form-row";
  row.innerHTML = `<div class="form-group"><label>Algorithm</label>
    <select id="hashAlg"><option value="SHA-256">SHA-256</option><option value="SHA-1">SHA-1</option></select></div>`;
  panel.appendChild(row);
  const out = document.createElement("div");
  out.className = "output-area";
  out.hidden = true;
  panel.appendChild(out);
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Compute hash";
  btn.onclick = async () => {
    if (!file) return toast("Select a file");
    btn.disabled = true;
    const alg = panel.querySelector("#hashAlg").value;
    const hex = await hashFile(file, alg);
    out.textContent = `${alg}: ${hex}`;
    out.hidden = false;
    btn.disabled = false;
    toast("Hash computed");
  };
  panel.appendChild(btn);
}

function batchRename(panel) {
  let files = [];
  createDropzone(panel, {
    multiple: true,
    onFiles: (list) => {
      files = [...files, ...list];
      createFileList(panel, files);
    },
  });
  panel.insertAdjacentHTML(
    "beforeend",
    `<div class="form-row">
      <div class="form-group"><label>Prefix</label><input type="text" id="rnPre" value="file_" /></div>
      <div class="form-group"><label>Start number</label><input type="number" id="rnNum" value="1" min="0" /></div>
    </div>
    <p class="hint">Downloads renamed copies — original extension is kept.</p>`
  );
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Download renamed files";
  btn.onclick = async () => {
    if (!files.length) return toast("Add files");
    const pre = panel.querySelector("#rnPre").value;
    let n = +panel.querySelector("#rnNum").value;
    for (const f of files) {
      const ext = f.name.includes(".") ? f.name.slice(f.name.lastIndexOf(".")) : "";
      downloadBlob(f, `${pre}${n}${ext}`);
      n++;
      await new Promise((r) => setTimeout(r, 300));
    }
    toast(`Renamed ${files.length} files`);
  };
  panel.appendChild(btn);
}

function byteConverter(panel) {
  panel.innerHTML = `<div class="form-row">
    <div class="form-group"><label>Value</label><input type="number" id="bcVal" value="1048576" min="0" step="any" /></div>
    <div class="form-group"><label>From</label>
      <select id="bcFrom"><option value="0">Bytes</option><option value="1">KB</option><option value="2">MB</option><option value="3">GB</option><option value="4">TB</option></select></div>
    <div class="form-group"><label>To</label>
      <select id="bcTo"><option value="0">Bytes</option><option value="1">KB</option><option value="2" selected>MB</option><option value="3">GB</option><option value="4">TB</option></select></div>
  </div>
  <button class="btn btn-primary" id="bcBtn">Convert</button>
  <div class="output-area" id="bcOut"></div>`;
  const units = ["B", "KB", "MB", "GB", "TB"];
  panel.querySelector("#bcBtn").onclick = () => {
    const val = +panel.querySelector("#bcVal").value;
    const from = +panel.querySelector("#bcFrom").value;
    const to = +panel.querySelector("#bcTo").value;
    const bytes = val * Math.pow(1024, from);
    const result = bytes / Math.pow(1024, to);
    panel.querySelector("#bcOut").textContent =
      `${val} ${units[from]} = ${result.toFixed(6)} ${units[to]} (${bytes.toLocaleString()} bytes)`;
  };
}

function qrGenerator(panel) {
  panel.innerHTML = `<div class="form-group"><label>Text or URL</label>
    <input type="text" id="qrText" placeholder="https://example.com" /></div>
    <div class="form-row">
      <div class="form-group"><label>Size (px)</label><input type="number" id="qrSize" value="200" min="100" max="500" /></div>
    </div>
    <button class="btn btn-primary" id="qrBtn">Generate QR</button>
    <div id="qrOutput"></div>
    <button class="btn btn-secondary" id="qrDl" hidden>Download PNG</button>`;
  let lastCanvas = null;
  panel.querySelector("#qrBtn").onclick = () => {
    const text = panel.querySelector("#qrText").value.trim();
    if (!text) return toast("Enter text or URL");
    const container = panel.querySelector("#qrOutput");
    container.innerHTML = "";
    if (!window.QRCode) return toast("QR library loading…");
    const size = +panel.querySelector("#qrSize").value;
    new QRCode(container, { text, width: size, height: size });
    setTimeout(() => {
      lastCanvas = container.querySelector("canvas");
      panel.querySelector("#qrDl").hidden = !lastCanvas;
    }, 100);
  };
  panel.querySelector("#qrDl").onclick = () => {
    if (!lastCanvas) return;
    lastCanvas.toBlob((b) => downloadBlob(b, "qrcode.png"));
  };
}

function fileTypeInspector(panel) {
  let file = null;
  createDropzone(panel, { onFiles: (f) => (file = f) });
  const out = document.createElement("div");
  out.className = "output-area";
  out.hidden = true;
  panel.appendChild(out);
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Inspect file";
  btn.onclick = async () => {
    if (!file) return toast("Select a file");
    const buf = new Uint8Array((await readFileAsArrayBuffer(file)).slice(0, 16));
    const hex = [...buf].map((b) => b.toString(16).padStart(2, "0")).join(" ");
    const ext = file.name.includes(".") ? file.name.split(".").pop() : "—";
    out.textContent = [
      `Name: ${file.name}`,
      `Size: ${formatBytes(file.size)} (${file.size} bytes)`,
      `MIME: ${file.type || "unknown"}`,
      `Extension: .${ext}`,
      `Last modified: ${new Date(file.lastModified).toLocaleString()}`,
      `Magic bytes: ${hex}`,
    ].join("\n");
    out.hidden = false;
  };
  panel.appendChild(btn);
}

/* ─── Registry ─── */

export const TOOLS = [
  { id: "image-converter", name: "Image Converter", icon: "🖼", category: "image", desc: "Convert PNG, JPG, WebP", init: imageConverter },
  { id: "image-compress", name: "Image Compressor", icon: "📉", category: "image", desc: "Reduce image file size", init: imageCompressor },
  { id: "image-resize", name: "Image Resizer", icon: "📐", category: "image", desc: "Resize to exact dimensions", init: imageResizer },
  { id: "strip-metadata", name: "Strip Metadata", icon: "🔒", category: "image", desc: "Remove EXIF from images", init: stripMetadata },
  { id: "pdf-merge", name: "Merge PDF", icon: "📄", category: "pdf", desc: "Combine multiple PDFs", init: pdfMerge },
  { id: "pdf-split", name: "Split PDF", icon: "✂️", category: "pdf", desc: "Extract pages from PDF", init: pdfSplit },
  { id: "images-to-pdf", name: "Images to PDF", icon: "📑", category: "pdf", desc: "Combine images into one PDF", init: imagesToPdf },
  { id: "zip-creator", name: "ZIP Creator", icon: "🗜", category: "archive", desc: "Compress files into ZIP", init: zipCreator },
  { id: "json-formatter", name: "JSON Formatter", icon: "{ }", category: "text", desc: "Format and validate JSON", init: jsonFormatter },
  { id: "csv-to-json", name: "CSV to JSON", icon: "📊", category: "text", desc: "Convert CSV files to JSON", init: csvToJson },
  { id: "base64", name: "Base64 Encode/Decode", icon: "🔤", category: "text", desc: "Encode text or files", init: base64Tool },
  { id: "text-compare", name: "Text Compare", icon: "⚖", category: "text", desc: "Diff two text blocks", init: textCompare },
  { id: "word-counter", name: "Word Counter", icon: "📝", category: "text", desc: "Count words and characters", init: wordCounter },
  { id: "file-hash", name: "File Hash", icon: "#", category: "utility", desc: "SHA-256 / SHA-1 checksums", init: fileHash },
  { id: "batch-rename", name: "Batch Rename", icon: "🏷", category: "utility", desc: "Rename multiple downloads", init: batchRename },
  { id: "byte-converter", name: "Byte Converter", icon: "💾", category: "utility", desc: "Convert B, KB, MB, GB", init: byteConverter },
  { id: "qr-code", name: "QR Code Generator", icon: "▦", category: "utility", desc: "Create QR codes from text", init: qrGenerator },
  { id: "file-inspector", name: "File Inspector", icon: "🔍", category: "utility", desc: "View file size, type, magic bytes", init: fileTypeInspector },
];
