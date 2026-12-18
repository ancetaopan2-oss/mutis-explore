/* =====================================================
   MUTIS EXPLORE - INTERAKSI WEBSITE
   Navigasi halaman, pilihan rute, peta, grafik, asisten.
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupRouteSelector();
  setupMap();
  setupElevation();
  setupAssistant();
  setupMobileMenu();
  renderRoute("A");
  renderMap("A");
  renderElevation("A");
});

/* ---------- 1. NAVIGASI ANTAR-HALAMAN ---------- */
function showPage(pageName) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(link => link.classList.remove("active"));

  const targetPage = document.getElementById(`page-${pageName}`);
  const targetLink = document.querySelector(`.nav-link[data-page="${pageName}"]`);

  if (targetPage) targetPage.classList.add("active");
  if (targetLink) targetLink.classList.add("active");

  const titles = {
    beranda: "Jelajahi Keindahan Gunung Mutis",
    profil: "Profil Gunung Mutis",
    jalur: "Jalur Pendakian",
    peta: "Peta Navigasi Interaktif",
    elevasi: "Profil Elevasi",
    persiapan: "Persiapan Pendakian",
    galeri: "Galeri",
    asisten: "Asisten Digital"
  };

  document.getElementById("pageTitle").textContent = titles[pageName] || "Mutis Explore";
  document.getElementById("sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setupNavigation() {
  document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });

  document.querySelectorAll("[data-go]").forEach(element => {
    element.addEventListener("click", () => showPage(element.dataset.go));
  });

  document.querySelector(".brand").addEventListener("click", event => {
    event.preventDefault();
    showPage("beranda");
  });
}

/* ---------- 2. PILIHAN DAN INFORMASI RUTE ---------- */
function setupRouteSelector() {
  document.getElementById("routeSelect").addEventListener("change", event => {
    renderRoute(event.target.value);
  });
}

function renderRoute(routeKey) {
  const route = ROUTE_DATA[routeKey];
  if (!route) return;

  document.getElementById("routeName").textContent = route.name;
  document.getElementById("routeDescription").textContent = route.description;

  document.getElementById("routeStats").innerHTML = `
    <div class="stat-card"><span>JARAK</span><strong>${route.distance}</strong></div>
    <div class="stat-card"><span>ESTIMASI WAKTU</span><strong>${route.duration}</strong></div>
    <div class="stat-card"><span>ELEVASI</span><strong>${route.elevation}</strong></div>
  `;

  document.getElementById("routeStops").innerHTML = route.stops
    .map(stop => `<li><strong>${escapeHTML(stop.name)}</strong><br>${escapeHTML(stop.detail)}</li>`)
    .join("");

  document.getElementById("routeSafety").innerHTML = route.safety
    .map(note => `<li>${escapeHTML(note)}</li>`)
    .join("");
}

/* ---------- 3. PETA SVG INTERAKTIF ---------- */
function setupMap() {
  document.getElementById("mapRouteSelect").addEventListener("change", event => {
    renderMap(event.target.value);
  });
}

function renderMap(routeKey) {
  const route = ROUTE_DATA[routeKey];
  if (!route) return;

  const pointsGroup = document.getElementById("routePoints");
  const path = route.stops.map((point, index) =>
    `${index === 0 ? "M" : "L"}${point.x} ${point.y}`
  ).join(" ");

  document.getElementById("routePath").setAttribute("d", path);

  pointsGroup.innerHTML = route.stops.map((point, index) => `
    <g class="map-point ${index === 0 ? "selected" : ""}" data-index="${index}" tabindex="0" role="button" aria-label="${escapeHTML(point.name)}">
      <circle cx="${point.x}" cy="${point.y}" r="13"></circle>
      <text x="${point.x + 17}" y="${point.y - 15}">${index + 1}. ${escapeHTML(point.name)}</text>
    </g>
  `).join("");

  pointsGroup.querySelectorAll(".map-point").forEach(pointElement => {
    const selectPoint = () => {
      pointsGroup.querySelectorAll(".map-point").forEach(item => item.classList.remove("selected"));
      pointElement.classList.add("selected");
      showPointInfo(route, Number(pointElement.dataset.index));
    };
    pointElement.addEventListener("click", selectPoint);
    pointElement.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPoint();
      }
    });
  });

  showPointInfo(route, 0);
}

function showPointInfo(route, index) {
  const point = route.stops[index];
  document.getElementById("pointName").textContent = point.name;
  document.getElementById("pointDescription").textContent = point.detail;
  document.getElementById("pointMeta").textContent =
    `Jarak: ${point.distance} · Elevasi: ${point.elevation}`;
}

