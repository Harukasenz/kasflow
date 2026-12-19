/* =========================================================
   KasFlow — Logika Aplikasi Arus Kas (localStorage)
   ========================================================= */
const STORAGE_KEY = "kasflow_transactions_v2";

const CATEGORIES = {
  masuk: ["Penjualan Produk", "Jasa & Proyek", "Modal Masuk", "Lain-lain"],
  keluar: ["Bahan Baku", "Operasional", "Gaji & Upah", "Transportasi", "Pemasaran", "Peralatan", "Lain-lain"],
};

const SAMPLE_DATA = [
  { id: "tx-1", date: "2026-12-18", type: "masuk", category: "Penjualan Produk", method: "QRIS", desc: "Penjualan kopi bubuk kemasan 250gr", amount: 650000 },
  { id: "tx-2", date: "2026-12-17", type: "keluar", category: "Bahan Baku", method: "Transfer Bank", desc: "Pembelian biji kopi arabika mentah", amount: 420000 },
  { id: "tx-3", date: "2026-12-15", type: "masuk", category: "Jasa & Proyek", method: "Transfer Bank", desc: "Pelunasan pesanan hampers akhir tahun", amount: 1850000 },
  { id: "tx-4", date: "2026-12-12", type: "keluar", category: "Operasional", method: "Tunai", desc: "Listrik, air, dan gas sangrai", amount: 310000 },
  { id: "tx-5", date: "2026-12-08", type: "keluar", category: "Pemasaran", method: "E-Wallet", desc: "Cetak stiker & kemasan kraft", amount: 245000 },
  { id: "tx-6", date: "2026-11-26", type: "masuk", category: "Penjualan Produk", method: "Transfer Bank", desc: "Pesanan rutin kedai mitra", amount: 1450000 },
  { id: "tx-7", date: "2026-11-19", type: "keluar", category: "Gaji & Upah", method: "Transfer Bank", desc: "Upah tenaga bantu pengemasan", amount: 600000 },
  { id: "tx-8", date: "2026-10-22", type: "masuk", category: "Penjualan Produk", method: "Tunai", desc: "Penjualan bazar komunitas", amount: 1120000 },
  { id: "tx-9", date: "2026-10-14", type: "keluar", category: "Bahan Baku", method: "Transfer Bank", desc: "Restock gula aren dan kemasan pouch", amount: 530000 },
  { id: "tx-10", date: "2026-09-20", type: "masuk", category: "Penjualan Produk", method: "QRIS", desc: "Penjualan ritel bulan September", amount: 980000 },
  { id: "tx-11", date: "2026-09-10", type: "keluar", category: "Peralatan", method: "Transfer Bank", desc: "Servis ringan timbangan digital", amount: 180000 },
  { id: "tx-12", date: "2026-08-25", type: "masuk", category: "Modal Masuk", method: "Transfer Bank", desc: "Tambahan modal kerja usaha", amount: 2000000 },
];

let transactions = loadTransactions();

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_DATA));
      return [...SAMPLE_DATA];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SAMPLE_DATA];
  } catch {
    return [...SAMPLE_DATA];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatRupiah(num) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num || 0);
}

function formatDateID(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/* ================= RENDER UTAMA ================= */
function renderAll() {
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  renderStats(sorted);
  renderRecentTable(sorted.slice(0, 5));
  renderMonthlyChart(sorted);
  renderCategoryList("categoryBreakdown", sorted, "keluar");
  renderCategoryList("reportInBreakdown", sorted, "masuk");
  renderCategoryList("reportOutBreakdown", sorted, "keluar");
  renderMethodBreakdown(sorted);
  populateFilters(sorted);
  renderFilteredTable();
}

function renderStats(list) {
  let totalIn = 0, totalOut = 0, countIn = 0, countOut = 0;
  list.forEach((tx) => {
    if (tx.type === "masuk") {
      totalIn += Number(tx.amount);
      countIn++;
    } else {
      totalOut += Number(tx.amount);
      countOut++;
    }
  });
  const balance = totalIn - totalOut;
  const ratio = totalIn > 0 ? Math.max(0, Math.round((balance / totalIn) * 100)) : 0;

  document.getElementById("totalBalance").textContent = formatRupiah(balance);
  document.getElementById("savingRatioBadge").textContent = `Sisa ${ratio}%`;
  document.getElementById("totalIn").textContent = formatRupiah(totalIn);
  document.getElementById("totalOut").textContent = formatRupiah(totalOut);
  document.getElementById("countIn").textContent = `${countIn} transaksi tercatat`;
  document.getElementById("countOut").textContent = `${countOut} transaksi tercatat`;
  document.getElementById("balanceNote").textContent =
    balance >= 0 ? "Arus kas dalam kondisi sehat" : "Pengeluaran melebihi pemasukan";
}

function renderRecentTable(list) {
  const tbody = document.getElementById("recentTableBody");
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center" style="color:#8e7e73;">Belum ada transaksi.</td></tr>`;
    return;
  }
  tbody.innerHTML = list
    .map(
      (tx) => `
    <tr>
      <td>${formatDateID(tx.date)}</td>
      <td><strong>${escapeHtml(tx.desc)}</strong></td>
      <td><span class="pill pill-cat">${escapeHtml(tx.category)}</span></td>
      <td>${escapeHtml(tx.method)}</td>
      <td class="text-right ${tx.type === "masuk" ? "amount-in" : "amount-out"}">
        ${tx.type === "masuk" ? "+" : "-"} ${formatRupiah(tx.amount)}
      </td>
    </tr>`
    )
    .join("");
}

