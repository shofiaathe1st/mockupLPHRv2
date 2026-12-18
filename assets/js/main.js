document.addEventListener('DOMContentLoaded', function () {
  const sidebarWrapper = document.querySelector('.sidebar-wrapper');
  if (sidebarWrapper && window.OverlayScrollbarsGlobal && window.OverlayScrollbarsGlobal.OverlayScrollbars) {
    window.OverlayScrollbarsGlobal.OverlayScrollbars(sidebarWrapper, {
      scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true }
    });
  }
});

const LEAP_DATA = window.LEAP_DATA = (function () {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
  const base = Date.parse(f.format(new Date()) + 'T00:00:00Z');
  const rel = n => new Date(base + n * 864e5).toISOString().slice(0, 10);
  return {
    rel,
    kpiMeta: { ok: 75, prev: ['Q2 2026', 'Q3 2026'], per: 'Q4 2026' },

    // Karyawan: n = nama, div = divisi, s = status kerja, j = jabatan, next = jenjang karier berikutnya
    emp: {
      E07: { n: 'Winter',   div: 'Pendidikan', s: 'Full Time', j: 'Guru Bahasa Inggris', next: 'Guru Senior Bahasa Inggris' },
      E09: { n: 'Ningning', div: 'Pendidikan', s: 'Full Time', j: 'Guru Matematika',     next: 'Guru Senior Matematika' },
      E10: { n: 'Jungwon',  div: 'Pendidikan', s: 'Magang',    j: 'Asisten Pengajar',    next: 'Guru Junior' },
      E13: { n: 'Yeji',     div: 'Pendidikan', s: 'Freelance', j: 'Tutor Sains',         next: 'Tutor Senior Sains' },
      E14: { n: 'Felix',    div: 'Pendidikan', s: 'Full Time', j: 'Staff Pendidikan',    next: 'Koordinator Pendidikan' },
      E21: { n: 'Giselle',  div: 'Finance',    s: 'Full Time', j: 'Staff Akuntansi',     next: 'Senior Akuntan' },
      E22: { n: 'Lisa',     div: 'IT',         s: 'Full Time', j: 'Frontend Developer',  next: 'Senior Frontend Developer' },
      E23: { n: 'Rosé',     div: 'Marketing',  s: 'Full Time', j: 'Content Creator',     next: 'Content Strategist' }
    },

    // KPI [self-assessment, nilai Kadiv] skala 100. null = belum diisi
    kpi: {
      E07: { 'Q2 2026': [72, 68], 'Q3 2026': [65, 58], 'Q4 2026': [70, null] },
      E09: { 'Q2 2026': [76, 74], 'Q3 2026': [81, 79], 'Q4 2026': [84, null] },
      E10: { 'Q2 2026': [70, 74], 'Q3 2026': [75, 78], 'Q4 2026': [80, null] },
      E13: { 'Q2 2026': [74, 72], 'Q3 2026': [72, 74], 'Q4 2026': [null, null] },
      E14: { 'Q2 2026': [80, 82], 'Q3 2026': [78, 80], 'Q4 2026': [null, null] },
      E21: { 'Q2 2026': [82, 84], 'Q3 2026': [85, 88], 'Q4 2026': [null, null] },
      E22: { 'Q2 2026': [74, 70], 'Q3 2026': [80, 82], 'Q4 2026': [null, null] },
      E23: { 'Q2 2026': [66, 64], 'Q3 2026': [70, 68], 'Q4 2026': [null, null] }
    },

    // Lowongan yang sudah disetujui (hasil Permintaan Karyawan Baru)
    vac: [
      { id: 'PSDM-0011', posisi: 'Asisten Pengajar', divisi: 'Pendidikan' },
      { id: 'PSDM-0015', posisi: 'Staff Penagihan',  divisi: 'Finance' },
      { id: 'PSDM-0019', posisi: 'Guru Matematika',  divisi: 'Pendidikan' }
    ],

    // Onboarding berjalan (lengkap = dokumen sudah lengkap)
    onboarding: [
      { nama: 'Hanni',    posisi: 'Staff Penagihan',    divisi: 'Finance',     mulai: rel(1), tenggat: rel(-2), lengkap: false },
      { nama: 'Danielle', posisi: 'Content Creator',    divisi: 'Marketing',   mulai: rel(2), tenggat: rel(-1), lengkap: false },
      { nama: 'Haerin',   posisi: 'Frontend Developer', divisi: 'IT',          mulai: rel(1), tenggat: rel(-4), lengkap: false },
      { nama: 'Hyein',    posisi: 'Digital Marketer',   divisi: 'Marketing',   mulai: rel(5), tenggat: rel(3),  lengkap: false },
      { nama: 'Soyeon',   posisi: 'Admin Gudang',       divisi: 'Operasional', mulai: rel(6), tenggat: rel(6),  lengkap: true }
    ],

    // Kontrak / probation / magang yang akan berakhir
    kontrak: [
      { emp: 'E22', jenis: 'Probation',         akhir: rel(2) },
      { emp: 'E10', jenis: 'Magang',            akhir: rel(3) },
      { emp: 'E13', jenis: 'Kontrak freelance', akhir: rel(5) },
      { emp: 'E23', jenis: 'Probation',         akhir: rel(6) },
      { emp: 'E14', jenis: 'Kontrak',           akhir: rel(7) }
    ],

    // Menunggu verifikasi final HR
    izin: [
      { id: 'IZN-0097', emp: 'E21', jenis: 'Izin Sakit',     tgl: rel(0) },
      { id: 'IZN-0098', emp: 'E22', jenis: 'Izin Lembur',    tgl: rel(-1) },
      { id: 'IZN-0099', emp: 'E09', jenis: 'Izin Sesuai UU', tgl: rel(1) },
      { id: 'IZN-0100', emp: 'E23', jenis: 'Izin Sakit',     tgl: rel(0) }
    ],
    koreksi: [
      { emp: 'E22', tgl: rel(-1), ket: 'Lupa check-out' },
      { emp: 'E23', tgl: rel(0),  ket: 'Lokasi GPS tidak terbaca' },
      { emp: 'E09', tgl: rel(-1), ket: 'Check-in manual' }
    ],
    belumCheckout: ['E07', 'E14', 'E21', 'E22'],

    // Talent pool: kandidat yang disimpan untuk lowongan berikutnya
    pool: [
      { id: 'TP-014', n: 'Minji',    minat: 'Staff Penagihan',     skor: 86, sumber: 'Pelamar sebelumnya', exp: rel(245), st: 'Tersedia' },
      { id: 'TP-016', n: 'Yena',     minat: 'Guru Matematika',     skor: 91, sumber: 'Pelamar sebelumnya', exp: rel(190), st: 'Dihubungi' },
      { id: 'TP-017', n: 'Wonyoung', minat: 'Asisten Pengajar',    skor: 78, sumber: 'Referral',           exp: rel(120), st: 'Tersedia' },
      { id: 'TP-009', n: 'Sakura',   minat: 'Frontend Developer',  skor: 88, sumber: 'Pelamar sebelumnya', exp: rel(18),  st: 'Tersedia' },
      { id: 'TP-011', n: 'Chaewon',  minat: 'Guru Bahasa Inggris', skor: 82, sumber: 'Pelamar sebelumnya', exp: rel(25),  st: 'Tersedia' },
      { id: 'TP-018', n: 'Yujin',    minat: 'Content Creator',     skor: 84, sumber: 'Referral',           exp: rel(300), st: 'Tersedia' }
    ]
  };
})();