/* ---------- 4. GRAFIK PROFIL ELEVASI ---------- */
function setupElevation() {
  document.getElementById("elevationRouteSelect").addEventListener("change", event => {
    renderElevation(event.target.value);
  });
}

function renderElevation(routeKey) {
  const values = ELEVATION_DATA[routeKey];
  const svg = document.getElementById("elevationChart");
  if (!values) return;

  document.getElementById("elevationTitle").textContent = `Profil Elevasi Jalur ${routeKey} (Simulasi)`;

  const min = Math.min(...values) - 100;
  const max = Math.max(...values) + 100;
  const left = 55, right = 675, top = 25, bottom = 245;

  const points = values.map((value, index) => {
    const x = left + (index / (values.length - 1)) * (right - left);
    const y = bottom - ((value - min) / (max - min)) * (bottom - top);
    return { x, y, value };
  });

  const linePath = points.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
  ).join(" ");
  const areaPath = `${linePath} L ${right} ${bottom} L ${left} ${bottom} Z`;

  const gridLines = [0, 1, 2, 3].map(index => {
    const y = top + index * ((bottom - top) / 3);
    return `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#dfe8dd" stroke-dasharray="4 5"/>
            <text x="8" y="${y + 4}" fill="#718076" font-size="11">${Math.round(max - index * ((max - min) / 3))} m*</text>`;
  }).join("");

  const circles = points.map((point, index) =>
    `<circle cx="${point.x}" cy="${point.y}" r="5" fill="#39734b" stroke="white" stroke-width="2"/>
     <text x="${point.x}" y="${point.y - 13}" text-anchor="middle" fill="#294d35" font-size="11">${point.value}*</text>
     <text x="${point.x}" y="270" text-anchor="middle" fill="#718076" font-size="10">Titik ${index + 1}</text>`
  ).join("");

  svg.innerHTML = `
    ${gridLines}
    <path d="${areaPath}" fill="#b8d89c" opacity=".38"/>
    <path d="${linePath}" fill="none" stroke="#39734b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${circles}
    <text x="350" y="296" text-anchor="middle" fill="#718076" font-size="11">Urutan titik perjalanan (simulasi)</text>
  `;
}

/* ---------- 5. ASISTEN DIGITAL MODE DEMO ---------- */
function setupAssistant() {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");

  form.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(input.value);
    input.value = "";
  });

  document.querySelectorAll("[data-prompt]").forEach(button => {
    button.addEventListener("click", () => sendMessage(button.dataset.prompt));
  });
}

function sendMessage(message) {
  const cleanMessage = message.trim();
  if (!cleanMessage) return;

  addChatBubble(cleanMessage, "user");
  const text = cleanMessage.toLowerCase();
  let answer = "";

  if (text.includes("perlengkapan")) {
    answer = "Perlengkapan umum antara lain tas, alas kaki yang sesuai, pakaian hangat, jas hujan, air minum, makanan, lampu senter, dan P3K. Sesuaikan dengan kondisi dan arahan pengelola.";
  } else if (text.includes("peta")) {
    answer = "Buka menu Peta Navigasi. Pilih Jalur A atau Jalur B yang masih berupa simulasi, kemudian klik titik pada peta untuk melihat keterangannya.";
  } else if (text.includes("keselamatan") || text.includes("aman")) {
    answer = "Periksa cuaca, ikuti jalur dan aturan pengelola, jangan berpisah dari kelompok, bawa perlengkapan darurat, serta batalkan perjalanan jika kondisi tidak aman.";
  } else if (text.includes("jalur") || text.includes("rute")) {
    answer = "Buka menu Jalur Pendakian untuk melihat contoh pilihan rute. Informasi jarak, waktu, dan titik jalur belum merupakan data resmi.";
  } else if (text.includes("elevasi") || text.includes("ketinggian")) {
    answer = "Buka menu Profil Elevasi untuk melihat grafik simulasi perubahan ketinggian. Angka pada grafik bukan hasil pengukuran lapangan.";
  } else {
    answer = "Maaf, saya belum memiliki informasi untuk pertanyaan tersebut. Coba tanyakan tentang jalur, peta, elevasi, perlengkapan, atau keselamatan. Informasi lapangan terkini harus diperiksa melalui sumber resmi.";
  }

  window.setTimeout(() => addChatBubble(answer, "bot"), 250);
}

function addChatBubble(message, type) {
  const chatArea = document.getElementById("chatArea");
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${type}`;
  bubble.textContent = message;
  chatArea.appendChild(bubble);
  chatArea.scrollTop = chatArea.scrollHeight;
}

/* ---------- 6. MENU UNTUK LAYAR HP ---------- */
function setupMobileMenu() {
  document.getElementById("mobileMenu").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });
}

/* ---------- 7. FUNGSI BANTU KEAMANAN TEKS ---------- */
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}
