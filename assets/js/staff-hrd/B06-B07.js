/* =========================================================
   b06.js - B-06 & B-07 Database & Profile Karyawan (role: Staff HRD)
   Kontrak & status (B-06):
     1. Karyawan masuk dari B-05. Setelah nomor kontrak kerja sama terbit,
        Staff HRD input nomor kontrak + tanggal mulai/berakhir
     2. Sistem menyimpan histori, otomatis Training -> Karyawan, kirim notifikasi
     3. Reminder 1 bulan sebelum berakhir; Staff HRD hanya mengirim reminder
     4. Karyawan memutuskan lanjut? Iya -> B-05 | Tidak -> A-11
   Export data (B-07):
     1. Staff HRD memilih karyawan aktif & tab data, lalu menekan ekspor ke Excel
     2. Sistem membuat file & notifikasi verifikasi
     3. Data lengkap? Tidak: karyawan melengkapi via LP, ekspor ulang | Iya: unduh untuk dapodik/rekap
   Data contoh di bawah, ganti dengan API.
   ========================================================= */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const view = $('detailRoot');
  if (!view) return;

  const KEY = 'leap_b06_v2';
  const KEY_EX = 'leap_b06_export_v1'; // riwayat export
  const ME = 'Coba Akun'; // Staff HRD yang login (sama dengan halaman lain)
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const clone = o => JSON.parse(JSON.stringify(o));
  const read = (key, seed) => { try { return JSON.parse(localStorage.getItem(key)) || clone(seed); } catch (e) { return clone(seed); } };

  /* ---------- DATA DARI B-05 (salinan b05.js: ubah keduanya) ---------- */
  // Franky tidak ikut karena tidak lolos probation (bukan karyawan aktif)
  const B05 = [
    { id: 'LP-2026-0011', nama: 'Monkey D. Luffy', pos: 'Staff Penagihan', div: 'Keuangan', mulai: '2026-09-01', tc: 'TC/2026/09/011', kontrak: 'belum' },
    { id: 'LP-2026-0012', nama: 'Roronoa Zoro', pos: 'Staff Admin', div: 'Operasional', mulai: '2026-08-24', tc: 'TC/2026/08/012', kontrak: 'belum' },
    { id: 'LP-2026-0013', nama: 'Nami', pos: 'Staff Marketing', div: 'Marketing', mulai: '2026-08-24', tc: 'TC/2026/08/013', kontrak: 'belum' },
    { id: 'LP-2026-0008', nama: 'Usopp', pos: 'Staff IT Support', div: 'IT', mulai: '2026-08-10', tc: 'TC/2026/08/008', kontrak: 'belum' },
    { id: 'LP-2026-0009', nama: 'Sanji', pos: 'Staff Gudang', div: 'Logistik', mulai: '2026-08-10', tc: 'TC/2026/08/009', kontrak: 'menunggu' },
    { id: 'LP-2026-0007', nama: 'Tony Tony Chopper', pos: 'Staff Purchasing', div: 'Logistik', mulai: '2026-07-27', tc: 'TC/2026/07/007', kontrak: 'revisi' },
    { id: 'LP-2026-0005', nama: 'Nico Robin', pos: 'Staff Admin', div: 'Operasional', mulai: '2026-06-01', tc: 'TC/2026/06/005', kontrak: 'terbit', jenis: 'PKWT', no: 'PKWT/LEAP/2026/091' }
  ];

  /* ---------- DATA DARI B-04 (localStorage b04.js; salinan data awalnya) ---------- */
  const B04 = [
    { id: 'ONB-0001', nama: 'Ruka Safitri', posisi: 'Staff Pajak', divisi: 'Finance', wa: '081234567803', mulai: '2026-11-30', leap: 'LEAP-26-0142' },
    { id: 'ONB-0002', nama: 'Jiwoo Anggraini', posisi: 'Staff Pajak', divisi: 'Finance', wa: '081234567802', mulai: '2026-11-27', leap: 'LEAP-26-0139' },
    { id: 'ONB-0003', nama: 'Pharita Putri', posisi: 'Admin Jaringan', divisi: 'General Affair', wa: '081234567822', mulai: '2026-11-25', leap: 'LEAP-26-0140' },
    { id: 'ONB-0004', nama: 'James Kurniawan', posisi: 'Kurir', divisi: 'General Affair', wa: '081234567811', mulai: '2026-11-24', leap: 'LEAP-26-0131' }
  ];
  /* ---------- ISIAN FORM LAMARAN DARI B-02 (salinan b02.js: ubah keduanya) ---------- */
  const B02 = {
    'ONB-0001': { email: 'ruka@mail.com', lengkap: 'Ruka Safitri', ttl: 'Gresik, 21 Januari 1997', jk: 'Perempuan', alamat: 'Jl. Veteran 8, Gresik', domisili: 'Gresik', nikah: 'Menikah', pendidikan: 'S1 Akuntansi', pengalaman: '3 tahun di KAP', pekerjaan: 'Senior Tax, KAP Hartono & Rekan', skill: 'PPh badan, rekonsiliasi fiskal, Zahir', ig: 'https://instagram.com/ruka.sf', linkedin: 'https://linkedin.com/in/ruka-safitri', mobilitas: 'Mobil pribadi' },
    'ONB-0002': { email: 'jiwoo@mail.com', lengkap: 'Jiwoo Anggraini', ttl: 'Sidoarjo, 2 Juli 2000', jk: 'Perempuan', alamat: 'Jl. Pahlawan 45, Sidoarjo', domisili: 'Sidoarjo', nikah: 'Belum menikah', pendidikan: 'D3 Perpajakan', pengalaman: '1 tahun sebagai tax assistant', pekerjaan: 'Tax Assistant, KJPP Nusantara', skill: 'PPN, e-Bupot, Excel menengah', ig: 'https://instagram.com/jiwoo.ang', mobilitas: 'Motor pribadi' },
    'ONB-0003': { email: 'pharita@mail.com', lengkap: 'Pharita Putri', ttl: 'Sidoarjo, 30 Agustus 2001', jk: 'Perempuan', alamat: 'Jl. Gajah Mada 17, Sidoarjo', domisili: 'Sidoarjo', nikah: 'Belum menikah', pendidikan: 'S1 Sistem Informasi', pengalaman: '1 tahun sebagai helpdesk IT', pekerjaan: 'Helpdesk IT, PT Bintang Solusi', skill: 'Troubleshooting, Windows Server, CCTV', ig: 'https://instagram.com/pharita.pt', mobilitas: 'Motor pribadi' },
    'ONB-0004': { email: 'james@mail.com', lengkap: 'James Kurniawan', ttl: 'Surabaya, 5 Februari 1996', jk: 'Laki-laki', alamat: 'Jl. Kenjeran 102, Surabaya', domisili: 'Surabaya', nikah: 'Menikah', pendidikan: 'SMA', pengalaman: '2 tahun kurir ekspedisi', pekerjaan: 'Kurir, PT Ekspres Kita', skill: 'SIM C, hafal wilayah Surabaya Timur', mobilitas: 'Motor pribadi' }
  };

  const tc = (no, mulai, selesai, terbitAt) => ({ no, mulai, selesai, status: 'terbit', terbitAt });
  const B04_KONTRAK = {
    'ONB-0002': tc('KT-0044/HRD/XI/2026', '2026-11-27', '2027-02-26', '2026-11-20T11:00'),
    'ONB-0003': { no: 'KT-0045/HRD/XI/2026', mulai: '2026-11-25', selesai: '2027-02-24', status: 'ajukan' },
    'ONB-0004': tc('KT-0041/HRD/XI/2026', '2026-11-24', '2027-02-23', '2026-11-12T11:00')
  };
  const B04_IDOK = { 'ONB-0002': 1, 'ONB-0003': 1, 'ONB-0004': 1 };

  // Data yang disimpan B-06 sendiri: kontrak & histori per LEAP ID
  // Contoh 1 karyawan lama (re-hire) dengan kontrak yang masuk masa reminder
  const SEED = {
    'LP-2023-0002': {
      kontrak: [{ nomor: 'PBJ/LEAP/2025/150', mulai: '2025-12-16', berakhir: '2026-12-15', keputusan: null }],
      histori: [{ w: '2025-12-16T09:00', t: 'Kontrak disimpan', d: 'PBJ/LEAP/2025/150' }]
    }
  };
  const S = read(KEY, SEED);

  const orang = o => ({
    entitas: '-', panggilan: o.nama.split(' ')[0], wa: '-', tipe: '-', penempatan: '-', kerja: '-', hobi: '-',
    pendidikan: '-', pekerjaan: '-', keluarga: [], sertifikat: [], noB05: '', awal: [],
    periode: [{ mulai: o.efektif, selesai: null }], ...o
  });

  function susun() {
    const list = B05.map(r => orang({
      id: r.id, nama: r.nama, jabatan: r.pos, divisi: r.div, efektif: r.mulai, tipe: r.jenis || '-',
      noB05: r.kontrak === 'terbit' ? r.no : '', asal: `B04-B05.html#detail-${r.id}`,
      awal: [{ w: r.mulai, t: 'Kontrak training', d: r.tc }]
    }));
    // Dari B-04: yang LEAP ID-nya valid dan sudah mulai training
    const idOk = read('leap_onb_idok_v1', B04_IDOK), kon = read('leap_contracts_v1', B04_KONTRAK), b03 = read('leap_b03_state_v4', {});
    B04.filter(n => idOk[n.id] && parse(n.mulai) <= today()).forEach(n => {
      const c = kon[n.id], terbit = c && c.status === 'terbit';
      list.push(orang({
        ...B02[n.id], panggilan: B02[n.id].lengkap.split(' ')[0], id: (b03[n.id] && b03[n.id].leap) || n.leap, nama: n.nama, jabatan: n.posisi, divisi: n.divisi, wa: n.wa, efektif: n.mulai, asal: `B04-B05.html#detail-${n.id}`,
        awal: terbit ? [{ w: c.terbitAt, t: 'Kontrak training', d: `${c.no} · ${fd(c.mulai)} s.d. ${fd(c.selesai)}` }] : []
      }));
    });
    list.push(orang({
      id: 'LP-2023-0002', nama: 'Trafalgar Law', panggilan: 'Law', jabatan: 'Admin Gudang', divisi: 'General Affair',
      entitas: 'Keduanya', tipe: 'PBJ', penempatan: 'Surabaya', kerja: 'WFO', efektif: '2021-01-01',
      periode: [{ mulai: '2021-01-01', selesai: '2021-12-31' }, { mulai: '2023-01-01', selesai: null }]
    }));
    return list.map(k => {
      Object.assign(k, LENGKAP[k.id]);
      const s = S[k.id] || { kontrak: [], histori: [] };
      return Object.assign(k, { kontrak: s.kontrak, histori: s.histori, status: s.kontrak.length ? 'Karyawan' : 'Training' });
    });
  }
  /* ---------- KELENGKAPAN DATA (4 tab) ---------- */
  const TABS = [['pribadi', 'Data Pribadi'], ['keluarga', 'Data Keluarga'], ['pendidikan', 'Data Pendidikan Terakhir'], ['sertifikat', 'Data Sertifikat']];
  const LABEL = Object.fromEntries(TABS);
  const contoh = (nama, slug, wa) => ({
    ttl: 'Surabaya, 6 Oktober 1995', domisili: 'Surabaya', nik: '0000000000000000 (contoh)', foto: `foto_${slug}.jpg`, wa,
    keluarga: [{ hubungan: 'Ibu', nama: `Ibu ${nama} (contoh)` }], pendidikan: 'S1 (contoh)', ijazah: `ijazah_${slug}.pdf`, transkrip: `transkrip_${slug}.pdf`,
    sertifikat: [{ nama: 'Pelatihan Administrasi', penyelenggara: 'Contoh Academy', kompetensi: 'Administrasi', kategori: 'Administrasi' }]
  });
  // Contoh karyawan yang datanya sudah lengkap
  const LENGKAP = { 'LP-2026-0005': contoh('Robin', 'robin', '08xx-xxxx-0005'), 'LP-2023-0002': contoh('Law', 'law', '08xx-xxxx-0002') };

  // Isian wajib (yang dihitung kelengkapannya). Data lain tampil sebagai tambahan.
  function dataTab(k) {
    const f = (name, v) => ({ name, value: v && v !== '-' ? v : '', wajib: true });
    const x = (name, v) => ({ name, value: v && v !== '-' ? v : '', wajib: false });
    return {
      pribadi: [f('Nama Lengkap', k.lengkap || k.nama), f('Tempat, Tanggal Lahir', k.ttl), f('Alamat Domisili', k.domisili), f('No. KTP (NIK)', k.nik), f('Foto Profil', k.foto), f('No. WhatsApp', k.wa),
        x('Nama Panggilan', k.panggilan), x('Jenis Kelamin', k.jk), x('Alamat', k.alamat), x('Status Pernikahan', k.nikah), x('Email', k.email), x('Instagram', k.ig), x('LinkedIn', k.linkedin), x('Mobilitas', k.mobilitas),
        x('Tipe Employment', k.tipe), x('Penempatan', k.penempatan), x('Status Kerja', k.kerja), x('Hobi & Minat', k.hobi), x('Pengalaman', k.pengalaman), x('Pekerjaan Terakhir', k.pekerjaan), x('Program yang Dikuasai', k.skill)],
      keluarga: [f('Anggota Keluarga', k.keluarga.map(a => `${a.hubungan}: ${a.nama}`).join('; '))],
      pendidikan: [f('Pendidikan Terakhir', k.pendidikan), f('Ijazah', k.ijazah), f('Transkrip Nilai', k.transkrip)],
      sertifikat: [f('Sertifikat (nama kursus, penyelenggara, kompetensi, kategori)', k.sertifikat.map(s => [s.nama, s.penyelenggara, s.kompetensi, s.kategori].join(' · ')).join('; '))]
    };
  }
  function hitung(fields) {
    const wajib = fields.filter(f => f.wajib), empty = wajib.filter(f => !f.value), total = wajib.length, filled = total - empty.length;
    return { total, filled, empty, percentage: total ? Math.round(filled / total * 100) : 0 };
  }
  function kelengkapan(k) {
    const tabs = dataTab(k), results = {};
    TABS.forEach(([t]) => { results[t] = hitung(tabs[t]); });
    const r = Object.values(results);
    const total = r.reduce((n, a) => n + a.total, 0), filled = r.reduce((n, a) => n + a.filled, 0);
    return { tabs, results, total, filled, kosong: total - filled, percentage: Math.round(filled / total * 100), lengkap: total === filled };
  }

  const EX = read(KEY_EX, {}); // EX[id] = [{ tanggal, tipe, status }]
  const STX = { verifikasi: ['Perlu diverifikasi', 'warning'], kurang: ['Menunggu karyawan', 'secondary'], lengkap: ['Siap diunduh', 'info'], diunduh: ['Sudah diunduh', 'success'] };
  const riwayatOf = id => (EX[id] || []).map(r => { if (!STX[r.status]) { r.status = 'diunduh'; } if (!r.tabs) { r.tabs = TABS.map(t => t[0]); } return r; });
  const terakhir = id => riwayatOf(id)[0];

  let DB = [];
  const save = () => {
    DB.forEach(k => { if (k.kontrak.length) S[k.id] = { kontrak: k.kontrak, histori: k.histori }; });
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ }
  };
  // Input kontrak dibuka: nomor terbit dari B-05, atau kontrak diputuskan lanjut
  const bisaInput = k => { const c = kontrakAktif(k); return c ? c.keputusan === 'lanjut' : !!k.noB05; };

  /* ---------- BANTUAN ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parse = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const fd = s => { if (!s) return '-'; const d = parse(s); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`; };
  const fw = s => (s.length > 10 ? `${fd(s)}, ${s.slice(11, 16)}` : fd(s));
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const now = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

  // Tanggal reminder = 1 bulan sebelum berakhir (31 Mar -> 28/29 Feb)
  const reminderDate = end => {
    const e = parse(end);
    const r = new Date(e.getFullYear(), e.getMonth() - 1, 1);
    const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    r.setDate(Math.min(e.getDate(), last));
    return r;
  };
  const kontrakAktif = k => k.kontrak[k.kontrak.length - 1];
  const perluDiproses = k => { const c = kontrakAktif(k); return !!c && !c.keputusan && today() >= reminderDate(c.berakhir); };

  // Masa kerja: jumlah periode aktif saja
  function masaKerja(k) {
    let total = 0;
    k.periode.forEach(p => {
      const a = parse(p.mulai);
      const b = p.selesai && parse(p.selesai) < today() ? parse(p.selesai) : today();
      b.setDate(b.getDate() + 1); // tanggal akhir ikut dihitung
      if (b <= a) return;
      total += (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0);
    });
    const th = Math.floor(total / 12), bl = total % 12;
    if (!total) return 'Kurang dari 1 bulan';
    return [th ? `${th} tahun` : '', bl ? `${bl} bulan` : ''].filter(Boolean).join(' ');
  }
  const expertise = k => [...new Set(k.sertifikat.map(s => s.kategori))].join(', ') || 'Belum ada sertifikat';

  const badgeStatus = k => `<span class="badge rounded-pill text-bg-${k.status === 'Training' ? 'warning' : 'success'}">${k.status}</span>`;

  function toast(msg, c = 'success') {
    const el = document.createElement('div');
    el.className = `toast-lite text-bg-${c}`;
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3000);
  }

  const notify = n => { if (window.pushNotif) window.pushNotif(n); };

  // Sistem: kirim reminder (sekali per kontrak)
  function cekReminder() {
    DB.filter(perluDiproses).forEach(k => {
      const c = kontrakAktif(k);
      if (c.diingatkan) return;
      notify({ t: 'Reminder kontrak', d: `${esc(k.nama)} · ${esc(c.nomor)} berakhir ${fd(c.berakhir)}`, h: `B06-B07.html#detail-${k.id}`, ic: 'alarm', c: 'warning' });
      c.diingatkan = true;
    });
    // Nomor kontrak sudah terbit di B-05 dan belum diinput: beri tahu Staff HRD sekali per karyawan
    let sudah = {}; try { sudah = JSON.parse(localStorage.getItem('leap_b06_notif_v1')) || {}; } catch (e) { /* abaikan */ }
    DB.filter(k => k.noB05 && !k.kontrak.length && !sudah[k.id]).forEach(k => {
      notify({ t: 'Perlu input nomor kontrak', d: `${esc(k.nama)} lolos probation. Input nomor ${esc(k.noB05)} dan tanggal kontrak`, h: `B06-B07.html#detail-${k.id}`, ic: 'file-earmark-plus', c: 'primary' });
      sudah[k.id] = 1;
    });
    try { localStorage.setItem('leap_b06_notif_v1', JSON.stringify(sudah)); } catch (e) { /* abaikan */ }
    // Keputusan karyawan (ditulis halaman karyawan ke field keputusan): beri tahu Staff HRD sekali
    DB.forEach(k => {
      const c = kontrakAktif(k);
      if (!c || !c.keputusan || c.keputusanNotif) return;
      const lanjut = c.keputusan === 'lanjut';
      k.histori.push({ w: now(), t: `Karyawan memilih ${lanjut ? 'lanjut' : 'tidak lanjut'}`, d: `${c.nomor} · ${lanjut ? 'diteruskan ke B-05' : 'diteruskan ke A-11, info dikirim ke karyawan'}` });
      if (!lanjut) c.infoKaryawan = { at: now() };
      notify(lanjut
        ? { t: 'Kontrak dilanjutkan, proses ke B-05', d: `${esc(k.nama)} · ${esc(c.nomor)}. Lanjut perpanjangan/promosi PKWT di B-05`, h: k.asal && k.asal.includes('detail-LP-') ? k.asal : 'B04-B05.html', ic: 'check2-circle', c: 'success' }
        : { t: 'Kontrak tidak dilanjutkan, ke A-11', d: `${esc(k.nama)} · ${esc(c.nomor)}. Info sudah dikirim ke karyawan, pemutusan kontrak diurus karyawan sendiri`, h: `B06-B07.html#detail-${k.id}`, ic: 'x-circle', c: 'danger' });
      c.keputusanNotif = true;
    });
    save();
  }

  const updateBadge = () => { if (window.setNavBadge) window.setNavBadge('B06-B07.html', DB.filter(k => (perluDiproses(k) && !kontrakAktif(k).reminder) || bisaInput(k)).length); };

  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${t}</span>`;
  const badgeData = k => (kelengkapan(k).lengkap ? badge('Lengkap', 'success') : badge('Belum', 'danger'));
  const tombolData = k => `<a class="btn btn-sm btn-success" href="#detail-${k.id}" data-ke-export><i class="bi bi-file-earmark-excel me-1"></i>Export</a>`;
  const byId = id => DB.find(k => k.id === id);

  /* ---------- DAFTAR ---------- */
  const P = { size: 10, page: 1, sort: '', asc: true };
  const nilaiUrut = (k, f) => (f === 'berakhir' ? (kontrakAktif(k) || {}).berakhir || '' : f === 'dataDiri' ? String(kelengkapan(k).lengkap) : k[f]);

  function renderList() {
    $('statTotal').textContent = DB.length;
    $('statLengkap').textContent = DB.filter(k => kelengkapan(k).lengkap).length;
    $('statBelum').textContent = DB.filter(k => !kelengkapan(k).lengkap).length;
    $('statExport').textContent = DB.reduce((n, k) => n + riwayatOf(k.id).length, 0);
    const dv = $('fDiv').value;
    document.querySelectorAll('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === $('fKet').value));
    $('fDiv').innerHTML = '<option value="">Semua divisi</option>' + [...new Set(DB.map(k => k.divisi))].sort().map(d => `<option${d === dv ? ' selected' : ''}>${esc(d)}</option>`).join('');

    const q = $('fSearch').value.trim().toLowerCase();
    const st = $('fStatus').value, ket = $('fKet').value;
    const list = DB.filter(k => (!st || k.status === st) && (!dv || k.divisi === dv) && (!ket || (ket === 'export' ? riwayatOf(k.id).length > 0 : kelengkapan(k).lengkap === (ket === 'lengkap'))))
      .filter(k => !q || [k.id, k.nama, k.jabatan, k.divisi, k.noB05, ...k.kontrak.map(c => c.nomor)].join(' ').toLowerCase().includes(q));
    if (P.sort) list.sort((a, b) => String(nilaiUrut(a, P.sort)).localeCompare(String(nilaiUrut(b, P.sort))) * (P.asc ? 1 : -1));
    const pages = Math.max(1, Math.ceil(list.length / P.size));
    P.page = Math.min(P.page, pages);
    const start = (P.page - 1) * P.size, rows = list.slice(start, start + P.size);

    $('countInfo').textContent = list.length ? `Menampilkan ${start + 1} sampai ${start + rows.length} dari ${list.length} karyawan` : 'Menampilkan 0 karyawan';
    $('rows').innerHTML = rows.length ? rows.map(k => {
      const c = kontrakAktif(k), input = !c && k.noB05;
      return `<tr>
        <td class="text-nowrap">${esc(k.id)}${k.entitas !== '-' ? `<div class="small text-secondary">${esc(k.entitas)}</div>` : ''}</td><td class="fw-semibold">${esc(k.nama)}</td>
        <td>${esc(k.divisi)}</td><td>${esc(k.jabatan)}</td><td>${badgeStatus(k)}</td>
        <td class="text-nowrap">${c ? fd(c.berakhir) : input ? '<span class="badge text-bg-primary">Perlu input kontrak</span>' : '-'}${perluDiproses(k) ? `<div>${c.reminder ? '<span class="badge text-bg-warning">Menunggu karyawan</span>' : '<span class="badge text-bg-danger">Reminder</span>'}</div>` : ''}</td>
        <td>${badgeData(k)}</td>
        <td><div class="b06-aksi"><a class="btn btn-sm btn-${input ? 'primary' : 'outline-primary'}" href="#detail-${k.id}">${input ? 'Input kontrak' : 'Detail'}</a>${tombolData(k)}</div></td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" class="text-center text-secondary py-4">Tidak ada karyawan yang cocok.</td></tr>';
    const pg = (n, isi, mati, aktif) => `<button type="button" class="btn btn-outline-secondary${aktif ? ' active' : ''}" data-page="${n}"${mati ? ' disabled' : ''}>${isi}</button>`;
    $('pagination').innerHTML = pg(P.page - 1, '<i class="bi bi-chevron-left"></i>', P.page === 1)
      + Array.from({ length: pages }, (_, i) => pg(i + 1, i + 1, false, i + 1 === P.page)).join('')
      + pg(P.page + 1, '<i class="bi bi-chevron-right"></i>', P.page === pages);
    renderRiwayat();
  }

  function renderRiwayat() {
    const all = DB.flatMap(k => riwayatOf(k.id).map(h => ({ ...h, k }))).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    $('riwayatRoot').innerHTML = all.length ? `<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>Tanggal</th><th>Nama Karyawan</th><th>LEAP ID</th><th>Status</th><th class="text-end">Aksi</th></tr></thead><tbody>${
      all.map(h => `<tr><td class="text-nowrap">${fw(h.tanggal)}</td><td class="fw-semibold">${esc(h.k.nama)}</td><td>${esc(h.k.id)}</td><td>${badge(...STX[h.status])}</td>
        <td><div class="b06-aksi"><button type="button" class="btn btn-sm btn-outline-secondary" data-preview="${h.k.id}" data-tgl="${h.tanggal}"><i class="bi bi-eye me-1"></i>Preview</button>
        ${['lengkap', 'diunduh'].includes(h.status) ? `<button type="button" class="btn btn-sm btn-outline-primary" data-unduh="${h.k.id}"><i class="bi bi-download me-1"></i>Unduh</button>` : `<a class="btn btn-sm btn-outline-primary" href="#detail-${h.k.id}">Buka</a>`}</div></td></tr>`).join('')
    }</tbody></table></div>` : '<div class="text-center text-secondary py-4"><i class="bi bi-inbox fs-2"></i><p class="mb-0">Belum ada riwayat export individual</p></div>';
  }

  /* ---------- DETAIL ---------- */
  const kv = rows => `<dl class="kv mb-0">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b || '-')}</dd>`).join('')}</dl>`;

  function formKontrak(k) {
    return `
      <div class="card card-warning card-outline mb-0">
        <div class="card-header"><h3 class="card-title">Input kontrak</h3></div>
        <div class="card-body">
          <form id="formKontrak" novalidate>
            <div class="row">
              <div class="col-md-4 mb-2"><label class="form-label" for="fNomor">Nomor kontrak</label><input class="form-control" id="fNomor" autocomplete="off" value="${k.kontrak.length ? '' : esc(k.noB05)}"></div>
              <div class="col-md-4 mb-2"><label class="form-label" for="fMulai">Tanggal mulai</label><input type="date" class="form-control" id="fMulai"></div>
              <div class="col-md-4 mb-2"><label class="form-label" for="fAkhir">Tanggal berakhir</label><input type="date" class="form-control" id="fAkhir"></div>
            </div>
            <div class="alert alert-danger d-none mt-3 mb-0" id="fError" role="alert"></div>
            <button type="submit" class="btn btn-primary mt-3"><i class="bi bi-save me-1"></i>Simpan Kontrak</button>
          </form>
        </div>
      </div>`;
  }

  function cardKontrak(k) {
    const c = kontrakAktif(k);
    let aksi = '';
    if (perluDiproses(k)) {
      const r = c.reminder;
      aksi = `<div class="alert alert-warning mt-3 mb-0">
        <div class="fw-semibold"><i class="bi bi-hourglass-split me-1"></i>Menunggu keputusan karyawan</div>
        <div class="small mb-2">${r ? `Reminder dikirim ${fw(r.at)} oleh ${esc(r.by)}` : 'Reminder belum dikirim ke karyawan.'}</div>
        <button type="button" class="btn btn-primary btn-sm" data-ingatkan><i class="bi bi-bell me-1"></i>${r ? 'Kirim ulang reminder' : 'Kirim reminder'}</button></div>`;
    } else if (c.keputusan === 'lanjut') {
      aksi = `<div class="alert alert-success mt-3 mb-0"><div class="fw-semibold">Karyawan memilih lanjut</div><div class="small mb-2">Proses perpanjangan/promosi PKWT di B-05. Nomor kontrak baru bisa diinput di bawah.</div>
        <a class="btn btn-success btn-sm" href="${k.asal && k.asal.includes('detail-LP-') ? k.asal : 'B04-B05.html'}">Ke B-05</a></div>`;
    } else if (c.keputusan === 'berhenti') {
      aksi = `<div class="alert alert-danger mt-3 mb-0"><div class="fw-semibold">Karyawan memilih tidak lanjut</div><div class="small">Diteruskan ke A-11 (Pemutusan Kontrak). ${c.infoKaryawan ? `Info dikirim ke karyawan ${fw(c.infoKaryawan.at)}; ` : 'Info dikirim ke karyawan; '}pemutusan kontrak diurus karyawan sendiri. Tidak ada input nomor kontrak baru.</div></div>`;
    }
    return `
      <div class="card card-success card-outline mb-0">
        <div class="card-header"><h3 class="card-title">Kontrak</h3></div>
        <div class="card-body">
          ${kv([['Nomor kontrak', c.nomor], ['Tanggal mulai', fd(c.mulai)], ['Tanggal berakhir', fd(c.berakhir)], ['Reminder', fd(toISO(reminderDate(c.berakhir)))]])}
          ${aksi}
        </div>
      </div>`;
  }
  const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function isiTab(k) {
    const d = kelengkapan(k), r = d.results[tab];
    return `<div class="d-flex justify-content-between small mb-1"><span class="text-secondary">Progress: ${r.filled}/${r.total} field terisi</span><b>${r.percentage}%</b></div>
      <div class="progress b06-bar mb-2"><div class="progress-bar ${r.percentage === 100 ? 'bg-success' : r.percentage ? 'bg-warning' : 'bg-danger'}" style="width: ${r.percentage}%"></div></div>
      ${d.tabs[tab].map(f => `<div class="b06-field${!f.value && f.wajib ? ' kosong' : ''}"><span class="label">${f.wajib ? `<i class="bi bi-${f.value ? 'check-circle-fill text-success' : 'x-circle-fill text-danger'} me-2"></i>` : ''}${f.name}</span><span class="nilai">${f.value ? esc(f.value) : f.wajib ? '- (Belum diisi)' : '-'}</span></div>`).join('')}`;
  }

  let tab = 'pribadi';

  // Alur B-07: pilih tab -> ekspor -> verifikasi -> data lengkap? Tidak: karyawan lengkapi, ekspor ulang | Iya: unduh
  function formExport(label, dipilih) {
    return `<div class="small fw-semibold mb-2">Pilih tab data yang diekspor</div>
      <div class="d-flex flex-wrap gap-3 mb-3">${TABS.map(([t, l]) => `<div class="form-check"><input class="form-check-input pilih-tab" type="checkbox" value="${t}" id="pt-${t}"${dipilih.includes(t) ? ' checked' : ''}><label class="form-check-label" for="pt-${t}">${l}</label></div>`).join('')}</div>
      <button type="button" class="btn btn-success" data-aksi="ekspor"><i class="bi bi-file-earmark-excel me-1"></i>${label}</button>`;
  }
  function isiFile(k, tabsPilih) {
    const tabs = dataTab(k);
    return `<div class="table-responsive border rounded" style="max-height: 320px; overflow: auto"><table class="table table-sm align-middle mb-0"><thead class="table-light"><tr><th>Kategori</th><th>Field</th><th>Isi Data</th><th>Status</th></tr></thead><tbody>${
      tabsPilih.map(t => tabs[t].map((f, i) => `<tr><td>${i ? '' : `<strong>${LABEL[t]}</strong>`}</td><td>${f.name}</td><td>${esc(f.value || '-')}</td><td>${f.value ? badge('Terisi', 'success') : f.wajib ? badge('Kosong', 'danger') : '-'}</td></tr>`).join('')).join('')
    }</tbody></table></div>`;
  }
  function prosesExport(k) {
    const r = terakhir(k.id), semua = TABS.map(t => t[0]);
    if (!r) return formExport('Ekspor ke Excel', semua);
    if (r.status === 'verifikasi') {
      const kosong = r.tabs.reduce((n, t) => n + dataTab(k)[t].filter(f => f.wajib && !f.value).length, 0);
      return `<div class="small text-secondary mb-2"><i class="bi bi-file-earmark-excel text-success me-1"></i>${esc(namaFile(k))} · dibuat ${fw(r.tanggal)}. Notifikasi verifikasi sudah dikirim.</div>
        ${isiFile(k, r.tabs)}
        <div class="alert alert-warning mt-3 mb-0"><div class="fw-semibold">Data lengkap?</div>
          <div class="small mb-2">${kosong ? `${kosong} field wajib di file ini masih kosong.` : 'Semua field wajib di file ini terisi.'}</div>
          <button type="button" class="btn btn-sm btn-success me-2" data-aksi="iya">Iya</button><button type="button" class="btn btn-sm btn-outline-danger" data-aksi="tidak">Tidak</button></div>`;
    }
    if (r.status === 'lengkap') return `<div class="alert alert-success">Data lengkap. File siap diunduh untuk dapodik/rekap.</div>
      <button type="button" class="btn btn-success" data-aksi="unduh"><i class="bi bi-download me-1"></i>Unduh file Excel</button>`;
    if (r.status === 'kurang') return `<div class="alert alert-warning"><div class="fw-semibold"><i class="bi bi-hourglass-split me-1"></i>Menunggu karyawan melengkapi data diri via LP</div>
        <div class="small">${r.notifAt ? `Permintaan dikirim ${fw(r.notifAt)}${r.notifDeadline ? ` · batas ${fw(r.notifDeadline)}` : ''}` : 'Permintaan belum dikirim ke karyawan.'}</div></div>
      <button type="button" class="btn btn-sm btn-outline-primary mb-3" data-notif="${k.id}"><i class="bi bi-person-lines-fill me-1"></i>${r.notifAt ? 'Kirim ulang permintaan' : 'Kirim permintaan'}</button>
      <hr>${formExport('Ekspor ulang', r.tabs)}`;
    return `<div class="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2"><span><i class="bi bi-check-circle-fill me-1"></i>Selesai. Diunduh ${fw(r.unduhAt || r.tanggal)}</span>
        <button type="button" class="btn btn-sm btn-outline-success" data-aksi="unduh">Unduh lagi</button></div><hr>${formExport('Ekspor lagi', r.tabs)}`;
  }

  function renderDetail(k) {
    const c = kontrakAktif(k), d = kelengkapan(k);
    const card = (warna, judul, isi) => `<div class="card card-${warna} card-outline mb-0"><div class="card-header"><h3 class="card-title">${judul}</h3></div><div class="card-body">${isi}</div></div>`;
    view.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(k.nama)}</span>${badgeStatus(k)}<span class="small text-secondary">${esc(k.id)}</span>
        <span class="ms-auto d-flex flex-wrap align-items-center gap-2">
          <span class="small text-${d.lengkap ? 'success' : 'danger'}">${d.lengkap ? 'Semua field wajib terisi.' : `${d.kosong} field belum diisi.`}</span>
          <button type="button" class="btn btn-sm btn-success" data-ke-export><i class="bi bi-file-earmark-excel me-1"></i>Export</button>
        </span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          ${card('primary', 'Data karyawan', `
            <div class="d-flex align-items-center gap-3 mb-3"><span class="pel-avatar">${esc(k.nama.slice(0, 2).toUpperCase())}</span>
              <div><div class="fw-semibold">${esc(k.nama)}</div><div class="small text-secondary">${esc(k.jabatan)} · ${esc(k.divisi)}</div></div></div>
            ${kv([['LEAP ID', k.id], ['Entitas', k.entitas], ['ID berlaku sejak', fd(k.efektif)], ['Masa kerja', masaKerja(k)], ['Expertise', expertise(k)]])}
            <hr><div class="d-flex justify-content-between small mb-1"><span class="text-secondary">Kelengkapan keseluruhan</span><b>${d.percentage}%</b></div>
            <div class="progress b06-bar"><div class="progress-bar ${d.lengkap ? 'bg-success' : 'bg-warning'}" style="width: ${d.percentage}%"></div></div>
            <div class="small text-secondary mt-1">${d.filled} dari ${d.total} field terisi</div>`)}
          ${card('info', 'Histori kontrak &amp; status', `<ul class="tl">${k.awal.concat(k.histori).reverse().map(h =>
            `<li><div class="small text-secondary">${fw(h.w)}</div>${esc(h.t)}<div class="small text-secondary">${esc(h.d)}</div></li>`).join('') || '<li class="text-secondary">Belum ada riwayat.</li>'}</ul>`)}
          ${card('success', 'Riwayat export individual', riwayatOf(k.id).map(h => `<div class="d-flex justify-content-between align-items-center gap-2 py-2 border-bottom small"><span><i class="bi bi-file-earmark-excel text-success me-2"></i>${fw(h.tanggal)}</span>
            <button type="button" class="btn btn-sm btn-outline-secondary" data-preview="${k.id}" data-tgl="${h.tanggal}" aria-label="Preview"><i class="bi bi-eye"></i></button></div>`).join('') || '<span class="small text-secondary">Belum ada riwayat export individual</span>')}
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          ${c ? cardKontrak(k) : ''}
          ${bisaInput(k) ? formKontrak(k) : ''}
          <div class="card card-primary card-outline mb-0"><div class="card-body">
            <ul class="nav nav-tabs leap-tabs mb-3">${TABS.map(([id, label]) =>
              `<li class="nav-item"><button type="button" class="nav-link${id === tab ? ' active' : ''}" data-tab="${id}">${label} <small class="text-secondary">(${d.results[id].filled}/${d.results[id].total})</small></button></li>`).join('')}</ul>
            <div>${isiTab(k)}</div>
          </div></div>
          <div id="exportCard">${card('success', 'Export ke Excel', prosesExport(k))}</div>
        </div>
      </div>`;
  }

  /* ---------- AKSI ---------- */
  function simpanKontrak(k) {
    if (!bisaInput(k)) return;
    const val = id => $(id).value.trim();
    const nomor = val('fNomor'), mulai = val('fMulai'), berakhir = val('fAkhir');
    let err = '';
    if (!nomor || !mulai || !berakhir) err = 'Nomor kontrak, tanggal mulai, dan tanggal berakhir wajib diisi.';
    else if (berakhir <= mulai) err = 'Tanggal berakhir harus setelah tanggal mulai.';
    else if (DB.some(x => x.kontrak.some(c => c.nomor.toLowerCase() === nomor.toLowerCase())
      || (x !== k && x.noB05.toLowerCase() === nomor.toLowerCase()))) err = 'Nomor kontrak sudah dipakai.';
    if (err) {
      const box = $('fError');
      box.textContent = err; box.classList.remove('d-none');
      return;
    }

    // Sistem menyimpan histori kontrak
    k.kontrak.push({ nomor, mulai, berakhir, keputusan: null });
    k.histori.push({ w: now(), t: `Kontrak disimpan oleh ${ME}`, d: `${nomor} · ${fd(mulai)} s.d. ${fd(berakhir)}` });

    // Sistem otomatis mengubah status, lalu mengirim notifikasi
    if (k.status === 'Training') {
      k.status = 'Karyawan';
      k.histori.push({ w: now(), t: 'Status: Training → Karyawan', d: 'Otomatis oleh sistem; dashboard training menjadi dashboard karyawan' });
    }
    notify({ t: 'Perpanjangan kontrak karyawan', d: `${esc(k.nama)} · ${esc(nomor)}`, h: `B06-B07.html#detail-${k.id}`, ic: 'file-earmark-check', c: 'success' });
    save();
    toast('Kontrak tersimpan');
    cekReminder();
    route();
  }

  // Staff HRD hanya mengingatkan
  function ingatkan(k) {
    if (!perluDiproses(k)) return;
    const c = kontrakAktif(k);
    c.reminder = { at: now(), by: ME };
    k.histori.push({ w: now(), t: `Reminder dikirim ke karyawan oleh ${ME}`, d: `${c.nomor} · berakhir ${fd(c.berakhir)}` });
    save();
    toast(`Reminder untuk ${k.nama} dicatat (contoh: sisi karyawan belum tersambung)`);
    route();
  }

  /* ---------- EXPORT EXCEL (B-07) ---------- */
  const namaFile = k => `Data_${k.nama.replace(/\s/g, '_')}_${k.id}.xlsx`;
  const modal = id => bootstrap.Modal.getOrCreateInstance($(id));

  function generateExcelFile(karyawanList, fileName, tabsPilih = TABS.map(t => t[0])) {
    if (!window.XLSX) { toast('Pustaka Excel gagal dimuat. Cek koneksi internet.', 'danger'); return false; }
    const wb = XLSX.utils.book_new();
    karyawanList.forEach(k => {
      const data = []; const merges = [];
      const judul = t => { merges.push({ s: { r: data.length, c: 0 }, e: { r: data.length, c: 2 } }); data.push([t, '', '']); };
      judul('DATA KARYAWAN'); judul('========================================'); data.push([]);
      [['LEAP ID', k.id], ['Nama Lengkap', k.lengkap || k.nama], ['Divisi', k.divisi], ['Jabatan', k.jabatan], ['Status', k.status], ['Entitas', k.entitas], ['Tanggal Bergabung', k.efektif], ['Masa Kerja', masaKerja(k)], ['Expertise', expertise(k)]]
        .forEach(([label, value]) => data.push([label, ':', value]));
      data.push([]);
      const tabs = dataTab(k);
      [['pribadi', 'DATA PRIBADI'], ['keluarga', 'DATA KELUARGA'], ['pendidikan', 'PENDIDIKAN TERAKHIR'], ['sertifikat', 'SERTIFIKAT']].filter(([t]) => tabsPilih.includes(t)).forEach(([t, label]) => {
        judul(`--- ${label} ---`);
        tabs[t].forEach(f => data.push([f.name, ':', f.value || (f.wajib ? '(Belum diisi)' : '-')]));
        data.push([]);
      });
      data.push([], ['Dicetak pada:', '', new Date().toLocaleString('id-ID')], ['Oleh:', '', 'Staff HRD']);
      const ws = XLSX.utils.aoa_to_sheet(data);
      ws['!cols'] = [{ wch: 30 }, { wch: 2 }, { wch: 50 }];
      ws['!merges'] = merges;
      XLSX.utils.book_append_sheet(wb, ws, `${k.id}_${k.nama}`.substring(0, 31).replace(/[\\/*?[\]:]/g, '_'));
    });
    XLSX.writeFile(wb, fileName);
    return true;
  }

  const simpanEx = () => { try { localStorage.setItem(KEY_EX, JSON.stringify(EX)); } catch (e) { /* abaikan */ } };

  // 1. Staff HRD menekan ekspor: sistem menyusun data & membuat file, lalu mengirim notifikasi verifikasi
  function ekspor(k) {
    const tabs = [...document.querySelectorAll('.pilih-tab')].filter(c => c.checked).map(c => c.value);
    if (!tabs.length) { toast('Pilih minimal satu tab data', 'danger'); return; }
    (EX[k.id] || (EX[k.id] = [])).unshift({ tanggal: now(), tipe: 'Individual', status: 'verifikasi', tabs });
    simpanEx();
    toast(`File Excel ${k.nama} dibuat. Silakan verifikasi.`);
    notify({ t: 'File Excel siap diverifikasi', d: `${esc(k.nama)} · ${esc(namaFile(k))}. Cek isinya lalu tentukan data lengkap atau belum`, h: `B06-B07.html#detail-${k.id}`, ic: 'file-earmark-excel', c: 'success' });
    route();
  }

  // 2. Verifikasi: Data lengkap? Iya -> bisa diunduh | Tidak -> minta karyawan melengkapi lewat LP
  function verifikasi(k, lengkap) {
    const r = terakhir(k.id);
    if (!r || r.status !== 'verifikasi') return;
    r.status = lengkap ? 'lengkap' : 'kurang';
    simpanEx(); route();
    if (!lengkap) openNotifModal(k);
  }

  // 3. Iya: Staff HRD mengunduh file untuk dapodik/rekap
  function unduh(k) {
    const r = terakhir(k.id);
    if (!r || !['lengkap', 'diunduh'].includes(r.status)) return;
    if (!generateExcelFile([k], namaFile(k), r.tabs)) return;
    if (r.status === 'lengkap') { r.status = 'diunduh'; r.unduhAt = now(); simpanEx(); route(); }
    toast('Mengunduh file...');
  }

  function previewExport(k, tanggal) {
    const r = riwayatOf(k.id).find(x => x.tanggal === tanggal) || terakhir(k.id);
    $('previewFileName').textContent = `${namaFile(k)} (${fw(r.tanggal)})`;
    $('previewContent').innerHTML = `${isiFile(k, r.tabs)}<div class="mt-3 p-2 bg-body-tertiary rounded small"><strong>Karyawan:</strong> ${esc(k.nama)} (${esc(k.id)}) | <strong>Status:</strong> ${STX[r.status][0]}</div>`;
    const ok = ['lengkap', 'diunduh'].includes(r.status) && r === terakhir(k.id);
    $('previewDownloadBtn').classList.toggle('d-none', !ok);
    $('previewDownloadBtn').onclick = () => unduh(k);
    modal('previewModal').show();
  }

  /* ---------- NOTIFIKASI & VERIFIKASI (B-07) ---------- */
  let notifId = null;
  const lokal = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const pesanPreview = () => {
    const pesan = $('notifPesan').value.trim();
    $('notifPesanPreviewText').textContent = pesan;
    $('notifPesanPreview').classList.toggle('show', !!pesan);
  };

  function openNotifModal(k) {
    notifId = k.id;
    $('notifSubtitle').textContent = `${k.nama} (${k.id}) - ${k.divisi}`;
    $('notifPesan').value = ''; $('notifPrioritas').value = 'normal'; pesanPreview();
    const d = new Date(); // default: 3 hari kerja dari sekarang
    for (let n = 0; n < 3;) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n++; }
    d.setHours(17, 0, 0, 0);
    $('notifDeadline').value = lokal(d);
    const r = kelengkapan(k);
    $('notifDaftarKekurangan').innerHTML = TABS.filter(([t]) => r.results[t].empty.length).map(([t, label]) =>
      `<div class="mb-3"><h6 class="small fw-semibold">${label} <small class="text-secondary">(${r.results[t].empty.length} field belum diisi)</small></h6><div>${
        r.results[t].empty.map(f => `<span class="badge text-bg-light border me-1 mb-1">${f.name}</span>`).join('')}</div></div>`).join('')
      || '<div class="alert alert-success">Semua data sudah lengkap!</div>';
    $('notifTotalMissing').textContent = r.kosong;
    modal('notifModal').show();
  }

  function sendNotif() {
    const k = byId(notifId); if (!k) return;
    const deadline = $('notifDeadline').value, prioritas = $('notifPrioritas').value, pesan = $('notifPesan').value.trim();
    if (!deadline) { toast('Deadline harus diisi!', 'danger'); return; }
    if (new Date(deadline) < new Date()) { toast('Deadline tidak boleh di masa lalu!', 'danger'); return; }
    const tgl = new Date(deadline).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    modal('notifModal').hide();
    const r = terakhir(k.id); if (r && r.status === 'kurang') { r.notifAt = now(); r.notifDeadline = deadline; simpanEx(); route(); }
    toast(`Permintaan melengkapi data (${prioritas.toUpperCase()}) terkirim ke ${k.nama}. Deadline: ${tgl}.${pesan ? ` Pesan: "${pesan.substring(0, 50)}${pesan.length > 50 ? '...' : ''}"` : ''}`, 'warning');
  }


  /* ---------- ROUTING & EVENT ---------- */
  const current = () => DB.find(k => `#detail-${k.id}` === location.hash);

  function route() {
    const k = current();
    document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (k ? 'detail' : 'daftar')));
    if (k) renderDetail(k); else renderList();
    updateBadge();
  }

  view.addEventListener('submit', e => {
    if (e.target.id !== 'formKontrak') return;
    e.preventDefault();
    const k = current(); if (k) simpanKontrak(k);
  });
  view.addEventListener('click', e => {
    const k = current(); if (!k) return;
    const t = e.target.closest('[data-tab]');
    if (t) {
      // hanya ganti isi tab, supaya isian form kontrak tidak hilang
      tab = t.dataset.tab;
      const bar = t.closest('.leap-tabs');
      bar.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b === t));
      bar.nextElementSibling.innerHTML = isiTab(k);
      return;
    }
    if (e.target.closest('[data-ingatkan]')) { ingatkan(k); return; }
  });
  // tombol export / notifikasi / preview / download dipakai di daftar, detail, dan popup
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-notif], [data-preview], [data-unduh], [data-aksi], [data-ke-export], [data-page]');
    if (!b) return;
    const d = b.dataset;
    if (d.page) { P.page = +d.page; renderList(); return; }
    if (d.notif) openNotifModal(byId(d.notif));
    if (d.preview) previewExport(byId(d.preview), d.tgl);
    if (d.unduh) unduh(byId(d.unduh));
    if (b.hasAttribute('data-ke-export')) { const t = () => { const el = $('exportCard'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; if (current()) t(); else setTimeout(t, 120); }
    if (d.aksi) {
      const k = current(); if (!k) return;
      if (d.aksi === 'ekspor') ekspor(k);
      if (d.aksi === 'iya') verifikasi(k, true);
      if (d.aksi === 'tidak') verifikasi(k, false);
      if (d.aksi === 'unduh') unduh(k);
    }
  });
  window.addEventListener('hashchange', () => { tab = 'pribadi'; route(); window.scrollTo(0, 0); });

  const saring = () => { P.page = 1; renderList(); };
  $('fSearch').addEventListener('input', saring);
  ['fStatus', 'fKet', 'fDiv'].forEach(id => $(id).addEventListener('change', saring));
  $('tSize').addEventListener('change', () => { P.size = +$('tSize').value; saring(); });
  $('fReset').addEventListener('click', () => { ['fSearch', 'fStatus', 'fKet', 'fDiv'].forEach(id => { $(id).value = ''; }); saring(); });
  document.querySelectorAll('[data-sort]').forEach(th => th.addEventListener('click', () => { P.asc = P.sort === th.dataset.sort ? !P.asc : true; P.sort = th.dataset.sort; renderList(); }));
  document.querySelectorAll('[data-filter]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); $('fKet').value = el.dataset.filter; saring(); }));
  $('notifPesan').addEventListener('input', pesanPreview);
  $('notifKirim').addEventListener('click', sendNotif);
  // data B-04 berubah di tab lain
  // kontrak/keputusan ditulis dari halaman lain (karyawan)
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    Object.keys(S).forEach(id => delete S[id]); Object.assign(S, read(KEY, SEED));
    DB = susun(); cekReminder(); route();
  });
  window.addEventListener('storage', e => { if (['leap_contracts_v1', 'leap_onb_idok_v1', 'leap_b03_state_v4'].includes(e.key)) { DB = susun(); route(); } });

  DB = susun();
  cekReminder();
  route();
})();