/* =========================================================
   B-03 Onboarding & Training - Staff HRD (AdminLTE 4)
   Alur (flowchart B-03, lane Staff HRD):
     1. Sistem terbitkan 1 LEAP ID + notifikasi ke IT & GA -> Staff HRD validasi ID
        (salah = sistem terbitkan ulang)
     2. Tunggu kontrak training (B-04)
     3. Materi orientasi (video organisasi + petunjuk LP per role) diisi SEKALI di tab
        "Materi", per karyawan tinggal dikirim (tenggat H-1)
     4. Karyawan absen hari pertama -> Staff HRD sesi pengenalan & pengumuman -> Selesai
        (Selesai juga menunggu IT & GA beres)
   Semua data di bawah = CONTOH. Ganti NEW / SEED / LIB dengan data asli (API).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wa = n => 'https://wa.me/62' + n.replace(/^0/, '');
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const day = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
  const ME = 'Coba Akun';

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------------- DATA CONTOH ----------------
  const ST = ['Validasi LEAP ID', 'Nomor kontrak training', 'Kirim materi', 'Hari pertama', 'Selesai'];
  const SC = { [ST[0]]: 'warning', [ST[1]]: 'secondary', [ST[2]]: 'warning', [ST[3]]: 'info', [ST[4]]: 'success' };
  
  // Karyawan baru = pelamar berstatus 'diterima' di B-02. role = role akun LP.
  // Data contoh karyawan baru & kontrak (sementara, ganti dengan API). Salinan yang sama ada di b03.js dan b04.js: ubah keduanya.
  const NEW = [
    { id: 'ONB-0001', nama: 'Ruka Safitri', low: 'PSDM-0010', posisi: 'Staff Pajak', divisi: 'Finance', role: 'Training', wa: '081234567803', email: 'ruka@mail.com', diterima: '2026-11-23', mulai: '2026-11-30', leap: 'LEAP-26-0142' },
    { id: 'ONB-0002', nama: 'Jiwoo Anggraini', low: 'PSDM-0010', posisi: 'Staff Pajak', divisi: 'Finance', role: 'Training', wa: '081234567802', email: 'jiwoo@mail.com', diterima: '2026-11-18', mulai: '2026-11-27', leap: 'LEAP-26-0139' },
    { id: 'ONB-0003', nama: 'Pharita Putri', low: 'PSDM-0009', posisi: 'Admin Jaringan', divisi: 'General Affair', role: 'Training', wa: '081234567822', email: 'pharita@mail.com', diterima: '2026-11-20', mulai: '2026-11-25', leap: 'LEAP-26-0140' },
    { id: 'ONB-0004', nama: 'James Kurniawan', low: 'PSDM-0008', posisi: 'Kurir', divisi: 'General Affair', role: 'Training', wa: '081234567811', email: 'james@mail.com', diterima: '2026-11-10', mulai: '2026-11-24', leap: 'LEAP-26-0131' }
  ];
  const KC = 'leap_contracts_v1', KI = 'leap_onb_idok_v1';
  const mk = (no, mu, se, aju, acc, terbit) => {
    const r = { no, mulai: mu, selesai: se, periode: fd(mu) + ' - ' + fd(se), status: terbit ? 'terbit' : acc ? 'acc' : 'ajukan', ajuAt: aju, accAt: acc, terbitAt: terbit, hist: [[aju, `Nomor ${no} diajukan ke Kadiv HRD. Sistem mengirim WA ke Kadiv HRD`]] };
    if (acc) r.hist.push([acc, 'Kadiv HRD menyetujui nomor kontrak']);
    if (terbit) r.hist.push([terbit, 'Nomor & periode diterbitkan. Sistem mengirim notifikasi ke karyawan']);
    return r;
  };
  const SEED_K = {
    'ONB-0002': mk('KT-0044/HRD/XI/2026', '2026-11-27', '2027-02-26', '2026-11-19T15:00', '2026-11-20T10:00', '2026-11-20T11:00'),
    'ONB-0003': mk('KT-0045/HRD/XI/2026', '2026-11-25', '2027-02-24', '2026-11-24T09:30'),
    'ONB-0004': mk('KT-0041/HRD/XI/2026', '2026-11-24', '2027-02-23', '2026-11-11T14:00', '2026-11-12T10:00', '2026-11-12T11:00')
  };
  const SEED_I = { 'ONB-0002': '2026-11-19T09:00', 'ONB-0003': '2026-11-21T08:40', 'ONB-0004': '2026-11-11T09:00' };
  const read = (key, seed) => { try { let v = JSON.parse(localStorage.getItem(key)); if (!v) localStorage.setItem(key, JSON.stringify(v = seed)); return v; } catch (e) { return JSON.parse(JSON.stringify(seed)); } };
  const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const ONB = {
    NEW, KC, KI,
    kontrak: () => read(KC, SEED_K),
    setKontrak: (id, r) => { const k = read(KC, SEED_K); k[id] = r; write(KC, k); },
    idOk: () => read(KI, SEED_I),
    setIdOk: (id, t) => { const k = read(KI, SEED_I); if (k[id] !== t) { k[id] = t; write(KI, k); } }
  };
  NEW.forEach(n => { n.role = 'Training ' + n.divisi; }); // role di LP selama onboarding = Training per divisi
  // kontrak (B-04), it/ga (tim IT & GA), profil/absen (karyawan di LP) = diisi pihak lain. Staff HRD hanya membaca.
  const SEED = {
    'ONB-0002': { idOk: '2026-11-19T09:00', it: '2026-11-20T14:00', hist: [['2026-11-19T09:00', 'LEAP ID divalidasi benar oleh Karina']] },
    'ONB-0003': { idOk: '2026-11-21T08:40', hist: [['2026-11-21T08:40', 'LEAP ID divalidasi benar oleh Karina']] },
    'ONB-0004': { idOk: '2026-11-11T09:00', it: '2026-11-12T15:00', ga: { laptop: 'pribadi', idcard: true, seragam: false, note: '', at: '2026-11-13T09:00' },
      pub: '2026-11-13T11:00', materi: { umum: 'https://www.youtube.com/watch?v=orientasi-leap', pos: 'https://drive.google.com/file/jobdesk-kurir', lp: { nama: 'Panduan_Training_General_Affair.pdf' } },
      profil: '2026-11-23T16:00', absen: '2026-11-24T07:52',
      hist: [['2026-11-11T09:00', 'LEAP ID divalidasi benar oleh Karina'], ['2026-11-13T11:00', 'Materi orientasi dikirim ke karyawan baru oleh Karina'], ['2026-11-23T16:00', 'Karyawan melengkapi profil (H-1)'], ['2026-11-24T07:52', 'Karyawan absen hari pertama di LP']] }
  };
  // Tab Materi (materi orientasi): diisi sekali, dipakai semua karyawan baru
  const LIB_SEED = { umum: { judul: 'Video orientasi: visi-misi, budaya kerja, tata tertib, etika komunikasi', url: 'https://www.youtube.com/watch?v=orientasi-leap' },
    pos: {},
    lp: {} }; // lp[role] = { nama, size, at } (file PDF panduan LP)

  const KEY = 'leap_b03_state_v4', KL = 'leap_b03_lib_v5';
  const blank = () => ({ idOk: null, leap: null, wait: null, kontrak: null, it: null, ga: null, materi: null, pub: null, profil: null, absen: null, intro: false, umum: false, done: null, hist: [] });
  let raw = null, LIB = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); LIB = JSON.parse(localStorage.getItem(KL)); } catch (e) { /* abaikan */ }
  LIB = LIB || JSON.parse(JSON.stringify(LIB_SEED));
  const S = {};
  NEW.forEach(n => { S[n.id] = Object.assign(blank(), raw && raw[n.id] ? raw[n.id] : JSON.parse(JSON.stringify(SEED[n.id] || {}))); if (!Array.isArray(S[n.id].hist)) S[n.id].hist = []; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(KL, JSON.stringify(LIB)); } catch (e) { /* abaikan */ } };

  const byId = id => NEW.find(n => n.id === id);
  // Kontrak & validitas LEAP ID dibagi dengan B-04 lewat window.ONB. B-03 hanya menganggap kontrak 'selesai' kalau sudah DITERBITKAN.
  function syncKontrak() {
    const k = ONB.kontrak();
    NEW.forEach(n => { const s = S[n.id], r = k[n.id] || null; if (s.idOk) ONB.setIdOk(n.id, s.idOk); s.kontrakRec = r; s.kontrak = r && r.status === 'terbit' ? { no: r.no, periode: r.periode, at: r.terbitAt } : null; });
  }
  const leapOf = n => S[n.id].leap || n.leap;
  const stage = id => { const s = S[id]; return s.done ? ST[4] : !s.idOk ? ST[0] : !s.kontrak ? ST[1] : !s.pub ? ST[2] : ST[3]; };
  // kelompok untuk kotak ringkasan: aksi = giliran Staff HRD, tunggu = menunggu karyawan absen hari pertama
  const grp = id => { const st = stage(id); return st === ST[4] ? 'selesai' : st === ST[3] && !S[id].absen ? 'tunggu' : 'aksi'; };
  const progress = id => { const s = S[id]; return [s.idOk, s.kontrak, s.pub, s.absen, s.done].filter(Boolean).length; };
  const log = (id, t) => S[id].hist.push([nowISO(), t]);
  const needCount = () => NEW.filter(n => grp(n.id) === 'aksi').length;
  const updateBadges = () => { if (window.setNavBadge) window.setNavBadge('B03.html', needCount()); };
  const DIVISI = ['Finance', 'General Affair', 'IT', 'Marketing']; // ganti dengan daftar divisi asli
  const ROLES = [...DIVISI.map(d => 'Training ' + d), 'Karyawan', 'PIC', 'Kadiv Lain', 'Staff HRD', 'Kadiv HRD', 'Kepala Leap']; // selama onboarding karyawan berstatus Training
  const YT = /^https:\/\/(drive\.google\.com|docs\.google\.com|www\.youtube\.com|youtube\.com|youtu\.be)\/\S+$/i;
  const ID_FORMAT = null; // Format LEAP ID BELUM ditetapkan (MIM/MUM = status, bukan bagian ID). Isi regex di sini jika sudah.
  const lpName = v => (v && typeof v === 'object' ? v.nama : v) || '';
  // Materi dipilih OTOMATIS dari posisi & divisi karyawan (data pengajuan SDM). Staff HRD boleh menggantinya per karyawan.
  const autoPos = n => Object.keys(LIB.pos).find(x => x.trim().toLowerCase() === String(n.posisi).trim().toLowerCase()) || '';
  const pickPos = n => S[n.id].posPick || autoPos(n);
  const pickRole = n => S[n.id].rolePick || n.role;
  const posLink = n => LIB.pos[pickPos(n)] || '';
  const libReady = n => !!(LIB.umum.url && posLink(n) && lpName(LIB.lp[pickRole(n)]));

  // Tenggat materi = H-1 sebelum mulai kerja
  const due = n => new Date((day(n.mulai) - 1) * 864e5).toISOString().slice(0, 10);
  function dueBadge(n, dstr, doneFlag) {
    if (doneFlag) return '<span class="text-secondary">-</span>';
    const d = day(nowISO().slice(0, 10)) - day(dstr);
    return d > 0 ? `<span class="badge rounded-pill text-bg-danger">Terlambat ${d} hari</span>` : d === 0 ? '<span class="badge rounded-pill text-bg-warning">Hari ini</span>' : `<span>${fd(dstr)}</span>`;
  }

  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d, w: nowISO(), h }); };
  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
  }

  // ---------------- 1. DAFTAR ----------------
  const F = { q: '', tahap: '' };
  function filtered() {
    const q = F.q.toLowerCase();
    return NEW.filter(n => {
      const st = stage(n.id);
      const okT = !F.tahap || (F.tahap.startsWith('g:') ? grp(n.id) === F.tahap.slice(2) : st === F.tahap);
      return okT && (!q || [n.nama, leapOf(n), n.posisi, n.divisi].join(' ').toLowerCase().includes(q));
    });
  }
  function renderList() {
    const cnt = g => NEW.filter(n => grp(n.id) === g).length;
    $('#cTotal').textContent = NEW.length; $('#cAksi').textContent = cnt('aksi'); $('#cTunggu').textContent = cnt('tunggu'); $('#cSelesai').textContent = cnt('selesai');
    updateBadges();
    $$('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === F.tahap && F.tahap !== ''));
    const rows = filtered();
    $('#countInfo').textContent = `${rows.length} dari ${NEW.length} karyawan`;
    $('#tbody').innerHTML = rows.length ? rows.map(n => { const st = stage(n.id), p = progress(n.id); return `
      <tr>
        <td><div class="fw-semibold">${esc(n.nama)}</div><div class="small text-secondary">${esc(n.posisi)} · ${esc(n.divisi)}</div></td>
        <td>${leapOf(n)}</td><td>${fd(n.mulai)}</td>
        <td><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span></td>
        
        <td class="text-end"><a href="#detail-${n.id}" class="btn btn-sm btn-outline-primary">Lihat detail</a></td>
      </tr>`; }).join('') : '<tr><td colspan="5" class="text-center text-secondary py-4">Tidak ada karyawan yang cocok dengan filter.</td></tr>';
  }

  // ---------------- 2. MATERI ----------------
  function readLib() { // simpan isian link yang sedang diketik sebelum tampilan digambar ulang
    const u = $('#libUrl'); if (u && (!u.value.trim() || YT.test(u.value.trim()))) LIB.umum = { judul: $('#libJudul').value.trim() || 'Video orientasi', url: u.value.trim() };
    $$('[data-pos]').forEach(i => { if (!i.value.trim() || YT.test(i.value.trim())) LIB.pos[i.dataset.pos] = i.value.trim(); });
  }
  function renderPustaka() {
    const inv = (id, v, ph, extra = '') => `<input id="${id}" class="form-control mb-3" placeholder="${ph}" value="${esc(v)}" ${extra}>`;
    $('#pustakaRoot').innerHTML = `
      <div class="alert alert-light border mb-3"><b>Untuk apa tab ini?</b> Di sini kamu menyimpan isi materi orientasi <b>satu kali saja</b>: video umum, link jobdesk tiap posisi, dan PDF panduan LP tiap divisi. Saat ada karyawan baru, sistem otomatis memilih materi yang cocok dengan posisi dan divisinya, jadi kamu tidak perlu mengatur satu per satu. Contoh: karyawan baru divisi IT otomatis mendapat panduan "Training IT" dan jobdesk sesuai posisinya.</div>
      <div class="card card-primary card-outline mb-4"><div class="card-header"><h3 class="card-title">Karyawan baru yang menunggu materi</h3></div><div class="card-body p-0"><div class="table-responsive"><table class="table mb-0 align-middle"><thead class="table-light"><tr><th>Karyawan</th><th>Jobdesk posisi</th><th>Panduan LP</th></tr></thead><tbody>${NEW.filter(n => !S[n.id].pub).map(n => `<tr><td>${esc(n.nama)}<div class="small text-secondary">${esc(n.posisi)} · ${esc(n.divisi)}</div></td><td>${LIB.pos[pickPos(n)] ? '<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Siap</span>' : `<span class="text-danger">Belum ada</span> · <a href="#" data-addpos="${esc(n.posisi)}">Tambah ${esc(n.posisi)}</a>`}</td><td>${lpName(LIB.lp[pickRole(n)]) ? '<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Siap</span>' : `<span class="text-danger">Belum ada</span> · unggah PDF ${esc(pickRole(n))}`}</td></tr>`).join('') || '<tr><td colspan="3" class="text-center text-secondary py-3">Semua materi sudah terkirim.</td></tr>'}</tbody></table></div></div></div>
      <div class="d-flex justify-content-end mb-3"><button type="button" class="btn btn-primary" data-act="saveLib"><i class="bi bi-save me-1"></i>Simpan link</button></div>
      <div class="row g-4"><div class="col-lg-6 d-flex flex-column gap-4">
        <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Video umum orientasi</h3></div><div class="card-body">
          <label class="form-label small fw-semibold" for="libJudul">Judul (visi-misi, budaya kerja, tata tertib, etika komunikasi)</label>${inv('libJudul', LIB.umum.judul, '')}
          <label class="form-label small fw-semibold" for="libUrl">Link</label>${inv('libUrl', LIB.umum.url, 'https://...')}</div></div>
        <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Struktur organisasi & jobdesk per posisi</h3></div><div class="card-body">
          ${Object.keys(LIB.pos).map(p => `<div class="mb-3"><div class="d-flex justify-content-between align-items-center"><label class="form-label small fw-semibold mb-1">${esc(p)}</label><button type="button" class="btn btn-sm btn-link text-danger p-0 text-decoration-none" data-delpos="${esc(p)}">Hapus</button></div>${inv('', LIB.pos[p], 'https://...', `data-pos="${esc(p)}"`)}</div>`).join('') || '<div class="small text-secondary mb-3">Belum ada posisi. Tambahkan di bawah.</div>'}
          <div class="row g-2 align-items-end border-top pt-3"><div class="col-sm-4"><label class="form-label small fw-semibold mb-1" for="newPos">Posisi baru</label><input id="newPos" class="form-control" placeholder="mis. Staff Pajak"></div><div class="col-sm-5"><label class="form-label small fw-semibold mb-1" for="newPosUrl">Link jobdesk</label><input id="newPosUrl" class="form-control" placeholder="https://..."></div><div class="col-sm-3"><button type="button" class="btn btn-outline-primary w-100" data-act="addPos">Tambah</button></div></div></div></div></div>
      <div class="col-lg-6"><div class="card card-success card-outline h-100 mb-0"><div class="card-header"><h3 class="card-title">Panduan penggunaan LP per role</h3></div><div class="card-body">
        <div class="small text-secondary mb-3">Karyawan baru memakai panduan Training sesuai divisinya. Panduan role lain dipakai setelah statusnya berubah. Format PDF, maksimal 10 MB.</div>
        ${ROLES.map(r => { const f = LIB.lp[r]; return `<div class="d-flex align-items-center gap-2 py-2 border-bottom"><div class="flex-grow-1"><div class="small fw-semibold">${esc(r)}</div>${lpName(f) ? `<div class="small"><i class="bi bi-file-earmark-pdf text-danger me-1"></i>${esc(lpName(f))}</div>` : '<div class="small text-secondary">Belum ada PDF</div>'}</div>${lpName(f) ? `<button type="button" class="btn btn-sm btn-outline-danger" data-delpdf="${esc(r)}">Hapus</button>` : ''}<label class="btn btn-sm btn-outline-primary mb-0">${lpName(f) ? 'Ganti' : 'Unggah PDF'}<input type="file" accept="application/pdf,.pdf" class="d-none" data-pdf="${esc(r)}"></label></div>`; }).join('')}</div></div></div></div>`;
  }

  // ---------------- 3. DETAIL ----------------
  const stepHead = (t, ok) => `<div class="card-header"><h3 class="card-title">${t}</h3><div class="card-tools">${ok ? '<span class="badge text-bg-success">Selesai</span>' : ''}</div></div>`;
  const lock = t => `<div class="alert alert-secondary small py-2 mb-0"><i class="bi bi-lock me-1"></i>${t}</div>`;
  const row = (ok, t, v) => `<li class="d-flex gap-2 py-2 border-bottom"><i class="bi ${ok ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} mt-1"></i><div><div class="fw-semibold">${t}</div><div class="small text-secondary">${v}</div></div></li>`;
  // Pengecekan otomatis LEAP ID (1 ID tunggal per karyawan, tanpa kode status MIM/MUM).
  function idChecks(n) {
    const id = leapOf(n), dup = NEW.find(x => x.id !== n.id && leapOf(x) === id);
    return [
      ...(ID_FORMAT ? [[ID_FORMAT.test(id), 'Format nomor sesuai', 'Mengikuti format yang ditetapkan']] : []),
      [!dup, 'Tidak dipakai karyawan lain', dup ? `Sudah dipakai ${esc(dup.nama)}` : 'Nomor unik'],
      [!!(n.nama && n.posisi && n.divisi && n.role && n.mulai), 'Data identitas lengkap', 'Nama, posisi, divisi, role LP, tanggal mulai']
    ];
  }
  function renderDetail(id) {
    const n = byId(id), root = $('#detailRoot');
    if (!n) { root.innerHTML = '<div class="alert alert-warning">Karyawan tidak ditemukan. <a href="#daftar">Kembali ke daftar</a></div>'; return; }
    const s = S[id], st = stage(id), chk = idChecks(n), chkOk = chk.every(x => x[0]), kr = s.kontrakRec;
    const KS = { ajukan: 'Menunggu ACC Kadiv HRD', revisi: 'Perlu revisi', acc: 'Disetujui, belum diterbitkan', terbit: 'Diterbitkan' };
    const hist = [[n.diterima + 'T08:00', 'Pelamar dinyatakan diterima. Sistem menerbitkan LEAP ID dan memberi tahu tim IT dan GA']].concat(s.kontrak ? [[s.kontrak.at, `Nomor kontrak training diterbitkan: ${s.kontrak.no}`]] : [], s.hist).sort((a, b) => b[0].localeCompare(a[0]));
    const idle = t => `<div class="small text-secondary"><i class="bi bi-lock me-1"></i>${t}</div>`;
    const ok = t => `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>${t}</span>`;
    const card = (c, t, body) => `<div class="card card-${c} card-outline mb-0"><div class="card-header"><h3 class="card-title">${t}</h3></div><div class="card-body">${body}</div></div>`;

    // 1. Validasi LEAP ID
    const c1 = card('primary', '1. Validasi LEAP ID', `
      <div class="row g-3 align-items-center mb-3"><div class="col-sm-5"><div class="small text-secondary">LEAP ID dari sistem</div><div class="fs-4 fw-bold">${leapOf(n)}</div></div>
        <div class="col-sm-7">${kv([['Nama', esc(n.nama)], ['Posisi', esc(n.posisi)], ['Divisi', esc(n.divisi)], ['Pengajuan SDM', `<a href="B01.html#detail-${n.low}">${n.low}</a>`]])}</div></div>
      <ul class="list-unstyled mb-3">${chk.map(([o, t, v]) => row(o, t, v)).join('')}</ul>
      ${s.idOk ? ok(`Divalidasi benar · ${ft(s.idOk)}`)
      : s.wait ? `<div class="alert alert-info small py-2 mb-0">Menunggu sistem menerbitkan LEAP ID baru. Alasan: ${esc(s.wait)}<div class="mt-2"><button type="button" class="btn btn-sm btn-outline-info" data-act="sysReissue">Contoh: ID baru diterima dari sistem</button></div></div>`
      : `<textarea id="inIdNote" class="form-control mb-2" rows="2" placeholder="Alasan jika ID salah (wajib diisi)"></textarea>
        <div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-success" data-act="idOk" ${chkOk ? '' : 'disabled'}><i class="bi bi-check2 me-1"></i>LEAP ID benar</button><button type="button" class="btn btn-outline-danger" data-act="idBad"><i class="bi bi-arrow-repeat me-1"></i>LEAP ID salah, minta terbitkan ulang</button></div>`}`);

    // 2. Kontrak training (diurus di halaman kontrak, di sini hanya status)
    const c2 = card('warning', '2. Nomor kontrak training', !s.idOk ? idle('Menunggu LEAP ID divalidasi.')
      : s.kontrak ? ok(`Diterbitkan · <b>${esc(s.kontrak.no)}</b>${s.kontrak.periode ? ' · ' + esc(s.kontrak.periode) : ''}`)
      : `<div class="mb-2">${kr ? `<span class="badge text-bg-secondary">${KS[kr.status]}</span> <b>${esc(kr.no)}</b>${kr.status === 'revisi' ? `<div class="small text-danger mt-1">Catatan Kadiv HRD: ${esc(kr.revNote || '-')}</div>` : ''}` : '<span class="small text-secondary">Nomor kontrak belum diinput.</span>'}</div><a href="B04-B05.html#detail-${n.id}" class="btn btn-sm btn-outline-primary">Buka halaman nomor kontrak</a>`);

    // 3. Kirim materi orientasi: dipilih otomatis dari posisi & divisi karyawan, bisa diganti
    const pk = pickPos(n), rk = pickRole(n);
    const m = s.materi || { umum: LIB.umum.url, pos: posLink(n), lp: LIB.lp[rk] || '' };
    const lk = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : 'Belum diisi di tab Materi';
    const sel = (kind, cur, auto, opts) => s.pub ? '' : `<select class="form-select form-select-sm mt-1" data-pick="${kind}"><option value="">Otomatis: ${esc(auto)}</option>${opts.map(o => `<option value="${esc(o)}" ${cur === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const msg = `Halo ${n.nama}, mohon lengkapi data diri kamu di LP sebelum mulai belajar materi orientasi. Terima kasih.`;
    const c3 = card('info', '3. Kirim materi orientasi', !s.kontrak ? idle('Terbuka setelah nomor kontrak training diterbitkan.') : `
      ${s.pub ? '' : `<div class="small text-secondary mb-2">Materi dipilih otomatis sesuai posisi <b>${esc(n.posisi)}</b> dan divisi <b>${esc(n.divisi)}</b>. Kalau perlu, ganti di bawah.</div>`}
      <ul class="list-unstyled mb-3">
        ${row(!!m.umum, 'Video umum: visi-misi, budaya kerja, tata tertib, etika', lk(m.umum, esc(LIB.umum.judul)))}
        ${row(!!m.pos, `Struktur organisasi & jobdesk: ${esc(s.pub ? n.posisi : (pk || n.posisi))}`, `${lk(m.pos, 'Buka materi')}${sel('pos', s.posPick, n.posisi, Object.keys(LIB.pos))}`)}
        ${row(!!lpName(m.lp), `Panduan LP (${esc(rk)})`, `${lpName(m.lp) ? `<i class="bi bi-file-earmark-pdf text-danger me-1"></i>${esc(lpName(m.lp))}` : 'Belum diisi di tab Materi'}${sel('role', s.rolePick, n.role, ROLES)}`)}
        ${s.pub ? row(!!s.profil, 'Data diri karyawan (wajib diisi sebelum belajar mandiri)', s.profil ? ft(s.profil) : `Belum diisi · <a href="${wa(n.wa)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" data-act="remind">Ingatkan lewat WhatsApp</a>`) : ''}
      </ul>
      ${s.pub ? ok(`Terkirim ke karyawan · ${ft(s.pub)}`) : libReady(n) ? '<button type="button" class="btn btn-primary" data-act="pub"><i class="bi bi-send me-1"></i>Kirim ke karyawan baru</button>' : '<a href="#pustaka" class="btn btn-outline-primary">Lengkapi tab Materi dulu</a>'}`);

    // 4. Hari pertama: sesi pengenalan & pengumuman
    const c4 = card('success', '4. Hari pertama & penyambutan', !s.pub ? idle('Terbuka setelah materi dikirim.') : `
      <ul class="list-unstyled mb-3">${row(!!s.absen, 'Karyawan absen hari pertama di LP', s.absen ? ft(s.absen) : `Belum absen. Mulai kerja ${fd(n.mulai)}`)}</ul>
      ${!s.absen ? '' : `
      <div class="form-check mb-3"><input class="form-check-input" type="checkbox" id="chkIntro" ${s.intro ? 'checked' : ''} ${s.done ? 'disabled' : ''}><label class="form-check-label" for="chkIntro">Sesi pengenalan tim/kolega (±20 menit) sudah dilaksanakan</label></div>
      <label class="form-label small fw-semibold" for="inUmum">Pengumuman penyambutan di dashboard LP</label>
      <textarea id="inUmum" class="form-control mb-2" rows="2" ${s.umum ? 'readonly' : ''}>${esc(s.umumTxt || `Selamat bergabung, ${n.nama}! Bergabung di ${n.divisi} sebagai ${n.posisi}.`)}</textarea>
      ${s.umum ? `<div class="small text-success mb-3"><i class="bi bi-megaphone me-1"></i>Tayang di dashboard LP · ${ft(s.umum)}</div>` : '<button type="button" class="btn btn-outline-primary mb-3" data-act="announce"><i class="bi bi-megaphone me-1"></i>Tayangkan pengumuman</button>'}
      ${s.done ? `${ok(`Onboarding selesai · ${ft(s.done)}`)}<div class="form-text">Lanjut ke masa training dan evaluasi.</div>` : `<div><button type="button" class="btn btn-success" data-act="done" ${s.intro && s.umum ? '' : 'disabled'}><i class="bi bi-flag me-1"></i>Selesaikan onboarding</button></div>`}`}`);

    // Perlengkapan kerja (GA dinotifikasi, Staff HRD mencatat kebutuhannya)
    const g = s.ga || { laptop: '', idcard: false, seragam: false, note: '' }, dis = s.done ? 'disabled' : '';
    const cg = card('secondary', 'Perlengkapan kerja (GA)', `
      <select id="gaLaptop" class="form-select form-select-sm mb-2" ${dis}><option value="">Laptop/komputer: belum ditentukan</option><option value="pribadi" ${g.laptop === 'pribadi' ? 'selected' : ''}>Milik pribadi</option><option value="kantor" ${g.laptop === 'kantor' ? 'selected' : ''}>Disiapkan kantor</option></select>
      <div class="form-check"><input class="form-check-input" type="checkbox" id="gaId" ${g.idcard ? 'checked' : ''} ${dis}><label class="form-check-label" for="gaId">ID Card</label></div>
      <div class="form-check mb-2"><input class="form-check-input" type="checkbox" id="gaUni" ${g.seragam ? 'checked' : ''} ${dis}><label class="form-check-label" for="gaUni">Seragam kerja (tentatif / khusus PBJ)</label></div>
      <textarea id="gaNote" class="form-control form-control-sm mb-2" rows="2" placeholder="Keperluan lain (opsional)" ${dis}>${esc(g.note || '')}</textarea>
      <button type="button" class="btn btn-sm btn-primary" data-act="saveGa" ${dis}>${s.ga ? 'Perbarui & kirim ke GA' : 'Simpan & kirim ke GA'}</button>
      ${s.ga ? `<div class="form-text text-success">Dikirim ke GA · ${ft(s.ga.at)}</div>` : ''}`);

    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#daftar" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(n.nama)}</span><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span><span class="small text-secondary">${n.id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          ${card('primary', 'Data karyawan baru', kv([['Email', esc(n.email)], ['No WA', `${n.wa} (<a href="${wa(n.wa)}" target="_blank" rel="noopener">Link WA</a>)`], ['Diterima', fd(n.diterima)], ['Mulai kerja', fd(n.mulai)]]))}
          ${cg}
          ${card('info', 'Riwayat', `<ul class="tl">${hist.map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul>`)}
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">${c1}${c2}${c3}${c4}</div>
      </div>`;
  }
  function act(id, a) {
    const s = S[id], n = byId(id);
    if (a === 'idOk') { s.idOk = nowISO(); ONB.setIdOk(id, s.idOk); log(id, `LEAP ID divalidasi benar oleh ${ME}`); toast('LEAP ID divalidasi. Lanjut urus nomor kontrak training', 'success'); }
    if (a === 'idBad') {
      const note = $('#inIdNote').value.trim();
      if (!note) { $('#inIdNote').classList.add('is-invalid'); return toast('Isi alasan LEAP ID salah dulu', 'danger'); }
      s.wait = note; log(id, `LEAP ID ${leapOf(n)} ditolak oleh ${ME}: ${note}`); toast('Permintaan terbit ulang dikirim ke sistem', 'secondary');
    }
    if (a === 'sysReissue') { s.leap = 'LEAP-26-' + String(200 + Object.values(S).filter(x => x.leap).length + 1).padStart(4, '0'); s.wait = null; log(id, `Sistem menerbitkan ulang LEAP ID: ${s.leap}`); notify('person-badge', 'info', 'LEAP ID baru diterbitkan', `${n.nama} · nomor baru perlu divalidasi`, `B03.html#detail-${id}`); toast('LEAP ID baru diterima, silakan validasi ulang', 'success'); }
    if (a === 'pub') { s.materi = { umum: LIB.umum.url, pos: posLink(n), lp: LIB.lp[pickRole(n)] }; s.pub = nowISO(); log(id, `Materi orientasi dikirim ke karyawan baru oleh ${ME}`); toast(`Notifikasi dikirim ke ${n.nama}`, 'success'); }
    if (a === 'saveGa') { s.ga = { laptop: $('#gaLaptop').value, idcard: $('#gaId').checked, seragam: $('#gaUni').checked, note: $('#gaNote').value.trim(), at: nowISO() }; log(id, `Kebutuhan perlengkapan kerja dikirim ke GA oleh ${ME}`); toast('Notifikasi dikirim ke GA', 'success'); }
    if (a === 'announce') { const t = $('#inUmum').value.trim(); if (!t) return toast('Isi teks pengumuman dulu', 'danger'); s.umumTxt = t; s.umum = nowISO(); log(id, `Pengumuman penyambutan ditayangkan di dashboard LP oleh ${ME}`); toast('Pengumuman tayang di dashboard LP', 'success'); }
    if (a === 'done') { s.done = nowISO(); log(id, `Sesi pengenalan & pengumuman selesai. Onboarding diselesaikan oleh ${ME}`); toast('Onboarding selesai', 'success'); }
    if (a === 'remind') { log(id, `Pengingat isi data diri dikirim ke ${n.nama} lewat WhatsApp oleh ${ME}`); save(); setTimeout(() => renderDetail(id), 80); return; }
    save(); updateBadges(); renderDetail(id);
  }

  // ---------------- ROUTER (hash) ----------------
  let curId = '';
  function route() {
    syncKontrak();
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^detail-(ONB-\d+)$/);
    curId = m && byId(m[1]) ? m[1] : '';
    const key = curId ? 'detail' : h === 'pustaka' ? 'pustaka' : 'daftar';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('#b03Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'pustaka' ? 'pustaka' : 'daftar')));
    if (key === 'detail') renderDetail(curId); else if (key === 'pustaka') renderPustaka(); else renderList();
    updateBadges(); window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    $('#fTahap').innerHTML = '<option value="">Semua tahap</option>' + ST.map(t => `<option>${t}</option>`).join('');
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderList(); });
    bind('#fTahap', 'change', e => { F.tahap = e.target.value; renderList(); });
    bind('#fReset', 'click', () => { Object.assign(F, { q: '', tahap: '' }); $('#fSearch').value = ''; $('#fTahap').value = ''; renderList(); });
    $$('[data-filter]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault(); F.tahap = el.dataset.filter; $('#fTahap').value = ST.includes(F.tahap) ? F.tahap : ''; renderList();
    }));
    bind('#detailRoot', 'click', e => { const b = e.target.closest('[data-act]'); if (b && curId) act(curId, b.dataset.act); });
    bind('#detailRoot', 'change', e => {
      const pkk = e.target.closest('[data-pick]');
      if (pkk && curId) { S[curId][pkk.dataset.pick === 'pos' ? 'posPick' : 'rolePick'] = pkk.value; save(); renderDetail(curId); return; }
      const c = e.target.closest('#chkIntro, #chkUmum, #chkIt, #chkGa'); if (!c || !curId) return;
      const k = { chkIntro: 'intro', chkUmum: 'umum', chkIt: 'it', chkGa: 'ga' }[c.id], s = S[curId];
      if (k === 'it' || k === 'ga') { s[k] = c.checked ? nowISO() : null; log(curId, `${k === 'it' ? 'Akses email & LP (IT)' : 'Kebutuhan karyawan baru (GA)'} ${c.checked ? 'dikonfirmasi siap' : 'konfirmasi dibatalkan'} oleh ${ME}`); } else s[k] = c.checked;
      save(); renderDetail(curId);
    });
    bind('#pustakaRoot', 'click', e => {
      const ap = e.target.closest('[data-addpos]');
      if (ap) { e.preventDefault(); $('#newPos').value = ap.dataset.addpos; $('#newPosUrl').focus(); return; }
      const del = e.target.closest('[data-delpdf]');
      if (del) { readLib(); delete LIB.lp[del.dataset.delpdf]; save(); renderPustaka(); return toast('PDF panduan dihapus', 'secondary'); }
      const dp = e.target.closest('[data-delpos]');
      if (dp) { readLib(); delete LIB.pos[dp.dataset.delpos]; save(); renderPustaka(); return toast('Posisi dihapus', 'secondary'); }
      if (e.target.closest('[data-act="addPos"]')) {
        const nm = $('#newPos').value.trim().replace(/\s+/g, ' '), url = $('#newPosUrl').value.trim();
        $$('.is-invalid', $('#pustakaRoot')).forEach(x => x.classList.remove('is-invalid'));
        if (!nm) { $('#newPos').classList.add('is-invalid'); return toast('Isi nama posisi dulu', 'danger'); }
        if (Object.keys(LIB.pos).some(k => k.trim().toLowerCase() === nm.toLowerCase())) { $('#newPos').classList.add('is-invalid'); return toast('Posisi itu sudah ada', 'danger'); }
        if (!YT.test(url)) { $('#newPosUrl').classList.add('is-invalid'); return toast('Link harus Google Drive atau YouTube (https://...)', 'danger'); }
        readLib(); LIB.pos[nm] = url; save(); renderPustaka(); return toast(`Posisi ${nm} ditambahkan`, 'success');
      }
      if (!e.target.closest('[data-act="saveLib"]')) return;
      $$('.is-invalid', $('#pustakaRoot')).forEach(x => x.classList.remove('is-invalid'));
      const bad = [$('#libUrl'), ...$$('[data-pos]')].find(i => i.value.trim() && !YT.test(i.value.trim()));
      if (bad) { bad.classList.add('is-invalid'); return toast('Link harus Google Drive atau YouTube (https://...)', 'danger'); }
      LIB.umum = { judul: $('#libJudul').value.trim() || 'Video orientasi', url: $('#libUrl').value.trim() };
      $$('[data-pos]').forEach(i => { LIB.pos[i.dataset.pos] = i.value.trim(); });
      save(); toast('Materi disimpan', 'success');
    });
    bind('#pustakaRoot', 'change', e => {
      const f = e.target.closest('[data-pdf]'); if (!f || !f.files[0]) return;
      const file = f.files[0];
      if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) { f.value = ''; return toast('File harus berformat PDF', 'danger'); }
      if (file.size > 10 * 1048576) { f.value = ''; return toast('Ukuran PDF maksimal 10 MB', 'danger'); }
      readLib(); LIB.lp[f.dataset.pdf] = { nama: file.name, size: file.size, at: nowISO() }; save(); renderPustaka();
      toast('PDF panduan tersimpan (contoh: file belum diunggah ke server)', 'success');
    });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === ONB.KC || e.key === ONB.KI) route(); }); // B-04 menerbitkan nomor di tab lain
    route();
  });
})();