function renderMonthlyChart(list) {
  const container = document.getElementById("monthlyChart");
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("id-ID", { month: "short" });
    months.push({ key, label, masuk: 0, keluar: 0 });
  }
  list.forEach((tx) => {
    const mKey = tx.date.slice(0, 7);
    const found = months.find((m) => m.key === mKey);
    if (found) found[tx.type] += Number(tx.amount);
  });
  const maxVal = Math.max(100000, ...months.flatMap((m) => [m.masuk, m.keluar]));
  container.innerHTML = months
    .map((m) => {
      const hIn = Math.round((m.masuk / maxVal) * 165);
      const hOut = Math.round((m.keluar / maxVal) * 165);
      return `
      <div class="chart-col" title="${m.label}: Masuk ${formatRupiah(m.masuk)} | Keluar ${formatRupiah(m.keluar)}">
        <div class="bars-wrap">
          <div class="bar bar-in" style="height:${Math.max(4, hIn)}px"></div>
          <div class="bar bar-out" style="height:${Math.max(4, hOut)}px"></div>
        </div>
        <span class="chart-label">${m.label}</span>
      </div>`;
    })
    .join("");
}

function renderCategoryList(containerId, list, type) {
  const el = document.getElementById(containerId);
  const map = {};
  let total = 0;
  list
    .filter((tx) => tx.type === type)
    .forEach((tx) => {
      map[tx.category] = (map[tx.category] || 0) + Number(tx.amount);
      total += Number(tx.amount);
    });
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    el.innerHTML = `<p style="font-size:0.86rem;color:#8e7e73;">Belum ada data ${type === "masuk" ? "pemasukan" : "pengeluaran"}.</p>`;
    return;
  }
  el.innerHTML = entries
    .map(([cat, amt]) => {
      const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
      return `
      <div class="cat-row">
        <div class="cat-meta">
          <span class="cat-name">${escapeHtml(cat)} <small style="color:#8e7e73">(${pct}%)</small></span>
          <span class="cat-amount">${formatRupiah(amt)}</span>
        </div>
        <div class="cat-track">
          <div class="cat-fill" style="width:${pct}%"></div>
        </div>
      </div>`;
    })
    .join("");
}

function renderMethodBreakdown(list) {
  const methods = ["Tunai", "Transfer Bank", "QRIS", "E-Wallet"];
  const el = document.getElementById("methodBreakdown");
  el.innerHTML = methods
    .map((m) => {
      const subset = list.filter((t) => t.method === m);
      const net = subset.reduce((acc, t) => acc + (t.type === "masuk" ? Number(t.amount) : -Number(t.amount)), 0);
      return `
      <div class="method-card">
        <p class="method-name">${m}</p>
        <p class="method-total">${formatRupiah(net)}</p>
        <p class="method-count">${subset.length} transaksi</p>
      </div>`;
    })
    .join("");
}

function populateFilters(list) {
  const catSelect = document.getElementById("filterCategory");
  const monthSelect = document.getElementById("filterMonth");
  const prevCat = catSelect.value;
  const prevMonth = monthSelect.value;

  const cats = [...new Set(list.map((t) => t.category))].sort();
  catSelect.innerHTML = `<option value="semua">Semua Kategori</option>` +
    cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  catSelect.value = cats.includes(prevCat) ? prevCat : "semua";

  const months = [...new Set(list.map((t) => t.date.slice(0, 7)))].sort().reverse();
  monthSelect.innerHTML = `<option value="semua">Semua Bulan</option>` +
    months.map((m) => {
      const d = new Date(m + "-01T00:00:00");
      const label = d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
      return `<option value="${m}">${label}</option>`;
    }).join("");
  monthSelect.value = months.includes(prevMonth) ? prevMonth : "semua";
}

