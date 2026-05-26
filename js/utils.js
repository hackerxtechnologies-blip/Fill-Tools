export function toast(message, duration = 2800) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), duration);
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  toast(`Downloaded ${filename}`);
}

export function downloadText(text, filename, mime = "text/plain") {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };
    img.src = url;
  });
}

export function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), mime, quality);
  });
}

export function createDropzone(container, options = {}) {
  const { multiple = false, accept = "*", onFiles } = options;
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = multiple;
  if (accept !== "*") input.accept = accept;

  const zone = document.createElement("div");
  zone.className = "dropzone";
  zone.innerHTML = `<strong>Drop files here</strong> or click to browse<p>${options.hint || "Files stay on your device"}</p>`;
  zone.appendChild(input);

  const handle = (files) => {
    if (files?.length) onFiles(multiple ? [...files] : files[0]);
  };

  zone.addEventListener("click", () => input.click());
  input.addEventListener("change", () => handle(input.files));
  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("dragover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("dragover");
    handle(e.dataTransfer.files);
  });

  container.appendChild(zone);
  return { zone, input };
}

export function createFileList(container, files, onRemove) {
  let list = container.querySelector(".file-list");
  if (!list) {
    list = document.createElement("ul");
    list.className = "file-list";
    container.appendChild(list);
  }
  list.innerHTML = "";
  files.forEach((f, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${f.name} <small>(${formatBytes(f.size)})</small></span>`;
    if (onRemove) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "remove-btn";
      btn.textContent = "×";
      btn.setAttribute("aria-label", `Remove ${f.name}`);
      btn.onclick = () => onRemove(i);
      li.appendChild(btn);
    }
    list.appendChild(li);
  });
}

export async function hashFile(file, algorithm = "SHA-256") {
  const buf = await readFileAsArrayBuffer(file);
  const hash = await crypto.subtle.digest(algorithm, buf);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
