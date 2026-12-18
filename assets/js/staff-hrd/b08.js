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
  const TODAY = '2026-12-04'; // contoh; ganti dengan tanggal dari sistem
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

  const JN = 'Libur Nasional', JK = 'Libur Khusus (Cuti Bersama Boss)';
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
  const ST = [{ no: 'ST-0112', emp: 'E08', tgl: '2026-12-04', tujuan: 'Kantor Dinas Pendidikan Jatim', p: [-7.2575, 112.7521], radius: 150 }];

  // Absensi harian: { id, in, out, p: [lat,lng], ip, dev (kosong = sama dengan perangkat utama akun), izin }
  const A = (id, i, o, p, ip, dev) => ({ id, in: i, out: o, p, ip: ip || IPP + '10', dev: dev || '' });
  const ATT = {
    '2026-12-04': [
      A('E01', '07:58', '', O(.0002, .0001)), A('E02', '08:21', '', O(.0003, -.0002), IPP + '9'), A('E03', '08:05', '', O(-.0001, .0003)),
      A('E04', '08:00', '', HOME, '114.125.8.21'), A('E05', '08:10', '', BDG, '36.72.5.30'), A('E06', '07:50', '', O(.0001, .0001)),
      A('E07', '07:41', '', O(.0004, .0002), '36.85.201.7', 'Vivo Y22'), A('E08', '08:03', '', [-7.2572, 112.7523], '114.125.9.3'),
      { id: 'E09', izin: 'Izin sakit (surat dokter)' }, A('E10', '09:05', '', O(-.0002, .0002)),
      { id: 'E11' }, A('E12', '07:55', '', O(.0021, .0014))
    ],
    '2026-12-03': [
      A('E01', '07:58', '17:02', O(.0002, .0001)), A('E02', '07:59', '17:05', O(.0003, -.0002)), A('E03', '08:02', '', O(-.0001, .0003)),
      A('E04', '08:00', '17:00', HOME, '114.125.8.21'), A('E05', '08:12', '', BDG, '36.72.5.30'), A('E06', '07:45', '17:30', O(.0001, .0001)),
      A('E07', '07:05', '', O(.0004, .0002)), A('E08', '08:00', '17:00', O(.0001, .0002)), A('E09', '08:03', '', O(.0002, .0002)),
      { id: 'E10' }, A('E11', '08:30', '17:00', O(.0001, -.0001)), A('E12', '07:58', '17:01', O(.0002, .0003))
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
    // lokasi & assign dikelola sistem (deteksi otomatis), tidak ada input manual di web HRD
    assign: { G1: 'L1', G2: 'L1', G3: 'L1', G4: 'L1', G5: 'L1' },
    emp: Object.fromEntries(Object.entries(EMP).map(([id, e]) => [id, e.g])), // karyawan -> grup shift (ikut paket persetujuan)
    // ganti = null, atau { mode: 'tambah' (+N jam) | 'target' (N jam per hari), nilai, posisi: 'sebelum' | 'sesudah' shift, tgl: [hari pengganti] }
    kalender: [
      { tgl: '2026-12-11', nama: 'Cuti Bersama Boss', jenis: JK, grup: 'Semua', ganti: { mode: 'tambah', nilai: 1, posisi: 'sesudah', tgl: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23'] } },
      { tgl: '2026-12-25', nama: 'Hari Raya Natal', jenis: JN, grup: 'Semua', ganti: null },
      { tgl: '2027-01-01', nama: 'Tahun Baru Masehi', jenis: JN, grup: 'Semua', ganti: null }
    ]
  };
  const DEV0 = { E01: 'Samsung A54', E02: 'Xiaomi Redmi Note 12', E03: 'iPhone 13', E04: 'Oppo A78', E05: 'iPhone 12', E06: 'Samsung S23', E07: 'Vivo V27', E08: 'Realme 11', E09: 'Samsung A34', E10: 'iPhone SE', E11: 'Xiaomi Poco X5', E12: 'Oppo Reno 8' };
  const SEED_DEV = {}; Object.keys(EMP).forEach(id => { SEED_DEV[id] = { model: DEV0[id], since: '2026-10-05', last: '2026-12-04T07:5' + (+id.slice(1) % 10) }; });

  const SEED_KET = {
    'KET-0001': { emp: 'E02', tgl: '2026-12-04', jenis: 'Terlambat', ket: 'Ban motor bocor di Jl. Ahmad Yani, harus ditambal dulu.', lampiran: 'foto_ban_bocor.jpg', in: '08:21', out: '', ip: IPP + '9', dev: 'Xiaomi Redmi Note 12', p: O(.0003, -.0002), at: '2026-12-04T08:30', status: 'menunggu', decision: null, hist: [['2026-12-04T08:30', 'Karyawan mengirim keterangan di LP']] },
    'KET-0002': { emp: 'E07', tgl: '2026-12-04', jenis: 'Terlambat', ket: 'Jalan Rungkut banjir, harus memutar lewat tol.', lampiran: '', in: '07:41', out: '', ip: '36.85.201.7', dev: 'Vivo Y22', p: O(.0004, .0002), at: '2026-12-04T08:02', status: 'menunggu', decision: null, hist: [['2026-12-04T08:02', 'Karyawan mengirim keterangan di LP']] },
    'KET-0003': { emp: 'E03', tgl: '2026-12-03', jenis: 'Lupa clock-out', ket: 'Rapat dengan klien sampai 17:30, lupa clock-out.', lampiran: '', in: '08:02', out: '', ip: IPP + '10', dev: 'iPhone 13', p: O(-.0001, .0003), at: '2026-12-04T08:10', status: 'menunggu', decision: null, hist: [['2026-12-04T08:10', 'Karyawan mengirim keterangan di LP']] },
    'KET-0004': { emp: 'E05', tgl: '2026-12-03', jenis: 'Lupa clock-out', ket: 'WFA, laptop mati saat jam pulang dan baru sadar keesokan harinya.', lampiran: '', in: '08:12', out: '', ip: '36.72.5.30', dev: 'iPhone 12', p: BDG, at: '2026-12-04T08:40', status: 'diteruskan', verif: { at: '2026-12-04T09:15', by: ME, catatan: 'WFA, laptop mati saat jam pulang sehingga clock-out tidak terekam. Alasan masuk akal.', lembur: false }, decision: null, hist: [['2026-12-04T08:40', 'Karyawan mengirim keterangan di LP'], ['2026-12-04T09:15', `Diverifikasi ${ME} dan diteruskan ke ${KADIV}`]] },
    'KET-0005': { emp: 'E11', tgl: '2026-12-03', jenis: 'Terlambat', ket: 'Mengantar anak ke rumah sakit, surat keterangan RS terlampir.', lampiran: 'surat_rs.pdf', in: '08:30', out: '17:00', ip: IPP + '12', dev: 'Xiaomi Poco X5', p: O(.0001, -.0001), at: '2026-12-03T09:00', status: 'disetujui', note: 'Terlambat terverifikasi', verif: { at: '2026-12-03T09:40', by: ME, catatan: 'Surat keterangan RS valid.', lembur: false }, decision: { at: '2026-12-03T10:05', by: KADIV, alasan: 'Disetujui.' }, hist: [['2026-12-03T09:00', 'Karyawan mengirim keterangan di LP'], ['2026-12-03T09:40', `Diverifikasi ${ME} dan diteruskan ke ${KADIV}`], ['2026-12-03T10:05', `${KADIV} menyetujui. Keterangan "terlambat terverifikasi" ditambahkan, status di riwayat tetap terlambat`]] },
    'KET-0007': { emp: 'E10', tgl: '2026-12-03', jenis: 'Lupa clock-in', ket: 'Sudah di kantor sejak pagi mengikuti briefing, lupa clock-in. Bisa dikonfirmasi ke PIC magang.', lampiran: '', in: '', out: '', ip: '', dev: '', p: null, at: '2026-12-04T08:20', status: 'menunggu', decision: null, hist: [['2026-12-04T08:20', 'Karyawan mengirim keterangan di LP']] },
    'KET-0006': { emp: 'E12', tgl: '2026-11-27', jenis: 'Terlambat', ket: 'Kendaraan mogok.', lampiran: '', in: '08:50', out: '17:00', ip: '112.215.3.3', dev: 'Oppo Reno 8', p: [-7.4300, 112.7200], at: '2026-11-20T09:10', status: 'ditolak', verif: { at: '2026-11-20T10:20', by: ME, catatan: 'Koordinat dan IP tidak sesuai dengan keterangan.', lembur: false }, decision: { at: '2026-11-20T11:00', by: KADIV, alasan: 'Koordinat clock-in sekitar 12 km dari kantor dan IP berbeda, alasan tidak sesuai bukti.' }, hist: [['2026-11-20T09:10', 'Karyawan mengirim keterangan di LP'], ['2026-11-20T10:20', `Diverifikasi ${ME} dan diteruskan ke ${KADIV}`], ['2026-11-20T11:00', `${KADIV} menolak. Status tetap terlambat, pengajuan tersimpan di riwayat`]] }
  };

  // ---------------- STATE (localStorage, opsional) ----------------
  // live = versi aktif (hasil ACC). work = salinan yang sedang diedit Staff HRD.
  // pkg.status: '' (aktif / draft diturunkan dari perbedaan work vs live) | 'menunggu' | 'revisi'
  const KEY = 'leap_b08_state_v5';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.live) S = {
    live: clone(SEED_WORK), work: clone(SEED_WORK),
    pkg: { status: '', round: 1, sent: null, decision: null, hist: [['2026-11-20T10:00', `Versi awal diaktifkan setelah di-ACC ${KADIV}`]] },
    ket: clone(SEED_KET), dev: clone(SEED_DEV)
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

  const dirty = () => JSON.stringify(S.work) !== JSON.stringify(S.live);
  const pkgState = () => S.pkg.status || (dirty() ? 'draft' : 'aktif');
  const editable = () => S.pkg.status !== 'menunggu';
  const gOf = (src, id) => src.master.find(g => g.id === id);
  const grpOf = (id, src = S.live) => (src.emp && src.emp[id]) || EMP[id].g;   // grup shift karyawan
  const hm = n => `${p2(Math.floor(n / 60))}:${p2(n % 60)}`;
  // Grup + penyesuaian jam pengganti libur khusus pada tanggal tertentu (target shift menyesuaikan otomatis)
  function adjGrp(g, z, nama) {
    const base = (mm(g.selesai) - mm(g.mulai)) / 60, tambah = Math.round((z.mode === 'tambah' ? z.nilai : Math.max(0, z.nilai - base)) * 60);
    return { ...g, mulai: z.posisi === 'sebelum' ? hm(mm(g.mulai) - tambah) : g.mulai, selesai: z.posisi === 'sesudah' ? hm(mm(g.selesai) + tambah) : g.selesai,
      tambah, pengganti: tambah ? `+${r1(tambah / 60)} jam pengganti ${nama}` : '' };
  }
  function gFor(id, tgl, src = S.live) {
    const g = gOf(src, grpOf(id, src)), c = src.kalender.find(x => x.ganti && x.ganti.tgl.includes(tgl) && (x.grup === 'Semua' || x.grup === g.id));
    return c ? adjGrp(g, c.ganti, c.nama) : g;
  }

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
    const l = S.live.lokasi.find(x => x.id === S.live.assign[grpOf(id)]);
    return l ? { nama: l.nama, p: [l.lat, l.lng], radius: l.radius } : null;
  }
  // jam = jam rekaman (HH:MM). Geofence tidak dinilai bila rekaman di luar jam kerja (+/- window) atau pada hari libur.
  function placeOf(id, tgl, p, jam) {
    const loc = lokasiOf(id, tgl);
    if (!p) return { loc, jarak: null, luar: false, off: false };
    if (!loc) return { loc: null, jarak: null, luar: false, off: false };
    const g = gFor(id, tgl);
    const off = !!jam && (libur(g, tgl) || mm(jam) < mm(g.mulai) - g.window || mm(jam) > mm(g.selesai) + g.window);
    const jarak = haversine(p[0], p[1], loc.p[0], loc.p[1]);
    return { loc, jarak, luar: !off && jarak > loc.radius, off };
  }
  const ketList = () => Object.keys(S.ket).map(id => ({ id, ...S.ket[id] }));
  const ketOf = (emp, tgl) => ketList().filter(k => k.emp === emp && k.tgl === tgl);
  const devOf = id => S.dev[id].model;

  // Satu baris monitoring
  function rowOf(a, tgl) {
    const e = EMP[a.id], g = gFor(a.id, tgl), place = placeOf(a.id, tgl, a.p, a.in), ks = ketOf(a.id, tgl);
    const past = tgl < TODAY, ok = k => k.status === 'disetujui';
    const late = !!a.in && !g.flex && mm(a.in) > mm(g.mulai) + g.window;
    const lateNote = late ? (ks.find(k => ok(k) && k.jenis === 'Terlambat') || {}).note || '' : ''; // status tetap Terlambat, hanya ditambah keterangan
    const inOk = !a.in && !a.izin && ks.some(k => ok(k) && k.jenis === 'Lupa clock-in');
    const outOk = ks.some(k => ok(k) && k.jenis === 'Lupa clock-out');
    const noOut = !!a.in && !a.out && !a.izin && !outOk && (past || mm(NOW) > mm(g.selesai));
    let st;
    if (a.izin) st = 'Izin';
    else if (!a.in && inOk) st = 'Hadir (dikoreksi)';
    else if (!a.in) st = past || mm(NOW) > mm(g.mulai) + g.window ? (past ? 'Tidak hadir' : 'Belum absen') : 'Belum waktunya';
    else if (late) st = 'Terlambat';
    else st = 'Hadir';
    const devPakai = a.dev || devOf(a.id);
    return { a, e, g, place, ks, st, late, lateNote, noOut, hadir: !!a.in || inOk, devPakai, devOk: !!a.in && devPakai === devOf(a.id), luar: place.luar, id: a.id };
  }
  const ST_COLOR = { Hadir: 'success', 'Hadir (dikoreksi)': 'success', Terlambat: 'warning', Izin: 'info', 'Tidak hadir': 'danger', 'Belum absen': 'secondary', 'Belum waktunya': 'secondary' };
  const STATUS_LIST = ['Hadir', 'Hadir (dikoreksi)', 'Terlambat', 'Izin', 'Tidak hadir', 'Belum absen'];

  // Penanda otomatis pada keterangan
  function flags(k) {
    if (!k.in) return [['Tidak ada rekaman clock-in', 'secondary']];
    const f = [], e = EMP[k.emp], d = S.dev[k.emp];
    if (GEO.includes(e.m) && !k.ip.startsWith(IPP)) f.push(['IP berbeda', 'warning']);
    if (d.model && k.dev !== d.model) f.push(['Bukan perangkat utama', 'danger']);
    const pl = placeOf(k.emp, k.tgl, k.p, k.in);
    if (pl.luar) f.push(['Di luar radius', 'danger']);
    return f.length ? f : [['Tidak ada kejanggalan', 'success']];
  }
  const flagBadges = k => flags(k).map(([t, c]) => `<span class="badge rounded-pill text-bg-${c} me-1 mb-1">${t}</span>`).join('');
  // menunggu = menunggu verifikasi Staff HRD, diteruskan = menunggu ACC Kadiv HRD
  const KC = { menunggu: 'warning', diteruskan: 'primary', disetujui: 'success', ditolak: 'danger' };
  const KT = { menunggu: 'Menunggu verifikasi', diteruskan: 'Menunggu ACC Kadiv HRD', disetujui: 'Disetujui Kadiv HRD', ditolak: 'Ditolak Kadiv HRD' };
  const JLBL = { Terlambat: 'Terlambat', 'Lupa clock-in': 'Lupa Absen (clock-in)', 'Lupa clock-out': 'Lupa Absen (clock-out)' };
  const JCOL = { Terlambat: 'warning', 'Lupa clock-in': 'info', 'Lupa clock-out': 'info' };
  const pending = () => ketList().filter(k => k.status === 'menunggu');
  function updateBadges() {
    const n = pending().length + (S.pkg.status === 'revisi' ? 1 : 0);   // hanya yang perlu dikerjakan Staff HRD
    if (window.setNavBadge) window.setNavBadge('B08.html', n);
    const tb = $('#tabKetBadge'); if (tb) { tb.textContent = pending().length; tb.classList.toggle('d-none', !pending().length); }
  }

  // ---------------- 1. MONITORING ----------------
  const F = { q: '', date: TODAY, div: '', mode: '', status: '', box: '' };
  const BOXES = [
    ['', 'Hadir', 'check2-circle', 'primary', r => r.hadir, 'hadir'],
    ['terlambat', 'Terlambat', 'alarm', 'warning', r => r.st === 'Terlambat', 'terlambat'],
    ['noout', 'Belum clock-out', 'box-arrow-right', 'danger', r => r.noOut, 'noout'],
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
    ;
    $('#monTitle').textContent = `Kehadiran ${dayName(F.date)}, ${fd(F.date)}${F.date === TODAY ? ' (hari ini)' : ''}`;
    $('#monCount').textContent = `${rows.length} dari ${all.length} karyawan`;
    $('#monBody').innerHTML = rows.length ? rows.map(r => {
      const a = r.a, pl = r.place, ks = r.ks[0];
      const lok = !a.p ? '<span class="text-secondary">-</span>' : pl.loc
        ? `${pl.off ? '<span class="badge rounded-pill text-bg-secondary">Geofence nonaktif</span>' : `<span class="badge rounded-pill text-bg-${pl.luar ? 'danger' : 'success'}">${pl.luar ? 'Di luar radius' : 'Dalam radius'}</span>`}<div class="small text-secondary text-nowrap">${fm(pl.jarak)} dari ${esc(pl.loc.nama)}</div><div class="small">${mapA(a.p, 'Lihat peta')}</div>`
        : `<span class="badge rounded-pill text-bg-secondary">Tanpa geofence</span><div class="small">${mapA(a.p, 'Lihat peta')}</div>`;
      const dev = !a.in ? '<span class="text-secondary">-</span>' : r.devOk ? `<span class="small">${esc(r.devPakai)}</span><div><span class="badge text-bg-success">Perangkat utama</span></div>` : `<span class="small">${esc(r.devPakai)}</span><div><span class="badge text-bg-danger">Bukan perangkat utama</span></div>`;
      const aksi = ks ? `<a href="#detail-${ks.id}" class="btn btn-sm btn-outline-primary text-nowrap">${ks.status === 'menunggu' ? 'Verifikasi' : 'Lihat keterangan'}</a>` : '<span class="text-secondary">-</span>';
      return `<tr>
        <td><div class="fw-semibold">${esc(r.e.n)}</div><div class="small text-secondary">${esc(r.e.d)}</div></td>
        <td><span class="badge rounded-pill text-bg-secondary text-nowrap">${r.e.m}</span></td>
        <td class="text-nowrap">${r.g.mulai} - ${r.g.selesai}<div class="small text-secondary">${esc(r.g.tipe)}${r.g.pengganti ? ` · ${esc(r.g.pengganti)}` : ''}</div></td>
        <td class="text-nowrap fw-semibold">${a.in || '<span class="text-secondary fw-normal">-</span>'}</td>
        <td class="text-nowrap fw-semibold">${a.out || '<span class="text-secondary fw-normal">-</span>'}${r.noOut ? '<div><span class="badge text-bg-danger">Belum clock-out</span></div>' : ''}</td>
        <td><span class="badge rounded-pill text-bg-${ST_COLOR[r.st]}">${a.izin ? a.izin : r.st}</span>${r.lateNote ? `<div class="small text-secondary">${esc(r.lateNote)}</div>` : r.st === 'Hadir (dikoreksi)' ? '<div class="small text-secondary">Dikoreksi, clock-in tetap kosong</div>' : ''}</td>
        <td>${lok}</td><td>${dev}</td><td class="text-end">${aksi}</td></tr>`;
    }).join('') : `<tr><td colspan="9" class="text-center text-secondary py-4">${(ATT[F.date] || []).length ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada data contoh untuk tanggal ini (tersedia 3 dan 4 Des 2026).'}</td></tr>`;
  }

  // ---------------- 2. VERIFIKASI ----------------
  const KF = { tab: '' };
  function renderVerifikasi() {
    updateBadges();
    const all = ketList().sort((a, b) => b.at.localeCompare(a.at));
    const cnt = s => all.filter(k => k.status === s).length;
    const boxes = [['', 'Semua (riwayat)', 'inboxes', 'secondary', all.length], ['menunggu', 'Menunggu verifikasi', 'hourglass-split', 'warning', cnt('menunggu')], ['diteruskan', 'Menunggu ACC Kadiv', 'send-check', 'primary', cnt('diteruskan')], ['disetujui', 'Disetujui', 'check2-circle', 'success', cnt('disetujui')], ['ditolak', 'Ditolak', 'x-circle', 'danger', cnt('ditolak')]];
    $('#ketBoxes').innerHTML = boxes.map(([k, t, i, c, n]) => `<div class="col-6 col-xl"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${KF.tab === k ? 'active-filter' : ''}" data-ket="${k}">
      <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`).join('');
    const rows = all.filter(k => !KF.tab || k.status === KF.tab);
    $('#ketCount').textContent = `${rows.length} keterangan · semua pengajuan tersimpan di riwayat, termasuk yang ditolak`;
    $('#ketBody').innerHTML = rows.length ? rows.map(k => {
      const e = EMP[k.emp], g = gFor(k.emp, k.tgl);
      const jv = k.jenis === 'Lupa clock-in' ? `Masuk ${g.mulai} → asli <b>kosong</b><div class="small text-secondary">tidak ada rekaman clock-in</div>` : k.jenis === 'Terlambat' ? `Masuk ${g.mulai} → asli <b>${k.in}</b><div class="small text-secondary">terlambat ${Math.max(0, mm(k.in) - mm(g.mulai))} menit</div>` : `Pulang ${g.selesai} → asli <b>kosong</b><div class="small text-secondary">masuk ${k.in}</div>`;
      return `<tr><td><div class="fw-semibold">${esc(e.n)}</div><div class="small text-secondary">${esc(e.d)} · ${e.m}</div></td>
        <td class="text-nowrap">${fd(k.tgl)}</td><td><span class="badge rounded-pill text-bg-${JCOL[k.jenis]}">${JLBL[k.jenis]}</span></td>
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
    const e = EMP[k.emp], g = gFor(k.emp, k.tgl), pl = placeOf(k.emp, k.tgl, k.p, k.in), d = S.dev[k.emp];
    const riwayat = ketList().filter(x => x.emp === k.emp && x.id !== id);
    const terlambat30 = riwayat.filter(x => x.jenis === 'Terlambat' && x.tgl <= TODAY && x.tgl >= '2026-11-05').length + (k.jenis === 'Terlambat' ? 1 : 0);
    const hist = k.hist.slice().sort((a, b) => b[0].localeCompare(a[0]));
    const ipOk = !GEO.includes(e.m) || k.ip.startsWith(IPP);
    const ic = { ok: ['check-circle-fill', 'success'], warn: ['exclamation-triangle-fill', 'warning'], bad: ['x-circle-fill', 'danger'], na: ['dash-circle', 'secondary'] };
    const cek = !k.in ? [] : [
      ['IP', esc(k.ip), !GEO.includes(e.m) ? 'na' : ipOk ? 'ok' : 'warn',
        !GEO.includes(e.m) ? `Mode ${e.m}: IP tidak dinilai.` : ipOk ? 'Sama dengan jaringan kantor.' : 'Bukan jaringan kantor. Tanyakan apakah karyawan memang bukan di kantor saat clock-in.'],
      ['Perangkat', esc(k.dev), k.dev === d.model ? 'ok' : 'bad',
        k.dev === d.model ? 'Sama dengan perangkat utama akun.' : `Bukan perangkat utama akun (${esc(d.model)}). Sistem mengunci 1 akun ke 1 perangkat utama. Tanyakan alasannya ke karyawan (ganti HP atau absen titipan).`],
      ['Koordinat', `${k.p[0]}, ${k.p[1]} (${mapA(k.p, 'buka peta')})`, !pl.loc || pl.off ? 'na' : pl.luar ? 'bad' : 'ok',
        !pl.loc ? `Mode ${e.m}: tidak dikunci radius, GPS hanya direkam.` : pl.off ? 'Clock-in di luar jam kerja atau pada hari libur: geofence nonaktif, GPS hanya direkam.' : `${fm(pl.jarak)} dari ${esc(pl.loc.nama)} (radius ${pl.loc.radius} m). ${pl.luar ? 'Di luar radius kantor.' : 'Di dalam radius.'}`]
    ];
    const nBad = cek.filter(c => c[2] === 'bad' || c[2] === 'warn').length;
    const rekom = nBad ? `<div class="alert alert-warning small py-2 mb-3"><b>${nBad} pemeriksaan perlu perhatian.</b> Bandingkan dengan keterangan karyawan, lalu tulis temuanmu di catatan verifikasi supaya ${KADIV} bisa mempertimbangkan.</div>`
      : '<div class="alert alert-success small py-2 mb-3"><b>Semua pemeriksaan sesuai.</b> Tulis hasil pembacaanmu di catatan verifikasi.</div>';
    let bukti = `<ol class="small text-secondary ps-3 mb-3"><li>Baca keterangan karyawan.</li><li>Periksa IP, perangkat, dan koordinat di bawah ini. Sistem mendeteksinya otomatis saat clock-in.</li><li>Isi catatan verifikasi lalu teruskan ke ${KADIV}. Keputusan ACC atau tolak ada di ${KADIV}.</li></ol>`
      + kv([['Jam asli', k.jenis === 'Lupa clock-in' ? `Jadwal masuk ${g.mulai}, <b>tidak ada rekaman clock-in</b>` : k.jenis === 'Terlambat' ? `<b>${k.in}</b> (jadwal ${g.mulai}, toleransi ${g.window} menit, selisih ${Math.max(0, mm(k.in) - mm(g.mulai))} menit)` : `Masuk ${k.in}, <b>belum clock-out</b> (jadwal pulang ${g.selesai})`]])
      + `<div class="table-responsive mt-2"><table class="table table-sm align-middle mb-3"><thead><tr><th style="width:2rem"></th><th>Pemeriksaan</th><th>Hasil rekaman</th><th>Artinya</th></tr></thead><tbody>${cek.map(([n, v, st, t]) => `<tr><td><i class="bi bi-${ic[st][0]} text-${ic[st][1]}"></i></td><td class="fw-semibold">${n}</td><td>${v}</td><td class="small">${t}</td></tr>`).join('')}</tbody></table></div>` + rekom;
    if (!k.in) bukti = bukti.slice(0, bukti.indexOf('<div class="table-responsive')) + '<div class="alert alert-secondary small py-2 mb-3"><b>Tidak ada IP, perangkat, atau koordinat</b> karena karyawan tidak clock-in. Konfirmasi dulu ke PIC atau atasan langsung (mis. lewat WhatsApp), lalu catat hasil konfirmasinya di catatan verifikasi.</div>';
    const dec = k.decision ? `<div class="${k.status === 'disetujui' ? 'text-success' : 'text-danger'}"><i class="bi bi-${k.status === 'disetujui' ? 'check-circle-fill' : 'x-circle-fill'} me-1"></i>${KT[k.status]} · ${ft(k.decision.at)}</div><div class="small mt-1">Alasan ${esc(k.decision.by)}: ${esc(k.decision.alasan || '-')}</div>` : '';
    const vf = k.verif ? `<div class="small mb-2"><i class="bi bi-person-check me-1"></i>Diverifikasi ${esc(k.verif.by)} · ${ft(k.verif.at)}<br>Catatan: ${esc(k.verif.catatan)}${k.verif.lembur ? '<br><span class="badge text-bg-info">Jam telat diganti lembur</span>' : ''}</div>` : '';
    let keputusan, judul = 'Verifikasi Staff HRD';
    if (k.status === 'menunggu') {
      keputusan = `<label class="form-label small fw-semibold" for="inAlasan">Catatan verifikasi (wajib)</label>
        <textarea id="inAlasan" class="form-control mb-3" rows="2" placeholder="Hasil membaca keterangan dan memeriksa IP, perangkat, koordinat"></textarea>
        ${k.jenis === 'Terlambat' ? '<div class="form-check mb-3"><input class="form-check-input" type="checkbox" id="inLembur"><label class="form-check-label small" for="inLembur">Jam telat diganti dengan lembur</label></div>' : ''}
        <button type="button" class="btn btn-primary" data-act="verif"><i class="bi bi-send-check me-1"></i>Verifikasi &amp; teruskan ke ${KADIV}</button>
        <div class="form-text">Staff HRD tidak menyetujui atau menolak. Keputusan ada di ${KADIV}. ${k.jenis === 'Terlambat' ? 'Kalau disetujui, keterangan ditambahkan tetapi status di riwayat tetap terlambat dan jam asli tidak diubah.' : k.jenis === 'Lupa clock-in' ? 'Kalau disetujui, status menjadi "hadir (dikoreksi)" dan jam clock-in tetap kosong.' : 'Kalau disetujui, tidak lagi dihitung "belum clock-out" dan jam clock-out tetap kosong.'}</div>`;
    } else if (k.status === 'diteruskan') {
      keputusan = `${vf}<div class="alert alert-primary small py-2 mb-3"><i class="bi bi-hourglass-split me-1"></i>Menunggu keputusan ${KADIV}. WA sudah terkirim ke ${KADIV}.</div>
        <div class="rule-box"><div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi prototipe (hapus saat tersambung ke role ${KADIV})</div>
          <input id="inKadiv" class="form-control form-control-sm mb-2" placeholder="Alasan jika ditolak (wajib untuk menolak)">
          <div class="d-flex gap-2"><button type="button" class="btn btn-sm btn-success" data-act="acc">ACC sebagai ${KADIV}</button><button type="button" class="btn btn-sm btn-outline-danger" data-act="kadivTolak">Tolak</button></div></div>`;
    } else { keputusan = vf + dec; judul = 'Hasil'; }
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#verifikasi" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(e.n)}</span><span class="badge rounded-pill text-bg-${JCOL[k.jenis]}">${JLBL[k.jenis]}</span><span class="badge rounded-pill text-bg-${KC[k.status]}">${KT[k.status]}</span><span class="small text-secondary">${id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          ${card('primary', 'Data karyawan', kv([['Nama', esc(e.n)], ['Divisi', esc(e.d)], ['Mode kerja', e.m], ['Grup jam', `${esc(g.nama)} (${g.mulai} - ${g.selesai})`], ['Tanggal', `${dayName(k.tgl)}, ${fd(k.tgl)}`], ['Dikirim', ft(k.at)], ['Terlambat 30 hari', `${terlambat30} kali (termasuk ini)`]]))}
          ${card('info', 'Riwayat', `<ul class="tl">${hist.map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul>`)}
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          ${card('warning', 'Keterangan karyawan', `<p class="mb-2">${esc(k.ket)}</p><div class="small text-secondary">${k.jenis === 'Terlambat' ? `Lampiran: ${k.lampiran ? `<i class="bi bi-paperclip"></i> ${esc(k.lampiran)}` : 'tidak ada'}` : 'Lupa Absen: cukup alasan, foto bukti tidak diwajibkan.'}</div>${k.note ? `<div class="mt-2"><span class="badge text-bg-info">${esc(k.note)}</span> <span class="small text-secondary">status di riwayat tetap terlambat</span></div>` : ''}`)}
          ${card('secondary', 'Pemeriksaan bukti sistem', bukti)}
          ${riwayat.length ? card('info', 'Keterangan lain dari karyawan ini', `<ul class="list-unstyled mb-0 small">${riwayat.map(x => `<li class="py-1 border-bottom"><a href="#detail-${x.id}">${fd(x.tgl)} · ${JLBL[x.jenis]}</a> <span class="badge rounded-pill text-bg-${KC[x.status]}">${KT[x.status]}</span></li>`).join('')}</ul>`) : ''}
          ${card(k.status === 'diteruskan' ? 'primary' : 'success', judul, keputusan)}
        </div>
      </div>`;
  }
  // Staff HRD: baca + verifikasi, lalu teruskan ke Kadiv HRD
  function verifikasi(id) {
    const k = S.ket[id], e = EMP[k.emp], catatan = ($('#inAlasan').value || '').trim(), lembur = !!($('#inLembur') && $('#inLembur').checked);
    if (!catatan) { $('#inAlasan').classList.add('is-invalid'); return toast('Isi catatan verifikasi dulu', 'danger'); }
    k.status = 'diteruskan'; k.verif = { at: nowISO(), by: ME, catatan, lembur };
    k.hist.push([nowISO(), `Diverifikasi ${ME}${lembur ? ' (jam telat diganti lembur)' : ''} dan diteruskan ke ${KADIV}. Sistem mengirim WA ke ${KADIV}`]);
    save(); notify('send-check', 'primary', 'Keterangan absensi diteruskan', `${e.n} · ${fd(k.tgl)} · ${JLBL[k.jenis]}`, `B08.html#detail-${id}`);
    toast(`Diteruskan ke ${KADIV}. WA terkirim`, 'success'); updateBadges(); renderDetail(id);
  }
  // Kadiv HRD: ACC / tolak (disimulasikan di prototipe). Ditolak tetap tersimpan di riwayat.
  function kadivDecide(id, ok) {
    const k = S.ket[id], e = EMP[k.emp], alasan = ($('#inKadiv').value || '').trim();
    if (!ok && !alasan) { $('#inKadiv').classList.add('is-invalid'); return toast('Isi alasan penolakan dulu', 'danger'); }
    k.status = ok ? 'disetujui' : 'ditolak'; k.decision = { at: nowISO(), by: KADIV, alasan: alasan || 'Disetujui.' };
    if (ok && k.jenis === 'Terlambat') k.note = k.verif && k.verif.lembur ? 'Terlambat diganti lembur' : 'Terlambat terverifikasi';
    k.hist.push([nowISO(), ok ? `${KADIV} menyetujui. ${k.jenis === 'Terlambat' ? `Keterangan "${k.note.toLowerCase()}" ditambahkan, status di riwayat tetap terlambat` : k.jenis === 'Lupa clock-in' ? 'Status menjadi hadir (dikoreksi), clock-in tetap kosong' : 'Tidak lagi dihitung belum clock-out, jam asli tidak diubah'}` : `${KADIV} menolak: ${alasan}. Status tetap, pengajuan tersimpan di riwayat`]);
    save(); notify(ok ? 'check2-circle' : 'x-circle', ok ? 'success' : 'danger', ok ? 'Keterangan absensi disetujui' : 'Keterangan absensi ditolak', `${e.n} · ${fd(k.tgl)} · ${JLBL[k.jenis]}`, `B08.html#detail-${id}`);
    toast(ok ? `Disetujui. Notifikasi dikirim ke ${e.n}` : `Ditolak. Notifikasi dikirim ke ${e.n}`, ok ? 'success' : 'secondary');
    updateBadges(); renderDetail(id);
  }

  // ---------------- 4. PAKET C-05 (grup shift, anggota grup, kalender libur) ----------------
  const PS = { aktif: ['Sedang berlaku', 'success'], draft: ['Draft perubahan', 'warning'], menunggu: ['Menunggu ACC Kadiv HRD', 'secondary'], revisi: ['Perlu revisi', 'danger'] };
  function pkgBar() {
    const st = pkgState(), p = S.pkg, [t, c] = PS[st];
    let body = '', acts = '';
    if (st === 'menunggu') body = `<div class="small text-secondary"><i class="bi bi-clock-history me-1"></i>Diajukan ${ft(p.sent)} (pengajuan ke-${p.round}). WA sudah terkirim ke ${KADIV}. Isian terkunci sampai ada keputusan. Versi yang sedang berlaku tetap dipakai.</div>
      <div class="rule-box mt-3"><div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi prototipe (hapus saat tersambung ke role ${KADIV})</div>
        <input id="pkgAlasan" class="form-control form-control-sm mb-2" placeholder="Alasan jika ditolak (wajib untuk menolak)">
        <div class="d-flex gap-2"><button type="button" class="btn btn-sm btn-success" data-pkg="acc">ACC sebagai Kadiv HRD</button><button type="button" class="btn btn-sm btn-outline-danger" data-pkg="tolak">Tolak</button></div></div>`;
    else {
      if (st === 'revisi') body += `<div class="alert alert-danger small py-2"><b>Ditolak ${esc(p.decision.by)}</b> · ${ft(p.decision.at)}<br>${esc(p.decision.alasan)}<br>Perbaiki isian lalu ajukan ulang.</div>`;
      body += `<div class="small text-secondary">${st === 'aktif' ? 'Tidak ada perubahan. Ubah grup shift, anggota grup, atau kalender libur di bawah, lalu ajukan.' : 'Perubahan belum berlaku. Absensi masih memakai versi yang sedang berlaku sampai di-ACC.'}</div>`;
      acts = `<button type="button" class="btn btn-primary btn-sm" data-pkg="submit" ${st === 'aktif' ? 'disabled' : ''}><i class="bi bi-send me-1"></i>${st === 'revisi' ? 'Ajukan ulang' : 'Ajukan ke Kadiv HRD'}</button>${st !== 'aktif' ? '<button type="button" class="btn btn-outline-secondary btn-sm" data-pkg="discard">Buang perubahan</button>' : ''}`;
    }
    const h = p.hist.slice().sort((a, b) => b[0].localeCompare(a[0])).slice(0, 3).map(([w, x]) => `<li><div class="small text-secondary">${ft(w)}</div>${esc(x)}</li>`).join('');
    return `<div class="card card-info card-outline mb-4"><div class="card-header"><h3 class="card-title">Persetujuan grup shift &amp; kalender libur</h3><div class="card-tools d-flex gap-2 align-items-center">${acts}<span class="badge text-bg-${c}">${t}</span></div></div>
      <div class="card-body"><div class="row g-4"><div class="col-lg-8">${body}</div><div class="col-lg-4"><div class="small fw-semibold mb-2">Riwayat pengajuan</div><ul class="tl mb-0">${h}</ul></div></div>
      <div class="form-text mt-3">Pengajuan ini mencakup grup shift (master jam kerja), anggota tiap grup, dan kalender libur beserta jam pengganti. Semuanya disetujui sekaligus oleh ${KADIV}.</div></div></div>`;
  }
  function pkgAct(a) {
    const p = S.pkg;
    if (a === 'submit') {
      if (!dirty() && p.status !== 'revisi') return;
      p.status = 'menunggu'; p.sent = nowISO(); p.round = (p.round || 0) + 1; p.decision = null;
      p.hist.push([nowISO(), `Pengajuan pengaturan diajukan ke ${KADIV} oleh ${ME} (pengajuan ke-${p.round}). Sistem mengirim WA ke ${KADIV}`]);
      toast(`Diajukan. WA terkirim ke ${KADIV}`, 'success');
    }
    if (a === 'discard') { if (!confirm('Buang semua perubahan dan kembali ke versi yang sedang berlaku?')) return; S.work = clone(S.live); p.status = ''; p.hist.push([nowISO(), `Perubahan dibuang oleh ${ME}`]); toast('Kembali ke versi yang sedang berlaku', 'secondary'); }
    if (a === 'acc') {
      S.live = clone(S.work); p.status = ''; p.decision = { at: nowISO(), by: KADIV, alasan: '' };
      p.hist.push([nowISO(), `${KADIV} menyetujui (ACC). Sistem menyimpan dan mengaktifkan grup shift, anggota grup, dan kalender libur`]);
      notify('check2-circle', 'success', 'Master absensi diperbarui', 'Grup shift, anggota grup, dan kalender libur versi baru sudah aktif', 'B08.html#master');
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

  // ---------------- 5. GRUP SHIFT, ANGGOTA GRUP & KALENDER LIBUR ----------------
  const HR = [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab']];
  const grpName = id => (id === 'Semua' ? 'Semua grup' : (gOf(S.work, id) || { nama: id }).nama);
  const gantiTxt = z => !z ? '<span class="text-secondary">-</span>' : `${z.mode === 'tambah' ? `+${z.nilai} jam per hari` : `target ${z.nilai} jam per hari`}, ${z.posisi} shift<div class="small text-secondary">${z.tgl.length} hari: ${fd(z.tgl[0])} - ${fd(z.tgl[z.tgl.length - 1])}</div>`;
  function renderMaster() {
    const m = S.work.master, cal = S.work.kalender.slice().sort((a, b) => a.tgl.localeCompare(b.tgl)), ids = Object.keys(EMP), nAng = gid => ids.filter(i => grpOf(i, S.work) === gid).length;
    $('#masterRoot').innerHTML = pkgBar() + `
      <div class="card card-warning card-outline mb-4"><div class="card-header"><h3 class="card-title">Grup shift (master jam kerja)</h3><div class="card-tools d-flex gap-2 align-items-center"><span class="small text-secondary">${m.length} grup</span>
          <button type="button" class="btn btn-primary btn-sm" data-open="grp" ${dis()}><i class="bi bi-plus-lg me-1"></i>Tambah grup</button></div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Grup / shift</th><th>Tipe kerja</th><th>Mulai</th><th>Selesai</th><th>Hari kerja</th><th>Window ± (menit)</th><th>Fleksibel</th><th>Anggota</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${m.map(g => `<tr>
            <td style="min-width:160px"><input class="form-control form-control-sm" data-g="${g.id}" data-f="nama" value="${esc(g.nama)}" ${dis()} aria-label="Nama grup"></td>
            <td><select class="form-select form-select-sm" data-g="${g.id}" data-f="tipe" ${dis()}>${['Full Time', 'Part Time', 'Freelance', 'Magang', 'Shift'].map(t => `<option ${t === g.tipe ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
            <td><input type="time" class="form-control form-control-sm" data-g="${g.id}" data-f="mulai" value="${g.mulai}" ${dis()}></td>
            <td><input type="time" class="form-control form-control-sm" data-g="${g.id}" data-f="selesai" value="${g.selesai}" ${dis()}></td>
            <td style="min-width:290px">${HR.map(([n, t]) => `<label class="hari-chk"><input type="checkbox" class="form-check-input mt-0" data-g="${g.id}" data-hari="${n}" ${g.hari.includes(n) ? 'checked' : ''} ${dis()}>${t}</label>`).join('')}</td>
            <td><input type="number" min="0" max="60" class="form-control form-control-sm" style="max-width:80px" data-g="${g.id}" data-f="window" value="${g.window}" ${dis()}></td>
            <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" data-g="${g.id}" data-f="flex" ${g.flex ? 'checked' : ''} ${dis()} aria-label="Fleksibel"></div></td>
            <td class="text-nowrap">${nAng(g.id)} orang</td>
            <td class="text-end">${nAng(g.id) || S.work.kalender.some(c => c.grup === g.id) ? '<span class="text-secondary small">Dipakai</span>' : `<button type="button" class="btn btn-sm btn-outline-danger" data-delg="${g.id}" ${dis()} title="Hapus grup"><i class="bi bi-trash"></i></button>`}</td></tr>`).join('')}</tbody>
        </table></div></div>
        <div class="card-footer bg-transparent form-text">Window clock-in dibuka ${m[0] ? m[0].window : 15} menit sebelum sampai sesudah jam mulai. Lewat dari itu dihitung terlambat, kecuali grup fleksibel (freelance dan magang, hanya menghitung kehadiran fisik). WFA dihitung mandiri oleh karyawan agar memenuhi 8 jam per hari.</div>
      </div>

      <div class="card card-primary card-outline mb-4"><div class="card-header"><h3 class="card-title">Anggota grup shift</h3><div class="card-tools small text-secondary">Atur sebelum diajukan ke ${KADIV}. Perubahan ikut di-ACC bersama paket.</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Karyawan</th><th>Divisi</th><th>Mode kerja</th><th style="min-width:220px">Grup shift</th></tr></thead>
          <tbody>${ids.map(i => `<tr><td class="fw-semibold">${esc(EMP[i].n)}</td><td>${esc(EMP[i].d)}</td><td><span class="badge rounded-pill text-bg-secondary">${EMP[i].m}</span></td>
            <td><select class="form-select form-select-sm ${grpOf(i, S.work) !== grpOf(i, S.live) ? 'border-warning' : ''}" data-emp="${i}" ${dis()} aria-label="Grup shift ${esc(EMP[i].n)}">${m.map(g => `<option value="${g.id}" ${g.id === grpOf(i, S.work) ? 'selected' : ''}>${esc(g.nama)} (${g.mulai} - ${g.selesai})</option>`).join('')}</select>${grpOf(i, S.work) !== grpOf(i, S.live) ? '<div class="small text-warning-emphasis">Berubah dari ' + esc((gOf(S.live, grpOf(i, S.live)) || { nama: '-' }).nama) + ', belum di-ACC</div>' : ''}</td></tr>`).join('')}</tbody>
        </table></div></div></div>

      <div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Kalender libur</h3><div class="card-tools d-flex gap-2 align-items-center"><span class="small text-secondary">${cal.length} hari libur</span>
          <button type="button" class="btn btn-primary btn-sm" data-open="cal" ${dis()}><i class="bi bi-plus-lg me-1"></i>Tambah libur</button></div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Tanggal</th><th>Nama libur</th><th>Jenis</th><th>Berlaku untuk</th><th>Jam pengganti</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${cal.map(c => `<tr><td class="text-nowrap">${dayName(c.tgl)}, ${fd(c.tgl)}</td><td class="fw-semibold">${esc(c.nama)}</td>
            <td><span class="badge rounded-pill text-bg-${c.jenis === JN ? 'danger' : 'warning'}">${c.jenis === JN ? 'Libur Nasional' : 'Cuti Bersama Boss'}</span></td>
            <td>${esc(grpName(c.grup))}</td><td>${gantiTxt(c.ganti)}</td>
            <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger" data-delcal="${S.work.kalender.indexOf(c)}" ${dis()} title="Hapus"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="6" class="text-center text-secondary py-4">Belum ada hari libur.</td></tr>'}</tbody>
        </table></div></div>
        <div class="card-footer bg-transparent form-text">Geofence otomatis mati pada hari libur. Jam pengganti Cuti Bersama Boss membuat target shift pada hari pengganti menyesuaikan otomatis dan tidak dibaca lembur. Kalender dan jam pengganti ini juga tampil di Dashboard Karyawan.</div>
      </div>`;
  }
  function onMasterChange(e) {
    if (!editable()) return;
    const em = e.target.closest('[data-emp]');
    if (em) { S.work.emp[em.dataset.emp] = em.value; save(); return renderMaster(); }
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

  // ---------------- 6. REKAP KEHADIRAN ----------------
  // Data harian lama dibuat otomatis (CONTOH, tetap untuk tiap tanggal). Ganti dayStatus() dan ledgerOf() dengan API.
  // Tabungan / utang jam kerja TIDAK ditampilkan di web HRD; hanya ada di file Excel hasil export (ditangani via Excel / Kadiv HRD).
  // Kategori sama dengan rincian chart di dashboard: tepat, terlambat, izin pribadi, sakit (tanpa alpha).
  const SK = ['tepat', 'terlambat', 'pribadi', 'sakit'];
  // kunci lama dari link dashboard: cuti / darurat -> izin pribadi; alpha dihapus (tanpa filter)
  const ALIAS = { cuti: 'pribadi', darurat: 'pribadi', alpha: '' };
  const SL = { tepat: 'Tepat waktu', terlambat: 'Terlambat', pribadi: 'Izin Pribadi', sakit: 'Sakit' };
  const SC = { tepat: 'success', terlambat: 'warning', pribadi: 'info', sakit: 'info' };
  // kunci filter (kelompok) -> status penyusunnya
  const GRP = { hadir: ['tepat', 'terlambat'], izin: ['pribadi', 'sakit'], tidak: ['pribadi', 'sakit'] };
  SK.forEach(k => { GRP[k] = [k]; });
  const BLNF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const addD = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const dowOf = d => new Date(d + 'T00:00:00Z').getUTCDay();
  const mondayOf = d => addD(d, -((dowOf(d) + 6) % 7));
  const lastOf = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const p2 = n => String(n).padStart(2, '0');
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const r1 = n => Math.round(n * 10) / 10;
  const pc = (n, t) => (t ? (n / t * 100) : 0).toFixed(1).replace('.', ',') + '%';
  const jam = n => r1(n).toString().replace('.', ',') + ' jam';

  const memo = {};
  const libur = (g, d) => S.live.kalender.some(c => c.tgl === d && (c.grup === 'Semua' || c.grup === g.id));
  // status satu karyawan pada satu tanggal: salah satu SK, atau null (libur / bukan hari kerja / belum terjadi / belum absen)
  function dayStatus(id, d) {
    const k = id + d; if (k in memo && d !== TODAY) return memo[k];
    const g = gOf(S.live, grpOf(id)); let r = null;
    if (d <= TODAY && g.hari.includes(dowOf(d)) && !libur(g, d)) {
      if (ATT[d]) {
        const a = ATT[d].find(x => x.id === id);
        if (a) {
          const w = rowOf(a, d).st;
          if (a.izin) r = /sakit/i.test(a.izin) ? 'sakit' : 'pribadi';
          else r = w === 'Terlambat' ? 'terlambat' : w === 'Hadir' || w === 'Tidak terlambat' || w === 'Hadir (dikoreksi)' ? 'tepat' : null;   // tanpa clock-in dan tanpa izin: belum dihitung (menunggu keterangan)
        }
      } else {
        const x = (hash(id + d) % 10000) / 10000, late = .03 + (hash(id) % 7) / 100, ab = .006 + (hash(id + 'a') % 3) / 250;
        r = x < .02 ? 'sakit' : x < .042 ? 'pribadi' : x < .042 + late ? 'terlambat' : 'tepat';
      }
    }
    if (d !== TODAY) memo[k] = r; return r;
  }

  // Tabungan & utang jam kerja: dihitung per tahun (1 Jan - 31 Des), direset setiap ganti tahun.
  // Entri: { tgl, jenis: 'lembur'|'pakai'|'utang'|'lunas', jam, ket }
  const ledgerMemo = {};
  function ledgerOf(id, y) {
    const key = id + y; if (ledgerMemo[key]) return ledgerMemo[key];
    const out = []; let earn = 0, used = 0, debt = 0, paid = 0;
    for (let m = 1; m <= 12; m++) {
      const h = hash(id + y + m), tgl = `${y}-${p2(m)}-${p2(5 + (h % 20))}`;
      if (tgl > TODAY) break;
      if (h % 3 === 0) { const j = 1 + (h >>> 3) % 4; earn += j; out.push({ tgl, jenis: 'lembur', jam: j, ket: 'Lembur disetujui Kadiv' }); }
      if (h % 7 === 0 && earn - used >= 2) { const j = 1 + (h >>> 5) % 2; used += j; out.push({ tgl: addD(tgl, 1), jenis: 'pakai', jam: j, ket: 'Tabungan dipakai (pulang lebih awal)' }); }
      if (h % 11 === 0) { const j = (h >>> 4) % 2 ? 4 : 8; debt += j; out.push({ tgl: addD(tgl, 2), jenis: 'utang', jam: j, ket: 'Sakit tanpa surat dokter' }); }
      if (h % 5 === 0 && debt - paid >= 2) { const j = Math.min(debt - paid, 1 + (h >>> 6) % 4); paid += j; out.push({ tgl: addD(tgl, 3), jenis: 'lunas', jam: j, ket: 'Pelunasan utang jam kerja' }); }
    }
    S.live.kalender.filter(c => c.ganti && c.tgl.slice(0, 4) === String(y) && c.tgl <= TODAY && (c.grup === 'Semua' || c.grup === grpOf(id)))
      .forEach(c => out.push({ tgl: c.tgl, jenis: 'utang', jam: 8, ket: `Ganti jam: ${c.nama}` }));
    return (ledgerMemo[key] = out.sort((a, b) => a.tgl.localeCompare(b.tgl)));
  }
  // saldo sampai tanggal "asOf" di dalam tahun yang sama (tahun lain tidak terbawa)
  function saldo(id, asOf) {
    const y = +asOf.slice(0, 4), L = ledgerOf(id, y).filter(x => x.tgl <= asOf), s = j => L.filter(x => x.jenis === j).reduce((t, x) => t + x.jam, 0);
    const earn = s('lembur'), used = s('pakai'), debt = s('utang'), paid = s('lunas');
    return { earn, used, sisa: Math.max(0, earn - used), debt, paid, sisaUtang: Math.max(0, debt - paid), n: L.length };
  }

  // ----- periode -----
  const R = { p: 'bulan', d: TODAY, q: '', div: '', s: '' };
  const P_LABEL = { hari: 'Harian', minggu: 'Mingguan', bulan: 'Bulanan', tahun: 'Tahunan' };
  function rangeOf() {
    const y = +R.d.slice(0, 4), m = +R.d.slice(5, 7);
    if (R.p === 'hari') return [R.d, R.d];
    if (R.p === 'minggu') { const s = mondayOf(R.d); return [s, addD(s, 4)]; }
    if (R.p === 'bulan') return [`${y}-${p2(m)}-01`, `${y}-${p2(m)}-${p2(lastOf(y, m))}`];
    return [`${y}-01-01`, `${y}-12-31`];
  }
  const eachDay = (a, b) => { const o = []; for (let d = a; d <= b; d = addD(d, 1)) o.push(d); return o; };
  const rangeLabel = () => {
    const [a, b] = rangeOf(), y = a.slice(0, 4), m = +a.slice(5, 7);
    if (R.p === 'hari') return `${dayName(a)}, ${fd(a)}${a === TODAY ? ' (hari ini)' : ''}`;
    if (R.p === 'minggu') return `Minggu ${fd(a)} - ${fd(b)}`;
    if (R.p === 'bulan') return `${BLNF[m - 1]} ${y}`;
    return `Tahun ${y} (1 Jan - 31 Des)`;
  };

  // hitung rekap semua karyawan pada periode
  function compute() {
    const [a, b] = rangeOf(), days = eachDay(a, b > TODAY ? TODAY : b), asOf = b > TODAY ? TODAY : b;
    return Object.keys(EMP).map(id => {
      const c = { id, e: EMP[id], n: 0, byDay: {} }; SK.forEach(k => { c[k] = 0; });
      days.forEach(d => { const s = dayStatus(id, d); if (s) { c[s]++; c.n++; c.byDay[d] = s; } });
      c.hadir = c.tepat + c.terlambat; c.izin = c.pribadi + c.sakit; c.tidak = c.izin;
      c.tab = saldo(id, asOf);
      return c;
    });
  }
  const hasStatus = (c, key) => GRP[key].some(k => c[k] > 0);

  let rkRows = [];
  function renderRekap() {
    const all = compute(), q = R.q.toLowerCase(), [, b] = rangeOf();
    rkRows = all.filter(c => (!q || (c.e.n + ' ' + c.e.d).toLowerCase().includes(q)) && (!R.div || c.e.d === R.div) && (!R.s || hasStatus(c, R.s)));
    const sum = k => rkRows.reduce((t, c) => t + c[k], 0), tot = sum('n');
    $$('#rkP [data-p]').forEach(x => x.classList.toggle('active', x.dataset.p === R.p));
    $('#rkDateWrap').classList.toggle('d-none', !['hari', 'minggu'].includes(R.p));
    $('#rkMon').classList.toggle('d-none', R.p !== 'bulan');
    $('#rkYear').classList.toggle('d-none', !['bulan', 'tahun'].includes(R.p));
    $('#rkDate').value = R.d; $('#rkMon').value = +R.d.slice(5, 7); $('#rkYear').value = R.d.slice(0, 4);
    $('#rkLabel').innerHTML = `<b>${esc(rangeLabel())}</b><span class="text-secondary"> · ${rkRows.length ? sum('n') : 0} hari-orang tercatat${b > TODAY ? ` · data sampai ${fd(TODAY)}` : ''}</span>`;

    const BX = [['hadir', 'Hadir', 'check2-circle', 'primary'], ['tepat', 'Tepat waktu', 'clock', 'success'], ['terlambat', 'Terlambat', 'alarm', 'warning'], ['pribadi', 'Izin Pribadi', 'envelope-paper', 'info'], ['sakit', 'Sakit', 'bandaid', 'info']];
    $('#rkBoxes').innerHTML = BX.map(([k, t, i, c]) => `<div class="col-6 col-md-4 col-xl"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${R.s === k ? 'active-filter' : ''}" data-rk="${k}" title="Klik untuk menampilkan hanya karyawan dengan status ini">
      <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span>
      <div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${sum(k)}<small class="fw-normal text-secondary">${pc(sum(k), tot)} · ${rkRows.filter(r => r[k] > 0).length} orang</small></span></div></a></div>`).join('');
    if (R.s && !BX.some(x => x[0] === R.s)) $('#rkLabel').insertAdjacentHTML('beforeend', ` <a href="#" class="badge text-bg-primary text-decoration-none ms-1" data-rkclear="1">Filter: ${R.s === 'tidak' ? 'Tidak hadir (izin)' : SL[R.s] || R.s} <i class="bi bi-x-lg"></i></a>`);

    // tabel
    const harian = R.p === 'hari';
    $('#rkHead').innerHTML = harian
      ? '<tr><th>Karyawan</th><th>Status</th></tr>'
      : `<tr><th>Karyawan</th><th class="text-end">Hari kerja</th>${SK.map(k => `<th class="text-end">${SL[k]}</th>`).join('')}<th class="text-end">% Hadir</th></tr>`;
    const cols = harian ? 2 : 3 + SK.length;
    $('#rkBody').innerHTML = rkRows.length ? rkRows.map(c => {
      const name = `<td><a href="#" class="fw-semibold text-reset" data-rkopen="${c.id}">${esc(c.e.n)} <i class="bi bi-chevron-down small text-secondary"></i></a><div class="small text-secondary">${esc(c.e.d)} · ${c.e.m}</div></td>`;
      const main = harian
        ? `${name}<td>${(() => { const s = c.byDay[R.d]; return s ? `<span class="badge rounded-pill text-bg-${SC[s]}">${SL[s]}</span>` : '<span class="text-secondary small">Libur / belum ada data</span>'; })()}</td>`
        : `${name}<td class="text-end">${c.n}</td>${SK.map(k => `<td class="text-end">${c[k] ? `<b>${c[k]}</b>` : '<span class="text-secondary">0</span>'}<div class="small text-secondary">${pc(c[k], c.n)}</div></td>`).join('')}
           <td class="text-end"><b class="text-primary">${pc(c.hadir, c.n)}</b></td>`;
      return `<tr>${main}</tr><tr class="d-none" id="rkd-${c.id}"><td colspan="${cols}" class="bg-body-tertiary">${rkDetail(c)}</td></tr>`;
    }).join('') : `<tr><td colspan="${cols}" class="text-center text-secondary py-4">Tidak ada karyawan yang cocok dengan filter.</td></tr>`;
    $('#rkCount').textContent = `${rkRows.length} dari ${all.length} karyawan`;
    if (!harian && rkRows.length) $('#rkBody').insertAdjacentHTML('beforeend', `<tr class="table-light fw-semibold"><td>Total / rata-rata</td><td class="text-end">${tot}</td>${SK.map(k => `<td class="text-end">${sum(k)}<div class="small text-secondary fw-normal">${pc(sum(k), tot)}</div></td>`).join('')}<td class="text-end text-primary">${pc(sum('hadir'), tot)}</td></tr>`);
  }
  function rkDetail(c) {
    const [a, b] = rangeOf(); let h = '';
    if (R.p === 'tahun') {
      h += `<div class="small fw-semibold text-secondary mb-1">Kehadiran per bulan</div><div class="d-flex flex-wrap gap-2 mb-3">` + BLNF.map((n, i) => {
        const ds = Object.keys(c.byDay).filter(d => +d.slice(5, 7) === i + 1), hd = ds.filter(d => ['tepat', 'terlambat'].includes(c.byDay[d])).length;
        return `<span class="badge text-bg-light border text-start fw-normal">${n.slice(0, 3)}<br><b>${ds.length ? pc(hd, ds.length) : '-'}</b></span>`;
      }).join('') + '</div>';
    } else if (R.p !== 'hari') {
      h += `<div class="small fw-semibold text-secondary mb-1">Status per hari</div><div class="d-flex flex-wrap gap-1 mb-3">` + eachDay(a, b > TODAY ? TODAY : b).filter(d => ![0, 6].includes(dowOf(d)) || c.byDay[d]).map(d => {
        const s = c.byDay[d]; return `<span class="badge text-bg-${s ? SC[s] : 'light border text-secondary'}" title="${s ? SL[s] : 'Libur / tidak ada data'}">${+d.slice(8)} ${BLN[+d.slice(5, 7) - 1]}</span>`;
      }).join('') + '</div>';
    }
    return h;
  }

  // ----- export Excel (SheetJS dimuat dari CDN; kalau gagal dimuat, jatuh ke CSV) -----
  function exportRekap() {
    if (!rkRows.length) return toast('Tidak ada data untuk diexport', 'danger');
    const [a, b] = rangeOf(), end = b > TODAY ? TODAY : b, yr = +end.slice(0, 4), per = rangeLabel();
    const sheet1 = [['Rekap Kehadiran', per], [], ['Karyawan', 'Divisi', 'Mode', 'Hari kerja', ...SK.map(k => SL[k]), '% Hadir', '% Terlambat', '% Izin', 'Tabungan jam (sisa)', 'Utang jam (sisa)']]
      .concat(rkRows.map(c => [c.e.n, c.e.d, c.e.m, c.n, ...SK.map(k => c[k]), c.n ? c.hadir / c.n : 0, c.n ? c.terlambat / c.n : 0, c.n ? c.izin / c.n : 0, c.tab.sisa, c.tab.sisaUtang]));
    const sheet2 = [['Karyawan', 'Divisi', 'Tanggal', 'Hari', 'Status']];
    rkRows.forEach(c => Object.keys(c.byDay).sort().forEach(d => sheet2.push([c.e.n, c.e.d, d, dayName(d), SL[c.byDay[d]]])));
    const sheet3 = [[`Tabungan & utang jam kerja ${yr} (sampai ${fd(end)}; direset 31 Des)`], [], ['Karyawan', 'Divisi', 'Tabungan masuk', 'Tabungan dipakai', 'Sisa tabungan', 'Utang timbul', 'Utang dilunasi', 'Sisa utang']]
      .concat(rkRows.map(c => [c.e.n, c.e.d, c.tab.earn, c.tab.used, c.tab.sisa, c.tab.debt, c.tab.paid, c.tab.sisaUtang]));
    const sheet4 = [['Karyawan', 'Tanggal', 'Jenis', 'Jam', 'Keterangan']];
    rkRows.forEach(c => ledgerOf(c.id, yr).filter(x => x.tgl <= end).forEach(x => sheet4.push([c.e.n, x.tgl, { lembur: 'Tabungan masuk', pakai: 'Tabungan dipakai', utang: 'Utang timbul', lunas: 'Utang dilunasi' }[x.jenis], x.jam, x.ket])));
    const nama = `rekap-absensi_${R.p}_${a}`;
    if (window.XLSX) {
      const wb = XLSX.utils.book_new();
      [['Rekap Kehadiran', sheet1], ['Detail Harian', sheet2], ['Tabungan Jam Kerja', sheet3], ['Riwayat Tabungan', sheet4]].forEach(([n, rows]) => {
        const ws = XLSX.utils.aoa_to_sheet(rows);
        if (n === 'Rekap Kehadiran') { ws['!cols'] = [{ wch: 22 }, { wch: 16 }, { wch: 11 }, { wch: 10 }, ...Array(12).fill({ wch: 13 })]; for (let r = 3; r < rows.length; r++) ['I', 'J', 'K'].forEach(col => { const cell = ws[`${col}${r + 1}`]; if (cell) cell.z = '0.0%'; }); } else ws['!cols'] = [{ wch: 22 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 40 }, { wch: 14 }, { wch: 14 }, { wch: 12 }];
        XLSX.utils.book_append_sheet(wb, ws, n);
      });
      XLSX.writeFile(wb, nama + '.xlsx'); toast('File Excel diunduh', 'success');
    } else {
      const csv = '﻿' + sheet1.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); l.download = nama + '.csv'; l.click();
      toast('Library Excel belum termuat (offline?), diunduh sebagai CSV', 'warning');
    }
  }

  // ----- parameter di hash: #rekap?p=bulan&d=2026-12-01&s=terlambat -----
  function rkFromHash(qs) {
    const u = new URLSearchParams(qs || '');
    if (!qs) return;
    const p = u.get('p'), d = u.get('d'); let s = u.get('s'); if (s in ALIAS) s = ALIAS[s];
    R.p = P_LABEL[p] ? p : R.p; R.d = /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? (d > TODAY ? TODAY : d) : R.d; R.s = s && GRP[s] ? s : ''; R.div = u.get('div') || ''; R.q = '';
    $('#rkSearch').value = ''; $('#rkDiv').value = R.div;
  }
  function rkSync() { history.replaceState(null, '', '#rekap?' + new URLSearchParams({ p: R.p, d: R.d, ...(R.s ? { s: R.s } : {}), ...(R.div ? { div: R.div } : {}) })); renderRekap(); }
  function rkShift(n) {
    const y = +R.d.slice(0, 4), m = +R.d.slice(5, 7); let d = R.d;
    if (R.p === 'hari') { d = addD(R.d, n); while ([0, 6].includes(dowOf(d)) && d <= TODAY) d = addD(d, n); }
    else if (R.p === 'minggu') d = addD(mondayOf(R.d), 7 * n);
    else if (R.p === 'bulan') { const t = new Date(Date.UTC(y, m - 1 + n, 1)); d = t.toISOString().slice(0, 10); }
    else d = `${y + n}-01-01`;
    R.d = d > TODAY ? TODAY : d < '2025-01-01' ? '2025-01-01' : d; rkSync();
  }
  function rkInit() {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    $('#rkMon').innerHTML = BLNF.map((n, i) => `<option value="${i + 1}">${n}</option>`).join('');
    $('#rkYear').innerHTML = ['2025', '2026'].map(y => `<option>${y}</option>`).join('');
    $('#rkDate').max = TODAY; $('#rkDate').min = '2025-01-01';
    $('#rkDiv').innerHTML = '<option value="">Semua divisi</option>' + [...new Set(Object.values(EMP).map(e => e.d))].sort().map(d => `<option>${esc(d)}</option>`).join('');
    bind('#rkP', 'click', e => { const b = e.target.closest('[data-p]'); if (!b) return; R.p = b.dataset.p; rkSync(); });
    bind('#rkPrev', 'click', () => rkShift(-1)); bind('#rkNext', 'click', () => rkShift(1));
    bind('#rkDate', 'change', e => { R.d = e.target.value ? (e.target.value > TODAY ? TODAY : e.target.value) : R.d; rkSync(); });
    bind('#rkMon', 'change', e => { const y = R.d.slice(0, 4), d = `${y}-${p2(e.target.value)}-01`; R.d = d > TODAY ? TODAY : d; rkSync(); });
    bind('#rkYear', 'change', e => { const m = R.p === 'bulan' ? R.d.slice(5, 7) : '01', d = `${e.target.value}-${m}-01`; R.d = d > TODAY ? TODAY : d; rkSync(); });
    bind('#rkSearch', 'input', e => { R.q = e.target.value.trim(); renderRekap(); });
    bind('#rkDiv', 'change', e => { R.div = e.target.value; rkSync(); });
    bind('#rkReset', 'click', () => { Object.assign(R, { p: 'bulan', d: TODAY, q: '', div: '', s: '' }); $('#rkSearch').value = ''; $('#rkDiv').value = ''; rkSync(); });
    bind('#rkExport', 'click', exportRekap);
    bind('#rkLabel', 'click', e => { if (!e.target.closest('[data-rkclear]')) return; e.preventDefault(); R.s = ''; rkSync(); });
    bind('#rkBoxes', 'click', e => { const b = e.target.closest('[data-rk]'); if (!b) return; e.preventDefault(); R.s = R.s === b.dataset.rk ? '' : b.dataset.rk; rkSync(); });
    bind('#rkBody', 'click', e => { const o = e.target.closest('[data-rkopen]'); if (!o) return; e.preventDefault(); const r = $('#rkd-' + o.dataset.rkopen); if (r) r.classList.toggle('d-none'); });
  }

  // ---------------- POP-UP: TAMBAH GRUP & TAMBAH LIBUR ----------------
  const showModal = el => { if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(el).show(); else { el.classList.add('show'); el.style.display = 'block'; el.removeAttribute('aria-hidden'); } };
  const hideModal = el => { const i = window.bootstrap && window.bootstrap.Modal && window.bootstrap.Modal.getInstance(el); if (i) i.hide(); else { el.classList.remove('show'); el.style.display = 'none'; el.setAttribute('aria-hidden', 'true'); } };
  function openGrp() {
    $('#gmNama').value = ''; $('#gmMulai').value = '08:00'; $('#gmSelesai').value = '17:00'; $('#gmTipe').value = 'Shift'; $('#gmNama').classList.remove('is-invalid');
    showModal($('#grpModal'));
  }
  function saveGrp() {
    const nama = $('#gmNama').value.trim().replace(/\s+/g, ' '), mu = $('#gmMulai').value, se = $('#gmSelesai').value, tipe = $('#gmTipe').value;
    if (!nama) { $('#gmNama').classList.add('is-invalid'); return toast('Isi nama grup dulu', 'danger'); }
    if (S.work.master.some(g => g.nama.toLowerCase() === nama.toLowerCase())) return toast('Nama grup sudah ada', 'danger');
    if (!mu || !se || se <= mu) return toast('Jam selesai harus setelah jam mulai', 'danger');
    const id = 'G' + (Math.max(0, ...S.work.master.map(g => +g.id.slice(1))) + 1);
    S.work.master.push({ id, nama, tipe, mulai: mu, selesai: se, hari: [1, 2, 3, 4, 5], window: 15, flex: tipe === 'Freelance' || tipe === 'Magang' });
    S.work.assign[id] = S.work.assign.G1 || Object.values(S.work.assign)[0];
    save(); hideModal($('#grpModal')); toast(`Grup ${nama} ditambahkan. Atur anggotanya di bawah`, 'success'); renderMaster();
  }
  function openCal() {
    $('#cmTgl').value = ''; $('#cmNama').value = ''; $('#cmDari').value = ''; $('#cmSampai').value = ''; $('#cmNilai').value = 1; $('#cmPosisi').value = 'sesudah'; $('#cmGanti').checked = true;
    $('#cmModeTambah').checked = true;
    $('#cmJenis').innerHTML = `<option value="${JN}">Libur Nasional</option><option value="${JK}">Libur Khusus (Cuti Bersama Boss)</option>`;
    $('#cmGrup').innerHTML = '<option value="Semua">Semua grup</option>' + S.work.master.map(g => `<option value="${g.id}">${esc(g.nama)}</option>`).join('');
    calSync(); showModal($('#calModal'));
  }
  // tanggal pengganti awal: sehari setelah libur, sepanjang 12 hari kalender
  function calDefaultDates() {
    const t = $('#cmTgl').value; if (!t) return;
    $('#cmDari').value = addD(t, 1); $('#cmSampai').value = addD(t, 12);
  }
  function calGrupTerkait() { const v = $('#cmGrup').value; return v === 'Semua' ? S.work.master : S.work.master.filter(g => g.id === v); }
  // hari pengganti = hari kerja grup dalam rentang, selain hari libur itu sendiri dan hari libur lain
  function calHariPengganti() {
    const a = $('#cmDari').value, b = $('#cmSampai').value, t = $('#cmTgl').value, gs = calGrupTerkait(), out = [];
    if (!a || !b || b < a) return out;
    for (let d = a; d <= b && out.length < 60; d = addD(d, 1)) {
      if (d === t || S.work.kalender.some(c => c.tgl === d && (c.grup === 'Semua' || gs.some(g => g.id === c.grup)))) continue;
      if (gs.some(g => g.hari.includes(dowOf(d)))) out.push(d);
    }
    return out;
  }
  function calZ() { return { mode: $('#cmModeTarget').checked ? 'target' : 'tambah', nilai: Math.max(0, +$('#cmNilai').value || 0), posisi: $('#cmPosisi').value, tgl: calHariPengganti() }; }
  function calSync() {
    const khusus = $('#cmJenis').value === JK;
    $('#cmGantiWrap').classList.toggle('d-none', !khusus);
    const on = khusus && $('#cmGanti').checked;
    $('#cmGantiBox').classList.toggle('d-none', !on);
    $('#cmNilaiLabel').textContent = $('#cmModeTarget').checked ? 'Target jam kerja per hari' : 'Tambahan jam per hari';
    if (!on) return;
    const z = calZ(), gs = calGrupTerkait();
    if (!z.tgl.length || !z.nilai) { $('#cmInfo').innerHTML = '<span class="text-secondary">Isi rentang tanggal pengganti dan jumlah jam untuk melihat pratinjau shift.</span>'; return; }
    $('#cmInfo').innerHTML = `<b>${z.tgl.length} hari pengganti</b> (${fd(z.tgl[0])} - ${fd(z.tgl[z.tgl.length - 1])})<ul class="mb-0 ps-3">${gs.map(g => { const x = adjGrp(g, z, ''); return `<li>${esc(g.nama)}: ${g.mulai} - ${g.selesai} menjadi <b>${x.mulai} - ${x.selesai}</b>${x.tambah ? ` (+${r1(x.tambah / 60)} jam, total ${r1(x.tambah / 60 * z.tgl.length)} jam)` : ' (tidak berubah)'}</li>`; }).join('')}</ul>`;
  }
  function saveCal() {
    const tgl = $('#cmTgl').value, nama = $('#cmNama').value.trim(), jenis = $('#cmJenis').value, grup = $('#cmGrup').value, on = jenis === JK && $('#cmGanti').checked;
    if (!tgl || !nama) return toast('Isi tanggal dan nama libur', 'danger');
    if (S.work.kalender.some(c => c.tgl === tgl && c.grup === grup)) return toast('Tanggal itu sudah ada untuk grup tersebut', 'danger');
    let ganti = null;
    if (on) {
      ganti = calZ();
      if (!ganti.tgl.length) return toast('Tentukan tanggal pengganti (rentang dari dan sampai)', 'danger');
      if (!(ganti.nilai > 0)) return toast('Isi jumlah jam pengganti', 'danger');
      if (ganti.mode === 'tambah' && ganti.nilai > 4) return toast('Tambahan jam per hari maksimal 4 jam', 'danger');
    }
    S.work.kalender.push({ tgl, nama, jenis, grup, ganti });
    save(); hideModal($('#calModal')); toast('Hari libur ditambahkan', 'success'); renderMaster();
  }

  // ---------------- ROUTER (hash) ----------------
  let curId = '';
  function route() {
    const raw = decodeURIComponent(location.hash.slice(1)) || 'monitoring', qi = raw.indexOf('?'), h = qi < 0 ? raw : raw.slice(0, qi), m = h.match(/^detail-(KET-\d+)$/);
    if (h === 'rekap') rkFromHash(qi < 0 ? '' : raw.slice(qi + 1));
    curId = m && S.ket[m[1]] ? m[1] : '';
    let key = curId ? 'detail' : ['monitoring', 'rekap', 'verifikasi', 'master'].includes(h) ? h : 'monitoring';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('#b08Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'detail' ? 'verifikasi' : key)));
    ({ monitoring: renderMonitoring, rekap: renderRekap, verifikasi: renderVerifikasi, detail: () => renderDetail(curId), master: renderMaster })[key]();
    updateBadges(); window.scrollTo(0, 0);
  }

  // ---------------- INIT ----------------
  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    $('#mDate').value = F.date; $('#mDate').min = '2026-12-03'; $('#mDate').max = TODAY;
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
    bind('#detailRoot', 'click', e => { const b = e.target.closest('[data-act]'); if (!b || !curId) return; const a = b.dataset.act; if (a === 'verif') verifikasi(curId); else kadivDecide(curId, a === 'acc'); });
    bind('#detailRoot', 'input', e => { if (e.target.id === 'inAlasan' || e.target.id === 'inKadiv') e.target.classList.remove('is-invalid'); });

    // Grup shift, anggota grup & kalender: tombol paket C-05, buka pop-up, hapus, dan perubahan isian
    bind('#masterRoot', 'click', e => {
      const p = e.target.closest('[data-pkg]'); if (p) return pkgAct(p.dataset.pkg);
      if (!editable()) return;
      const o = e.target.closest('[data-open]'), dg = e.target.closest('[data-delg]'), dc = e.target.closest('[data-delcal]');
      if (o) return o.dataset.open === 'grp' ? openGrp() : openCal();
      if (dg) { S.work.master = S.work.master.filter(g => g.id !== dg.dataset.delg); delete S.work.assign[dg.dataset.delg]; save(); return renderMaster(); }
      if (dc) { S.work.kalender.splice(+dc.dataset.delcal, 1); save(); return renderMaster(); }
    });
    bind('#masterRoot', 'change', onMasterChange);
    bind('#grpModal', 'click', e => { const b = e.target.closest('[data-cm]'); if (!b) return; if (b.dataset.cm === 'close') hideModal($('#grpModal')); if (b.dataset.cm === 'save') saveGrp(); });
    bind('#calModal', 'click', e => { const b = e.target.closest('[data-cm]'); if (!b) return; if (b.dataset.cm === 'close') hideModal($('#calModal')); if (b.dataset.cm === 'save') saveCal(); });
    bind('#calModal', 'input', e => { if (e.target.id === 'cmTgl') calDefaultDates(); calSync(); });
    bind('#calModal', 'change', calSync);
    rkInit();
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === KEY) { try { S = JSON.parse(e.newValue) || S; } catch (x) { /* abaikan */ } route(); } });
    route();
  });
})();