// =========================================================
//  DASHBOARD STAFF HRD (hanya jalan di halaman yang punya chart kehadiran & role = hrd)
// =========================================================
(function initDashboard() {
  'use strict';
  if (typeof Chart === 'undefined' || !document.getElementById('attendanceChart')) return;
  if (document.documentElement.dataset.role === 'kadiv') return;   // index.html sedang tampil sebagai Kadiv

  // ===== PALET (sama dengan warna AdminLTE / Bootstrap) =====
  const COLORS = {
    hadir:      '#0d6efd',  // primary
    terlambat:  '#ffc107',  // warning
    izin:       '#0dcaf0',  // info
    tidakHadir: '#dc3545'   // danger
  };

  // ===== DEFAULT GLOBAL CHART.JS =====
  Chart.defaults.font.family = "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = '#6c757d';
  const legendStyle = {
    position: 'bottom',
    labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14 }
  };

  // ===== NAMA HARI / BULAN =====
  const DAYS   = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const SHORT  = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  // ===== WAKTU SEKARANG (WIB) =====
  const fmtParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  function nowWIB() {
    const p = {};
    fmtParts.formatToParts(new Date()).forEach(x => { if (x.type !== 'literal') p[x.type] = +x.value; });
    return { y: p.year, m: p.month, d: p.day, h: p.hour, mi: p.minute, s: p.second };
  }
  let TODAY = nowWIB();

  // ===== HELPER TANGGAL =====
  const pad    = n => String(n).padStart(2, '0');
  const num    = (y, m, d) => y * 10000 + m * 100 + d;
  const dowOf  = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();   // 0 = Minggu
  const dim    = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();         // jumlah hari dalam bulan
  const mIdx   = (y, m) => y * 12 + m;
  function mondayKey(y, m, d) {                                               // kunci "Senin" dari minggu tsb
    const back = (dowOf(y, m, d) + 6) % 7;
    const t = new Date(Date.UTC(y, m - 1, d - back));
    return num(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }

  // Minggu-minggu dalam satu bulan: dikelompokkan per Senin, hanya hari kerja (Senin-Jumat) yang jatuh di bulan itu.
  function getWeeks(y, m) {
    const weeks = [], map = {};
    for (let d = 1; d <= dim(y, m); d++) {
      const w = dowOf(y, m, d);
      if (w === 0 || w === 6) continue;
      const key = mondayKey(y, m, d);
      if (!(key in map)) { map[key] = weeks.length; weeks.push({ key, days: [] }); }
      weeks[map[key]].days.push(d);
    }
    return weeks;
  }
  const weekRange = (w, m) => w.days.length > 1
    ? `${w.days[0]}\u2013${w.days[w.days.length - 1]} ${SHORT[m - 1]}`
    : `${w.days[0]} ${SHORT[m - 1]}`;

  // Minggu berjalan: kalau Sabtu/Minggu, tetap menampilkan minggu yang baru selesai. Baru pindah di hari Senin.
  function currentWeekIdx(weeks) {
    const i = weeks.findIndex(w => w.key === mondayKey(TODAY.y, TODAY.m, TODAY.d));
    return i >= 0 ? i : 0;
  }

  // =======================================================
  //  DATA KEHADIRAN  (CONTOH - dibuat otomatis & tetap untuk tiap tanggal)
  //  GANTI dua fungsi di bawah dengan data asli (API):
  //    getHeadcount(y, m) -> { aktif, lk, pr, full, part, free, magang } | null
  //    getDay(y, m, d)    -> { aktif, tepat, terlambat, cuti, darurat, sakit, alpha } | null
  //  Hari libur/akhir pekan/hari yang belum terjadi = null.
  //  Rekap bulanan, mingguan, dan kartu "Kehadiran hari ini" otomatis dihitung dari data harian ini.
  // =======================================================
  const FIRST = { y: 2025, m: 1 };   // bulan pertama yang punya data

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function getHeadcount(y, m) {
    const i = mIdx(y, m);
    if (i < mIdx(FIRST.y, FIRST.m) || i > mIdx(TODAY.y, TODAY.m)) return null;
    const aktif = 128 - Math.round((mIdx(2026, 11) - i) * 1.5);
    const lk = Math.round(aktif * 56 / 128);
    const full = Math.round(aktif * 65 / 128), part = Math.round(aktif * 20 / 128), free = Math.round(aktif * 18 / 128);
    return { aktif, lk, pr: aktif - lk, full, part, free, magang: aktif - full - part - free };
  }

  function getDay(y, m, d) {
    const w = dowOf(y, m, d);
    if (w === 0 || w === 6) return null;
    if (num(y, m, d) > num(TODAY.y, TODAY.m, TODAY.d)) return null;
    const hc = getHeadcount(y, m);
    if (!hc) return null;
    const r = mulberry32(num(y, m, d));
    const alpha = Math.floor(r() * 5), cuti = Math.floor(r() * 4), darurat = Math.floor(r() * 2),
          sakit = Math.floor(r() * 3), terlambat = 2 + Math.floor(r() * 8);
    return { aktif: hc.aktif, tepat: hc.aktif - terlambat - cuti - darurat - sakit - alpha, terlambat, cuti, darurat, sakit, alpha };
  }

  // ===== HELPER RINCIAN =====
  const KEYS = ['tepat', 'terlambat', 'cuti', 'darurat', 'sakit', 'alpha'];
  function sumDays(y, m, days) {
    const t = { tepat: 0, terlambat: 0, cuti: 0, darurat: 0, sakit: 0, alpha: 0, n: 0 };
    days.forEach(d => {
      const r = getDay(y, m, d);
      if (!r) return;
      KEYS.forEach(k => { t[k] += r[k]; });
      t.n++;
    });
    return t;
  }
  const fmt = n => n.toLocaleString('id-ID');
  const pct = (n, t) => (t ? (n / t * 100) : 0).toFixed(1).replace('.', ',') + '%';
  const withTotals = d => ({ ...d, hadir: d.tepat + d.terlambat, tidak: d.cuti + d.darurat + d.sakit + d.alpha });

  const ROWS = [
    { k: 'hadir',     label: 'Hadir',                    cls: 'parent', dot: COLORS.hadir,      tone: 'text-primary' },
    { k: 'tepat',     label: 'Tepat Waktu',              cls: 'child' },
    { k: 'terlambat', label: 'Terlambat',                cls: 'child',  dot: COLORS.terlambat,  tone: 'text-warning-emphasis' },
    { k: 'tidak',     label: 'Tidak Hadir',              cls: 'parent', dot: COLORS.tidakHadir, tone: 'text-danger' },
    { k: 'cuti',      label: 'Izin / Cuti (disetujui)',  cls: 'child',  dot: COLORS.izin },
    { k: 'darurat',   label: 'Izin Darurat (disetujui)', cls: 'child' },
    { k: 'sakit',     label: 'Sakit (disetujui)',        cls: 'child' },
    { k: 'alpha',     label: 'Alpha',                    cls: 'child',  tone: 'text-danger' }
  ];
  // Tiap baris rincian = link ke halaman Absensi (B-08) tab Rekap Kehadiran, dengan periode & status yang sama.
  // link = { p: 'minggu' | 'bulan', d: 'YYYY-MM-DD' } -> staff-hrd/B08.html#rekap?p=..&d=..&s=<status>
  const REKAP_URL = 'staff-hrd/B08.html#rekap?';
  const dateKey = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const rekapHref = (p, d, s) => REKAP_URL + new URLSearchParams({ p, d, ...(s ? { s } : {}) }).toString();
  function renderBreakdown(id, d, link) {
    const total = d.hadir + d.tidak;
    document.getElementById(id).innerHTML = ROWS.map(r => `
      <a class="att-row att-link ${r.cls} k-${r.k}" href="${rekapHref(link.p, link.d, r.k)}" title="Lihat siapa saja &middot; ${r.label}">
        <span>${r.dot ? `<i class="dot" style="background:${r.dot}"></i>` : ''}${r.label}</span>
        <span class="v ${r.tone || ''}">${fmt(d[r.k])}</span>
        <em>${pct(d[r.k], total)}</em>
      </a>`).join('');
  }

  // ===== ELEMEN =====
  const $ = id => document.getElementById(id);
  const el = {
    liveDate: $('liveDate'), liveTime: $('liveTime'),
    bulan: $('filterBulan'), tahun: $('filterTahun'), minggu: $('filterMinggu'),
    empTotal: $('empTotal'), empSub: $('empSub'), empBar: $('empBar'), empBadges: $('empBadges'),
    trendSub: $('trendSub'), chartNote: $('chartNote'), weekLabel: $('weekLabel'),
    compSub: $('compSub'), monthLabel: $('monthLabel')
  };

  // ===== STATE =====
  const state = { y: TODAY.y, m: TODAY.m, week: 0, followMonth: true, followWeek: true };
  let weeks = getWeeks(state.y, state.m);
  state.week = currentWeekIdx(weeks);

  // ===== CHART =====
  const trendChart = new Chart($('attendanceChart'), {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        { label: 'Hadir',       data: [], backgroundColor: COLORS.hadir },
        { label: 'Terlambat',   data: [], backgroundColor: COLORS.terlambat },
        { label: 'Izin',        data: [], backgroundColor: COLORS.izin },
        { label: 'Tidak Hadir', data: [], backgroundColor: COLORS.tidakHadir }
      ].map(d => ({ ...d, barPercentage: 0.5, categoryPercentage: 0.8, borderRadius: 3, borderSkipped: false }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: legendStyle },
      onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
      onClick: (e, els) => {                       // klik batang = rekap harian untuk status & tanggal itu
        if (!els.length) return;
        const w = weeks[state.week], day = w.days[els[0].index], s = ['tepat', 'terlambat', 'izin', 'alpha'][els[0].datasetIndex];
        location.href = rekapHref('hari', dateKey(state.y, state.m, day), s);
      },
      scales: {
        x: { stacked: true, grid: { display: false }, border: { display: false } },
        y: { stacked: true, ticks: { stepSize: 50 }, grid: { color: '#eef0f3', borderDash: [4, 4] }, border: { display: false } }
      }
    }
  });

  const compChart = new Chart($('compositionChart'), {
    type: 'doughnut',
    data: {
      labels: ['Hadir', 'Terlambat', 'Izin', 'Tidak Hadir'],
      datasets: [{
        data: [0, 0, 0, 0],
        backgroundColor: [COLORS.hadir, COLORS.terlambat, COLORS.izin, COLORS.tidakHadir],
        borderWidth: 0, spacing: 2, borderRadius: 4, hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
      onClick: (e, els) => {                       // klik irisan donat = rekap bulanan untuk status itu
        if (!els.length) return;
        location.href = rekapHref('bulan', dateKey(state.y, state.m, 1), ['tepat', 'terlambat', 'izin', 'alpha'][els[0].index]);
      },
      plugins: { legend: { ...legendStyle, position: window.innerWidth < 576 ? 'bottom' : 'right' } }
    }
  });

  // ===== RENDER: JAM & TANGGAL =====
  function updateClock() {
    if (el.liveDate) el.liveDate.textContent = `${DAYS[dowOf(TODAY.y, TODAY.m, TODAY.d)]}, ${TODAY.d} ${MONTHS[TODAY.m - 1]} ${TODAY.y}`;
    if (el.liveTime) el.liveTime.textContent = `${pad(TODAY.h)}:${pad(TODAY.mi)}:${pad(TODAY.s)}`;
  }

  // ===== RENDER: FILTER PERIODE =====
  function renderPeriodSelects() {
    let years = '';
    for (let y = FIRST.y; y <= TODAY.y; y++) years += `<option value="${y}">${y}</option>`;
    el.tahun.innerHTML = years;
    el.tahun.value = state.y;
    el.bulan.innerHTML = MONTHS.map((n, i) =>
      `<option value="${i + 1}"${state.y === TODAY.y && i + 1 > TODAY.m ? ' disabled' : ''}>${n}</option>`).join('');
    el.bulan.value = state.m;
  }

  // ===== RENDER: RINGKASAN KARYAWAN =====
  function renderHeadcount() {
    const hc = getHeadcount(state.y, state.m);
    if (!hc) {
      el.empTotal.textContent = '\u2013';
      el.empSub.textContent = 'Belum ada data untuk periode ini';
      el.empBar.innerHTML = ''; el.empBadges.innerHTML = '';
      return;
    }
    el.empTotal.textContent = fmt(hc.aktif);
    el.empSub.innerHTML = `karyawan aktif &middot; ${hc.lk} laki-laki &middot; ${hc.pr} perempuan`;
    const types = [
      ['Full time', hc.full,   'primary'],
      ['Part time', hc.part,   'info'],
      ['Freelance', hc.free,   'warning'],
      ['Magang',    hc.magang, 'secondary']
    ];
    el.empBar.innerHTML = types.map(t =>
      `<div class="progress" role="progressbar" style="width:${(t[1] / hc.aktif * 100).toFixed(1)}%" aria-label="${t[0]}"><div class="progress-bar bg-${t[2]}"></div></div>`).join('');
    el.empBadges.innerHTML = types.map(t =>
      `<span class="badge rounded-pill text-bg-${t[2]}">${t[0]} ${t[1]}</span>`).join('');
  }

  // ===== RENDER: KOMPOSISI BULANAN =====
  function renderMonth() {
    const allDays = [].concat(...weeks.map(w => w.days));
    const t = withTotals(sumDays(state.y, state.m, allDays));
    renderBreakdown('monthList', t, { p: 'bulan', d: dateKey(state.y, state.m, 1) });
    compChart.data.datasets[0].data = [t.tepat, t.terlambat, t.cuti + t.darurat + t.sakit, t.alpha];
    compChart.update();
    el.compSub.textContent = `Proporsi status \u00B7 ${SHORT[state.m - 1]} ${state.y}`;
    el.monthLabel.textContent = `Rincian total ${MONTHS[state.m - 1]} ${state.y} (hari kerja karyawan)`;
  }

  // ===== RENDER: PILIHAN MINGGU =====
  function renderWeekOptions() {
    const curKey = mondayKey(TODAY.y, TODAY.m, TODAY.d);
    el.minggu.innerHTML = weeks.map((w, i) => {
      const future = num(state.y, state.m, w.days[0]) > num(TODAY.y, TODAY.m, TODAY.d);
      const now = w.key === curKey && mIdx(state.y, state.m) === mIdx(TODAY.y, TODAY.m);
      return `<option value="${i}"${future ? ' disabled' : ''}>Minggu ${i + 1} (${weekRange(w, state.m)})${now ? ' \u00B7 minggu ini' : ''}</option>`;
    }).join('');
    el.minggu.value = state.week;
  }

  // ===== RENDER: TREN MINGGUAN (satu minggu saja, bukan akumulasi) =====
  function renderWeek() {
    const w = weeks[state.week];
    const hc = getHeadcount(state.y, state.m);
    const rows = w.days.map(d => getDay(state.y, state.m, d));
    const pick = fn => rows.map(r => (r ? fn(r) : null));

    trendChart.data.labels = w.days.map(d => [DAYS[dowOf(state.y, state.m, d)], `${d} ${SHORT[state.m - 1]}`]);
    trendChart.data.datasets[0].data = pick(r => r.tepat);
    trendChart.data.datasets[1].data = pick(r => r.terlambat);
    trendChart.data.datasets[2].data = pick(r => r.cuti + r.darurat + r.sakit);
    trendChart.data.datasets[3].data = pick(r => r.alpha);
    trendChart.update();

    const t = withTotals(sumDays(state.y, state.m, w.days));
    renderBreakdown('weekList', t, { p: 'minggu', d: dateKey(state.y, state.m, w.days[0]) });

    const aktif = hc ? fmt(hc.aktif) : '\u2013';
    el.trendSub.textContent = `Karyawan per status \u00B7 per hari kerja \u00B7 ${aktif} karyawan aktif`;
    el.chartNote.textContent = t.n
      ? `Hadir = Tepat Waktu + Terlambat. Tinggi tiap batang = total karyawan aktif (${aktif}). Tampilan minggu berjalan otomatis berganti ke minggu baru setiap Senin. Klik batang atau baris rincian untuk melihat nama karyawan.`
      : 'Belum ada data untuk minggu ini.';
    el.weekLabel.textContent = `Rincian Minggu ${state.week + 1} \u00B7 ${weekRange(w, state.m)} ${state.y} (hari kerja karyawan)`;
  }

  function renderAll() {
    weeks = getWeeks(state.y, state.m);
    if (state.week >= weeks.length) state.week = weeks.length - 1;
    renderPeriodSelects();
    renderHeadcount();
    renderMonth();
    renderWeekOptions();
    renderWeek();
  }

  // =======================================================
  //  KARTU KERJA HRD: prioritas, kehadiran hari ini, pekerjaan saya, agenda,
  //  career path, talent pool. Semua angka dihitung dari LEAP_DATA (satu sumber).
  // =======================================================
  const LD = LEAP_DATA;
  const H = p => 'staff-hrd/' + p;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const r1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const nm = id => LD.emp[id].n;
  const km = LD.kpiMeta;
  const dueBadge = n => (n < 0 ? ['danger', `Terlambat ${-n} hari`] : n === 0 ? ['warning', 'Hari ini'] : n === 1 ? ['secondary', 'Besok'] : ['secondary', `${n} hari lagi`]);

  // Sinyal karier: KPI (rata-rata self + Kadiv) memenuhi / kurang memenuhi di 2 periode berturut-turut
  function careerOf(id) {
    const a = km.prev.map(p => { const v = LD.kpi[id][p]; return v && v[0] != null && v[1] != null ? (v[0] + v[1]) / 2 : null; });
    if (a.some(v => v == null)) return { a, sig: null };
    return { a, sig: a.every(v => v >= km.ok) ? 'up' : a.every(v => v < km.ok) ? 'down' : null };
  }
  const SIG = { up: ['success', 'Layak diusulkan promosi'], down: ['danger', 'Perlu evaluasi'] };

  const sbox = (c, v, t, s, ic, b, h, dark) => `<div class="col-12 col-sm-6 col-xl-3"><div class="small-box text-bg-${c} h-100 mb-0">
    <div class="inner"><h3>${v}</h3><p class="mb-1 fw-semibold">${t}</p><small>${s}</small></div><i class="bi bi-${ic} sb-watermark"></i>
    <span class="badge rounded-pill sb-badge">${b}</span>
    <a href="${h}" class="small-box-footer ${dark ? 'link-dark' : 'link-light'} link-underline-opacity-0 link-underline-opacity-50-hover">Lihat detail <i class="bi bi-arrow-right-circle ms-1"></i></a></div></div>`;

  function renderWork() {
    const t = dateKey(TODAY.y, TODAY.m, TODAY.d);

    // ---- 1. angka prioritas ----
    const ob = LD.onboarding;
    const late = ob.filter(o => !o.lengkap && dayDiff(t, o.tenggat) < 0).length;
    const follow = ob.filter(o => !o.lengkap && dayDiff(t, o.tenggat) <= 3).length;
    const soon = LD.kontrak.filter(k => { const n = dayDiff(t, k.akhir); return n >= 0 && n <= 7; }).length;
    $('hBoxes').innerHTML =
      sbox('primary', LD.izin.length + LD.koreksi.length, 'Perlu verifikasi', `${LD.izin.length} izin/lembur &middot; ${LD.koreksi.length} koreksi absensi`, 'patch-check', 'Perlu tindakan', H('B09.html'))
      + sbox('warning', soon, 'Jatuh tempo dekat', 'Kontrak &amp; probation berakhir', 'calendar-event', '&le; 7 hari', H('B04-B05.html'), true)
      + sbox('danger', late, 'Terlambat', 'Dokumen onboarding belum lengkap', 'exclamation-octagon', 'Lewat tenggat', H('B03.html'))
      + sbox('success', ob.length, 'Proses aktif', `Onboarding berjalan &middot; ${follow} perlu tindak lanjut`, 'arrow-repeat', 'Berjalan', H('B03.html'));

    // ---- 2. kehadiran: hari kerja terakhir yang punya data (angka sama dengan chart tren) ----
    let rec = null;
    for (let i = 0; i < 5 && !rec; i++) {
      const x = new Date(Date.UTC(TODAY.y, TODAY.m - 1, TODAY.d - i)), y = x.getUTCFullYear(), m = x.getUTCMonth() + 1, d = x.getUTCDate(), r = getDay(y, m, d);
      if (r) rec = { r, i, date: dateKey(y, m, d), label: `${DAYS[x.getUTCDay()]}, ${d} ${SHORT[m - 1]}` };
    }
    const r = rec ? rec.r : { tepat: 0, terlambat: 0, cuti: 0, darurat: 0, sakit: 0, alpha: 0 };
    $('attTitle').textContent = !rec || rec.i === 0 ? 'Kehadiran hari ini' : `Kehadiran ${rec.label}`;
    const ib = (c, ic, l, v, s) => `<div class="col-6"><a href="${rec ? rekapHref('hari', rec.date, s) : '#'}" class="info-box mb-0 text-reset text-decoration-none"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${ic}"></i></span><div class="info-box-content"><span class="info-box-text">${l}</span><span class="info-box-number">${v}</span></div></a></div>`;
    $('attBoxes').innerHTML = ib('primary', 'check2-circle', 'Hadir', r.tepat, 'tepat') + ib('warning', 'alarm', 'Terlambat', r.terlambat, 'terlambat')
      + ib('info', 'envelope-paper', 'Izin', r.cuti + r.darurat + r.sakit, 'izin') + ib('danger', 'x-circle', 'Tidak hadir', r.alpha, 'alpha');
    $('attCheck').innerHTML = [['Belum check-out', LD.belumCheckout.length], ['Koreksi absensi belum diverifikasi', LD.koreksi.length], ['Tidak hadir tanpa keterangan', r.alpha]]
      .map(c => `<a href="${H('B08.html')}" class="case-row"><span>${c[0]}</span><span class="badge rounded-pill text-bg-${c[1] ? 'danger' : 'success'}">${c[1]}</span></a>`).join('');

    // ---- 3. pekerjaan saya & agenda ----
    const W = [];
    ob.filter(o => !o.lengkap).forEach(o => W.push({ d: o.tenggat, w: 'Lengkapi dokumen onboarding', who: o.nama, b: 'Lengkapi', h: H('B03.html') }));
    LD.izin.forEach(x => W.push({ d: x.tgl, w: `Verifikasi ${x.jenis.toLowerCase()}`, who: nm(x.emp), b: 'Tinjau', h: H('B09.html') }));
    LD.koreksi.forEach(x => W.push({ d: x.tgl, w: 'Periksa koreksi absensi', who: nm(x.emp), b: 'Periksa', h: H('B08.html') }));
    LD.kontrak.forEach(x => W.push({ d: x.akhir, w: x.jenis === 'Probation' ? 'Tindak lanjut akhir probation' : `Tindak lanjut ${x.jenis.toLowerCase()} berakhir`, who: nm(x.emp), b: 'Tindak lanjuti', h: H('B04-B05.html') }));
    W.sort((a, b) => a.d.localeCompare(b.d));
    $('hTaskCount').textContent = `${W.length} pekerjaan terbuka`;
    $('hTasks').innerHTML = W.slice(0, 5).map(x => { const [c, l] = dueBadge(dayDiff(t, x.d)); return `<tr><td>${x.w}</td><td>${esc(x.who)}</td><td><span class="badge rounded-pill text-bg-${c}">${l}</span></td><td class="text-end"><a href="${x.h}" class="btn btn-sm btn-outline-primary">${x.b}</a></td></tr>`; }).join('');

    const A = [];
    ob.filter(o => o.mulai >= t).forEach(o => A.push({ d: o.mulai, c: 'success', t: 'Karyawan mulai bekerja', s: `${o.nama} &middot; ${o.divisi}`, h: H('B03.html') }));
    LD.kontrak.forEach(k => A.push({ d: k.akhir, c: k.jenis === 'Probation' ? 'warning' : 'danger', t: k.jenis === 'Probation' ? 'Akhir probation' : `${k.jenis} berakhir`, s: `${nm(k.emp)} &middot; ${LD.emp[k.emp].div}`, h: H('B04-B05.html') }));
    const ag = A.filter(a => a.d >= t).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 4);
    $('hAgenda').innerHTML = ag.length ? ag.map(a => { const [, m, d] = a.d.split('-'); return `<a class="agenda-item text-reset text-decoration-none" href="${a.h}"><div class="agenda-date c-${a.c}"><b>${+d}</b>${SHORT[m - 1]}</div><div><div class="fw-semibold">${a.t}</div><div class="text-secondary small">${a.s}</div></div></a>`; }).join('')
      : '<div class="small text-secondary">Tidak ada agenda dalam waktu dekat.</div>';

    // ---- 4a. career path ----
    $('hCq1').textContent = km.prev[0].slice(0, 2);
    $('hCq2').textContent = km.prev[1].slice(0, 2);
    const C = Object.keys(LD.emp).map(id => ({ id, ...careerOf(id) })).filter(x => x.sig);
    $('hCareer').innerHTML = C.length ? C.map(x => {
      const e = LD.emp[x.id], [c, l] = SIG[x.sig];
      return `<tr><td class="fw-semibold">${esc(e.n)}<div class="small text-secondary fw-normal">${esc(e.div)} &middot; ${esc(e.s)}</div></td><td>${esc(e.j)}<div class="small text-secondary"><i class="bi bi-arrow-right-short"></i>${esc(e.next)}</div></td><td class="text-center">${r1(x.a[0])}</td><td class="text-center">${r1(x.a[1])}</td><td><span class="badge rounded-pill text-bg-${c}">${l}</span></td><td class="text-end"><a href="${H('B11.html')}#karier-${x.id}" class="btn btn-sm btn-outline-primary">Proses</a></td></tr>`;
    }).join('') : '<tr><td colspan="6" class="text-center text-secondary py-3">Belum ada karyawan yang memenuhi dasar usulan.</td></tr>';
    $('hCareerNote').innerHTML = `Dasar usulan: nilai KPI &ge; ${km.ok} (promosi) atau &lt; ${km.ok} (evaluasi) pada ${km.prev.join(' &amp; ')} berturut-turut.`;

    // ---- 4b. talent pool ----
    const P = LD.pool.map(p => ({ ...p, vac: LD.vac.find(v => v.posisi === p.minat), sisa: dayDiff(t, p.exp) }));
    const nMatch = P.filter(p => p.vac).length, nExp = P.filter(p => p.sisa <= 30).length;
    $('hPoolStats').innerHTML = `
      <div class="col-4"><div class="fs-4 fw-bold lh-1">${P.length}</div><div class="small text-secondary">Dalam pool</div></div>
      <div class="col-4"><div class="fs-4 fw-bold lh-1 text-success">${nMatch}</div><div class="small text-secondary">Cocok lowongan</div></div>
      <div class="col-4"><div class="fs-4 fw-bold lh-1 text-${nExp ? 'danger' : 'secondary'}">${nExp}</div><div class="small text-secondary">Segera kedaluwarsa</div></div>`;
    $('hPoolList').innerHTML = P.slice().sort((a, b) => (!!b.vac - !!a.vac) || b.skor - a.skor).slice(0, 4).map(p => {
      const go = p.vac && p.st === 'Tersedia';
      return `<div class="d-flex align-items-center justify-content-between gap-2 py-2 border-top">
        <div><div class="fw-semibold">${esc(p.n)} <span class="badge rounded-pill text-bg-light border text-secondary fw-normal">${p.skor}</span></div>
          <div class="small text-secondary">${esc(p.minat)}${p.vac ? ` &middot; <span class="text-success">cocok ${p.vac.id}</span>` : ''}${p.sisa <= 30 ? ` &middot; <span class="text-danger">${p.sisa} hari lagi</span>` : ''}</div></div>
        <a href="${H('B11.html')}#talent-${p.id}" class="btn btn-sm ${go ? 'btn-primary' : 'btn-outline-primary'} text-nowrap">${go ? 'Hubungi' : p.st}</a></div>`;
    }).join('');
  }

  // ===== EVENT: GANTI PERIODE / MINGGU =====
  function onPeriodChange() {
    if (state.y === TODAY.y && state.m > TODAY.m) state.m = TODAY.m;
    state.followMonth = state.y === TODAY.y && state.m === TODAY.m;
    state.followWeek = state.followMonth;
    weeks = getWeeks(state.y, state.m);
    state.week = state.followMonth ? currentWeekIdx(weeks) : 0;
    renderAll();
  }
  el.tahun.addEventListener('change', () => { state.y = +el.tahun.value; onPeriodChange(); });
  el.bulan.addEventListener('change', () => { state.m = +el.bulan.value; onPeriodChange(); });
  el.minggu.addEventListener('change', () => {
    state.week = +el.minggu.value;
    state.followWeek = state.followMonth && weeks[state.week].key === mondayKey(TODAY.y, TODAY.m, TODAY.d);
    renderWeek();
  });

  // ===== JAM BERJALAN + RESET OTOMATIS =====
  // Tiap detik jam diperbarui. Saat tanggal berganti: data hari baru dimuat,
  // dan tiap hari Senin tampilan minggu berjalan pindah ke minggu baru (data tidak menumpuk).
  function tick() {
    const prev = TODAY;
    TODAY = nowWIB();
    updateClock();
    if (num(TODAY.y, TODAY.m, TODAY.d) === num(prev.y, prev.m, prev.d)) return;

    if (mondayKey(TODAY.y, TODAY.m, TODAY.d) !== mondayKey(prev.y, prev.m, prev.d)) state.followWeek = true;
    if (state.followMonth) { state.y = TODAY.y; state.m = TODAY.m; }
    weeks = getWeeks(state.y, state.m);
    if (state.followMonth && state.followWeek) state.week = currentWeekIdx(weeks);
    renderAll();
    renderWork();
  }

  // ===== START =====
  updateClock();
  renderAll();
  renderWork();
  setInterval(tick, 1000);
})();

