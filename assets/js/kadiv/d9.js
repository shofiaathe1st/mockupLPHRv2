/* assets/js/kadiv/d9.js - DATA bersama (bagian atas) + logika halaman D-09 (bagian bawah). Dashboard juga memuat file ini.
   D-09 Performance & Surat Peringatan > Membuat SP untuk Kadiv HRD atas permintaan Kepala Leap. Role: KADIV LAIN (peran R, hanya langkah pertama).
   Mengikuti flowchart D-09 (+ C-07 skenario khusus):
     0. Kepala Leap meminta Kadiv Lain membuat SP untuk Kadiv HRD (OFFLINE, tidak ada di sistem)
     1. Kadiv Lain mengajukan warning letter + bukti (link Drive)                                      [R]  <- satu-satunya aksi di halaman ini
     2. Sistem kirim WA ke KEPALA LEAP (bukan ke Staff HRD / Kadiv HRD)
     3. Kepala Leap meninjau bukti & memutuskan setuju / tidak                                         [A]
     4. Setuju -> Staff HRD menerbitkan SP (R). Sistem hitung masa berlaku, simpan histori, tampil di tab Warning Letter Kadiv HRD
        Tidak  -> selesai
   Kadiv Lain TIDAK menetapkan kategori / nomor / masa berlaku, dan tidak bisa menarik pengajuan.
   Perlu D-01 (d1.js) dimuat lebih dulu. Semua data = CONTOH (localStorage). Ganti SEED + save/load dengan API.
   Kunci localStorage 'leap_kadiv_d09_v1' bisa dibaca B-10 supaya Staff HRD melihat pengajuan yang sudah disetujui. */