function renderFilteredTable() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const type = document.getElementById("filterType").value;
  const cat = document.getElementById("filterCategory").value;
  const month = document.getElementById("filterMonth").value;

  const filtered = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((tx) => {
      if (type !== "semua" && tx.type !== type) return false;
      if (cat !== "semua" && tx.category !== cat) return false;
      if (month !== "semua" && !tx.date.startsWith(month)) return false;
      if (q && !`${tx.desc} ${tx.category} ${tx.method}`.toLowerCase().includes(q)) return false;
      return true;
    });

  const sumIn = filtered.filter((t) => t.type === "masuk").reduce((s, t) => s + Number(t.amount), 0);
  const sumOut = filtered.filter((t) => t.type === "keluar").reduce((s, t) => s + Number(t.amount), 0);
  document.getElementById("filteredSummary").innerHTML = `
    <span>Menampilkan <strong>${filtered.length}</strong> transaksi</span>
    <span>Masuk: <strong class="amount-in">${formatRupiah(sumIn)}</strong></span>
    <span>Keluar: <strong class="amount-out">${formatRupiah(sumOut)}</strong></span>
    <span>Selisih: <strong>${formatRupiah(sumIn - sumOut)}</strong></span>
  `;

  const tbody = document.getElementById("allTableBody");
  const empty = document.getElementById("emptyState");
  if (filtered.length === 0) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  tbody.innerHTML = filtered
    .map(
      (tx) => `
    <tr>
      <td>${formatDateID(tx.date)}</td>
      <td><strong>${escapeHtml(tx.desc)}</strong></td>
      <td><span class="pill pill-cat">${escapeHtml(tx.category)}</span></td>
      <td>${escapeHtml(tx.method)}</td>
      <td><span class="pill ${tx.type === "masuk" ? "pill-in" : "pill-out"}">${tx.type === "masuk" ? "Masuk" : "Keluar"}</span></td>
      <td class="text-right ${tx.type === "masuk" ? "amount-in" : "amount-out"}">
        ${tx.type === "masuk" ? "+" : "-"} ${formatRupiah(tx.amount)}
      </td>
      <td class="text-center">
        <div class="row-actions">
          <button class="action-btn" onclick="openEditModal('${tx.id}')">Edit</button>
          <button class="action-btn action-del" onclick="deleteTransaction('${tx.id}')">Hapus</button>
        </div>
      </td>
    </tr>`
    )
    .join("");
}

/* ================= NAVIGASI ================= */
function switchView(viewName) {
  document.querySelectorAll(".view-section").forEach((s) => s.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === viewName));
  const titles = {
    dashboard: "Ringkasan Arus Kas",
    transaksi: "Daftar Transaksi",
    laporan: "Laporan & Data",
  };
  document.getElementById("pageTitle").textContent = titles[viewName] || "KasFlow";
}

/* ================= MODAL FORM ================= */
function fillCategoryOptions(type, selected) {
  const select = document.getElementById("txCategory");
  const list = CATEGORIES[type] || CATEGORIES.masuk;
  select.innerHTML = list.map((c) => `<option value="${c}">${c}</option>`).join("");
  if (selected && list.includes(selected)) select.value = selected;
}

function openNewModal(defaultType = "masuk") {
  document.getElementById("modalTitle").textContent = "Catat Transaksi Baru";
  document.getElementById("txId").value = "";
  document.querySelector(`input[name="txType"][value="${defaultType}"]`).checked = true;
  fillCategoryOptions(defaultType);
  document.getElementById("txDate").value = new Date().toISOString().slice(0, 10);
  document.getElementById("txAmount").value = "";
  document.getElementById("txMethod").value = "Tunai";
  document.getElementById("txDesc").value = "";
  document.getElementById("txModal").classList.remove("hidden");
  document.getElementById("txAmount").focus();
}

window.openEditModal = function (id) {
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return;
  document.getElementById("modalTitle").textContent = "Edit Transaksi";
  document.getElementById("txId").value = tx.id;
  document.querySelector(`input[name="txType"][value="${tx.type}"]`).checked = true;
  fillCategoryOptions(tx.type, tx.category);
  document.getElementById("txDate").value = tx.date;
  document.getElementById("txAmount").value = tx.amount;
  document.getElementById("txMethod").value = tx.method;
  document.getElementById("txDesc").value = tx.desc;
  document.getElementById("txModal").classList.remove("hidden");
};