// =========================================================
//  DASHBOARD KADIV LAIN (Paket D) - index.html saat role = kadiv
//  Isi mengikuti flowchart D-01 s.d. D-09:
//    D-01 status permintaan SDM saya        D-02 pelamar perlu masukan & tugas PIC
//    D-03 izin/lembur staf menunggu keputusan  D-04 progres KPI divisi
//    D-05 status warning letter yang diajukan  D-06 SP ditolak karyawan (pendapat diminta)
//    D-07 pelatihan bawahan menunggu keputusan D-08 resign bawahan (verifikasi tahap 1)
//    D-09 kasus khusus, tidak tampil di dashboard (menu sendiri di sidebar)
//  Karyawan & KPI diambil dari LEAP_DATA (sama dengan dashboard HRD). Data lain = CONTOH (divisi Pendidikan, Kadiv Momo).
//  Ganti objek di bagian DATA dengan data asli (API). Halaman tindakan: kadiv/D01.html ... D09.html
// =========================================================
(function initKadivDashboard() {
  'use strict';
  if (!document.getElementById('kadivDash') || document.documentElement.dataset.role !== 'kadiv') return;

  // ---------------- HELPER ----------------
  const $ = id => document.getElementById(id);
  const U = p => (window.LEAP ? window.LEAP.url(p) : p);
  const D = (n, hash) => U(`kadiv/D${String(n).padStart(2, '0')}.html`) + (hash ? '#' + hash : '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const rp = n => 'Rp ' + (+n || 0).toLocaleString('id-ID');
  const r1 = n => Math.round(n * 10) / 10;
  const num = n => (n == null ? '-' : String(r1(n)).replace('.', ','));
  const mm = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  const jam = n => num(n) + ' jam';
  const dd = (a, b) => Math.round((Date.parse(b.slice(0, 10) + 'T00:00:00Z') - Date.parse(a.slice(0, 10) + 'T00:00:00Z')) / 864e5);
  function addMonths(d, n) {
    const [y, m, t] = d.split('-').map(Number), x = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
    x.setUTCDate(Math.min(t, last));
    return x.toISOString().slice(0, 10);
  }
  // Tanggal & jam WIB
  const dayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
  const dLong = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tLong = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const TODAY = dayISO.format(new Date());   // "YYYY-MM-DD"

  const ROLE = (window.LEAP && window.LEAP.ROLE) || {};
  const ME = ROLE.nama || 'Momo';
  const DIVISI = ROLE.divisi || 'Pendidikan';

  // ---------------- DATA CONTOH [API] ----------------
  // Staf divisi & KPI: dari LEAP_DATA (hanya divisi milik Kadiv yang login)
  const EMP = Object.fromEntries(Object.entries(LEAP_DATA.emp).filter(([, e]) => e.div === DIVISI));
  const KPI = LEAP_DATA.kpi;

  // D-03 izin / cuti / lembur yang menunggu keputusan Kadiv
  const IZIN = [
    { id: 'IZN-0101', emp: 'E09', jenis: 'Izin Lembur', tgl: '2026-12-08', mulai: '16:00', selesai: '19:00', alasan: 'Pendampingan persiapan olimpiade matematika', lamp: '', at: '2026-12-07T08:40' },
    { id: 'IZN-0102', emp: 'E14', jenis: 'Izin Sakit', tgl: '2026-12-07', mulai: '08:00', selesai: '17:00', alasan: 'Demam dan flu', lamp: 'surat_dokter.pdf', at: '2026-12-07T07:15' },
    { id: 'IZN-0103', emp: 'E07', jenis: 'Izin Sesuai UU', tgl: '2026-12-07', mulai: '08:00', selesai: '17:00', alasan: 'Duka keluarga (ayah mertua meninggal)', lamp: '', at: '2026-12-07T06:50' }
  ];

  // D-07 pelatihan / sertifikasi bawahan yang menunggu keputusan Kadiv
  const PEL = [
    { id: 'PLT-0105', emp: 'E07', oleh: 'Karyawan', nama: 'Asesmen Diagnostik Kurikulum Merdeka', org: 'Kemdikbud', format: 'Online', tgl: '2026-12-15', jam: '08:00-12:00', jamKerja: true, biaya: 350000, skema: 'Parsial', at: '2026-12-03T14:10' },
    { id: 'PLT-0106', emp: 'E09', oleh: 'PIC', nama: 'Pembinaan Olimpiade Matematika Nasional', org: 'Klinik Olimpiade Indonesia', format: 'Offline', tgl: '2027-01-09', jam: '08:00-15:00', jamKerja: false, biaya: 1200000, skema: 'Full Subsidi', at: '2026-12-04T10:00' }
  ];

  // D-08 resign bawahan menunggu verifikasi tahap 1. Notice: Tetap 3 bulan, PBJ / Freelance / Magang 1 bulan (notula)
  const NOTICE = { 'Full Time': 3, 'Part Time': 3, PBJ: 1, Freelance: 1, Magang: 1 };
  const RES = [
    { id: 'OFF-0101', emp: 'E13', aju: '2026-12-04', alasan: 'Fokus menyelesaikan studi S2', surat: 'Surat_Resign_Yeji.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-yeji' }
  ];

  // D-01 permintaan karyawan baru yang saya ajukan (hasil approval budget/posisi dari C-01)
  const SDM_ST = { 'Menunggu Approval': ['Menunggu approval', 'warning'], Revisi: ['Perlu revisi', 'info'], Disetujui: ['Disetujui · lowongan dibuka', 'success'], Ditolak: ['Ditolak', 'danger'] };
  const SDM = [
    { id: 'PSDM-0021', posisi: 'Guru Bahasa Inggris', jumlah: 2, tipe: 'Part Time', tgl: '2026-12-03', status: 'Menunggu Approval', cat: '' },
    { id: 'PSDM-0013', posisi: 'Tutor Sains', jumlah: 1, tipe: 'Freelance', tgl: '2026-11-18', status: 'Revisi', cat: 'Lengkapi detail tes skill dan kriteria pengalaman mengajar.' },
    { id: 'PSDM-0011', posisi: 'Asisten Pengajar', jumlah: 1, tipe: 'Magang', tgl: '2026-11-02', status: 'Disetujui', cat: '' }
  ];

  // D-05 warning letter yang saya ajukan (status mengikuti b10.js) + D-06
  const SP_ST = {
    kadiv: ['Ditinjau Kadiv HRD', 'secondary'], tolak_kadiv: ['Tidak disetujui Kadiv HRD', 'dark'],
    terbitkan: ['Disetujui, sedang diterbitkan HR', 'primary'], masa: ['Disetujui, sedang diterbitkan HR', 'primary'],
    resp: ['Menunggu respon karyawan', 'info'], diskusi: ['Ditolak karyawan · pendapat Anda diminta', 'warning'],
    kepala: ['Menunggu keputusan Kepala Leap', 'secondary'], berlaku: ['Berlaku', 'success'], batal: ['Dibatalkan', 'dark']
  };
  const SP = [
    { id: 'PSP-0004', emp: 'E07', jenis: 'SP', kat: 'SP2', no: 'SP2/013/HRD/XI/2026', at: '2026-11-20', st: 'diskusi', tolakAt: '2026-11-26T10:30' },
    { id: 'PSP-0005', emp: 'E13', jenis: 'SKPK', kat: '', no: '', at: '2026-12-02', st: 'terbitkan' },
    { id: 'PSP-0007', emp: 'E07', jenis: 'SP', kat: 'SP1', no: 'SP1/006/HRD/VI/2026', at: '2026-06-10', st: 'berlaku', akhir: '2026-12-18' }
  ];

  // D-02 pelamar untuk divisi ini. st: pic = jadwal saya sebagai PIC, masukan = hasil seleksi siap, saya beri masukan,
  //       proses = masih diseleksi PIC lain, kirim = masukan sudah saya kirim ke Kadiv HRD
  const SEL_ST = { pic: ['Jadwal Anda sebagai PIC', 'warning'], masukan: ['Perlu masukan Anda', 'primary'], proses: ['Dalam seleksi', 'secondary'], kirim: ['Masukan terkirim', 'success'] };
  const SEL = [
    { id: 'PSDM-0019-0', nama: 'Stella', posisi: 'Guru Matematika', tahap: 'Interview manajemen', pic: [ME], st: 'pic', jadwal: '2026-12-09T10:00' },
    { id: 'PSDM-0019-1', nama: 'Ahyeon', posisi: 'Guru Matematika', tahap: 'Interview manajemen', pic: [ME, 'Karina'], st: 'masukan', at: '2026-12-04T13:00' },
    { id: 'PSDM-0019-2', nama: 'Ian', posisi: 'Guru Matematika', tahap: 'Interview awal', pic: ['Karina'], st: 'masukan', at: '2026-12-03T10:00' },
    { id: 'PSDM-0011-0', nama: 'Rami', posisi: 'Asisten Pengajar', tahap: 'Tes skill online', pic: ['Ningning'], st: 'proses' },
    { id: 'PSDM-0011-1', nama: 'Rora', posisi: 'Asisten Pengajar', tahap: 'Interview awal', pic: ['Winter'], st: 'kirim', at: '2026-12-01T15:00', rek: 'Direkomendasikan diterima' }
  ];

  // D-04 KPI: [self-assessment, nilai Kadiv] skala 100. null = belum diisi (data ada di LEAP_DATA.kpi)
  const KPI_OK = LEAP_DATA.kpiMeta.ok;     // ambang "memenuhi kriteria" (CONTOH)
  const PER = LEAP_DATA.kpiMeta.per, PREV = LEAP_DATA.kpiMeta.prev, TENGGAT = '2026-12-18';

  // ---------------- TURUNAN ----------------
  const n = id => EMP[id].n;
  const ids = Object.keys(EMP);
  const avg = p => (p && p[0] != null && p[1] != null ? (p[0] + p[1]) / 2 : null);
  const kpiSelf = ids.filter(i => KPI[i][PER][0] != null).length;
  const kpiDone = ids.filter(i => KPI[i][PER][1] != null).length;
  const kpiSiap = ids.filter(i => KPI[i][PER][0] != null && KPI[i][PER][1] == null).length;
  const diskusi = SP.filter(s => s.st === 'diskusi');
  const selMasukan = SEL.filter(s => s.st === 'masukan').length;
  const selPic = SEL.filter(s => s.st === 'pic').length;
  const sdmRevisi = SDM.filter(s => s.status === 'Revisi').length;
  const inbox = IZIN.length + PEL.length + RES.length;

  // ---------------- HEADER & JAM ----------------
  $('kDivisi').textContent = 'Divisi ' + DIVISI;
  function clock() { const now = new Date(); $('kLiveDate').textContent = dLong.format(now); $('kLiveTime').textContent = tLong.format(now); }
  clock();
  setInterval(clock, 1000);

  // ---------------- 1. KOTAK PRIORITAS ----------------
  const sbox = (c, val, t, sub, icon, badge, href, dark) => `
    <div class="col-12 col-sm-6 col-xl-3">
      <div class="small-box text-bg-${c} h-100 mb-0">
        <div class="inner"><h3>${val}</h3><p class="mb-1 fw-semibold">${t}</p><small>${sub}</small></div>
        <i class="bi bi-${icon} sb-watermark"></i>
        <span class="badge rounded-pill sb-badge">${badge}</span>
        <a href="${href}" class="small-box-footer ${dark ? 'link-dark' : 'link-light'} link-underline-opacity-0 link-underline-opacity-50-hover">Lihat detail <i class="bi bi-arrow-right-circle ms-1"></i></a>
      </div>
    </div>`;
  const sisaKpi = dd(TODAY, TENGGAT);
  $('kBoxes').innerHTML =
    sbox('primary', inbox, 'Menunggu persetujuan Anda', `${IZIN.length} izin/lembur · ${PEL.length} pelatihan · ${RES.length} resign`, 'inbox', 'Perlu tindakan', '#kotak-persetujuan')
    + sbox('warning', selMasukan, 'Pelamar perlu masukan', `${selPic} jadwal Anda sebagai PIC penilai`, 'people', 'Rekrutmen', D(2), true)
    + sbox('success', kpiSiap, 'KPI siap Anda nilai', `Self-assessment masuk · ${PER}`, 'graph-up', sisaKpi >= 0 ? `Tenggat ${sisaKpi} hari lagi` : 'Lewat tenggat', D(4))
    + sbox('danger', diskusi.length, 'SP perlu pendapat Anda', 'Ditolak karyawan · diskusi internal', 'chat-square-text', 'Diskusi', D(6));

  // ---------------- 2. KOTAK PERSETUJUAN ----------------
  const JC = { 'Izin Lembur': 'primary', 'Izin Sakit': 'info', 'Izin Sesuai UU': 'secondary' };
  function dampak(r) {   // sama dengan aturan b09.js
    if (r.jenis === 'Izin Lembur') return `+${jam((mm(r.selesai) - mm(r.mulai)) / 60)} masuk tabungan jam`;
    if (r.jenis === 'Izin Sakit') return r.lamp ? 'Ada surat dokter: tidak memotong cuti / jam kerja' : '<span class="text-danger">Tanpa surat dokter: jadi utang 8 jam</span>';
    return 'Tidak memotong cuti / jam kerja';
  }
  const who = (id, sub) => `<div class="fw-semibold">${esc(n(id))}</div><div class="small text-secondary">${sub}</div>`;
  const TABS = {
    izin: {
      t: 'Izin &amp; Lembur', i: 'calendar-check', rows: IZIN,
      head: '<tr><th>Karyawan</th><th>Jenis</th><th>Tanggal &amp; jam</th><th>Alasan</th><th>Dampak jika disetujui</th><th class="text-end">Aksi</th></tr>',
      row: r => `<tr><td>${who(r.emp, `${r.id} · diajukan ${ft(r.at)}`)}</td>
        <td><span class="badge rounded-pill text-bg-${JC[r.jenis]}">${r.jenis}</span></td>
        <td class="text-nowrap">${fd(r.tgl)}<div class="small text-secondary">${r.mulai}-${r.selesai}</div></td>
        <td>${esc(r.alasan)}${r.lamp ? `<div class="small text-secondary"><i class="bi bi-paperclip"></i> ${esc(r.lamp)}</div>` : ''}</td>
        <td class="small">${dampak(r)}</td>
        <td class="text-end"><a class="btn btn-sm btn-primary" href="${D(3, 'detail-' + r.id)}">Tinjau</a></td></tr>`,
      note: 'Pilih Disetujui, Direvisi, atau Ditolak beserta catatan. Yang disetujui diteruskan ke verifikasi final HR; yang ditolak, jadwal kerja tetap normal.'
    },
    pel: {
      t: 'Pelatihan', i: 'mortarboard', rows: PEL,
      head: '<tr><th>Karyawan</th><th>Pelatihan</th><th>Jadwal</th><th>Biaya &amp; skema</th><th>Jam kerja</th><th class="text-end">Aksi</th></tr>',
      row: r => `<tr><td>${who(r.emp, `${r.id} · diajukan ${r.oleh === 'PIC' ? 'PIC' : 'karyawan'}`)}</td>
        <td><div class="fw-semibold">${esc(r.nama)}</div><div class="small text-secondary">${esc(r.org)} · ${r.format}</div></td>
        <td class="text-nowrap">${fd(r.tgl)}<div class="small text-secondary">${r.jam}</div></td>
        <td class="text-nowrap">${rp(r.biaya)}<div class="small text-secondary">${esc(r.skema)}</div></td>
        <td>${r.jamKerja ? '<span class="badge rounded-pill text-bg-warning">Di jam kerja</span>' : '<span class="badge rounded-pill text-bg-success">Di luar jam kerja</span>'}</td>
        <td class="text-end"><a class="btn btn-sm btn-primary" href="${D(7, 'detail-' + r.id)}">Tinjau</a></td></tr>`,
      note: 'Tinjau relevansi dengan divisi, skema pembiayaan, dan dampak jam kerja. Pelatihan di jam kerja yang tidak relevan bisa dihitung sebagai utang jam. Yang disetujui diteruskan ke approval final HR.'
    },
    res: {
      t: 'Resign', i: 'person-dash', rows: RES,
      head: '<tr><th>Karyawan</th><th>Status kerja</th><th>Diajukan</th><th>Notice</th><th>Berkas</th><th class="text-end">Aksi</th></tr>',
      row: r => {
        const e = EMP[r.emp], nb = NOTICE[e.s] || 1;
        return `<tr><td>${who(r.emp, `${r.id} · ${esc(e.j)}`)}</td>
          <td><span class="badge rounded-pill text-bg-secondary">${esc(e.s)}</span></td>
          <td class="text-nowrap">${fd(r.aju)}<div class="small text-secondary">${esc(r.alasan)}</div></td>
          <td class="text-nowrap">${nb} bulan<div class="small text-secondary">Last Day min. ${fd(addMonths(r.aju, nb))}</div></td>
          <td class="small"><div><i class="bi bi-paperclip"></i> ${esc(r.surat)}</div><a href="${esc(r.delegasi)}" target="_blank" rel="noopener">Delegasi &amp; serah terima <i class="bi bi-box-arrow-up-right"></i></a></td>
          <td class="text-end"><a class="btn btn-sm btn-primary text-nowrap" href="${D(8, 'detail-' + r.id)}">Verifikasi tahap 1</a></td></tr>`;
      },
      note: 'Periksa kelayakan delegasi pekerjaan. Jika belum layak, kembalikan ke karyawan. Jika layak, tunjuk pengganti dan picu permintaan SDM pengganti; verifikasi tahap 2 dilanjutkan HR.'
    }
  };
  let tab = Object.keys(TABS).find(k => TABS[k].rows.length) || 'izin';
  function renderInbox() {
    $('kTabs').innerHTML = Object.keys(TABS).map(k => {
      const x = TABS[k];
      return `<li class="nav-item"><a class="nav-link ${k === tab ? 'active' : ''}" href="#" data-ktab="${k}"><i class="bi bi-${x.i} me-1"></i>${x.t}${x.rows.length ? ` <span class="badge rounded-pill text-bg-danger ms-1">${x.rows.length}</span>` : ''}</a></li>`;
    }).join('');
    const x = TABS[tab];
    $('kInboxHead').innerHTML = x.head;
    $('kInboxBody').innerHTML = x.rows.length ? x.rows.map(x.row).join('')
      : '<tr><td colspan="6" class="text-center text-secondary py-4"><i class="bi bi-check-circle me-1"></i>Tidak ada pengajuan yang menunggu keputusan Anda.</td></tr>';
    $('kInboxNote').textContent = x.note;
  }
  $('kTabs').addEventListener('click', e => {
    const a = e.target.closest('[data-ktab]');
    if (!a) return;
    e.preventDefault(); tab = a.dataset.ktab; renderInbox();
  });
  renderInbox();

  // ---------------- 3. STATUS PENGAJUAN SAYA ----------------
  $('kReqTools').innerHTML = `<a href="${D(1)}" class="btn btn-sm btn-outline-primary"><i class="bi bi-plus-lg me-1"></i>Permintaan SDM</a>
    <a href="${D(5)}" class="btn btn-sm btn-outline-danger"><i class="bi bi-envelope-exclamation me-1"></i>Warning letter</a>`;
  $('kSdm').innerHTML = SDM.length ? SDM.map(r => {
    const [t, c] = SDM_ST[r.status], rev = r.status === 'Revisi';
    return `<tr><td class="fw-semibold text-nowrap">${r.id}</td>
      <td>${esc(r.posisi)}<div class="small text-secondary">${esc(r.tipe)}</div></td>
      <td class="text-center">${r.jumlah}</td><td class="text-nowrap">${fd(r.tgl)}</td>
      <td><span class="badge rounded-pill text-bg-${c}">${t}</span>${r.cat ? `<div class="small text-secondary mt-1">${esc(r.cat)}</div>` : ''}</td>
      <td class="text-end"><a class="btn btn-sm ${rev ? 'btn-primary' : 'btn-outline-primary'}" href="${D(1, 'detail-' + r.id)}">${rev ? 'Revisi' : 'Detail'}</a></td></tr>`;
  }).join('') : '<tr><td colspan="6" class="text-center text-secondary py-3">Belum ada permintaan.</td></tr>';

  $('kSp').innerHTML = SP.length ? SP.map(r => {
    let [t, c] = SP_ST[r.st];
    if (r.st === 'berlaku' && r.akhir) t = r.akhir >= TODAY ? `Berlaku s.d. ${fd(r.akhir)}` : 'Kadaluarsa';
    const jenis = r.jenis === 'SP' ? `<span class="badge rounded-pill text-bg-${r.kat === 'SP1' ? 'warning' : r.kat === 'SP2' ? 'danger' : 'dark'}">${esc(r.kat || 'SP')}</span>` : '<span class="badge rounded-pill text-bg-info">Keberatan / Penghentian</span>';
    const act = r.st === 'diskusi';
    return `<tr><td class="fw-semibold text-nowrap">${r.id}</td>
      <td>${esc(n(r.emp))}<div class="small text-secondary">${esc(EMP[r.emp].s)}</div></td>
      <td>${jenis}${r.no ? `<div class="small text-secondary text-nowrap">${esc(r.no)}</div>` : ''}</td>
      <td class="text-nowrap">${fd(r.at)}</td>
      <td><span class="badge rounded-pill text-bg-${c}">${t}</span></td>
      <td class="text-end">${act
        ? `<a class="btn btn-sm btn-warning text-nowrap" href="${D(6, 'detail-' + r.id)}">Beri pendapat</a>`
        : `<a class="btn btn-sm btn-outline-primary" href="${D(5, 'detail-' + r.id)}">Detail</a>`}</td></tr>`;
  }).join('') : '<tr><td colspan="6" class="text-center text-secondary py-3">Belum ada pengajuan warning letter.</td></tr>';

  // ---------------- AGENDA ----------------
  const AG = [];
  SEL.filter(s => s.st === 'pic').forEach(s => AG.push({ tgl: s.jadwal, c: 'warning', t: `${s.tahap} (Anda PIC)`, s: `${s.nama} · ${s.posisi} · ${s.jadwal.slice(11, 16)}`, h: D(2, 'pelamar-' + s.id) }));
  AG.push({ tgl: TENGGAT, c: 'danger', t: `Tenggat penilaian KPI ${PER}`, s: `${ids.length - kpiDone} staf belum Anda nilai`, h: D(4) });
  SP.filter(s => s.st === 'berlaku' && s.akhir).forEach(s => AG.push({ tgl: s.akhir, c: 'success', t: `Masa berlaku ${s.kat} berakhir`, s: `${n(s.emp)} · ${s.no}`, h: D(5, 'detail-' + s.id) }));
  RES.forEach(r => AG.push({ tgl: addMonths(r.aju, NOTICE[EMP[r.emp].s] || 1), c: 'warning', t: 'Last Day paling cepat (notice)', s: `${n(r.emp)} · ${EMP[r.emp].s}`, h: D(8, 'detail-' + r.id) }));
  PEL.filter(p => p.jamKerja).forEach(p => AG.push({ tgl: p.tgl, c: 'success', t: 'Pelatihan di jam kerja (jika disetujui)', s: `${n(p.emp)} · ${p.jam}`, h: D(7, 'detail-' + p.id) }));
  const agenda = AG.filter(a => a.tgl.slice(0, 10) >= TODAY).sort((a, b) => a.tgl.localeCompare(b.tgl)).slice(0, 5);
  $('kAgenda').innerHTML = agenda.length ? agenda.map(a => {
    const [, m, d] = a.tgl.slice(0, 10).split('-'), x = dd(TODAY, a.tgl);
    return `<a class="agenda-item" href="${a.h}"><div class="agenda-date c-${a.c}"><b>${+d}</b>${BLN[m - 1]}</div>
      <div><div class="fw-semibold">${esc(a.t)}</div><div class="text-secondary small">${esc(a.s)} · ${x === 0 ? 'hari ini' : x === 1 ? 'besok' : `${x} hari lagi`}</div></div></a>`;
  }).join('') : '<div class="small text-secondary">Tidak ada agenda dalam waktu dekat.</div>';

  // ---------------- 4a. REKRUTMEN DIVISI (D-02) ----------------
  $('kSelTools').innerHTML = `<a href="${D(2)}" class="small text-decoration-none">Lihat semua</a>`;
  $('kSel').innerHTML = SEL.length ? SEL.map(s => {
    const [t, c] = SEL_ST[s.st];
    const pics = s.pic.map(p => p === ME
      ? '<span class="badge rounded-pill text-bg-primary me-1">Anda</span>'
      : `<span class="badge rounded-pill text-bg-light border text-secondary me-1">${esc(p)}</span>`).join('');
    const sub = s.st === 'pic' ? `Jadwal ${ft(s.jadwal)}` : s.st === 'masukan' ? `Seleksi selesai ${fd(s.at)}` : s.st === 'kirim' ? esc(s.rek) : '';
    const btn = s.st === 'pic' ? ['btn-primary', 'Isi catatan'] : s.st === 'masukan' ? ['btn-primary', 'Beri masukan'] : ['btn-outline-primary', 'Detail'];
    return `<tr><td><div class="fw-semibold">${esc(s.nama)}</div><div class="small text-secondary">${esc(s.posisi)}</div></td>
      <td class="small">${esc(s.tahap)}</td><td>${pics}</td>
      <td><span class="badge rounded-pill text-bg-${c}">${t}</span>${sub ? `<div class="small text-secondary mt-1">${sub}</div>` : ''}</td>
      <td class="text-end"><a class="btn btn-sm ${btn[0]} text-nowrap" href="${D(2, 'pelamar-' + s.id)}">${btn[1]}</a></td></tr>`;
  }).join('') : '<tr><td colspan="5" class="text-center text-secondary py-3">Belum ada pelamar untuk divisi ini.</td></tr>';

  // ---------------- 4b. KPI DIVISI (D-04) ----------------
  $('kKpiTitle').textContent = `KPI divisi · ${PER}`;
  $('kKpiTools').innerHTML = `<a href="${D(4)}" class="small text-decoration-none">Nilai bawahan</a>`;
  const bar = (label, a, b, cls, sub) => `
    <div class="d-flex justify-content-between small mb-1"><span>${label}</span><b>${a}/${b}</b></div>
    <div class="progress b06-bar mb-1" role="progressbar" aria-label="${label}" aria-valuenow="${a}" aria-valuemin="0" aria-valuemax="${b}"><div class="progress-bar ${cls}" style="width:${b ? a / b * 100 : 0}%"></div></div>
    <div class="small text-secondary mb-3">${sub}</div>`;
  $('kKpiProg').innerHTML =
    bar('Self-assessment staf', kpiSelf, ids.length, 'bg-info', `${ids.length - kpiSelf} staf belum mengisi`)
    + bar('Penilaian Anda', kpiDone, ids.length, 'bg-primary', `${kpiSiap} siap dinilai · tenggat ${fd(TENGGAT)}`);

  const last = PREV[PREV.length - 1];
  $('kKpiChartLabel').textContent = `Rata-rata ${last} (periode lengkap terakhir) · batas OK ${KPI_OK}`;
  if (typeof Chart !== 'undefined') {
    Chart.defaults.font.family = "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = '#6c757d';
    const vals = ids.map(i => r1(avg(KPI[i][last]) ?? 0));
    new Chart($('kKpiChart'), {
      type: 'bar',
      data: {
        labels: ids.map(n),
        datasets: [{ label: `Rata-rata ${last}`, data: vals, backgroundColor: vals.map(v => (v >= KPI_OK ? '#198754' : '#dc3545')), borderRadius: 4, barPercentage: 0.6 }]
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${num(c.parsed.x)} / 100` } } },
        scales: { x: { min: 0, max: 100, grid: { color: '#eef0f3' }, border: { display: false } }, y: { grid: { display: false }, border: { display: false } } }
      }
    });
  }
  // Penanda 2 periode berturut-turut (dasar pengajuan promosi / demosi menurut notula)
  const flags = ids.map(i => {
    const a = PREV.map(p => avg(KPI[i][p]));
    if (a.some(v => v == null)) return null;
    if (a.every(v => v >= KPI_OK)) return [i, 'success', 'Memenuhi 2x berturut-turut'];
    if (a.every(v => v < KPI_OK)) return [i, 'danger', 'Kurang memenuhi 2x berturut-turut'];
    return null;
  }).filter(Boolean);
  $('kKpiFlag').innerHTML = flags.length
    ? `<div class="small fw-semibold text-secondary mb-1">Penanda ${PREV.join(' &amp; ')}</div>` + flags.map(([i, c, t]) =>
      `<div class="k-flag"><span>${esc(n(i))}</span><span class="badge rounded-pill text-bg-${c}">${t}</span></div>`).join('')
    : '';

  // ---------------- 5. CAREER PATH STAF ----------------
  $('kCareerSub').textContent = `Usulan mengacu KPI ${PREV.join(' & ')}`;
  $('kCq1').textContent = PREV[0].slice(0, 2);
  $('kCq2').textContent = PREV[1].slice(0, 2);
  $('kCareer').innerHTML = ids.map(i => {
    const a = PREV.map(p => avg(KPI[i][p]));
    const sig = a.some(v => v == null) ? null : a.every(v => v >= KPI_OK) ? 'up' : a.every(v => v < KPI_OK) ? 'down' : null;
    const s = sig === 'up' ? ['success', 'Layak diusulkan promosi'] : sig === 'down' ? ['danger', 'Perlu evaluasi'] : ['secondary', 'Dipantau'];
    return `<tr><td class="fw-semibold">${esc(n(i))}<div class="small text-secondary fw-normal">${esc(EMP[i].s)}</div></td>
      <td>${esc(EMP[i].j)}<div class="small text-secondary"><i class="bi bi-arrow-right-short"></i>${esc(EMP[i].next)}</div></td>
      <td class="text-center">${num(a[0])}</td><td class="text-center">${num(a[1])}</td>
      <td><span class="badge rounded-pill text-bg-${s[0]}">${s[1]}</span></td>
      <td class="text-end">${sig ? `<a class="btn btn-sm btn-primary text-nowrap" href="${D(4, 'karier-' + i)}">${sig === 'up' ? 'Ajukan promosi' : 'Ajukan evaluasi'}</a>` : ''}</td></tr>`;
  }).join('');

  // ---------------- ANGKA DI MENU SIDEBAR ----------------
  if (window.setNavBadge) {
    window.setNavBadge('D01.html', sdmRevisi);
    window.setNavBadge('D02.html', selMasukan + selPic);
    window.setNavBadge('D03.html', IZIN.length);
    window.setNavBadge('D04.html', kpiSiap);
    window.setNavBadge('D06.html', diskusi.length);
    window.setNavBadge('D07.html', PEL.length);
    window.setNavBadge('D08.html', RES.length);
  }
})();