/* =========================================================
   B-08 Absensi & Geofencing - Staff HRD (AdminLTE 4)
   Mengikuti flowchart B-08 (lane Staff HRD) + C-05 (approval master):
     1. Staff HRD input master jam kerja & lokasi -> diajukan ke Kadiv HRD (C-05)
        (paket C-05 = master jam + lokasi + kalender libur, di-ACC sekaligus)
     2. ACC -> sistem menyimpan master & menerapkannya pada clock-in/out.
        Ditolak -> Staff HRD revisi lalu ajukan ulang. Versi live tetap berlaku sampai versi baru di-ACC.
     3. Sistem merekam jam asli, IP, perangkat, koordinat (Staff HRD tidak bisa mengubah jam asli)
     4. Karyawan terlambat / lupa absen mengisi keterangan di LP
     5. Staff HRD memverifikasi keterangan (cek IP, perangkat, koordinat)
        Setuju -> status "tidak terlambat" tanpa mengubah jam asli. Tolak -> status tetap.
   Semua data di bawah = CONTOH. Ganti EMP / ATT / SEED_* dengan data asli (API).
   Tanggal & jam "sekarang" di prototipe dikunci: TODAY dan NOW.
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const dayName = d => HARI[new Date(d.slice(0, 10) + 'T00:00:00Z').getUTCDay()];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const clone = o => JSON.parse(JSON.stringify(o));
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const mm = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  const ME = 'Coba Akun';   // Staff HRD yang login (ambil dari akun)
  const KADIV = 'Kadiv HRD';
  const TODAY = '2026-11-27'; // contoh; ganti dengan tanggal dari sistem
  const NOW = '09:41';        // contoh; ganti dengan jam dari sistem
  const IPP = '103.28.12.';   // awalan IP kantor (contoh)

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // Jarak dua koordinat (meter), formula Haversine
  function haversine(la1, lo1, la2, lo2) {
    const R = 6371000, r = x => x * Math.PI / 180;
    const a = Math.sin(r(la2 - la1) / 2) ** 2 + Math.cos(r(la1)) * Math.cos(r(la2)) * Math.sin(r(lo2 - lo1) / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)));
  }
  const fm = m => (m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : m + ' m');
  const mapA = (p, t) => `<a href="https://www.google.com/maps?q=${p[0]},${p[1]}" target="_blank" rel="noopener">${t}</a>`;

  // ---------------- DATA CONTOH ----------------
  const OFF = [-7.3295, 112.7915]; // Kantor LEAP (contoh)
  const O = (a, b) => [+(OFF[0] + a).toFixed(6), +(OFF[1] + b).toFixed(6)];
  const HOME = [-7.29, 112.75], BDG = [-6.9175, 107.6191];

  // m = mode kerja, g = grup jam kerja
  const EMP = {
    E01: { n: 'Andi Prasetyo', d: 'IT', m: 'WFO', g: 'G1' },
    E02: { n: 'Siti Aminah', d: 'Finance', m: 'WFO', g: 'G1' },
    E03: { n: 'Budi Santoso', d: 'Marketing', m: 'WFO', g: 'G1' },
    E04: { n: 'Dewi Lestari', d: 'Finance', m: 'WFH', g: 'G1' },
    E05: { n: 'Rizky Pratama', d: 'Marketing', m: 'WFA', g: 'G1' },
    E06: { n: 'Karina', d: 'Human Resource', m: 'WFO', g: 'G1' },
    E07: { n: 'Winter', d: 'Operasional', m: 'WFO', g: 'G5' },
    E08: { n: 'Giselle', d: 'General Affair', m: 'Dinas Luar', g: 'G1' },
    E09: { n: 'Ningning', d: 'IT', m: 'WFO', g: 'G1' },
    E10: { n: 'Jungwon', d: 'Operasional', m: 'Magang', g: 'G4' },
    E11: { n: 'James Kurniawan', d: 'General Affair', m: 'WFO', g: 'G1' },
    E12: { n: 'Pharita Putri', d: 'General Affair', m: 'WFO', g: 'G1' }
  };
  const MODES = ['WFO', 'WFH', 'WFA', 'Dinas Luar', 'Magang'];
  const GEO = ['WFO', 'Dinas Luar', 'Magang']; // mode yang dikunci radius geofence

  // Surat Tugas Dinas Luar (dari GA, hanya dibaca di sini)
  const ST = [{ no: 'ST-0112', emp: 'E08', tgl: '2026-11-27', tujuan: 'Kantor Dinas Pendidikan Jatim', p: [-7.2575, 112.7521], radius: 150 }];

  // Absensi harian: { id, in, out, p: [lat,lng], ip, dev (kosong = sama dengan perangkat terdaftar), izin }
  const A = (id, i, o, p, ip, dev) => ({ id, in: i, out: o, p, ip: ip || IPP + '10', dev: dev || '' });
  const ATT = {
    '2026-11-27': [
      A('E01', '07:58', '', O(.0002, .0001)), A('E02', '08:21', '', O(.0003, -.0002), IPP + '9'), A('E03', '08:05', '', O(-.0001, .0003)),
      A('E04', '08:00', '', HOME, '114.125.8.21'), A('E05', '08:10', '', BDG, '36.72.5.30'), A('E06', '07:50', '', O(.0001, .0001)),
      A('E07', '07:41', '', O(.0004, .0002), '36.85.201.7', 'Vivo Y22'), A('E08', '08:03', '', [-7.2572, 112.7523], '114.125.9.3'),
      { id: 'E09', izin: 'Izin sakit (surat dokter)' }, A('E10', '09:05', '', O(-.0002, .0002)),
      { id: 'E11' }, A('E12', '07:55', '', O(.0021, .0014))
    ],
    '2026-11-26': [
      A('E01', '07:58', '17:02', O(.0002, .0001)), A('E02', '07:59', '17:05', O(.0003, -.0002)), A('E03', '08:02', '', O(-.0001, .0003)),
      A('E04', '08:00', '17:00', HOME, '114.125.8.21'), A('E05', '08:12', '', BDG, '36.72.5.30'), A('E06', '07:45', '17:30', O(.0001, .0001)),
      A('E07', '07:05', '', O(.0004, .0002)), A('E08', '08:00', '17:00', O(.0001, .0002)), A('E09', '08:03', '', O(.0002, .0002)),
      A('E10', '09:00', '16:30', O(-.0002, .0002)), A('E11', '08:30', '17:00', O(.0001, -.0001)), A('E12', '07:58', '17:01', O(.0002, .0003))
    ]
  };

  const SEED_WORK = {
    master: [
      { id: 'G1', nama: 'Staff Kantor', tipe: 'Full Time', mulai: '08:00', selesai: '17:00', hari: [1, 2, 3, 4, 5], window: 15, flex: false },
      { id: 'G2', nama: 'Staff Part Time', tipe: 'Part Time', mulai: '09:00', selesai: '14:00', hari: [1, 2, 3, 4, 5], window: 15, flex: false },
      { id: 'G3', nama: 'Freelance', tipe: 'Freelance', mulai: '07:00', selesai: '19:00', hari: [1, 2, 3, 4, 5, 6], window: 15, flex: true },
      { id: 'G4', nama: 'Anak Magang', tipe: 'Magang', mulai: '07:00', selesai: '18:00', hari: [1, 2, 3, 4, 5], window: 15, flex: true },
      { id: 'G5', nama: 'Shift Operasional', tipe: 'Shift', mulai: '07:00', selesai: '16:00', hari: [1, 2, 3, 4, 5, 6], window: 15, flex: false }
    ],
    lokasi: [
      { id: 'L1', nama: 'Kantor LEAP Rungkut', lat: OFF[0], lng: OFF[1], radius: 100, aktif: true },
      { id: 'L2', nama: 'Kampus LEAP Sidoarjo', lat: -7.4478, lng: 112.7183, radius: 150, aktif: true }
    ],
    assign: { G1: 'L1', G2: 'L1', G3: 'L1', G4: 'L1', G5: 'L1' },
    kalender: [
      { tgl: '2026-12-11', nama: 'Cuti Bersama BOS', jenis: 'Libur Khusus / Cuti Bersama Internal', grup: 'Semua', ganti: true },
      { tgl: '2026-12-25', nama: 'Hari Raya Natal', jenis: 'Libur Nasional', grup: 'Semua', ganti: false },
      { tgl: '2027-01-01', nama: 'Tahun Baru Masehi', jenis: 'Libur Nasional', grup: 'Semua', ganti: false }
    ]
  };
  const DEV0 = { E01: 'Samsung A54', E02: 'Xiaomi Redmi Note 12', E03: 'iPhone 13', E04: 'Oppo A78', E05: 'iPhone 12', E06: 'Samsung S23', E07: 'Vivo V27', E08: 'Realme 11', E09: 'Samsung A34', E10: 'iPhone SE', E11: 'Xiaomi Poco X5', E12: 'Oppo Reno 8' };
  const SEED_DEV = {}; Object.keys(EMP).forEach(id => { SEED_DEV[id] = { model: DEV0[id], since: '2026-10-05', last: '2026-11-27T07:5' + (+id.slice(1) % 10) }; });

  const SEED_KET = {
    'KET-0001': { emp: 'E02', tgl: '2026-11-27', jenis: 'Terlambat', ket: 'Ban motor bocor di Jl. Ahmad Yani, harus ditambal dulu.', lampiran: 'foto_ban_bocor.jpg', in: '08:21', out: '', ip: IPP + '9', dev: 'Xiaomi Redmi Note 12', p: O(.0003, -.0002), at: '2026-11-27T08:30', status: 'menunggu', decision: null, hist: [['2026-11-27T08:30', 'Karyawan mengirim keterangan di LP']] },
    'KET-0002': { emp: 'E07', tgl: '2026-11-27', jenis: 'Terlambat', ket: 'Jalan Rungkut banjir, harus memutar lewat tol.', lampiran: '', in: '07:41', out: '', ip: '36.85.201.7', dev: 'Vivo Y22', p: O(.0004, .0002), at: '2026-11-27T08:02', status: 'menunggu', decision: null, hist: [['2026-11-27T08:02', 'Karyawan mengirim keterangan di LP']] },
    'KET-0003': { emp: 'E03', tgl: '2026-11-26', jenis: 'Lupa check-out', ket: 'Rapat dengan klien sampai 17:30, lupa clock-out.', lampiran: '', in: '08:02', out: '', ip: IPP + '10', dev: 'iPhone 13', p: O(-.0001, .0003), at: '2026-11-27T08:10', status: 'menunggu', decision: null, hist: [['2026-11-27T08:10', 'Karyawan mengirim keterangan di LP']] },
    'KET-0004': { emp: 'E05', tgl: '2026-11-26', jenis: 'Lupa check-out', ket: 'WFA, laptop mati saat jam pulang dan baru sadar keesokan harinya.', lampiran: '', in: '08:12', out: '', ip: '36.72.5.30', dev: 'iPhone 12', p: BDG, at: '2026-11-27T08:40', status: 'menunggu', decision: null, hist: [['2026-11-27T08:40', 'Karyawan mengirim keterangan di LP']] },
    'KET-0005': { emp: 'E11', tgl: '2026-11-26', jenis: 'Terlambat', ket: 'Mengantar anak ke rumah sakit, surat keterangan RS terlampir.', lampiran: 'surat_rs.pdf', in: '08:30', out: '17:00', ip: IPP + '12', dev: 'Xiaomi Poco X5', p: O(.0001, -.0001), at: '2026-11-26T09:00', status: 'disetujui', decision: { at: '2026-11-26T10:05', by: ME, alasan: 'Surat keterangan RS valid.' }, hist: [['2026-11-26T09:00', 'Karyawan mengirim keterangan di LP'], ['2026-11-26T10:05', `Keterangan disetujui oleh ${ME}. Status menjadi tidak terlambat, jam asli tidak diubah`]] },
    'KET-0006': { emp: 'E12', tgl: '2026-11-20', jenis: 'Terlambat', ket: 'Kendaraan mogok.', lampiran: '', in: '08:50', out: '17:00', ip: '112.215.3.3', dev: 'Oppo Reno 8', p: [-7.4300, 112.7200], at: '2026-11-20T09:10', status: 'ditolak', decision: { at: '2026-11-20T11:00', by: ME, alasan: 'Koordinat clock-in sekitar 12 km dari kantor dan IP berbeda, alasan tidak sesuai bukti.' }, hist: [['2026-11-20T09:10', 'Karyawan mengirim keterangan di LP'], ['2026-11-20T11:00', `Keterangan ditolak oleh ${ME}. Status tetap terlambat`]] }
  };
  const SEED_LOG = [
    { tgl: '2026-11-27', emp: 'E12', jam: '07:55', jarak: 260, durasi: 'sejak check-in' },
    { tgl: '2026-11-27', emp: 'E12', jam: '09:10', jarak: 245, durasi: '75 menit' },
    { tgl: '2026-11-26', emp: 'E09', jam: '13:20', jarak: 180, durasi: '25 menit' },
    { tgl: '2026-11-25', emp: 'E10', jam: '11:05', jarak: 410, durasi: '40 menit' }
  ];

  // ---------------- STATE (localStorage, opsional) ----------------
  // live = versi aktif (hasil ACC). work = salinan yang sedang diedit Staff HRD.
  // pkg.status: '' (aktif / draft diturunkan dari perbedaan work vs live) | 'menunggu' | 'revisi'
  const KEY = 'leap_b08_state_v1';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.live) S = {
    live: clone(SEED_WORK), work: clone(SEED_WORK),
    pkg: { status: '', round: 1, sent: null, decision: null, hist: [['2026-11-20T10:00', `Versi awal diaktifkan setelah di-ACC ${KADIV}`]] },
    ket: clone(SEED_KET), dev: clone(SEED_DEV), log: clone(SEED_LOG), devHist: []
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

  const dirty = () => JSON.stringify(S.work) !== JSON.stringify(S.live);
  const pkgState = () => S.pkg.status || (dirty() ? 'draft' : 'aktif');
  const editable = () => S.pkg.status !== 'menunggu';
  const gOf = (src, id) => src.master.find(g => g.id === id);

  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d, w: nowISO(), h }); };
  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }

  // ---------------- TURUNAN ----------------
  // Lokasi acuan satu karyawan pada satu tanggal (pakai versi LIVE)
  function lokasiOf(id, tgl) {
    const e = EMP[id];
    if (e.m === 'Dinas Luar') { const s = ST.find(x => x.emp === id && x.tgl === tgl); if (s) return { nama: s.tujuan, p: s.p, radius: s.radius, st: s.no }; }
    if (!GEO.includes(e.m)) return null;
    const l = S.live.lokasi.find(x => x.id === S.live.assign[e.g]);
    return l ? { nama: l.nama, p: [l.lat, l.lng], radius: l.radius } : null;
  }
  function placeOf(id, tgl, p) {
    const loc = lokasiOf(id, tgl);
    if (!p) return { loc, jarak: null, luar: false };
    if (!loc) return { loc: null, jarak: null, luar: false };
    const jarak = haversine(p[0], p[1], loc.p[0], loc.p[1]);
    return { loc, jarak, luar: jarak > loc.radius };
  }
  const ketList = () => Object.keys(S.ket).map(id => ({ id, ...S.ket[id] }));
  const ketOf = (emp, tgl) => ketList().filter(k => k.emp === emp && k.tgl === tgl);
  const devOf = id => S.dev[id].model;

  // Satu baris monitoring
  function rowOf(a, tgl) {
    const e = EMP[a.id], g = gOf(S.live, e.g), place = placeOf(a.id, tgl, a.p), ks = ketOf(a.id, tgl);
    const past = tgl < TODAY, ok = k => k.status === 'disetujui';
    const late = !!a.in && !g.flex && mm(a.in) > mm(g.mulai) + g.window;
    const lateOk = late && ks.some(k => ok(k) && k.jenis === 'Terlambat');
    const outOk = ks.some(k => ok(k) && k.jenis === 'Lupa check-out');
    const noOut = !!a.in && !a.out && !a.izin && !outOk && (past || mm(NOW) > mm(g.selesai));
    let st;
    if (a.izin) st = 'Izin';
    else if (!a.in) st = past || mm(NOW) > mm(g.mulai) + g.window ? (past ? 'Tidak hadir' : 'Belum absen') : 'Belum waktunya';
    else if (lateOk) st = 'Tidak terlambat';
    else if (late) st = 'Terlambat';
    else st = 'Hadir';
    const devPakai = a.dev || devOf(a.id);
    return { a, e, g, place, ks, st, late, noOut, hadir: !!a.in, devPakai, devOk: !!a.in && devPakai === devOf(a.id), luar: place.luar, id: a.id };
  }
  const ST_COLOR = { Hadir: 'success', 'Tidak terlambat': 'success', Terlambat: 'warning', Izin: 'info', 'Tidak hadir': 'danger', 'Belum absen': 'secondary', 'Belum waktunya': 'secondary' };
  const STATUS_LIST = ['Hadir', 'Tidak terlambat', 'Terlambat', 'Izin', 'Tidak hadir', 'Belum absen'];

  // Penanda otomatis pada keterangan
  function flags(k) {
    const f = [], e = EMP[k.emp], d = S.dev[k.emp];
    if (GEO.includes(e.m) && !k.ip.startsWith(IPP)) f.push(['IP berbeda', 'warning']);
    if (d.model && k.dev !== d.model) f.push(['Perangkat tidak terdaftar', 'danger']);
    if (!d.model) f.push(['Perangkat belum terdaftar', 'warning']);
    const pl = placeOf(k.emp, k.tgl, k.p);
    if (pl.luar) f.push(['Di luar radius', 'danger']);
    return f.length ? f : [['Tidak ada kejanggalan', 'success']];
  }
  const flagBadges = k => flags(k).map(([t, c]) => `<span class="badge rounded-pill text-bg-${c} me-1 mb-1">${t}</span>`).join('');
  const KC = { menunggu: 'warning', disetujui: 'success', ditolak: 'danger' };
  const KT = { menunggu: 'Menunggu verifikasi', disetujui: 'Disetujui', ditolak: 'Ditolak' };
  const pending = () => ketList().filter(k => k.status === 'menunggu');
  function updateBadges() {
    const n = pending().length + (S.pkg.status === 'revisi' ? 1 : 0);
    if (window.setNavBadge) window.setNavBadge('B08.html', n);
    const tb = $('#tabKetBadge'); if (tb) { tb.textContent = pending().length; tb.classList.toggle('d-none', !pending().length); }
  }

  // ---------------- 1. MONITORING ----------------
  const F = { q: '', date: TODAY, div: '', mode: '', status: '', box: '' };
  const BOXES = [
    ['', 'Hadir', 'check2-circle', 'primary', r => r.hadir, 'hadir'],
    ['terlambat', 'Terlambat', 'alarm', 'warning', r => r.st === 'Terlambat', 'terlambat'],
    ['noout', 'Belum check-out', 'box-arrow-right', 'danger', r => r.noOut, 'noout'],
    ['luar', 'Di luar radius', 'geo-alt', 'info', r => r.luar, 'luar']
  ];
  function renderMonitoring() {
    updateBadges();
    const all = (ATT[F.date] || []).map(a => rowOf(a, F.date));
    const q = F.q.toLowerCase();
    const boxKey = F.box;
    const rows = all.filter(r => (!q || (r.e.n + ' ' + r.e.d).toLowerCase().includes(q)) && (!F.div || r.e.d === F.div) && (!F.mode || r.e.m === F.mode) && (!F.status || r.st === F.status)
      && (!boxKey || (boxKey === 'hadir' ? r.hadir : boxKey === 'terlambat' ? r.st === 'Terlambat' : boxKey === 'noout' ? r.noOut : r.luar)));
    $('#monBoxes').innerHTML = BOXES.map(([, t, i, c, fn, key]) => `<div class="col-6 col-xl"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${boxKey === key ? 'active-filter' : ''}" data-box="${key}">
        <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span>
        <div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${all.filter(fn).length}</span></div></a></div>`).join('')
      + `<div class="col-6 col-xl"><a href="#verifikasi" class="info-box mb-0 text-reset text-decoration-none">
        <span class="info-box-icon text-bg-primary shadow-sm"><i class="bi bi-patch-check"></i></span>
        <div class="info-box-content"><span class="info-box-text">Perlu verifikasi</span><span class="info-box-number">${pending().length}</span></div></a></div>`;
    $('#monTitle').textContent = `Kehadiran ${dayName(F.date)}, ${fd(F.date)}${F.date === TODAY ? ' (hari ini)' : ''}`;
    $('#monCount').textContent = `${rows.length} dari ${all.length} karyawan`;
    $('#monBody').innerHTML = rows.length ? rows.map(r => {
      const a = r.a, pl = r.place, ks = r.ks[0];
      const lok = !a.p ? '<span class="text-secondary">-</span>' : pl.loc
        ? `<span class="badge rounded-pill text-bg-${pl.luar ? 'danger' : 'success'}">${pl.luar ? 'Di luar radius' : 'Dalam radius'}</span><div class="small text-secondary text-nowrap">${fm(pl.jarak)} dari ${esc(pl.loc.nama)}</div><div class="small">${mapA(a.p, 'Lihat peta')}</div>`
        : `<span class="badge rounded-pill text-bg-secondary">Tanpa geofence</span><div class="small">${mapA(a.p, 'Lihat peta')}</div>`;
      const dev = !a.in ? '<span class="text-secondary">-</span>' : r.devOk ? `<span class="small">${esc(r.devPakai)}</span><div><span class="badge text-bg-success">Terdaftar</span></div>` : `<span class="small">${esc(r.devPakai)}</span><div><span class="badge text-bg-danger">Tidak cocok</span></div>`;
      const aksi = ks ? `<a href="#detail-${ks.id}" class="btn btn-sm btn-outline-primary text-nowrap">${ks.status === 'menunggu' ? 'Verifikasi' : 'Lihat keterangan'}</a>` : '<span class="text-secondary">-</span>';
      return `<tr>
        <td><div class="fw-semibold">${esc(r.e.n)}</div><div class="small text-secondary">${esc(r.e.d)}</div></td>
        <td><span class="badge rounded-pill text-bg-secondary text-nowrap">${r.e.m}</span></td>
        <td class="text-nowrap">${r.g.mulai} - ${r.g.selesai}<div class="small text-secondary">${esc(r.g.tipe)}</div></td>
        <td class="text-nowrap fw-semibold">${a.in || '<span class="text-secondary fw-normal">-</span>'}</td>
        <td class="text-nowrap fw-semibold">${a.out || '<span class="text-secondary fw-normal">-</span>'}${r.noOut ? '<div><span class="badge text-bg-danger">Belum check-out</span></div>' : ''}</td>
        <td><span class="badge rounded-pill text-bg-${ST_COLOR[r.st]}">${a.izin ? a.izin : r.st}</span>${r.st === 'Tidak terlambat' ? '<div class="small text-secondary">Dikoreksi, jam asli tetap</div>' : ''}</td>
        <td>${lok}</td><td>${dev}</td><td class="text-end">${aksi}</td></tr>`;
    }).join('') : `<tr><td colspan="9" class="text-center text-secondary py-4">${(ATT[F.date] || []).length ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada data contoh untuk tanggal ini (tersedia 26 dan 27 Nov 2026).'}</td></tr>`;
  }

  // ---------------- 2. VERIFIKASI ----------------
  const KF = { tab: '' };
  function renderVerifikasi() {
    updateBadges();
    const all = ketList().sort((a, b) => b.at.localeCompare(a.at));
    const cnt = s => all.filter(k => k.status === s).length;
    const boxes = [['', 'Semua keterangan', 'inboxes', 'primary', all.length], ['menunggu', 'Menunggu verifikasi', 'hourglass-split', 'warning', cnt('menunggu')], ['disetujui', 'Disetujui', 'check2-circle', 'success', cnt('disetujui')], ['ditolak', 'Ditolak', 'x-circle', 'danger', cnt('ditolak')]];
    $('#ketBoxes').innerHTML = boxes.map(([k, t, i, c, n]) => `<div class="col-6 col-xl-3"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${KF.tab === k ? 'active-filter' : ''}" data-ket="${k}">
      <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`).join('');
    const rows = all.filter(k => !KF.tab || k.status === KF.tab);
    $('#ketCount').textContent = `${rows.length} keterangan`;
    $('#ketBody').innerHTML = rows.length ? rows.map(k => {
      const e = EMP[k.emp], g = gOf(S.live, e.g);
      const jv = k.jenis === 'Terlambat' ? `Masuk ${g.mulai} → asli <b>${k.in}</b><div class="small text-secondary">terlambat ${Math.max(0, mm(k.in) - mm(g.mulai))} menit</div>` : `Pulang ${g.selesai} → asli <b>kosong</b><div class="small text-secondary">masuk ${k.in}</div>`;
      return `<tr><td><div class="fw-semibold">${esc(e.n)}</div><div class="small text-secondary">${esc(e.d)} · ${e.m}</div></td>
        <td class="text-nowrap">${fd(k.tgl)}</td><td><span class="badge rounded-pill text-bg-${k.jenis === 'Terlambat' ? 'warning' : 'info'}">${k.jenis}</span></td>
        <td class="text-nowrap">${jv}</td><td style="min-width:200px">${flagBadges(k)}</td>
        <td><span class="badge rounded-pill text-bg-${KC[k.status]}">${KT[k.status]}</span></td>
        <td class="text-end"><a href="#detail-${k.id}" class="btn btn-sm ${k.status === 'menunggu' ? 'btn-primary' : 'btn-outline-primary'}">${k.status === 'menunggu' ? 'Verifikasi' : 'Detail'}</a></td></tr>`;
    }).join('') : '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada keterangan.</td></tr>';
  }

  // ---------------- 3. DETAIL KETERANGAN ----------------
  const card = (c, t, body, tools = '') => `<div class="card card-${c} card-outline mb-0"><div class="card-header"><h3 class="card-title">${t}</h3>${tools ? `<div class="card-tools">${tools}</div>` : ''}</div><div class="card-body">${body}</div></div>`;
  function renderDetail(id) {
    const k = S.ket[id], root = $('#detailRoot');
    if (!k) { root.innerHTML = '<div class="alert alert-warning">Keterangan tidak ditemukan. <a href="#verifikasi">Kembali ke daftar</a></div>'; return; }
    k.id = id;
    const e = EMP[k.emp], g = gOf(S.live, e.g), pl = placeOf(k.emp, k.tgl, k.p), d = S.dev[k.emp], fl = flags(k);
    const riwayat = ketList().filter(x => x.emp === k.emp && x.id !== id);
    const terlambat30 = riwayat.filter(x => x.jenis === 'Terlambat' && x.tgl <= TODAY && x.tgl >= '2026-10-28').length + (k.jenis === 'Terlambat' ? 1 : 0);
    const hist = k.hist.slice().sort((a, b) => b[0].localeCompare(a[0]));
    const ipOk = !GEO.includes(e.m) || k.ip.startsWith(IPP);
    const bukti = kv([
      ['Jam asli', k.jenis === 'Terlambat' ? `<b>${k.in}</b> (jadwal ${g.mulai}, toleransi ${g.window} menit, selisih ${Math.max(0, mm(k.in) - mm(g.mulai))} menit)` : `Masuk ${k.in}, <b>belum check-out</b> (jadwal pulang ${g.selesai})`],
      ['IP', `${esc(k.ip)} ${ipOk ? '<span class="badge text-bg-success">Sesuai</span>' : '<span class="badge text-bg-warning">Berbeda dari IP kantor</span>'}`],
      ['Perangkat', `${esc(k.dev)} ${d.model ? (k.dev === d.model ? '<span class="badge text-bg-success">Terdaftar</span>' : `<span class="badge text-bg-danger">Tidak cocok</span><div class="small text-secondary">Terkunci: ${esc(d.model)}</div>`) : '<span class="badge text-bg-warning">Belum terdaftar</span>'}`],
      ['Koordinat', `${k.p[0]}, ${k.p[1]} (${mapA(k.p, 'Buka peta')})`],
      ['Jarak', pl.loc ? `${fm(pl.jarak)} dari ${esc(pl.loc.nama)} (radius ${pl.loc.radius} m) ${pl.luar ? '<span class="badge text-bg-danger">Di luar radius</span>' : '<span class="badge text-bg-success">Dalam radius</span>'}` : `Mode ${e.m}: tidak dikunci radius, GPS hanya direkam`]
    ]);
    let keputusan;
    if (k.status === 'menunggu') {
      keputusan = `<label class="form-label small fw-semibold" for="inAlasan">Alasan keputusan (wajib jika menolak)</label>
        <textarea id="inAlasan" class="form-control mb-3" rows="2" placeholder="Catat dasar keputusan, misalnya bukti yang diperiksa"></textarea>
        <div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-success" data-act="setuju"><i class="bi bi-check2 me-1"></i>Setujui</button><button type="button" class="btn btn-outline-danger" data-act="tolak"><i class="bi bi-x-lg me-1"></i>Tolak</button></div>
        <div class="form-text">${k.jenis === 'Terlambat' ? 'Setujui: status menjadi "tidak terlambat". Jam asli tidak diubah.' : 'Setujui: baris tidak lagi dihitung "belum check-out". Jam check-out tetap kosong.'} Tolak: status tetap. Karyawan menerima notifikasi.</div>`;
    } else {
      keputusan = `<div class="${k.status === 'disetujui' ? 'text-success' : 'text-danger'}"><i class="bi bi-${k.status === 'disetujui' ? 'check-circle-fill' : 'x-circle-fill'} me-1"></i>${KT[k.status]} oleh ${esc(k.decision.by)} · ${ft(k.decision.at)}</div>
        <div class="small mt-1">Alasan: ${esc(k.decision.alasan || '-')}</div>`;
    }
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#verifikasi" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(e.n)}</span><span class="badge rounded-pill text-bg-${k.jenis === 'Terlambat' ? 'warning' : 'info'}">${k.jenis}</span><span class="badge rounded-pill text-bg-${KC[k.status]}">${KT[k.status]}</span><span class="small text-secondary">${id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          ${card('primary', 'Data karyawan', kv([['Nama', esc(e.n)], ['Divisi', esc(e.d)], ['Mode kerja', e.m], ['Grup jam', `${esc(g.nama)} (${g.mulai} - ${g.selesai})`], ['Tanggal', `${dayName(k.tgl)}, ${fd(k.tgl)}`], ['Dikirim', ft(k.at)], ['Terlambat 30 hari', `${terlambat30} kali (termasuk ini)`]]))}
          ${card('info', 'Riwayat', `<ul class="tl">${hist.map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul>`)}
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          ${card('warning', 'Keterangan karyawan', `<p class="mb-2">${esc(k.ket)}</p><div class="small text-secondary">Lampiran: ${k.lampiran ? `<i class="bi bi-paperclip"></i> ${esc(k.lampiran)}` : 'tidak ada'}</div>`)}
          ${card('secondary', 'Bukti sistem (rekaman otomatis)', `<div class="mb-3">${flagBadges(k)}</div>${bukti}`)}
          ${riwayat.length ? card('info', 'Keterangan lain dari karyawan ini', `<ul class="list-unstyled mb-0 small">${riwayat.map(x => `<li class="py-1 border-bottom"><a href="#detail-${x.id}">${fd(x.tgl)} · ${x.jenis}</a> <span class="badge rounded-pill text-bg-${KC[x.status]}">${KT[x.status]}</span></li>`).join('')}</ul>`) : ''}
          ${card('success', 'Keputusan Staff HRD', keputusan)}
        </div>
      </div>`;
  }
  function decide(id, ok) {
    const k = S.ket[id], e = EMP[k.emp], alasan = ($('#inAlasan').value || '').trim();
    if (!ok && !alasan) { $('#inAlasan').classList.add('is-invalid'); return toast('Isi alasan penolakan dulu', 'danger'); }
    k.status = ok ? 'disetujui' : 'ditolak'; k.decision = { at: nowISO(), by: ME, alasan };
    k.hist.push([nowISO(), ok ? `Keterangan disetujui oleh ${ME}. ${k.jenis === 'Terlambat' ? 'Status menjadi tidak terlambat, jam asli tidak diubah' : 'Tidak lagi dihitung belum check-out, jam asli tidak diubah'}` : `Keterangan ditolak oleh ${ME}: ${alasan}. Status tetap`]);
    save(); notify(ok ? 'check2-circle' : 'x-circle', ok ? 'success' : 'danger', ok ? 'Keterangan absensi disetujui' : 'Keterangan absensi ditolak', `${e.n} · ${fd(k.tgl)} · ${k.jenis}`, `B08.html#detail-${id}`);
    toast(ok ? `Disetujui. Notifikasi dikirim ke ${e.n}` : `Ditolak. Notifikasi dikirim ke ${e.n}`, ok ? 'success' : 'secondary');
    updateBadges(); renderDetail(id);
  }

  // ---------------- 4. PAKET C-05 (master jam, lokasi, kalender) ----------------
  const PS = { aktif: ['Aktif (live)', 'success'], draft: ['Draft perubahan', 'warning'], menunggu: ['Menunggu ACC Kadiv HRD', 'secondary'], revisi: ['Perlu revisi', 'danger'] };
  function pkgBar() {
    const st = pkgState(), p = S.pkg, [t, c] = PS[st];
    let body = '';
    if (st === 'menunggu') body = `<div class="small text-secondary"><i class="bi bi-clock-history me-1"></i>Diajukan ${ft(p.sent)} (pengajuan ke-${p.round}). WA sudah terkirim ke ${KADIV}. Isian terkunci sampai ada keputusan. Versi live tetap berlaku.</div>
      <div class="rule-box mt-3"><div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi prototipe (hapus saat tersambung ke role ${KADIV}, C-05)</div>
        <input id="pkgAlasan" class="form-control form-control-sm mb-2" placeholder="Alasan jika ditolak (wajib untuk menolak)">
        <div class="d-flex gap-2"><button type="button" class="btn btn-sm btn-success" data-pkg="acc">ACC sebagai Kadiv HRD</button><button type="button" class="btn btn-sm btn-outline-danger" data-pkg="tolak">Tolak</button></div></div>`;
    else {
      if (st === 'revisi') body += `<div class="alert alert-danger small py-2"><b>Ditolak ${esc(p.decision.by)}</b> · ${ft(p.decision.at)}<br>${esc(p.decision.alasan)}<br>Perbaiki isian lalu ajukan ulang.</div>`;
      body += `<div class="d-flex flex-wrap gap-2 align-items-center"><button type="button" class="btn btn-primary btn-sm" data-pkg="submit" ${st === 'aktif' ? 'disabled' : ''}><i class="bi bi-send me-1"></i>${st === 'revisi' ? 'Ajukan ulang' : 'Ajukan ke Kadiv HRD'}</button>
        ${st !== 'aktif' ? '<button type="button" class="btn btn-outline-secondary btn-sm" data-pkg="discard">Buang perubahan</button>' : ''}
        <span class="small text-secondary">${st === 'aktif' ? 'Tidak ada perubahan. Edit isian di bawah, lalu ajukan.' : 'Perubahan belum berlaku. Absensi masih memakai versi live sampai di-ACC.'}</span></div>`;
    }
    const h = p.hist.slice().sort((a, b) => b[0].localeCompare(a[0])).slice(0, 3).map(([w, x]) => `<li><div class="small text-secondary">${ft(w)}</div>${esc(x)}</li>`).join('');
    return `<div class="card card-info card-outline mb-4"><div class="card-header"><h3 class="card-title">Persetujuan paket master (C-05)</h3><div class="card-tools"><span class="badge text-bg-${c}">${t}</span></div></div>
      <div class="card-body"><div class="row g-4"><div class="col-lg-8">${body}</div><div class="col-lg-4"><div class="small fw-semibold mb-2">Riwayat paket</div><ul class="tl mb-0">${h}</ul></div></div>
      <div class="form-text mt-3">Paket ini mencakup master jam kerja, lokasi &amp; geofence, dan kalender libur. Ketiganya disetujui sekaligus oleh ${KADIV}.</div></div></div>`;
  }
  function pkgAct(a) {
    const p = S.pkg;
    if (a === 'submit') {
      if (!dirty() && p.status !== 'revisi') return;
      p.status = 'menunggu'; p.sent = nowISO(); p.round = (p.round || 0) + 1; p.decision = null;
      p.hist.push([nowISO(), `Paket master diajukan ke ${KADIV} oleh ${ME} (pengajuan ke-${p.round}). Sistem mengirim WA ke ${KADIV}`]);
      toast(`Diajukan. WA terkirim ke ${KADIV}`, 'success');
    }
    if (a === 'discard') { if (!confirm('Buang semua perubahan dan kembali ke versi live?')) return; S.work = clone(S.live); p.status = ''; p.hist.push([nowISO(), `Perubahan dibuang oleh ${ME}`]); toast('Kembali ke versi live', 'secondary'); }
    if (a === 'acc') {
      S.live = clone(S.work); p.status = ''; p.decision = { at: nowISO(), by: KADIV, alasan: '' };
      p.hist.push([nowISO(), `${KADIV} menyetujui (ACC). Sistem menyimpan dan mengaktifkan master jam, lokasi, dan kalender`]);
      notify('check2-circle', 'success', 'Master absensi diperbarui', 'Master jam kerja, lokasi, dan kalender libur versi baru sudah aktif', 'B08.html#master');
      toast('Di-ACC. Versi baru aktif di clock-in / clock-out', 'success');
    }
    if (a === 'tolak') {
      const al = ($('#pkgAlasan').value || '').trim();
      if (!al) { $('#pkgAlasan').classList.add('is-invalid'); return toast('Isi alasan penolakan dulu', 'danger'); }
      p.status = 'revisi'; p.decision = { at: nowISO(), by: KADIV, alasan: al }; p.hist.push([nowISO(), `${KADIV} menolak: ${al}`]);
      notify('x-circle', 'danger', 'Master absensi ditolak', al, 'B08.html#master');
      toast('Ditolak. Staff HRD diminta merevisi', 'secondary');
    }
    save(); updateBadges(); route();
  }
  // Batasi perubahan saat terkunci
  const dis = () => (editable() ? '' : 'disabled');

  // ---------------- 5. MASTER JAM KERJA + KALENDER ----------------
  const HR = [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab']];
  const JL = ['Libur Nasional', 'Libur Khusus / Cuti Bersama Internal'];
  function renderMaster() {
    const m = S.work.master, cal = S.work.kalender.slice().sort((a, b) => a.tgl.localeCompare(b.tgl));
    $('#masterRoot').innerHTML = pkgBar() + `
      <div class="card card-warning card-outline mb-4"><div class="card-header"><h3 class="card-title">Master jam kerja per grup / shift</h3><div class="card-tools small text-secondary">${m.length} grup</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Grup / shift</th><th>Tipe kerja</th><th>Mulai</th><th>Selesai</th><th>Hari kerja</th><th>Window ± (menit)</th><th>Fleksibel</th><th>Karyawan</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${m.map(g => `<tr>
            <td style="min-width:160px"><input class="form-control form-control-sm" data-g="${g.id}" data-f="nama" value="${esc(g.nama)}" ${dis()} aria-label="Nama grup"></td>
            <td><select class="form-select form-select-sm" data-g="${g.id}" data-f="tipe" ${dis()}>${['Full Time', 'Part Time', 'Freelance', 'Magang', 'Shift'].map(t => `<option ${t === g.tipe ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
            <td><input type="time" class="form-control form-control-sm" data-g="${g.id}" data-f="mulai" value="${g.mulai}" ${dis()}></td>
            <td><input type="time" class="form-control form-control-sm" data-g="${g.id}" data-f="selesai" value="${g.selesai}" ${dis()}></td>
            <td style="min-width:290px">${HR.map(([n, t]) => `<label class="hari-chk"><input type="checkbox" class="form-check-input mt-0" data-g="${g.id}" data-hari="${n}" ${g.hari.includes(n) ? 'checked' : ''} ${dis()}>${t}</label>`).join('')}</td>
            <td><input type="number" min="0" max="60" class="form-control form-control-sm" style="max-width:80px" data-g="${g.id}" data-f="window" value="${g.window}" ${dis()}></td>
            <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" data-g="${g.id}" data-f="flex" ${g.flex ? 'checked' : ''} ${dis()} aria-label="Fleksibel"></div></td>
            <td class="text-nowrap">${Object.values(EMP).filter(x => x.g === g.id).length} orang</td>
            <td class="text-end">${Object.values(EMP).some(x => x.g === g.id) ? '<span class="text-secondary small">Dipakai</span>' : `<button type="button" class="btn btn-sm btn-outline-danger" data-delg="${g.id}" ${dis()} title="Hapus grup"><i class="bi bi-trash"></i></button>`}</td></tr>`).join('')}</tbody>
        </table></div></div>
        <div class="card-footer bg-transparent"><div class="row g-2 align-items-end">
          <div class="col-md-3"><label class="form-label small fw-semibold mb-1" for="ngNama">Grup baru</label><input id="ngNama" class="form-control form-control-sm" placeholder="mis. Shift Sore" ${dis()}></div>
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="ngMulai">Mulai</label><input id="ngMulai" type="time" class="form-control form-control-sm" value="08:00" ${dis()}></div>
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="ngSelesai">Selesai</label><input id="ngSelesai" type="time" class="form-control form-control-sm" value="17:00" ${dis()}></div>
          <div class="col-md-2"><button type="button" class="btn btn-outline-primary btn-sm w-100" data-act="addGrup" ${dis()}><i class="bi bi-plus-lg me-1"></i>Tambah grup</button></div>
        </div>
        <div class="form-text mt-2">Window check-in dibuka ${S.work.master[0] ? S.work.master[0].window : 15} menit sebelum sampai sesudah jam mulai. Lewat dari itu dihitung terlambat, kecuali grup fleksibel (freelance dan magang, hanya menghitung kehadiran fisik). WFA dihitung mandiri oleh karyawan agar memenuhi 8 jam per hari.</div></div>
      </div>

      <div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Kalender libur</h3><div class="card-tools small text-secondary">${cal.length} hari libur</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Tanggal</th><th>Nama libur</th><th>Jenis</th><th>Berlaku untuk</th><th>Jam pengganti</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${cal.map((c, i) => `<tr><td class="text-nowrap">${dayName(c.tgl)}, ${fd(c.tgl)}</td><td class="fw-semibold">${esc(c.nama)}</td>
            <td><span class="badge rounded-pill text-bg-${c.jenis === JL[0] ? 'danger' : 'warning'}">${c.jenis === JL[0] ? 'Libur Nasional' : 'Cuti Bersama Internal'}</span></td>
            <td>${esc(c.grup)}</td><td>${c.ganti ? '8 jam diganti: +1 jam per hari selama 8 hari kerja (hari pengganti 9 jam, tidak dibaca lembur)' : '<span class="text-secondary">-</span>'}</td>
            <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger" data-delcal="${S.work.kalender.indexOf(c)}" ${dis()} title="Hapus"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="6" class="text-center text-secondary py-4">Belum ada hari libur.</td></tr>'}</tbody>
        </table></div></div>
        <div class="card-footer bg-transparent"><div class="row g-2 align-items-end">
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="nkTgl">Tanggal</label><input id="nkTgl" type="date" class="form-control form-control-sm" ${dis()}></div>
          <div class="col-md-3"><label class="form-label small fw-semibold mb-1" for="nkNama">Nama libur</label><input id="nkNama" class="form-control form-control-sm" ${dis()}></div>
          <div class="col-md-3"><label class="form-label small fw-semibold mb-1" for="nkJenis">Jenis</label><select id="nkJenis" class="form-select form-select-sm" ${dis()}>${JL.map(j => `<option>${j}</option>`).join('')}</select></div>
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="nkGrup">Berlaku untuk</label><select id="nkGrup" class="form-select form-select-sm" ${dis()}><option>Semua</option>${m.map(g => `<option>${esc(g.nama)}</option>`).join('')}</select></div>
          <div class="col-md-2"><button type="button" class="btn btn-outline-primary btn-sm w-100" data-act="addCal" ${dis()}><i class="bi bi-plus-lg me-1"></i>Tambah</button></div>
          <div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="nkGanti" ${dis()}><label class="form-check-label small" for="nkGanti">Wajib diganti jamnya (khusus Cuti Bersama Internal)</label></div></div>
        </div><div class="form-text mt-2">Geofence otomatis mati pada hari libur. Rekap tabungan jam kerja dikelola di <a href="B09.html">Perizinan (B-09)</a>.</div></div>
      </div>`;
  }
  function onMasterChange(e) {
    if (!editable()) return;
    const h = e.target.closest('[data-hari]');
    if (h) { const g = gOf(S.work, h.dataset.g), n = +h.dataset.hari; g.hari = h.checked ? [...new Set([...g.hari, n])].sort() : g.hari.filter(x => x !== n); save(); return renderMaster(); }
    const f = e.target.closest('[data-f][data-g]'); if (!f) return;
    const g = gOf(S.work, f.dataset.g), k = f.dataset.f;
    let v = f.type === 'checkbox' ? f.checked : f.value;
    if (k === 'window') v = Math.min(60, Math.max(0, +v || 0));
    if (k === 'nama') { v = String(v).trim(); if (!v) { toast('Nama grup tidak boleh kosong', 'danger'); return renderMaster(); } }
    const next = { ...g, [k]: v };
    if (next.selesai <= next.mulai) { toast('Jam selesai harus setelah jam mulai', 'danger'); return renderMaster(); }
    g[k] = v; save(); renderMaster();
  }

  // ---------------- 6. LOKASI & GEOFENCE ----------------
  function renderLokasi() {
    const L = S.work.lokasi, m = S.work.master;
    const dl = ST.filter(s => s.tgl === TODAY);
    $('#lokasiRoot').innerHTML = pkgBar() + `
      <div class="card card-primary card-outline mb-4"><div class="card-header"><h3 class="card-title">Lokasi kantor / penugasan resmi (geofence)</h3><div class="card-tools small text-secondary">${L.length} lokasi</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Nama lokasi</th><th>Latitude</th><th>Longitude</th><th>Radius (m)</th><th>Aktif</th><th>Peta</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${L.map(l => `<tr>
            <td style="min-width:180px"><input class="form-control form-control-sm" data-l="${l.id}" data-f="nama" value="${esc(l.nama)}" ${dis()}></td>
            <td><input type="number" step="0.000001" class="form-control form-control-sm" style="min-width:120px" data-l="${l.id}" data-f="lat" value="${l.lat}" ${dis()}></td>
            <td><input type="number" step="0.000001" class="form-control form-control-sm" style="min-width:120px" data-l="${l.id}" data-f="lng" value="${l.lng}" ${dis()}></td>
            <td><input type="number" min="10" max="5000" class="form-control form-control-sm" style="max-width:90px" data-l="${l.id}" data-f="radius" value="${l.radius}" ${dis()}></td>
            <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" data-l="${l.id}" data-f="aktif" ${l.aktif ? 'checked' : ''} ${dis()} aria-label="Aktif"></div></td>
            <td>${mapA([l.lat, l.lng], 'Lihat peta')}</td>
            <td class="text-end">${Object.values(S.work.assign).includes(l.id) ? '<span class="text-secondary small">Dipakai grup</span>' : `<button type="button" class="btn btn-sm btn-outline-danger" data-dell="${l.id}" ${dis()} title="Hapus"><i class="bi bi-trash"></i></button>`}</td></tr>`).join('')}</tbody>
        </table></div></div>
        <div class="card-footer bg-transparent"><div class="row g-2 align-items-end">
          <div class="col-md-4"><label class="form-label small fw-semibold mb-1" for="nlNama">Lokasi baru</label><input id="nlNama" class="form-control form-control-sm" placeholder="Nama lokasi" ${dis()}></div>
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="nlLat">Latitude</label><input id="nlLat" type="number" step="0.000001" class="form-control form-control-sm" ${dis()}></div>
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="nlLng">Longitude</label><input id="nlLng" type="number" step="0.000001" class="form-control form-control-sm" ${dis()}></div>
          <div class="col-md-2"><label class="form-label small fw-semibold mb-1" for="nlRad">Radius (m)</label><input id="nlRad" type="number" class="form-control form-control-sm" value="100" ${dis()}></div>
          <div class="col-md-2"><button type="button" class="btn btn-outline-primary btn-sm w-100" data-act="addLok" ${dis()}><i class="bi bi-plus-lg me-1"></i>Tambah</button></div>
        </div><div class="form-text mt-2">Jarak dihitung dengan formula Haversine dari GPS perangkat saat clock-in dan clock-out. Geofence otomatis mati di luar jam kerja dan pada hari libur.</div></div>
      </div>

      <div class="row g-4">
        <div class="col-lg-6"><div class="card card-warning card-outline h-100 mb-0"><div class="card-header"><h3 class="card-title">Lokasi WFO per grup</h3></div><div class="card-body">
          <table class="table table-sm align-middle mb-0"><thead class="table-light"><tr><th>Grup / shift</th><th>Lokasi</th></tr></thead>
          <tbody>${m.map(g => `<tr><td>${esc(g.nama)}</td><td><select class="form-select form-select-sm" data-assign="${g.id}" ${dis()}>${L.filter(l => l.aktif || l.id === S.work.assign[g.id]).map(l => `<option value="${l.id}" ${l.id === S.work.assign[g.id] ? 'selected' : ''}>${esc(l.nama)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></div></div>
        <div class="col-lg-6"><div class="card card-info card-outline h-100 mb-0"><div class="card-header"><h3 class="card-title">Aturan per mode kerja</h3></div><div class="card-body p-0">
          <table class="table table-sm align-middle mb-0"><thead class="table-light"><tr><th>Mode</th><th>Yang berlaku</th></tr></thead><tbody>
            <tr><td><b>WFO</b></td><td>Dikunci radius lokasi kantor / penugasan terdaftar</td></tr>
            <tr><td><b>WFH, WFA</b></td><td>Tanpa radius, GPS direkam saat clock-in/out. WFA dihitung mandiri (target 8 jam per hari)</td></tr>
            <tr><td><b>Dinas Luar</b></td><td>Dikunci ke koordinat tujuan di Surat Tugas (GA) pada hari H</td></tr>
            <tr><td><b>Magang</b></td><td>Fleksibel seperti freelance, hanya kehadiran fisik</td></tr></tbody></table></div></div></div>
      </div>
      <div class="card card-secondary card-outline mt-4 mb-0"><div class="card-header"><h3 class="card-title">Dinas luar hari ini</h3><div class="card-tools small text-secondary">Dari Surat Tugas, hanya dibaca</div></div><div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
        <thead class="table-light"><tr><th>Surat Tugas</th><th>Karyawan</th><th>Tujuan</th><th>Koordinat</th><th>Radius</th></tr></thead>
        <tbody>${dl.map(s => `<tr><td>${s.no}</td><td>${esc(EMP[s.emp].n)}</td><td>${esc(s.tujuan)}</td><td>${mapA(s.p, s.p.join(', '))}</td><td>${s.radius} m</td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-secondary py-3">Tidak ada dinas luar hari ini.</td></tr>'}</tbody></table></div></div></div>`;
  }
  function onLokasiChange(e) {
    if (!editable()) return;
    const as = e.target.closest('[data-assign]');
    if (as) { S.work.assign[as.dataset.assign] = as.value; save(); return renderLokasi(); }
    const f = e.target.closest('[data-f][data-l]'); if (!f) return;
    const l = S.work.lokasi.find(x => x.id === f.dataset.l), k = f.dataset.f;
    if (k === 'aktif') {
      if (!f.checked && Object.values(S.work.assign).includes(l.id)) { toast('Lokasi masih dipakai grup, ganti lokasi grup dulu', 'danger'); return renderLokasi(); }
      l.aktif = f.checked;
    } else if (k === 'nama') { if (!f.value.trim()) { toast('Nama lokasi tidak boleh kosong', 'danger'); return renderLokasi(); } l.nama = f.value.trim(); }
    else {
      const v = +f.value;
      if (k === 'lat' && !(v >= -90 && v <= 90)) { toast('Latitude harus antara -90 dan 90', 'danger'); return renderLokasi(); }
      if (k === 'lng' && !(v >= -180 && v <= 180)) { toast('Longitude harus antara -180 dan 180', 'danger'); return renderLokasi(); }
      if (k === 'radius' && !(v >= 10 && v <= 5000)) { toast('Radius 10 sampai 5000 meter', 'danger'); return renderLokasi(); }
      l[k] = v;
    }
    save(); renderLokasi();
  }

  // ---------------- 7. PERANGKAT & ANOMALI ----------------
  function renderPerangkat() {
    const ids = Object.keys(EMP), terkunci = ids.filter(i => S.dev[i].model).length, anTod = S.log.filter(x => x.tgl === TODAY).length;
    const box = (t, i, c, n) => `<div class="col-12 col-md-4"><div class="info-box mb-0"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></div></div>`;
    $('#perangkatRoot').innerHTML = `
      <div class="row g-4 mb-4">${box('Akun dengan perangkat terkunci', 'phone', 'primary', `${terkunci} dari ${ids.length}`)}${box('Belum terdaftar', 'phone-flip', 'warning', ids.length - terkunci)}${box('Anomali lokasi hari ini', 'geo-alt', 'danger', anTod)}</div>
      <div class="card card-primary card-outline mb-4"><div class="card-header"><h3 class="card-title">Perangkat terkunci per akun</h3><div class="card-tools small text-secondary">1 akun = 1 perangkat</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Karyawan</th><th>Divisi</th><th>Perangkat terkunci</th><th>Terdaftar sejak</th><th>Login terakhir</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${ids.map(i => { const d = S.dev[i]; return `<tr><td class="fw-semibold">${esc(EMP[i].n)}</td><td>${esc(EMP[i].d)}</td>
            <td>${d.model ? `<i class="bi bi-phone me-1"></i>${esc(d.model)}` : '<span class="badge text-bg-warning">Belum terdaftar</span><div class="small text-secondary">Perangkat pertama yang login akan terkunci</div>'}</td>
            <td>${d.since ? fd(d.since) : '-'}</td><td>${d.last ? ft(d.last) : '-'}</td>
            <td class="text-end">${d.model ? `<button type="button" class="btn btn-sm btn-outline-danger" data-reset="${i}"><i class="bi bi-arrow-counterclockwise me-1"></i>Reset perangkat</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></div>
        <div class="card-footer bg-transparent small text-secondary">Reset dipakai saat karyawan mengganti atau kehilangan gadget. Setelah reset, perangkat pertama yang dipakai login akan terkunci otomatis dan tindakan dicatat.</div></div>
      <div class="card card-danger card-outline mb-0"><div class="card-header"><h3 class="card-title">Log anomali lokasi (di luar radius saat jam kerja)</h3><div class="card-tools small text-secondary">Aplikasi polling berkala, hanya dicatat</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Tanggal</th><th>Karyawan</th><th>Terdeteksi</th><th>Jarak dari lokasi</th><th>Durasi</th></tr></thead>
          <tbody>${S.log.slice().sort((a, b) => (b.tgl + b.jam).localeCompare(a.tgl + a.jam)).map(x => `<tr><td>${fd(x.tgl)}</td><td>${esc(EMP[x.emp].n)}<div class="small text-secondary">${esc(EMP[x.emp].d)}</div></td><td>${x.jam}</td><td>${fm(x.jarak)}</td><td>${esc(x.durasi)}</td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-secondary py-3">Belum ada anomali.</td></tr>'}</tbody></table></div></div></div>`;
  }
  function resetDevice(id) {
    const e = EMP[id]; if (!confirm(`Reset perangkat ${e.n}? Perangkat ${S.dev[id].model} tidak lagi bisa dipakai absen.`)) return;
    S.devHist.push([nowISO(), `Perangkat ${e.n} (${S.dev[id].model}) direset oleh ${ME}`]);
    S.dev[id] = { model: null, since: null, last: S.dev[id].last }; save();
    notify('phone', 'info', 'Perangkat absensi direset', `${e.n} · login berikutnya akan mengunci perangkat baru`, 'B08.html#perangkat');
    toast(`Perangkat ${e.n} direset`, 'success'); renderPerangkat();
  }

  // ---------------- ROUTER (hash) ----------------
  let curId = '';
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'monitoring', m = h.match(/^detail-(KET-\d+)$/);
    curId = m && S.ket[m[1]] ? m[1] : '';
    let key = curId ? 'detail' : ['monitoring', 'verifikasi', 'master', 'lokasi', 'perangkat'].includes(h) ? h : 'monitoring';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('#b08Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'detail' ? 'verifikasi' : key)));
    ({ monitoring: renderMonitoring, verifikasi: renderVerifikasi, detail: () => renderDetail(curId), master: renderMaster, lokasi: renderLokasi, perangkat: renderPerangkat })[key]();
    updateBadges(); window.scrollTo(0, 0);
  }

  // ---------------- INIT ----------------
  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    $('#mDate').value = F.date; $('#mDate').min = '2026-11-26'; $('#mDate').max = TODAY;
    $('#mDiv').innerHTML = '<option value="">Semua divisi</option>' + [...new Set(Object.values(EMP).map(e => e.d))].sort().map(d => `<option>${esc(d)}</option>`).join('');
    $('#mMode').innerHTML = '<option value="">Semua mode</option>' + MODES.map(x => `<option>${x}</option>`).join('');
    $('#mStatus').innerHTML = '<option value="">Semua status</option>' + STATUS_LIST.map(x => `<option>${x}</option>`).join('');
    bind('#mSearch', 'input', e => { F.q = e.target.value.trim(); renderMonitoring(); });
    bind('#mDate', 'change', e => { F.date = e.target.value || TODAY; renderMonitoring(); });
    bind('#mDiv', 'change', e => { F.div = e.target.value; renderMonitoring(); });
    bind('#mMode', 'change', e => { F.mode = e.target.value; renderMonitoring(); });
    bind('#mStatus', 'change', e => { F.status = e.target.value; renderMonitoring(); });
    bind('#mReset', 'click', () => { Object.assign(F, { q: '', date: TODAY, div: '', mode: '', status: '', box: '' }); $('#mSearch').value = ''; $('#mDate').value = TODAY; ['#mDiv', '#mMode', '#mStatus'].forEach(s => { $(s).value = ''; }); renderMonitoring(); });
    bind('#monBoxes', 'click', e => { const b = e.target.closest('[data-box]'); if (!b) return; e.preventDefault(); F.box = F.box === b.dataset.box ? '' : b.dataset.box; renderMonitoring(); });
    bind('#ketBoxes', 'click', e => { const b = e.target.closest('[data-ket]'); if (!b) return; e.preventDefault(); KF.tab = b.dataset.ket; renderVerifikasi(); });
    bind('#detailRoot', 'click', e => { const b = e.target.closest('[data-act]'); if (b && curId) decide(curId, b.dataset.act === 'setuju'); });
    bind('#detailRoot', 'input', e => { if (e.target.id === 'inAlasan') e.target.classList.remove('is-invalid'); });
    bind('#perangkatRoot', 'click', e => { const b = e.target.closest('[data-reset]'); if (b) resetDevice(b.dataset.reset); });

    // Master & lokasi: tombol paket C-05, tambah / hapus, dan perubahan isian
    ['#masterRoot', '#lokasiRoot'].forEach(root => {
      bind(root, 'click', e => {
        const p = e.target.closest('[data-pkg]'); if (p) return pkgAct(p.dataset.pkg);
        if (!editable()) return;
        const a = e.target.closest('[data-act]'), dg = e.target.closest('[data-delg]'), dc = e.target.closest('[data-delcal]'), dl = e.target.closest('[data-dell]');
        if (dg) { S.work.master = S.work.master.filter(g => g.id !== dg.dataset.delg); delete S.work.assign[dg.dataset.delg]; save(); return renderMaster(); }
        if (dc) { S.work.kalender.splice(+dc.dataset.delcal, 1); save(); return renderMaster(); }
        if (dl) { S.work.lokasi = S.work.lokasi.filter(l => l.id !== dl.dataset.dell); save(); return renderLokasi(); }
        if (!a) return;
        if (a.dataset.act === 'addGrup') {
          const nama = $('#ngNama').value.trim().replace(/\s+/g, ' '), mu = $('#ngMulai').value, se = $('#ngSelesai').value;
          if (!nama) { $('#ngNama').classList.add('is-invalid'); return toast('Isi nama grup dulu', 'danger'); }
          if (S.work.master.some(g => g.nama.toLowerCase() === nama.toLowerCase())) return toast('Nama grup sudah ada', 'danger');
          if (!mu || !se || se <= mu) return toast('Jam selesai harus setelah jam mulai', 'danger');
          const id = 'G' + (Math.max(0, ...S.work.master.map(g => +g.id.slice(1))) + 1);
          S.work.master.push({ id, nama, tipe: 'Shift', mulai: mu, selesai: se, hari: [1, 2, 3, 4, 5], window: 15, flex: false });
          S.work.assign[id] = S.work.lokasi.find(l => l.aktif).id; save(); toast(`Grup ${nama} ditambahkan`, 'success'); return renderMaster();
        }
        if (a.dataset.act === 'addCal') {
          const tgl = $('#nkTgl').value, nama = $('#nkNama').value.trim(), jenis = $('#nkJenis').value, grup = $('#nkGrup').value, ganti = $('#nkGanti').checked && jenis !== JL[0];
          if (!tgl || !nama) return toast('Isi tanggal dan nama libur', 'danger');
          if (S.work.kalender.some(c => c.tgl === tgl && c.grup === grup)) return toast('Tanggal itu sudah ada untuk grup tersebut', 'danger');
          S.work.kalender.push({ tgl, nama, jenis, grup, ganti }); save(); toast('Hari libur ditambahkan', 'success'); return renderMaster();
        }
        if (a.dataset.act === 'addLok') {
          const nama = $('#nlNama').value.trim(), lat = parseFloat($('#nlLat').value), lng = parseFloat($('#nlLng').value), rad = +$('#nlRad').value;
          if (!nama || isNaN(lat) || isNaN(lng)) return toast('Isi nama, latitude, dan longitude', 'danger');
          if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return toast('Koordinat tidak valid', 'danger');
          if (!(rad >= 10 && rad <= 5000)) return toast('Radius 10 sampai 5000 meter', 'danger');
          const id = 'L' + (Math.max(0, ...S.work.lokasi.map(l => +l.id.slice(1))) + 1);
          S.work.lokasi.push({ id, nama, lat, lng, radius: rad, aktif: true }); save(); toast(`Lokasi ${nama} ditambahkan`, 'success'); return renderLokasi();
        }
      });
    });
    bind('#masterRoot', 'change', onMasterChange);
    bind('#lokasiRoot', 'change', onLokasiChange);
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === KEY) { try { S = JSON.parse(e.newValue) || S; } catch (x) { /* abaikan */ } route(); } });
    route();
  });
})();