function closeModal() {
  document.getElementById("txModal").classList.add("hidden");
}

window.deleteTransaction = function (id) {
  if (!confirm("Hapus catatan transaksi ini?")) return;
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions();
  renderAll();
  showToast("Transaksi berhasil dihapus.");
};

/* ================= EKSPOR & IMPOR ================= */
function exportCsv() {
  if (transactions.length === 0) {
    showToast("Tidak ada data untuk diekspor.");
    return;
  }
  const header = ["Tanggal", "Jenis", "Kategori", "Metode", "Keterangan", "Nominal"];
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) => [t.date, t.type, t.category, t.method, `"${t.desc.replaceAll('"', '""')}"`, t.amount].join(","));
  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kasflow-arus-kas-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("File CSV berhasil diunduh.");
}

function exportJson() {
  const blob = new Blob([JSON.stringify(transactions, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kasflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup JSON berhasil diunduh.");
}

/* ================= EVENT LISTENERS ================= */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("currentDateLabel").textContent =
    new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  document.querySelectorAll(".nav-item").forEach((btn) =>
    btn.addEventListener("click", () => switchView(btn.dataset.view))
  );
  document.querySelectorAll("[data-jump]").forEach((btn) =>
    btn.addEventListener("click", () => switchView(btn.dataset.jump))
  );

  document.getElementById("btnOpenModal").addEventListener("click", () => openNewModal("masuk"));
  document.getElementById("btnQuickIn").addEventListener("click", () => openNewModal("masuk"));
  document.getElementById("btnQuickOut").addEventListener("click", () => openNewModal("keluar"));
  document.getElementById("btnCloseModal").addEventListener("click", closeModal);
  document.getElementById("btnCancelModal").addEventListener("click", closeModal);
  document.getElementById("txModal").addEventListener("click", (e) => {
    if (e.target.id === "txModal") closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  document.querySelectorAll('input[name="txType"]').forEach((radio) =>
    radio.addEventListener("change", (e) => fillCategoryOptions(e.target.value))
  );

  document.getElementById("txForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("txId").value;
    const payload = {
      id: id || `tx-${Date.now()}`,
      type: document.querySelector('input[name="txType"]:checked').value,
      date: document.getElementById("txDate").value,
      amount: Math.max(1, Number(document.getElementById("txAmount").value)),
      category: document.getElementById("txCategory").value,
      method: document.getElementById("txMethod").value,
      desc: document.getElementById("txDesc").value.trim(),
    };
    if (id) {
      const idx = transactions.findIndex((t) => t.id === id);
      if (idx !== -1) transactions[idx] = payload;
      showToast("Transaksi berhasil diperbarui.");
    } else {
      transactions.push(payload);
      showToast("Transaksi baru berhasil dicatat.");
    }
    saveTransactions();
    closeModal();
    renderAll();
  });

  ["searchInput", "filterType", "filterCategory", "filterMonth"].forEach((id) =>
    document.getElementById(id).addEventListener("input", renderFilteredTable)
  );

  document.getElementById("btnResetFilter").addEventListener("click", () => {
    document.getElementById("searchInput").value = "";
    document.getElementById("filterType").value = "semua";
    document.getElementById("filterCategory").value = "semua";
    document.getElementById("filterMonth").value = "semua";
    renderFilteredTable();
  });

  document.getElementById("btnExportCsv").addEventListener("click", exportCsv);
  document.getElementById("btnExportCsvSidebar").addEventListener("click", exportCsv);
  document.getElementById("btnExportJson").addEventListener("click", exportJson);
  document.getElementById("btnPrint").addEventListener("click", () => window.print());

  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data)) throw new Error("Format tidak valid");
        transactions = data;
        saveTransactions();
        renderAll();
        showToast("Data JSON berhasil diimpor.");
      } catch {
        showToast("Gagal membaca file JSON.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  document.getElementById("btnSeedData").addEventListener("click", () => {
    transactions = [...SAMPLE_DATA];
    saveTransactions();
    renderAll();
    showToast("Contoh data berhasil dimuat ulang.");
  });

  document.getElementById("btnClearData").addEventListener("click", () => {
    if (!confirm("Yakin ingin menghapus semua catatan kas?")) return;
    transactions = [];
    saveTransactions();
    renderAll();
    showToast("Semua data kas telah dikosongkan.");
  });

  renderAll();
});
