/* =========================================================
   B04-B05.js - Kontrak (B-04 + B-05 digabung) - Staff HRD (AdminLTE 4)
   Satu alur untuk semua kontrak karyawan, tiga jenis: Training (TC), Kontrak pertama, Perpanjangan.
   Alur tiap kontrak (flowchart B-04 / B-05, lane Staff HRD):
     1. Staff HRD menginput nomor kontrak secara manual & mengajukan ACC
        -> sistem menyimpan nomor ke histori & kirim WA ke Kadiv HRD
     2. Kadiv HRD memeriksa. Tidak ACC -> Staff HRD merevisi, lalu ajukan ulang. ACC -> sistem mencatat nomor
     3. Staff HRD menerbitkan nomor & periode -> sistem notifikasi ke karyawan
   Khusus Kontrak pertama: sebelum langkah 1, Staff HRD mengunduh data evaluasi probation.
   Langkah 1 terbuka setelah probation dinyatakan lolos (tidak lolos = selesai, hanya status).
   Kontrak Training: saat terbit, ditulis ke state B-03 ('leap_b03_state_v1'): kontrak = { no, at }.
   Semua data di bawah = CONTOH. Ganti NEW / SEED / SEED03 dengan data asli (API).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const fd = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wa = n => 'https://wa.me/62' + n.replace(/^0/, '');
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const today = () => nowISO().slice(0, 10);
  const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5);
  const periodBlock = (m, a) => `<div class="text-nowrap">${fd(m)}</div><div class="small text-secondary text-nowrap">s/d ${fd(a)}</div>`;
  const ME = 'Coba Akun'; // Staff HRD yang login (ambil dari akun)
  const KADIV = 'Kadiv HRD';

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------------- DATA CONTOH ----------------
  const ST = ['Siapkan dan input nomor', 'Menunggu ACC Kadiv HRD', 'Perlu revisi', 'ACC, siap diterbitkan', 'Diterbitkan', 'Menunggu keputusan probation', 'Tidak lolos probation'];
  const SC = { [ST[0]]: 'warning', [ST[1]]: 'secondary', [ST[2]]: 'danger', [ST[3]]: 'info', [ST[4]]: 'success', [ST[5]]: 'info', [ST[6]]: 'secondary' };
  const NEED = [ST[0], ST[2], ST[3]]; // tahap yang butuh tindakan Staff HRD
  const JENIS = ['Training', 'Kontrak pertama', 'Perpanjangan'];
  const JC = { 'Training': 'secondary', 'Kontrak pertama': 'secondary', 'Perpanjangan': 'warning' };

  // Kontrak Training = karyawan baru (sama dengan B-03). Jenis lain: 1 baris per kontrak.
  // mulai = rencana mulai kontrak, due = tenggat (default = mulai), prob.kh = keputusan akhir probation (belum/lolos/tidak)
  const NEW = [
    { id: 'ONB-0001', nama: 'Ruka Safitri', posisi: 'Staff Pajak', divisi: 'Finance', wa: '081234567803', leap: 'LEAP-26-0142', mulai: '2026-11-30' },
    { id: 'ONB-0002', nama: 'Jiwoo Anggraini', posisi: 'Staff Pajak', divisi: 'Finance', wa: '081234567802', leap: 'LEAP-26-0139', mulai: '2026-12-01' },
    { id: 'ONB-0003', nama: 'Pharita Putri', posisi: 'Admin Jaringan', divisi: 'General Affair', wa: '081234567822', leap: 'LEAP-26-0140', mulai: '2026-12-01' },
    { id: 'ONB-0004', nama: 'James Kurniawan', posisi: 'Kurir', divisi: 'General Affair', wa: '081234567811', leap: 'LEAP-26-0131', mulai: '2026-11-24' }
  ].map(n => ({ jenis: 'Training', ...n })).concat([
    { id: 'KP-0012', jenis: 'Kontrak pertama', nama: 'Roronoa Zoro', posisi: 'Staff Admin', divisi: 'Operasional', wa: '081234567831', leap: 'LEAP-26-0112', mulai: '2026-12-01', prob: { kl: 'lolos', tglKl: '2026-12-10T09:00', kh: 'belum' } },
    { id: 'KP-0013', jenis: 'Kontrak pertama', nama: 'Nami', posisi: 'Staff Marketing', divisi: 'Marketing', wa: '081234567832', leap: 'LEAP-26-0113', mulai: '2026-12-01', prob: { kl: 'lolos', tglKl: '2026-12-09T14:00', kh: 'belum' } },
    { id: 'KP-0010', jenis: 'Kontrak pertama', nama: 'Monkey D. Luffy', posisi: 'Staff Penagihan', divisi: 'Keuangan', wa: '081234567833', leap: 'LEAP-26-0110', mulai: '2026-12-01', prob: { kl: 'lolos', tglKl: '2026-12-08T10:00', kh: 'lolos', tglKh: '2026-12-10T15:00' } },
    { id: 'KP-0007', jenis: 'Kontrak pertama', nama: 'Tony Tony Chopper', posisi: 'Staff Purchasing', divisi: 'Logistik', wa: '081234567834', leap: 'LEAP-26-0107', mulai: '2026-11-01', prob: { kl: 'lolos', tglKl: '2026-10-25T10:00', kh: 'lolos', tglKh: '2026-10-26T14:00' } },
    { id: 'KP-0005', jenis: 'Kontrak pertama', nama: 'Nico Robin', posisi: 'Staff Admin', divisi: 'Operasional', wa: '081234567835', leap: 'LEAP-26-0105', mulai: '2026-09-01', prob: { kl: 'lolos', tglKl: '2026-08-28T10:00', kh: 'lolos', tglKh: '2026-08-29T14:00' } },
    { id: 'KP-0004', jenis: 'Kontrak pertama', nama: 'Franky', posisi: 'Staff Penagihan', divisi: 'Keuangan', wa: '081234567836', leap: 'LEAP-26-0104', mulai: '2026-09-01', prob: { kl: 'tidak', tglKl: '2026-08-28T11:00', kh: 'tidak', tglKh: '2026-08-29T15:00' } },
    { id: 'PP-0005', jenis: 'Perpanjangan', nama: 'Nico Robin', posisi: 'Staff Admin', divisi: 'Operasional', wa: '081234567835', leap: 'LEAP-26-0105', mulai: '2026-12-16', due: '2026-12-15' },
    { id: 'PP-0002', jenis: 'Perpanjangan', nama: 'Brook', posisi: 'Staff Marketing', divisi: 'Marketing', wa: '081234567837', leap: 'LEAP-26-0102', mulai: '2026-12-19', due: '2026-12-18' },
    { id: 'PP-0008', jenis: 'Perpanjangan', nama: 'Usopp', posisi: 'Staff IT Support', divisi: 'IT', wa: '081234567838', leap: 'LEAP-26-0108', mulai: '2026-12-17', due: '2026-12-16' },
    { id: 'PP-0009', jenis: 'Perpanjangan', nama: 'Sanji', posisi: 'Staff Gudang', divisi: 'Logistik', wa: '081234567839', leap: 'LEAP-26-0109', mulai: '2026-12-24', due: '2026-12-23' },
    { id: 'PP-0011', jenis: 'Perpanjangan', nama: 'Carrot', posisi: 'Staff Admin', divisi: 'Operasional', wa: '081234567840', leap: 'LEAP-26-0111', mulai: '2026-12-15', due: '2026-12-14' },
    { id: 'PP-0012', jenis: 'Perpanjangan', nama: 'Jinbe', posisi: 'Staff Gudang', divisi: 'Logistik', wa: '081234567841', leap: 'LEAP-26-0103', mulai: '2027-01-01', due: '2026-12-31' },
    { id: 'PP-0014', jenis: 'Perpanjangan', nama: 'Yamato', posisi: 'Staff Marketing', divisi: 'Marketing', wa: '081234567842', leap: 'LEAP-26-0114', mulai: '2026-06-01', due: '2026-05-31' }
  ]);
  const dueOf = n => n.due || n.mulai;

  // Salinan seed B-03 (dipakai bila B-03 belum pernah disimpan di browser ini)
  const SEED03 = {
    'ONB-0002': { idOk: '2026-11-19T09:00', kontrak: { no: 'KT-0044/HRD/XI/2026', at: '2026-11-20T10:00' }, hist: [['2026-11-19T09:00', 'LEAP ID divalidasi benar oleh Karina'], ['2026-11-20T10:00', 'Nomor kontrak training diterbitkan (B-04)']] },
    'ONB-0003': { idOk: '2026-11-21T08:40', hist: [['2026-11-21T08:40', 'LEAP ID divalidasi benar oleh Karina']] },
    'ONB-0004': { idOk: '2026-11-11T09:00', kontrak: { no: 'KT-0041/HRD/XI/2026', at: '2026-11-12T10:00' },
      materi: { video: 'https://drive.google.com/file/orientasi-leap', ref: 'https://drive.google.com/file/profil-leap', lp: 'Login LP memakai LEAP ID. Menu Absensi untuk absen masuk dan pulang, menu Perizinan untuk mengajukan izin.' },
      pub: '2026-11-13T11:00', profil: '2026-11-23T16:00', absen: '2026-11-24T07:52',
      hist: [['2026-11-11T09:00', 'LEAP ID divalidasi benar oleh Karina'], ['2026-11-12T10:00', 'Nomor kontrak training diterbitkan (B-04)'], ['2026-11-13T11:00', 'Materi orientasi & petunjuk LP dikirim ke karyawan baru oleh Karina'], ['2026-11-23T16:00', 'Karyawan melengkapi profil (H-1)'], ['2026-11-24T07:52', 'Karyawan absen hari pertama di LP']] }
  };

  const AJU = (no, jenis, ke) => `Nomor kontrak ${no} diajukan ke Kadiv HRD oleh Karina (pengajuan ke-${ke}). Sistem mengirim WA ke Kadiv HRD`;
  const SEED = {
    'ONB-0002': { no: 'KT-0044/HRD/XI/2026', sent: '2026-11-19T14:00', round: 1, revisi: 0,
      decision: { res: 'acc', at: '2026-11-20T09:30', by: KADIV, alasan: '' }, mulai: '2026-12-01', akhir: '2027-02-28',
      issued: { no: 'KT-0044/HRD/XI/2026', mulai: '2026-12-01', akhir: '2027-02-28', at: '2026-11-20T10:00', by: 'Karina' },
      hist: [['2026-11-19T14:00', AJU('KT-0044/HRD/XI/2026', 0, 1)], ['2026-11-20T09:30', 'Kadiv HRD menyetujui (ACC)'], ['2026-11-20T10:00', 'Nomor kontrak diterbitkan oleh Karina. Sistem mengirim notifikasi ke karyawan baru']] },
    'ONB-0004': { no: 'KT-0041/HRD/XI/2026', sent: '2026-11-11T16:00', round: 2, revisi: 1,
      decision: { res: 'acc', at: '2026-11-12T09:20', by: KADIV, alasan: '' }, mulai: '2026-11-24', akhir: '2027-02-23',
      issued: { no: 'KT-0041/HRD/XI/2026', mulai: '2026-11-24', akhir: '2027-02-23', at: '2026-11-12T10:00', by: 'Karina' },
      hist: [['2026-11-11T16:00', AJU('KT-0040/HRD/XI/2026', 0, 1)], ['2026-11-12T08:00', 'Kadiv HRD menolak: Nomor surat sudah dipakai nomor kontrak lain'], ['2026-11-12T08:30', AJU('KT-0041/HRD/XI/2026', 0, 2)], ['2026-11-12T09:20', 'Kadiv HRD menyetujui (ACC)'], ['2026-11-12T10:00', 'Nomor kontrak diterbitkan oleh Karina. Sistem mengirim notifikasi ke karyawan baru']] },
    'KP-0013': { dl: true, hist: [['2026-11-24T10:00', 'Data evaluasi probation diunduh oleh Karina']] },
    'KP-0007': { jenis: 'PKWT', no: 'PKWT/LEAP/2026/045', sent: '2026-10-27T10:00', round: 1, revisi: 1, dl: true,
      decision: { res: 'tolak', at: '2026-10-28T09:00', by: KADIV, alasan: 'Nomor kontrak sudah dipakai karyawan lain.' },
      hist: [['2026-10-27T10:00', AJU('PKWT/LEAP/2026/045', 0, 1)], ['2026-10-28T09:00', 'Kadiv HRD menolak: Nomor kontrak sudah dipakai karyawan lain.']] },
    'KP-0005': { jenis: 'PKWT', no: 'PKWT/LEAP/2026/091', sent: '2026-08-29T10:00', round: 1, revisi: 0, dl: true,
      decision: { res: 'acc', at: '2026-08-30T09:00', by: KADIV, alasan: '' }, mulai: '2026-09-01', akhir: '2026-12-15',
      issued: { no: 'PKWT/LEAP/2026/091', mulai: '2026-09-01', akhir: '2026-12-15', at: '2026-08-30T10:00', by: 'Karina' },
      hist: [['2026-08-29T10:00', AJU('PKWT/LEAP/2026/091', 0, 1)], ['2026-08-30T09:00', 'Kadiv HRD menyetujui (ACC)'], ['2026-08-30T10:00', 'Nomor kontrak diterbitkan oleh Karina. Sistem mengirim notifikasi ke karyawan baru']] },
    'PP-0002': { jenis: 'PBJ', no: 'PBJ/LEAP/2026/130', sent: '2026-11-25T10:00', round: 1, revisi: 0, mulai: '2026-12-19', akhir: '2027-12-18',
      hist: [['2026-11-25T10:00', AJU('PBJ/LEAP/2026/130', 0, 1)]] },
    'PP-0011': { jenis: 'PKWT', no: 'PKWT/LEAP/2026/140', sent: '2026-12-10T10:00', round: 1, revisi: 1, mulai: '2026-12-15', akhir: '2027-12-14',
      decision: { res: 'tolak', at: '2026-12-11T09:00', by: KADIV, alasan: 'Tanggal berakhir tidak sesuai kesepakatan.' },
      hist: [['2026-12-10T10:00', AJU('PKWT/LEAP/2026/140', 0, 1)], ['2026-12-11T09:00', 'Kadiv HRD menolak: Tanggal berakhir tidak sesuai kesepakatan.']] },
    'PP-0012': { jenis: 'PBJ', no: 'PBJ/LEAP/2026/150', sent: '2026-12-12T10:00', round: 1, revisi: 0, mulai: '2027-01-01', akhir: '2027-12-31',
      hist: [['2026-12-12T10:00', AJU('PBJ/LEAP/2026/150', 0, 1)]] },
    'PP-0014': { jenis: 'PKWT', no: 'PKWT/LEAP/2026/110', sent: '2026-05-28T10:00', round: 1, revisi: 0, mulai: '2026-06-01', akhir: '2026-11-30',
      decision: { res: 'acc', at: '2026-05-29T09:00', by: KADIV, alasan: '' },
      issued: { no: 'PKWT/LEAP/2026/110', mulai: '2026-06-01', akhir: '2026-11-30', at: '2026-05-29T09:00', by: 'Sistem' },
      hist: [['2026-05-28T10:00', AJU('PKWT/LEAP/2026/110', 0, 1)], ['2026-05-29T09:00', 'Kadiv HRD menyetujui (ACC)'], ['2026-05-29T09:00', 'Sistem mencatat nomor kontrak ke histori dan mengirim notifikasi ke karyawan dan pihak terkait']] }
  };

  const KEY = 'leap_b04_state_v2';
  const blank = () => ({ no: '', note: '', sent: null, round: 0, revisi: 0, decision: null, mulai: '', akhir: '', issued: null, dl: false, hist: [] });
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  const S = {};
  NEW.forEach(n => {
    S[n.id] = Object.assign(blank(), raw && raw[n.id] ? raw[n.id] : JSON.parse(JSON.stringify(SEED[n.id] || {})));
    if (!Array.isArray(S[n.id].hist)) S[n.id].hist = [];
  });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

  // ---------------- SAMBUNGAN KE B-03 (khusus Kontrak Training) ----------------
  const K3 = 'leap_b03_state_v1';
  const raw3 = () => { try { return JSON.parse(localStorage.getItem(K3)) || null; } catch (e) { return null; } };
  const st3 = id => { const r = raw3(); return (r && r[id]) || SEED03[id] || {}; };
  function push03(id, kontrak) {
    const r = raw3() || {}, cur = JSON.parse(JSON.stringify(r[id] || SEED03[id] || {}));
    cur.kontrak = kontrak; cur.hist = (cur.hist || []).concat([[kontrak.at, 'Nomor kontrak training diterbitkan']]); r[id] = cur;
    try { localStorage.setItem(K3, JSON.stringify(r)); } catch (e) { /* abaikan */ }
  }

  // ---------------- TURUNAN ----------------
  const list = () => NEW.filter(n => n.jenis !== 'Training' || st3(n.id).idOk);
  const byId = id => list().find(n => n.id === id);
  const leapOf = n => st3(n.id).leap || n.leap;
  const stage = id => {
    const n = NEW.find(x => x.id === id), s = S[id];
    if (n.prob && n.prob.kh === 'tidak') return ST[6];
    if (n.prob && n.prob.kh === 'belum') return ST[5];
    return s.issued ? ST[4] : s.decision ? (s.decision.res === 'acc' ? ST[3] : ST[2]) : s.sent ? ST[1] : ST[0];
  };
  const isDone = id => [ST[4], ST[6]].includes(stage(id));
  const isAction = id => NEED.includes(stage(id)) || (stage(id) === ST[5] && !S[id].dl); // perlu tindakan Staff HRD
  const needCount = () => list().filter(n => isAction(n.id)).length;
  const log = (id, t) => S[id].hist.push([nowISO(), t]);
  const noTaken = (no, self) => NEW.some(n => n.id !== self && S[n.id].no && S[n.id].no.trim().toLowerCase() === no.trim().toLowerCase());
  // Tenggat: Training = tanggal mulai kerja (D-Day). Kontrak pertama = rencana mulai. Perpanjangan = tanggal kontrak lama berakhir.
  function dueInfo(n) {
    const s = S[n.id];
    if (s.issued) { const late = dayDiff(s.issued.at.slice(0, 10), dueOf(n)); return late <= 0 ? { t: 'Tepat waktu', c: 'success' } : { t: `Terlambat ${late} hari`, c: 'warning' }; }
    const d = dayDiff(dueOf(n), today());
    return d < 0 ? { t: `Lewat ${-d} hari`, c: 'danger' } : d === 0 ? { t: 'Hari ini', c: 'warning' } : { t: `${d} hari lagi`, c: 'secondary' };
  }
  const dueBadge = n => { const i = dueInfo(n); return `<span class="badge rounded-pill text-bg-${i.c} text-nowrap">${i.t}</span><div class="small text-secondary mt-1 text-nowrap">${fd(dueOf(n))}</div>`; };
  const updateBadges = () => {
    if (!window.setNavBadge) return;
    const el = $('[data-badge$="B04-B05.html"]'); // cocokkan dengan href di sidebar.js, dengan atau tanpa awalan folder
    window.setNavBadge(el ? el.dataset.badge : 'B04-B05.html', needCount());
  };

  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
  }

  // ---------------- 1. DAFTAR ----------------
  const JN = { 'Training': 'Nomor Kontrak Training', 'Kontrak pertama': 'Nomor Kontrak Training', 'Perpanjangan': 'Perpanjangan' };
  const TABS = [
    ['nomor', 'Nomor Kontrak Training', 'file-earmark-text', 'Nomor kontrak training'],
    ['perpanjangan', 'Perpanjangan', 'arrow-repeat', 'Perpanjangan nomor kontrak'],
    ['riwayat', 'Riwayat', 'clock-history', 'Riwayat nomor kontrak (semua jenis)']
  ];
  // Riwayat = yang sudah selesai (nomor tercatat / tidak lolos probation). Yang masih berjalan tampil di tab sesuai jenisnya.
  const inTab = (t, n) => (isDone(n.id) ? t === 'riwayat' : t === (n.jenis === 'Perpanjangan' ? 'perpanjangan' : 'nomor'));
  const F = { q: '', from: '', to: '', tab: 'nomor' };
  function renderList() {
    updateBadges();
    const q = F.q.toLowerCase(), all = list();
    $('#tabs').innerHTML = TABS.map(([k, t, i]) => `<li class="nav-item"><a class="nav-link ${F.tab === k ? 'active' : ''}" href="#" data-tab="${k}"><i class="bi bi-${i} me-1"></i>${t}</a></li>`).join('');
    $('#listTitle').textContent = TABS.find(t => t[0] === F.tab)[3];
    const rows = all.filter(n => inTab(F.tab, n) && (!F.from || dueOf(n) >= F.from) && (!F.to || dueOf(n) <= F.to)
      && (!q || [n.nama, leapOf(n), n.posisi, n.divisi, S[n.id].no].join(' ').toLowerCase().includes(q)));
    $('#countInfo').textContent = `${rows.length} nomor kontrak`;
    $('#tbody').innerHTML = rows.length ? rows.map(n => { const st = stage(n.id), s = S[n.id]; return `
      <tr>
        <td><div class="fw-semibold">${esc(n.nama)}</div><div class="small text-secondary">${esc(n.posisi)} · ${esc(n.divisi)}</div></td>
        <td><span class="badge rounded-pill text-bg-${JC[n.jenis]} text-nowrap">${JN[n.jenis]}</span></td>
        <td class="text-nowrap">${leapOf(n)}</td>
        <td><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span>${s.revisi && st !== ST[4] ? `<div class="small text-secondary mt-1">Revisi ke-${s.revisi}</div>` : ''}</td>
        <td>${s.issued ? periodBlock(s.issued.mulai, s.issued.akhir) : '-'}</td>
        <td>${dueBadge(n)}</td>
        <td class="text-end text-nowrap">${st === ST[5] ? `<button type="button" class="btn btn-sm ${s.dl ? 'btn-outline-secondary' : 'btn-outline-primary'}" data-unduh="${n.id}" title="Unduh data evaluasi"><i class="bi bi-download"></i></button> ` : ''}<a href="#detail-${n.id}" class="btn btn-sm btn-outline-primary text-nowrap">Detail</a></td>
      </tr>`; }).join('') : '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada nomor kontrak yang cocok dengan filter.</td></tr>';
  }

  // ---------------- 2. DETAIL ----------------
  const stepHead = (no, t, ok) => `<div class="card-header"><h3 class="card-title">${no}. ${t}</h3><div class="card-tools">${ok ? '<span class="badge text-bg-success">Selesai</span>' : ''}</div></div>`;
  const lock = t => `<div class="alert alert-secondary small py-2 mb-0"><i class="bi bi-lock me-1"></i>${t}</div>`;
  function renderDetail(id) {
    const n = byId(id), root = $('#detailRoot');
    if (!n) { root.innerHTML = '<div class="alert alert-warning">Nomor kontrak tidak ditemukan atau LEAP ID belum divalidasi. <a href="#daftar">Kembali ke daftar</a></div>'; return; }
    const s = S[id], st = stage(id), d = s.decision, di = dueInfo(n), isTr = n.jenis === 'Training';
    const rejected = !!d && d.res === 'tolak', accepted = !!d && d.res === 'acc';
    const editable = !s.issued && (!s.sent || rejected), ro = editable ? '' : 'readonly';
    const info = n.prob ? [n.prob.tglKl && [n.prob.tglKl, `Evaluasi probation masuk: pengajuan ${n.prob.kl === 'lolos' ? 'lolos' : 'tidak lolos'} dari Kadiv Lain. Sistem mengirim notifikasi WA dan LP ke HRD`],
      n.prob.tglKh && [n.prob.tglKh, `Kadiv HRD memutuskan ${n.prob.kh === 'lolos' ? 'lolos' : 'tidak lolos'} probation${n.prob.kh === 'tidak' ? '. Sistem mencatat dan mengirim notifikasi' : ''}`]].filter(Boolean) : [];
    const hist = (isTr ? [[st3(id).idOk, 'LEAP ID sudah divalidasi. Nomor kontrak training bisa diproses']] : []).concat(info, s.hist).sort((a, b) => b[0].localeCompare(a[0]));

    // 0. Evaluasi probation (khusus Kontrak pertama)
    const kh = n.prob && n.prob.kh;
    const pb = n.prob || {};
    const hasil = v => (v === 'lolos' ? '<span class="text-success fw-semibold">Lolos</span>' : v === 'tidak' ? '<span class="text-danger fw-semibold">Tidak lolos</span>' : '<span class="text-secondary">Belum ada</span>');
    const c0 = n.prob ? `<div class="card card-secondary card-outline mb-0"><div class="card-header"><h3 class="card-title">Evaluasi probation</h3><div class="card-tools">${kh === 'lolos' ? '<span class="badge text-bg-success">Lolos</span>' : kh === 'tidak' ? '<span class="badge text-bg-secondary">Tidak lolos</span>' : '<span class="badge text-bg-info">Menunggu keputusan</span>'}</div></div><div class="card-body">
      ${kv([['Pengajuan', `${hasil(pb.kl)} <span class="small text-secondary">dari Kadiv Lain${pb.tglKl ? ' · ' + ft(pb.tglKl) : ''}</span>`],
        ['Keputusan', kh === 'belum' ? '<span class="text-secondary">Menunggu keputusan Kadiv HRD</span>' : `${hasil(kh)} <span class="small text-secondary">oleh Kadiv HRD${pb.tglKh ? ' · ' + ft(pb.tglKh) : ''}</span>`]])}
      <button type="button" class="btn btn-sm mt-3 ${s.dl ? 'btn-outline-secondary' : 'btn-outline-primary'}" data-act="unduh"><i class="bi bi-download me-1"></i>${s.dl ? 'Unduh lagi' : 'Unduh data evaluasi'}</button>
      <div class="small text-secondary mt-2">${kh === 'belum' ? 'Langkah nomor kontrak terbuka setelah dinyatakan lolos.' : kh === 'tidak' ? 'Sistem sudah mencatat dan mengirim notifikasi. Tidak ada nomor kontrak yang perlu diproses.' : 'Dinyatakan lolos. Lanjutkan ke input nomor kontrak.'}</div></div></div>` : '';

    // 1. Input nomor & ajukan ACC
    const c1 = `<div class="card card-warning card-outline mb-0">${stepHead(1, rejected ? 'Revisi nomor kontrak' : 'Input nomor kontrak & ajukan ACC', !!s.sent && !rejected)}<div class="card-body">
      ${rejected ? `<div class="alert alert-danger small py-2"><b>Ditolak Kadiv HRD</b> · ${ft(d.at)}<br>${esc(d.alasan)}<br>Perbaiki nomor di bawah, lalu ajukan ulang.</div>` : ''}
      <div class="row g-3">
        ${isTr ? '' : `<div class="col-md-4"><label class="form-label small fw-semibold" for="inJenis">Jenis nomor kontrak</label>
          <select id="inJenis" data-f="jenis" class="form-select" ${editable ? '' : 'disabled'}><option ${s.jenis === 'PBJ' ? '' : 'selected'}>PKWT</option><option ${s.jenis === 'PBJ' ? 'selected' : ''}>PBJ</option></select></div>`}
        <div class="${isTr ? 'col-12' : 'col-md-8'}"><label class="form-label small fw-semibold" for="inNo">Nomor kontrak (input manual)</label>
          <input id="inNo" data-f="no" class="form-control" maxlength="40" placeholder="KT-0000/HRD/XI/2026" value="${esc(s.no)}" ${ro}></div>
        ${isTr ? '' : `<div class="col-md-6"><label class="form-label small fw-semibold" for="inMulai">Tanggal mulai nomor kontrak</label><input id="inMulai" data-f="mulai" type="date" class="form-control" value="${esc(s.mulai || n.mulai)}" ${ro}></div>
        <div class="col-md-6"><label class="form-label small fw-semibold" for="inAkhir">Tanggal berakhir nomor kontrak</label><input id="inAkhir" data-f="akhir" type="date" class="form-control" value="${esc(s.akhir)}" ${ro}></div>`}
      </div>
      ${editable ? `<button type="button" class="btn btn-primary mt-3" data-act="submit"><i class="bi bi-send me-1"></i>${rejected ? 'Ajukan ulang' : 'Ajukan ACC'}</button>
        <div class="form-text">Setelah diajukan, sistem menyimpan nomor ke histori dan mengirim WA ke Kadiv HRD.</div>`
        : `<div class="mt-3 text-success"><i class="bi bi-check-circle-fill me-1"></i>Diajukan ke Kadiv HRD · ${ft(s.sent)} · pengajuan ke-${s.round}</div>`}
    </div></div>`;

    // 2. Keputusan Kadiv HRD (hanya baca)
    let c2b;
    if (!s.sent) c2b = lock('Terbuka setelah nomor kontrak diajukan.');
    else if (accepted) c2b = `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Disetujui ${esc(d.by)} · ${ft(d.at)}</span><div class="small text-secondary mt-1">Sistem mencatat nomor ${esc(s.no)}${isTr ? '.' : ' ke histori dan mengirim notifikasi ke karyawan dan pihak terkait.'}</div>`;
    else if (rejected) c2b = `<span class="text-danger"><i class="bi bi-x-circle-fill me-1"></i>Ditolak ${esc(d.by)} · ${ft(d.at)}</span><div class="small mt-1">Alasan: ${esc(d.alasan)}</div><div class="small text-secondary mt-1">Revisi di langkah 1, lalu ajukan ulang.</div>`;
    else c2b = `<div class="text-secondary"><i class="bi bi-clock-history me-1"></i>Menunggu pemeriksaan Kadiv HRD sejak ${ft(s.sent)}. WA sudah terkirim.</div>
      <div class="border border-dashed rounded-3 p-3 mt-3 bg-body-tertiary">
        <div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi prototipe (hapus saat tersambung ke role Kadiv HRD)</div>
        <input id="inAlasan" class="form-control form-control-sm mb-2" placeholder="Alasan jika ditolak (wajib untuk menolak)">
        <div class="d-flex gap-2"><button type="button" class="btn btn-sm btn-success" data-act="acc">ACC sebagai Kadiv HRD</button><button type="button" class="btn btn-sm btn-outline-danger" data-act="tolak">Tolak</button></div></div>`;
    const c2 = `<div class="card card-info card-outline mb-0">${stepHead(2, 'Keputusan Kadiv HRD', accepted)}<div class="card-body">${c2b}</div></div>`;

    // 3. Terbitkan
    let c3b;
    if (s.issued) c3b = `<div class="text-success mb-2"><i class="bi bi-check2-circle me-1"></i>Nomor kontrak diterbitkan · ${ft(s.issued.at)} oleh ${esc(s.issued.by)}</div>
      ${kv([['Nomor', `<b>${esc(s.issued.no)}</b>`], ['Periode', `${fd(s.issued.mulai)} sampai ${fd(s.issued.akhir)}`]])}
      <div class="small text-secondary mt-2">Karyawan sudah menerima notifikasi. ${isTr ? `Lanjut ke <a href="B03.html#detail-${n.id}">Onboarding</a> untuk mengisi materi orientasi.` : 'Lanjut ke <a href="B06.html">B-06</a> untuk memperbarui data dan status karyawan.'}</div>`;
    else if (!accepted) c3b = lock('Terbuka setelah Kadiv HRD menyetujui nomor kontrak.');
    else c3b = `<div class="row g-3">
        <div class="col-12"><label class="form-label small fw-semibold">Nomor kontrak (sesuai yang di-ACC)</label><input class="form-control" value="${esc(s.no)}" readonly></div>
        <div class="col-md-6"><label class="form-label small fw-semibold" for="inMulai">Tanggal mulai nomor kontrak</label><input id="inMulai" data-f="mulai" type="date" class="form-control" value="${esc(s.mulai || n.mulai)}"></div>
        <div class="col-md-6"><label class="form-label small fw-semibold" for="inAkhir">Tanggal berakhir nomor kontrak</label><input id="inAkhir" data-f="akhir" type="date" class="form-control" value="${esc(s.akhir)}"></div>
      </div>
      <button type="button" class="btn btn-success mt-3" data-act="issue"><i class="bi bi-patch-check me-1"></i>Terbitkan nomor & periode</button>
      <div class="form-text">Setelah diterbitkan, data terkunci dan sistem mengirim notifikasi ke ${esc(n.nama)}.</div>`;
    const c3 = isTr ? `<div class="card card-success card-outline mb-0">${stepHead(3, 'Terbitkan nomor kontrak & periode', !!s.issued)}<div class="card-body">${c3b}</div></div>`
      : s.issued ? `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Nomor kontrak tercatat</h3><div class="card-tools"><span class="badge text-bg-success">Selesai</span></div></div><div class="card-body">
        ${kv([['Jenis', esc(s.jenis || 'PKWT')], ['Nomor', `<b>${esc(s.issued.no)}</b>`], ['Periode', `${fd(s.issued.mulai)} sampai ${fd(s.issued.akhir)}`]])}
        <div class="small text-secondary mt-2">Sistem sudah mencatat ke histori dan mengirim notifikasi. Lanjut ke <a href="B06.html">B-06</a>.</div></div></div>` : '';
    const open = !n.prob || kh === 'lolos';

    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#daftar" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(n.nama)}</span><span class="badge rounded-pill text-bg-${JC[n.jenis]}">${JN[n.jenis]}</span><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span><span class="small text-secondary">${n.id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Data karyawan</h3></div><div class="card-body">
            ${kv([['Nama', esc(n.nama)], ['LEAP ID', leapOf(n)], ['Posisi', esc(n.posisi)], ['Divisi', esc(n.divisi)], ['No WA', `${n.wa} (<a href="${wa(n.wa)}" target="_blank" rel="noopener">Link WA</a>)`], [isTr ? 'Mulai kerja' : 'Mulai nomor kontrak', fd(n.mulai)],
              ['Tenggat nomor kontrak', `<span class="badge rounded-pill text-bg-${di.c}">${di.t}</span><div class="small text-secondary mt-1">paling lambat ${fd(dueOf(n))}</div>`]].concat(isTr ? [['Onboarding', `<a href="B03.html#detail-${n.id}">Buka Onboarding</a>`]] : []))}</div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div>
            <div class="card-body"><ul class="tl">${hist.map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('') || '<li class="text-secondary">Belum ada riwayat.</li>'}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">${c0}${open ? c1 + c2 + c3 : ''}</div>
      </div>`;
  }

  function act(id, a) {
    const s = S[id], n = byId(id), isTr = n.jenis === 'Training';
    if (a === 'unduh') { s.dl = true; log(id, `Data evaluasi probation diunduh oleh ${ME}`); toast(`Data evaluasi ${n.nama} diunduh`, 'success'); }
    if (a === 'submit') {
      const no = s.no.trim(), bad = [];
      if (no.length < 5) bad.push('#inNo');
      if (!isTr) {
        const mu = s.mulai || n.mulai;
        if (!s.akhir) bad.push('#inAkhir');
        else if (s.akhir <= mu) { $('#inAkhir').classList.add('is-invalid'); return toast('Tanggal berakhir harus setelah tanggal mulai', 'danger'); }
      }
      if (bad.length) { bad.forEach(b => $(b).classList.add('is-invalid')); return toast(isTr ? 'Isi nomor kontrak' : 'Lengkapi nomor kontrak dan periode', 'danger'); }
      if (noTaken(no, id)) { $('#inNo').classList.add('is-invalid'); return toast('Nomor kontrak sudah dipakai nomor kontrak lain', 'danger'); }
      s.no = no; s.sent = nowISO(); s.round++; s.decision = null;
      if (!isTr) { s.jenis = s.jenis || 'PKWT'; s.mulai = s.mulai || n.mulai; }
      log(id, `Nomor kontrak ${no} diajukan ke Kadiv HRD oleh ${ME} (pengajuan ke-${s.round}). Sistem mengirim WA ke Kadiv HRD`);
      toast('Diajukan. WA terkirim ke Kadiv HRD', 'success');
    }
    if (a === 'acc') {
      s.decision = { res: 'acc', at: nowISO(), by: KADIV, alasan: '' }; log(id, `${KADIV} menyetujui (ACC). Sistem mencatat nomor ${s.no}`);
      if (!isTr) { // alur B-05: setelah ACC sistem langsung mencatat nomor ke histori dan menotifikasi (tanpa langkah terbit)
        s.issued = { no: s.no, mulai: s.mulai || n.mulai, akhir: s.akhir, at: nowISO(), by: 'Sistem' };
        log(id, 'Sistem mencatat nomor kontrak ke histori dan mengirim notifikasi ke karyawan dan pihak terkait');
      }
      toast(isTr ? 'Disetujui. Nomor kontrak dicatat sistem' : 'Disetujui. Nomor dicatat dan notifikasi terkirim', 'success');
    }
    if (a === 'tolak') {
      const alasan = ($('#inAlasan').value || '').trim();
      if (!alasan) { $('#inAlasan').classList.add('is-invalid'); return toast('Isi alasan penolakan dulu', 'danger'); }
      s.revisi++; s.decision = { res: 'tolak', at: nowISO(), by: KADIV, alasan }; log(id, `${KADIV} menolak: ${alasan}`);
      toast('Ditolak. Staff HRD diminta merevisi', 'secondary');
    }
    if (a === 'issue') {
      const mulai = s.mulai || n.mulai, akhir = s.akhir;
      if (!akhir) { $('#inAkhir').classList.add('is-invalid'); return toast('Isi tanggal berakhir nomor kontrak', 'danger'); }
      if (akhir <= mulai) { $('#inAkhir').classList.add('is-invalid'); return toast('Tanggal berakhir harus setelah tanggal mulai', 'danger'); }
      const at = nowISO();
      s.mulai = mulai; s.issued = { no: s.no, mulai, akhir, at, by: ME };
      log(id, `Nomor kontrak diterbitkan oleh ${ME}. Sistem mengirim notifikasi ke karyawan`);
      if (n.jenis === 'Training') push03(id, { no: s.no, at });
      toast(`Nomor kontrak diterbitkan. Notifikasi dikirim ke ${n.nama}`, 'success');
    }
    save(); updateBadges(); renderDetail(id);
  }

  // ---------------- ROUTER (hash) ----------------
  let curId = '';
  function route() {
    const m = decodeURIComponent(location.hash.slice(1)).match(/^detail-((?:ONB|KP|PP)-\d+)$/);
    curId = m && byId(m[1]) ? m[1] : '';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (curId ? 'detail' : 'daftar')));
    if (curId) renderDetail(curId); else renderList();
    updateBadges(); window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderList(); });
    bind('#fFrom', 'change', e => { F.from = e.target.value; renderList(); });
    bind('#fTo', 'change', e => { F.to = e.target.value; renderList(); });
    bind('#fReset', 'click', () => { Object.assign(F, { q: '', from: '', to: '' }); $('#fSearch').value = ''; $('#fFrom').value = ''; $('#fTo').value = ''; renderList(); });
    bind('#tabs', 'click', e => { const t = e.target.closest('[data-tab]'); if (t) { e.preventDefault(); F.tab = t.dataset.tab; renderList(); } });
    bind('#tbody', 'click', e => {
      const b = e.target.closest('[data-unduh]'); if (!b) return;
      const id = b.dataset.unduh; S[id].dl = true; log(id, `Data evaluasi probation diunduh oleh ${ME}`); save();
      toast(`Data evaluasi ${byId(id).nama} diunduh`, 'success'); renderList();
    });
    bind('#detailRoot', 'click', e => { const b = e.target.closest('[data-act]'); if (b && curId) { e.preventDefault(); act(curId, b.dataset.act); } });
    // Isian form disimpan sebagai draft tiap diketik (tanpa render ulang, supaya kursor tidak loncat)
    bind('#detailRoot', 'input', e => {
      const f = e.target.closest('[data-f]'); if (!f || !curId) return;
      S[curId][f.dataset.f] = f.value; f.classList.remove('is-invalid'); save();
    });
    window.addEventListener('hashchange', route);
    route();
  });
})();