(function () {
  'use strict';
  const K = window.KadivStore;
  if (!K) return;
  const { nowISO } = K.util;
  const ME = K.ME;

  // Target dikunci: Kadiv HRD (ganti nama sesuai data asli)
  const TARGET = { nama: 'Kadiv HRD', jabatan: 'Kepala Divisi', divisi: 'Human Resource Department' };
  const TINGKAT = { '': 'Tidak mengusulkan tingkat', SP1: 'SP1', SP2: 'SP2', SP3: 'SP3 (pelanggaran berat)' };
  const KAT = { SP1: { c: 'warning', perihal: 'Surat Peringatan Pertama (SP1)' }, SP2: { c: 'danger', perihal: 'Surat Peringatan Kedua (SP2)' }, SP3: { c: 'dark', perihal: 'Surat Peringatan Ketiga (SP3)' } };
  // kepala = menunggu keputusan Kepala Leap | terbit = disetujui, menunggu Staff HRD | selesai = SP terbit | ditolak = tidak disetujui
  const ST = {
    kepala: ['Menunggu keputusan Kepala Leap', 'warning'],
    terbit: ['Disetujui, menunggu diterbitkan', 'info'],
    selesai: ['SP diterbitkan', 'dark'],
    ditolak: ['Tidak disetujui', 'secondary']
  };
  const MASA_BULAN = 6;   // sesuai notulen: masa berlaku SP 6 bulan, dihitung sistem

  function addMonths(d, n) {
    const [y, m, t] = d.split('-').map(Number), f = new Date(Date.UTC(y, m - 1 + n, 1));
    f.setUTCDate(Math.min(t, new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate()));
    return f.toISOString().slice(0, 10);
  }
  const dayDiff = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
  const WA = 'Sistem mengirim notifikasi WhatsApp ke Kepala Leap';
  const H0 = (at, nama) => [[at, `${nama} mengajukan warning letter untuk ${TARGET.nama} dengan bukti link Drive`], [at, WA]];

  // ---------------- SEED (CONTOH) ----------------
  const SEED = () => [
    { id: 'PSK-0003', pengaju: ME.nama, at: '2026-12-05T10:30', reqTgl: '2026-12-04', usul: 'SP1',
      alasan: 'Laporan evaluasi probation tiga karyawan baru terlambat diserahkan ke Kepala Leap lebih dari dua minggu dari tenggat, meski sudah diingatkan.',
      bukti: ['https://drive.google.com/drive/folders/bukti-psk-0003'], st: 'kepala', kep: null, sp: null,
      hist: H0('2026-12-05T10:30', ME.nama) },
    { id: 'PSK-0002', pengaju: ME.nama, at: '2026-11-24T09:00', reqTgl: '2026-11-23', usul: 'SP2',
      alasan: 'Data kehadiran karyawan dua divisi diubah tanpa dokumen pendukung dan tanpa pemberitahuan ke divisi terkait.',
      bukti: ['https://drive.google.com/drive/folders/bukti-psk-0002-a', 'https://drive.google.com/file/d/bukti-psk-0002-b'], st: 'terbit',
      kep: { hasil: 'ya', at: '2026-11-26T14:00', catatan: 'Bukti memadai. Lanjut diterbitkan.' }, sp: null,
      hist: H0('2026-11-24T09:00', ME.nama).concat([['2026-11-26T14:00', 'Kepala Leap meninjau bukti dan menyetujui penerbitan SP. Staff HRD diminta menerbitkan']]) },
    { id: 'PSK-0001', pengaju: ME.nama, at: '2026-10-08T09:15', reqTgl: '2026-10-07', usul: '',
      alasan: 'Kebijakan cuti divisi diterapkan tidak seragam sehingga menimbulkan keberatan dari beberapa karyawan.',
      bukti: ['https://drive.google.com/drive/folders/bukti-psk-0001'], st: 'selesai',
      kep: { hasil: 'ya', at: '2026-10-10T11:00', catatan: 'Disetujui.' },
      sp: { no: 'SP1/010/HRD/X/2026', kat: 'SP1', perihal: KAT.SP1.perihal, terbit: '2026-10-14', mulai: '2026-10-14', akhir: '2027-04-14', by: 'Staff HRD', at: '2026-10-14T09:30' },
      hist: H0('2026-10-08T09:15', ME.nama).concat([['2026-10-10T11:00', 'Kepala Leap meninjau bukti dan menyetujui penerbitan SP. Staff HRD diminta menerbitkan'],
        ['2026-10-14T09:30', 'Staff HRD menerbitkan SP1/010/HRD/X/2026 (SP1). Sistem menghitung masa berlaku 14 Okt 2026 s.d. 14 Apr 2027 dan menyimpan histori']]) },
    { id: 'PSK-0004', pengaju: ME.nama, at: '2026-09-02T13:00', reqTgl: '2026-09-01', usul: 'SP1',
      alasan: 'Keterlambatan menindaklanjuti permintaan data dari divisi lain sebanyak 2 kali.',
      bukti: ['https://drive.google.com/drive/folders/bukti-psk-0004'], st: 'ditolak',
      kep: { hasil: 'tidak', at: '2026-09-04T10:00', catatan: 'Bukti belum cukup kuat. Cukup teguran lisan dulu.' }, sp: null,
      hist: H0('2026-09-02T13:00', ME.nama).concat([['2026-09-04T10:00', 'Kepala Leap tidak menyetujui penerbitan SP: Bukti belum cukup kuat. Cukup teguran lisan dulu.']]) },
    // Pengaju lain: TIDAK boleh tampil untuk Kadiv Finance
    { id: 'PSK-0005', pengaju: 'Momo', at: '2026-12-01T09:00', reqTgl: '2026-11-30', usul: '', alasan: 'Contoh pengajuan Kadiv lain.',
      bukti: ['https://drive.google.com/drive/folders/bukti-psk-0005'], st: 'kepala', kep: null, sp: null, hist: H0('2026-12-01T09:00', 'Momo') }
  ];

  // ---------------- STATE ----------------
  const KEY = 'leap_kadiv_d09_v1';
  let items = null;
  try { items = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!Array.isArray(items)) items = SEED();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* abaikan */ } };
  const mine = () => items.filter(x => x.pengaju === ME.nama);   // hanya pengajuan sendiri
  const group = x => (x.st === 'kepala' || x.st === 'terbit' ? 'proses' : 'riwayat');
  const num = id => +String(id).replace(/\D/g, '');

  const Store = {
    TARGET, TINGKAT, KAT, ST, MASA_BULAN, group, addMonths, dayDiff,
    list: () => mine().sort((a, b) => b.at.localeCompare(a.at)),
    get: id => mine().find(x => x.id === id),
    all: () => items,
    save,
    nextId: () => 'PSK-' + String(Math.max(0, ...items.map(x => num(x.id))) + 1).padStart(4, '0'),
    add(x) { items.push(x); save(); },
    log(x, text) { x.hist.push([nowISO(), text]); },
    counts() {
      const l = mine(), c = s => l.filter(x => x.st === s).length;
      return { kepala: c('kepala'), terbit: c('terbit'), selesai: c('selesai'), ditolak: c('ditolak'), proses: c('kepala') + c('terbit'), total: l.length };
    },
    reset() { items = SEED(); save(); }
  };
  window.SpkStore = Store;
})();

