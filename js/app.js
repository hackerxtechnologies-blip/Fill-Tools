import { TOOLS } from "./tools.js";

const viewHome = document.getElementById("view-home");
const viewTool = document.getElementById("view-tool");
const toolGrid = document.getElementById("toolGrid");
const toolPanel = document.getElementById("toolPanel");
const toolSearch = document.getElementById("toolSearch");
const backBtn = document.getElementById("backBtn");
const themeToggle = document.getElementById("themeToggle");

let activeFilter = "all";
let currentToolId = null;

function getTheme() {
  return localStorage.getItem("fileforge-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("fileforge-theme", t);
}

setTheme(getTheme());
themeToggle.addEventListener("click", () => setTheme(getTheme() === "dark" ? "light" : "dark"));

function filteredTools() {
  const q = (toolSearch?.value || "").trim().toLowerCase();
  return TOOLS.filter((t) => {
    const matchFilter = activeFilter === "all" || t.category === activeFilter;
    const matchSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.desc.toLowerCase().includes(q) ||
      t.category.includes(q);
    return matchFilter && matchSearch;
  });
}

function renderGrid() {
  const tools = filteredTools();
  toolGrid.innerHTML = "";
  if (!tools.length) {
    toolGrid.innerHTML = '<p class="hint" style="grid-column:1/-1;text-align:center">No tools match your search.</p>';
    return;
  }
  tools.forEach((t) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "tool-card";
    card.setAttribute("role", "listitem");
    card.innerHTML = `
      <span class="tool-card-tag">${t.category}</span>
      <span class="tool-card-icon">${t.icon}</span>
      <h3>${t.name}</h3>
      <p>${t.desc}</p>`;
    card.addEventListener("click", () => navigateTo(t.id));
    toolGrid.appendChild(card);
  });
}

function showView(home) {
  viewHome.classList.toggle("view-active", home);
  viewHome.hidden = !home;
  viewTool.classList.toggle("view-active", !home);
  viewTool.hidden = home;
}

function navigateTo(toolId) {
  if (!toolId) {
    currentToolId = null;
    location.hash = "/";
    showView(true);
    renderGrid();
    return;
  }
  const tool = TOOLS.find((t) => t.id === toolId);
  if (!tool) {
    navigateTo(null);
    return;
  }
  currentToolId = toolId;
  location.hash = `/${toolId}`;
  showView(false);
  document.getElementById("toolIcon").textContent = tool.icon;
  document.getElementById("toolTitle").textContent = tool.name;
  document.getElementById("toolDesc").textContent = tool.desc;
  toolPanel.innerHTML = "";
  tool.init(toolPanel);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function parseRoute() {
  const hash = location.hash.replace(/^#\/?/, "");
  navigateTo(hash || null);
}

document.querySelectorAll(".nav-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".nav-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    activeFilter = chip.dataset.filter;
    renderGrid();
  });
});

document.querySelectorAll("[data-nav-home]").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    navigateTo(null);
  });
});

backBtn.addEventListener("click", () => navigateTo(null));
toolSearch?.addEventListener("input", renderGrid);
window.addEventListener("hashchange", parseRoute);

parseRoute();
renderGrid();
