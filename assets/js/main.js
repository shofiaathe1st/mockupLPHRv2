// =========================================================
//  Dashboard HRD - Leap Surabaya (AdminLTE 4, light)
//  Buka/tutup sidebar sudah ditangani AdminLTE
//  (data-lte-toggle="sidebar"), tidak perlu fungsi sendiri.
// =========================================================

// ===== Scrollbar sidebar (OverlayScrollbars, seperti demo AdminLTE) =====
document.addEventListener('DOMContentLoaded', function () {
  const sidebarWrapper = document.querySelector('.sidebar-wrapper');
  if (sidebarWrapper && window.OverlayScrollbarsGlobal && window.OverlayScrollbarsGlobal.OverlayScrollbars) {
    window.OverlayScrollbarsGlobal.OverlayScrollbars(sidebarWrapper, {
      scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true }
    });
  }
});

// =========================================================
//  DASHBOARD (hanya jalan di halaman yang punya chart kehadiran)
// =========================================================
(function initDashboard() {
  'use strict';
  if (typeof Chart === 'undefined' || !document.getElementById('attendanceChart')) return;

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
  //  DATA  (CONTOH - dibuat otomatis & tetap untuk tiap tanggal)
  //  GANTI dua fungsi di bawah dengan data asli (API):
  //    getHeadcount(y, m) -> { aktif, lk, pr, full, part, free, magang } | null
  //    getDay(y, m, d)    -> { aktif, tepat, terlambat, cuti, darurat, sakit, alpha } | null
  //  Hari libur/akhir pekan/hari yang belum terjadi = null.
  //  Rekap bulanan dan mingguan otomatis dijumlahkan dari data harian ini.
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
  }

  // ===== START =====
  updateClock();
  renderAll();
  setInterval(tick, 1000);
})();