/* ================= D-09 (halaman SP untuk Kadiv HRD) ================= */
(function () {
  'use strict';
  const K = window.KadivStore, P = window.SpkStore;
  if (!K || !P) return;
  const { $, $$, esc, fd, ft, kv, toast, nowISO } = K.util;
  if (!$('#d09Tabs')) return;   // file ini juga dimuat dashboard (hanya butuh data)
  const ME = K.ME, T = P.TARGET;
  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(P.ST[x.st][0], P.ST[x.st][1]);
  const katBadge = k => (k ? badge(k, P.KAT[k].c) : '<span class="text-secondary">-</span>');
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const curId = () => (location.hash.match(/^#detail-(PSK-\d+)$/) || [])[1] || '';
  const lines = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  const linkList = a => `<ul class="list-unstyled mb-0">${a.map(u => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-link-45deg"></i> ${esc(u.replace(/^https:\/\//, ''))}</a></li>`).join('')}</ul>`;

  // ---------------- 1. DAFTAR ----------------
  const F = { tab: 'proses' };
  const TABS = ['proses', 'riwayat'];
  const box = (t, i, c, n, tab) => `<div class="col-6 col-xl-3"><a href="#${tab}" class="info-box mb-0 text-reset text-decoration-none ${F.tab === tab ? 'active-filter' : ''}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderList() {
    const c = P.counts();
    $('#boxes').innerHTML = box('Menunggu Kepala Leap', 'hourglass-split', 'warning', c.kepala, 'proses')
      + box('Disetujui, menunggu terbit', 'send-check', 'info', c.terbit, 'proses')
      + box('SP diterbitkan', 'shield-exclamation', 'dark', c.selesai, 'riwayat')
      + box('Tidak disetujui', 'x-circle', 'secondary', c.ditolak, 'riwayat');
    $('#tabProsesBadge').textContent = c.proses; $('#tabProsesBadge').classList.toggle('d-none', !c.proses);
    $$('#d09Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    const rows = P.list().filter(x => P.group(x) === F.tab);
    $('#listTitle').textContent = F.tab === 'proses' ? 'Pengajuan yang sedang diproses' : 'Riwayat pengajuan';
    $('#countInfo').textContent = `${rows.length} pengajuan`;
    $('#tbody').innerHTML = rows.length ? rows.map(x => `<tr>
      <td class="fw-semibold text-nowrap">${x.id}</td>
      <td class="text-nowrap">${fd(x.at)}</td>
      <td><div class="fw-semibold">${esc(T.nama)}</div><div class="small text-secondary">${esc(T.divisi)}</div></td>
      <td class="small" style="max-width:320px">${esc(x.alasan.length > 90 ? x.alasan.slice(0, 90) + '...' : x.alasan)}</td>
      <td>${stBadge(x)}${x.sp ? `<div class="small text-secondary mt-1">${esc(x.sp.no)}</div>` : ''}</td>
      <td class="text-end"><a href="#detail-${x.id}" class="btn btn-sm btn-outline-primary">Lihat detail</a></td>
    </tr>`).join('') : `<tr><td colspan="6" class="text-center text-secondary py-4">${F.tab === 'proses' ? 'Tidak ada pengajuan yang sedang diproses.' : 'Belum ada riwayat pengajuan.'}</td></tr>`;
  }

  // ---------------- 2. DETAIL ----------------
  const BANNER = {
    kepala: ['warning', 'hourglass-split', 'Pengajuan sudah terkirim. Sistem mengirim WhatsApp ke Kepala Leap. Anda hanya menunggu keputusan.'],
    terbit: ['info', 'send-check', 'Kepala Leap menyetujui. Staff HRD akan menerbitkan SP. Anda akan diberi tahu setelah terbit.'],
    selesai: ['dark', 'shield-exclamation', 'SP sudah diterbitkan dan tampil di tab Warning Letter Kadiv HRD. Halaman ini hanya bisa dibaca.'],
    ditolak: ['secondary', 'x-circle', 'Kepala Leap tidak menyetujui. Pengajuan selesai dan tidak bisa diubah. Anda boleh membuat pengajuan baru jika ada bukti tambahan.']
  };
  function panelHasil(x) {
    if (x.st === 'kepala') return `<div class="card card-secondary card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Kepala Leap</h3></div><div class="card-body text-secondary">Belum ada keputusan.</div></div>`;
    const k = x.kep;
    const keputusan = `<div class="card card-${k.hasil === 'ya' ? 'success' : 'danger'} card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Kepala Leap</h3></div><div class="card-body">
      ${kv([['Hasil', k.hasil === 'ya' ? badge('Disetujui', 'success') : badge('Tidak disetujui', 'secondary')], ['Tanggal', ft(k.at)], ['Catatan', esc(k.catatan || '-')]])}</div></div>`;
    if (!x.sp) return keputusan;
    const sisa = P.dayDiff(x.sp.akhir, nowISO().slice(0, 10));
    return keputusan + `<div class="card card-dark card-outline mb-0"><div class="card-header"><h3 class="card-title">SP yang diterbitkan</h3></div><div class="card-body">
      ${kv([['Nomor surat', esc(x.sp.no)], ['Tingkat', katBadge(x.sp.kat)], ['Perihal', esc(x.sp.perihal)], ['Diterbitkan', `${fd(x.sp.terbit)} oleh ${esc(x.sp.by)}`],
        ['Masa berlaku', `${fd(x.sp.mulai)} s.d. ${fd(x.sp.akhir)}<div class="small text-secondary">${sisa >= 0 ? `sisa ${sisa} hari` : `berakhir ${-sisa} hari lalu`}</div>`]])}
      <div class="form-text mt-2">Masa berlaku ${P.MASA_BULAN} bulan dihitung otomatis oleh sistem.</div></div></div>`;
  }
  function renderDetail(id) {
    const x = P.get(id), root = $('#detailRoot');
    if (!x) { root.innerHTML = '<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="#proses">Kembali ke daftar</a></div>'; return; }
    const bn = BANNER[x.st], g = P.group(x);
    const baru = x.st === 'ditolak' ? `<a href="#baru-${x.id}" class="btn btn-sm btn-primary ms-auto"><i class="bi bi-plus-lg me-1"></i>Buat pengajuan baru dari ini</a>` : '';
    const demo = x.st === 'kepala' ? `<div class="card card-secondary card-outline mt-4"><div class="card-header"><h3 class="card-title">Simulasi keputusan Kepala Leap (hanya untuk demo)</h3></div><div class="card-body">
        <div class="small text-secondary mb-2">Di sistem asli keputusan dibuat Kepala Leap. Kadiv Lain tidak punya tombol ini.</div>
        <textarea id="simCat" class="form-control mb-2" rows="2" placeholder="Catatan Kepala Leap (wajib jika tidak disetujui)"></textarea>
        <button type="button" class="btn btn-sm btn-success me-1" data-sim="setuju">Setujui</button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-sim="tolak">Tidak disetujui</button></div></div>`
      : x.st === 'terbit' ? `<div class="card card-secondary card-outline mt-4"><div class="card-header"><h3 class="card-title">Simulasi Staff HRD menerbitkan SP (hanya untuk demo)</h3></div><div class="card-body">
        <div class="small text-secondary mb-2">Di sistem asli Staff HRD menginput nomor dan kategori di B-10. Masa berlaku dihitung sistem.</div>
        <div class="row g-2 mb-2"><div class="col-md-7"><input id="simNo" class="form-control form-control-sm" placeholder="Nomor surat, mis. SP1/021/HRD/XII/2026"></div>
          <div class="col-md-5"><select id="simKat" class="form-select form-select-sm">${Object.keys(P.KAT).map(k => `<option${k === (x.usul || 'SP1') ? ' selected' : ''}>${k}</option>`).join('')}</select></div></div>
        <button type="button" class="btn btn-sm btn-dark" data-sim="terbit">Terbitkan SP</button></div></div>` : '';
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="#${g}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">SP untuk ${esc(T.nama)}</span> ${stBadge(x)} <span class="small text-secondary">${x.id}</span>${baru}</div>
      <div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Data pengajuan</h3></div><div class="card-body">
            ${kv([['Pengaju', `${esc(x.pengaju)}<div class="small text-secondary">Kadiv ${esc(ME.divisi)}</div>`], ['Target SP', `${esc(T.nama)}<div class="small text-secondary">${esc(T.divisi)}</div>`],
              ['Diajukan', ft(x.at)], ['Diminta Kepala Leap', fd(x.reqTgl)], ['Usulan tingkat', x.usul ? katBadge(x.usul) : '<span class="text-secondary">Tidak mengusulkan</span>']])}
            <div class="form-text mt-2">Usulan tidak mengikat. Kategori ditetapkan Staff HRD.</div></div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div><div class="card-body"><ul class="tl">${x.hist.slice().reverse().map(([t, s]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(s)}</li>`).join('')}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Pelanggaran &amp; bukti</h3></div><div class="card-body">
            ${kv([['Alasan pelanggaran', `<span style="white-space:pre-wrap">${esc(x.alasan)}</span>`], ['Bukti', linkList(x.bukti)]])}</div></div>
          ${panelHasil(x)}
        </div>
      </div>${demo}`;
  }

  // ---------------- 3. FORM ----------------
  function renderForm(src) {
    const v = src ? { reqTgl: '', usul: src.usul, alasan: src.alasan, bukti: src.bukti } : { reqTgl: '', usul: '', alasan: '', bukti: [] };
    const jalan = P.counts().proses;
    const today = nowISO().slice(0, 10);
    $('#formRoot').innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="${src ? '#detail-' + src.id : '#proses'}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${src ? `Pengajuan baru (dari ${src.id})` : 'Buat pengajuan SP untuk Kadiv HRD'}</span></div>
      <div class="alert alert-info d-flex gap-2"><i class="bi bi-info-circle fs-5"></i><div><b>Kasus khusus.</b> Form ini hanya dipakai jika Kepala Leap meminta Anda mengajukan SP untuk ${esc(T.nama)}. Keputusan ada di Kepala Leap, bukan Kadiv HRD. Pengajuan ini tidak terlihat oleh ${esc(T.nama)} sebelum diputuskan.</div></div>
      ${jalan ? `<div class="alert alert-warning"><i class="bi bi-exclamation-triangle me-2"></i>Masih ada ${jalan} pengajuan yang sedang diproses. Pastikan ini bukan pengajuan ganda.</div>` : ''}
      <div class="row g-4">
        <div class="col-lg-4"><div class="card card-primary card-outline h-100 mb-0"><div class="card-header"><h3 class="card-title">Target &amp; pengaju</h3></div><div class="card-body">
          ${kv([['Target SP', `${esc(T.nama)}<div class="small text-secondary">${esc(T.jabatan)} · ${esc(T.divisi)}</div>`], ['Pengaju', esc(ME.nama)], ['Divisi', esc(ME.divisi)], ['Tanggal', fd(today)]])}
          <div class="form-text mt-3">Target dikunci dan tidak bisa diganti.</div></div></div></div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Dasar permintaan</h3></div><div class="card-body">
            <label class="form-label small fw-semibold" for="fTgl">Tanggal Kepala Leap meminta</label>
            <input id="fTgl" type="date" class="form-control mb-1" max="${today}" value="${esc(v.reqTgl)}">
            <div class="form-text mb-3">Permintaan dilakukan di luar sistem, jadi tanggal ini dicatat sebagai jejak audit.</div>
            <div class="form-check"><input class="form-check-input" type="checkbox" id="fKonfirm"><label class="form-check-label" for="fKonfirm">Saya mengajukan ini atas permintaan Kepala Leap</label></div></div></div>
          <div class="card card-danger card-outline mb-0"><div class="card-header"><h3 class="card-title">Pelanggaran &amp; bukti</h3></div><div class="card-body">
            <label class="form-label small fw-semibold" for="fAlasan">Alasan pelanggaran</label>
            <textarea id="fAlasan" class="form-control mb-3" rows="4" placeholder="Jelaskan pelanggaran: apa, kapan, dan dampaknya.">${esc(v.alasan)}</textarea>
            <label class="form-label small fw-semibold" for="fBukti">Tautan Google Drive bukti</label>
            <textarea id="fBukti" class="form-control mb-1" rows="3" placeholder="Satu tautan per baris, mis. https://drive.google.com/...">${esc(v.bukti.join('\n'))}</textarea>
            <div class="form-text mb-3">Wajib minimal satu. Hanya tautan https dari Google Drive / Docs. Pastikan akses dibuka untuk Kepala Leap.</div>
            <label class="form-label small fw-semibold" for="fUsul">Usulan tingkat SP <span class="text-secondary fw-normal">(opsional, tidak mengikat)</span></label>
            <select id="fUsul" class="form-select">${Object.keys(P.TINGKAT).map(k => `<option value="${k}"${v.usul === k ? ' selected' : ''}>${P.TINGKAT[k]}</option>`).join('')}</select></div></div>
        </div>
      </div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4">
        <span class="small text-secondary"><i class="bi bi-whatsapp me-1"></i>Setelah dikirim, Kepala Leap diberi tahu lewat WhatsApp.</span>
        <span><a href="${src ? '#detail-' + src.id : '#proses'}" class="btn btn-outline-secondary me-2">Batal</a>
        <button type="button" class="btn btn-primary" id="btnKirim"><i class="bi bi-send me-1"></i>Kirim pengajuan</button></span></div>`;
  }

  function submit() {
    const tgl = $('#fTgl').value, alasan = $('#fAlasan').value.trim(), bukti = lines($('#fBukti').value), usul = $('#fUsul').value;
    const bad = (sel, msg) => { if (sel) $(sel).classList.add('is-invalid'); return toast(msg, 'danger'); };
    if (!tgl) return bad('#fTgl', 'Isi tanggal permintaan Kepala Leap');
    if (tgl > nowISO().slice(0, 10)) return bad('#fTgl', 'Tanggal permintaan tidak boleh di masa depan');
    if (!$('#fKonfirm').checked) return toast('Centang konfirmasi permintaan Kepala Leap', 'danger');
    if (alasan.length < 20) return bad('#fAlasan', 'Tulis alasan pelanggaran minimal 20 karakter');
    if (!bukti.length) return bad('#fBukti', 'Lampirkan minimal satu tautan bukti');
    if (bukti.some(u => !/^https:\/\/(drive|docs)\.google\.com\//i.test(u))) return bad('#fBukti', 'Tautan harus https dari drive.google.com atau docs.google.com');
    const x = { id: P.nextId(), pengaju: ME.nama, at: nowISO(), reqTgl: tgl, usul, alasan, bukti, st: 'kepala', kep: null, sp: null, hist: [] };
    P.log(x, `${ME.nama} mengajukan warning letter untuk ${T.nama} dengan bukti link Drive`);
    P.log(x, 'Sistem mengirim notifikasi WhatsApp ke Kepala Leap');
    P.add(x);
    toast('Pengajuan terkirim. Kepala Leap diberi tahu lewat WhatsApp', 'success');
    location.hash = '#detail-' + x.id;
  }

  // ---------------- SIMULASI ----------------
  function simulate(a) {
    const id = curId(), x = P.get(id); if (!x) return;
    if (a === 'setuju' || a === 'tolak') {
      if (x.st !== 'kepala') return;
      const cat = ($('#simCat') || {}).value ? $('#simCat').value.trim() : '';
      if (a === 'tolak' && cat.length < 5) return toast('Isi catatan jika tidak disetujui', 'danger');
      const ya = a === 'setuju';
      x.st = ya ? 'terbit' : 'ditolak'; x.kep = { hasil: ya ? 'ya' : 'tidak', at: nowISO(), catatan: cat };
      P.log(x, ya ? 'Kepala Leap meninjau bukti dan menyetujui penerbitan SP. Staff HRD diminta menerbitkan' : `Kepala Leap tidak menyetujui penerbitan SP${cat ? ': ' + cat : ''}`);
      notify('kadiv', ya ? 'check2-circle' : 'x-circle', ya ? 'success' : 'secondary', ya ? 'Kepala Leap menyetujui SP Kadiv HRD' : 'Kepala Leap tidak menyetujui SP Kadiv HRD', `${x.id} · menunggu ${ya ? 'Staff HRD menerbitkan' : 'tindak lanjut Anda (opsional)'}`, `kadiv/D09.html#detail-${x.id}`);
      if (ya) notify('staff-hrd', 'send-check', 'primary', 'Terbitkan SP untuk Kadiv HRD', `${x.id} · disetujui Kepala Leap, atas pengajuan ${x.pengaju}`, 'staff-hrd/B10.html');
      toast(ya ? 'Disetujui (simulasi)' : 'Tidak disetujui (simulasi)', ya ? 'success' : 'secondary');
    } else if (a === 'terbit') {
      if (x.st !== 'terbit') return;
      const no = $('#simNo').value.trim(), kat = $('#simKat').value;
      if (!no) { $('#simNo').classList.add('is-invalid'); return toast('Isi nomor surat', 'danger'); }
      if (P.all().some(o => o.sp && o.sp.no.toLowerCase() === no.toLowerCase())) return toast('Nomor surat sudah dipakai', 'danger');
      const t = nowISO().slice(0, 10);
      x.sp = { no, kat, perihal: P.KAT[kat].perihal, terbit: t, mulai: t, akhir: P.addMonths(t, P.MASA_BULAN), by: 'Staff HRD', at: nowISO() };
      x.st = 'selesai';
      P.log(x, `Staff HRD menerbitkan ${no} (${kat}). Sistem menghitung masa berlaku ${fd(x.sp.mulai)} s.d. ${fd(x.sp.akhir)} dan menyimpan histori`);
      notify('kadiv', 'shield-exclamation', 'success', 'SP untuk Kadiv HRD diterbitkan', `${no} · ${kat}`, `kadiv/D09.html#detail-${x.id}`);
      toast('SP diterbitkan (simulasi)', 'success');
    }
    P.save(); renderDetail(id); window.scrollTo(0, 0);
  }

  // ---------------- ROUTER (hash) ----------------
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'proses';
    const d = h.match(/^detail-(PSK-\d+)$/), b = h.match(/^baru-(PSK-\d+)$/);
    const id = d && P.get(d[1]) ? d[1] : '';
    const src = b && P.get(b[1]) && P.get(b[1]).st === 'ditolak' ? P.get(b[1]) : null;
    const isForm = h === 'baru' || !!src;
    const pane = id ? 'detail' : isForm ? 'form' : 'daftar';
    if (TABS.includes(h)) F.tab = h; else if (id) F.tab = P.group(P.get(id)); else F.tab = F.tab || 'proses';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== pane));
    $$('#d09Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (isForm ? 'baru' : F.tab)));
    if (pane === 'detail') renderDetail(id); else if (pane === 'form') renderForm(src); else renderList();
    window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#detailRoot').addEventListener('click', e => { const s = e.target.closest('[data-sim]'); if (s) simulate(s.dataset.sim); });
    $('#detailRoot').addEventListener('input', e => e.target.classList.remove('is-invalid'));
    $('#formRoot').addEventListener('click', e => { if (e.target.closest('#btnKirim')) submit(); });
    $('#formRoot').addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === 'leap_kadiv_d09_v1') location.reload(); });
    route();
  });
})();