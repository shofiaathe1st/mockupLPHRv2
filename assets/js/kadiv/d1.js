/* assets/js/kadiv/d1.js - DATA bersama (bagian atas) + logika halaman D-01 (bagian bawah). Dashboard juga memuat file ini.
   Semua data = CONTOH, disimpan di localStorage. Ganti seed + fungsi save/load dengan API.
   Status pengajuan (dari C-01): Menunggu Approval -> Disetujui | Revisi | Ditolak ; Kadiv bisa Dibatalkan. */
(function () {
  'use strict';
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BLNF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const util = {
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => [...r.querySelectorAll(s)],
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fd: d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; },
    fdl: d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${HARI[new Date(+y, m - 1, +t).getDay()]}, ${+t} ${BLNF[m - 1]} ${y}` + (d.length > 10 ? `, ${d.slice(11, 16)}` : ''); },
    ft: d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}` + (d.length > 10 ? `, ${d.slice(11, 16)}` : ''); },
    kv: rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`,
    nowISO: () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16),
    toast(msg, type = 'dark') {
      const t = document.createElement('div');
      t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.classList.add('show'), 10);
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
    }
  };

  // Akun Kadiv yang login (ambil dari sesi login)
  const ME = { nama: 'Jennie', jabatan: 'Kepala Divisi', divisi: 'Finance' };

  const STATUS = {
    'Menunggu Approval': { c: 'warning', ic: 'hourglass-split' },
    Disetujui: { c: 'success', ic: 'check2-circle' },
    Revisi: { c: 'info', ic: 'pencil-square' },
    Ditolak: { c: 'danger', ic: 'x-circle' },
    Dibatalkan: { c: 'secondary', ic: 'slash-circle' }
  };
  const TINDAK = ['Revisi', 'Ditolak'];   // status yang menunggu tindakan Kadiv (revisi/ajukan ulang atau batalkan)

  // Tahapan rekrutmen (checkbox di form; boleh dilewati). micro = ada opsi microteaching
  const ALUR = [
    { k: 'form', t: 'Pengisian form pendaftaran' },
    { k: 'tes', t: 'Tes skill online (soal diberikan via WA)' },
    { k: 'awal', t: 'Interview awal online', micro: true },
    { k: 'akhir', t: 'Interview manajemen offline', micro: true }
  ];
  const TIPE = ['Magang', 'Full Time', 'Part Time', 'Freelance', 'PBJ'];
  const KERJA = ['WFO', 'WFA', 'WFH'];
  const ENTITAS = ['MIM', 'MUM', 'Keduanya'];

  const alur = (on, micro) => ({ form: { on: !!on[0] }, tes: { on: !!on[1] }, awal: { on: !!on[2], micro: !!(micro && micro[0]) }, akhir: { on: !!on[3], micro: !!(micro && micro[1]) } });

  // ---------------- SEED (CONTOH) ----------------
  const SEED = () => [
    { id: 'PSDM-0021', tgl: '2026-12-04', entitas: 'MIM', tipe: ['Full Time'], kerja: ['WFO'], posisi: 'Staff Akuntansi', jumlah: 1,
      alasan: 'Beban pencatatan transaksi meningkat setelah penambahan unit usaha baru.',
      syarat: ['Pendidikan minimal S1 Akuntansi', 'Pengalaman minimal 1 tahun', 'Menguasai Accurate atau Zahir', 'Teliti dan jujur'],
      probing: ['Software akuntansi apa yang Anda kuasai?', 'Bagaimana Anda menangani selisih pembukuan?'],
      alur: alur([1, 1, 1, 1], [0, 1]), tesDetail: 'Studi kasus jurnal umum dan rekonsiliasi bank, durasi 60 menit.', pdf: 'Soal_Tes_Staff_Akuntansi.pdf', recurring: false,
      status: 'Menunggu Approval', ap: null,
      log: [['2026-12-04T09:15', 'Pengajuan dibuat oleh Jennie'], ['2026-12-04T09:15', 'Sistem menyimpan pengajuan dan mengirim notifikasi WhatsApp ke Staff HRD, Kadiv HRD, dan Kepala Leap']] },
    { id: 'PSDM-0015', tgl: '2026-11-22', entitas: 'MIM', tipe: ['Full Time'], kerja: ['WFO'], posisi: 'Staff Penagihan', jumlah: 1,
      alasan: 'Penagihan administrasi siswa meningkat di akhir semester.',
      syarat: ['Pendidikan minimal D3 Akuntansi atau Keuangan', 'Pengalaman di bidang penagihan atau administrasi keuangan minimal 1 tahun', 'Menguasai Microsoft Excel', 'Komunikatif dan sopan dalam berkomunikasi dengan orang tua siswa', 'Teliti dan dapat bekerja dengan tenggat waktu'],
      probing: ['Pengalaman penagihan atau administrasi keuangan apa yang Anda miliki?', 'Bagaimana Anda menangani pihak yang terlambat membayar?', 'Bagaimana Anda menilai kemampuan Excel Anda?', 'Apakah Anda bersedia bekerja lebih lama saat akhir bulan?'],
      alur: alur([1, 1, 1, 1], [0, 0]), tesDetail: 'Simulasi penagihan dan rekap Excel.', pdf: 'Soal_Tes_Staff_Penagihan.pdf', recurring: true,
      status: 'Disetujui', ap: { by: 'Kadiv HRD', at: '2026-11-23T10:05', catatan: 'Budget dan posisi sesuai rencana kuartal ini.' },
      log: [['2026-11-22T14:30', 'Pengajuan dibuat oleh Jennie'], ['2026-11-22T14:30', 'Sistem menyimpan pengajuan dan mengirim notifikasi WhatsApp ke Staff HRD, Kadiv HRD, dan Kepala Leap'], ['2026-11-23T10:05', 'Disetujui oleh Kadiv HRD (C-01). Lanjut ke B-01: Staff HRD menyiapkan lowongan']] },
    { id: 'PSDM-0013', tgl: '2026-11-26', entitas: 'Keduanya', tipe: ['Part Time'], kerja: ['WFO', 'WFH'], posisi: 'Admin Penagihan', jumlah: 2,
      alasan: 'Tambahan tenaga.',
      syarat: ['Pendidikan minimal SMA/SMK', 'Menguasai Excel dasar'],
      probing: ['Apakah Anda bersedia bekerja saat akhir bulan?'],
      alur: alur([1, 0, 1, 1], [0, 0]), tesDetail: '', pdf: '', recurring: false,
      status: 'Revisi', ap: { by: 'Kadiv HRD', at: '2026-11-27T09:40', catatan: 'Mohon perjelas alasan kebutuhan dan tambahkan syarat pengalaman. Jumlah 2 orang perlu dasar beban kerja.' },
      log: [['2026-11-26T11:00', 'Pengajuan dibuat oleh Jennie'], ['2026-11-26T11:00', 'Sistem menyimpan pengajuan dan mengirim notifikasi WhatsApp ke Staff HRD, Kadiv HRD, dan Kepala Leap'], ['2026-11-27T09:40', 'Diminta revisi oleh Kadiv HRD (C-01): Mohon perjelas alasan kebutuhan dan tambahkan syarat pengalaman. Jumlah 2 orang perlu dasar beban kerja.']] },
    { id: 'PSDM-0011', tgl: '2026-11-12', entitas: 'MUM', tipe: ['Freelance'], kerja: ['WFA'], posisi: 'Staff Verifikasi', jumlah: 1,
      alasan: 'Verifikasi dokumen tagihan menumpuk pada akhir bulan.',
      syarat: ['Pendidikan minimal D3', 'Teliti dalam memeriksa dokumen'],
      probing: ['Berapa lama pengalaman verifikasi dokumen Anda?'],
      alur: alur([1, 1, 1, 0], [0, 0]), tesDetail: '', pdf: '', recurring: false,
      status: 'Ditolak', ap: { by: 'Kadiv HRD', at: '2026-11-13T15:10', catatan: 'Budget belum tersedia untuk kuartal ini. Ajukan kembali pada kuartal berikutnya.' },
      log: [['2026-11-12T10:20', 'Pengajuan dibuat oleh Jennie'], ['2026-11-12T10:20', 'Sistem menyimpan pengajuan dan mengirim notifikasi WhatsApp ke Staff HRD, Kadiv HRD, dan Kepala Leap'], ['2026-11-13T15:10', 'Ditolak oleh Kadiv HRD (C-01): Budget belum tersedia untuk kuartal ini. Ajukan kembali pada kuartal berikutnya.']] }
  ];

  // ---------------- STATE ----------------
  const KEY = 'leap_kadiv_d01_v1';
  let items = null;
  try { items = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!Array.isArray(items)) items = SEED();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* abaikan */ } };
  const num = id => +String(id).replace(/\D/g, '');

  const Store = {
    ME, STATUS, TINDAK, ALUR, TIPE, KERJA, ENTITAS, util,
    list: () => items.slice().sort((a, b) => (b.tgl.localeCompare(a.tgl)) || (num(b.id) - num(a.id))),
    get: id => items.find(x => x.id === id),
    save,
    nextId: () => 'PSDM-' + String(Math.max(0, ...items.map(x => num(x.id))) + 1).padStart(4, '0'),
    add(it) { items.push(it); save(); Store.syncBadge(); },
    log(it, text) { it.log.push([util.nowISO(), text]); },
    counts() {
      const c = n => items.filter(x => x.status === n).length;
      return { total: items.length, menunggu: c('Menunggu Approval'), disetujui: c('Disetujui'), revisi: c('Revisi'), ditolak: c('Ditolak'),
        dibatalkan: c('Dibatalkan'), tindak: items.filter(x => TINDAK.includes(x.status)).length,
        orang: items.filter(x => x.status === 'Disetujui').reduce((s, x) => s + (+x.jumlah || 0), 0) };
    },
    // angka di menu sidebar = pengajuan yang perlu tindakan Kadiv (revisi / ditolak)
    syncBadge() { if (window.setNavBadge) window.setNavBadge('D01.html', Store.counts().tindak); },
    reset() { items = SEED(); save(); }
  };
  window.KadivStore = Store;
})();

/* ================= D-01 (halaman Permintaan Karyawan Baru) ================= */
/* assets/js/kadiv/d1.js - D-01 Rekrutmen & Pengadaan SDM, sisi KADIV (pengaju).
   Mengikuti flowchart D-01 + C-01:
     1. Kadiv mengisi form permintaan karyawan baru (entitas, tipe kerja, jumlah, syarat, probing, alur tes)
     2. Sistem menyimpan pengajuan & kirim notifikasi WA ke Staff HRD, Kadiv HRD, Kepala Leap
     3. Kadiv HRD me-review budget & posisi (C-01) -> Disetujui / Revisi / Ditolak
     4. Kadiv menerima hasil. Disetujui -> lanjut B-01 (Staff HRD). Tidak -> Kadiv merevisi & ajukan ulang, atau membatalkan
   Fitur berulang (recurring): form terkunci, tombol edit membuka kunci, perubahan dicatat di riwayat.
   Semua data = CONTOH (lihat data.js). Ganti dengan API. */
(function () {
  'use strict';
  const K = window.KadivStore;
  if (!K) return;
  const { $, $$, esc, fd, fdl, ft, kv, toast, nowISO } = K.util;
  if (!$('#d01Tabs')) return;   // file ini juga dimuat dashboard (hanya butuh data), jadi halaman D-01 dilewati di sana
  const ME = K.ME;
  const SISTEM = 'Sistem menyimpan pengajuan dan mengirim notifikasi WhatsApp ke Staff HRD, Kadiv HRD, dan Kepala Leap';
  const badge = (s, cls = '') => `<span class="badge rounded-pill text-bg-${K.STATUS[s].c} ${cls}">${s}</span>`;
  const lines = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  const olist = a => a.length ? `<ol class="ps-3 mb-0">${a.map(x => `<li class="mb-1">${esc(x)}</li>`).join('')}</ol>` : '<span class="text-secondary">-</span>';
  const LABEL = { entitas: 'Entitas', tipe: 'Tipe kerja', kerja: 'Status kerja', posisi: 'Posisi', jumlah: 'Jumlah', alasan: 'Alasan', syarat: 'Syarat pelamar', probing: 'Pertanyaan probing', alur: 'Alur rekrutmen', tesDetail: 'Detail tes', pdf: 'Soal tes (PDF)' };

  // ---------------- 1. DAFTAR ----------------
  const F = { q: '', status: '', from: '', to: '' };
  const inFilter = x => {
    const q = F.q.toLowerCase();
    return (!q || [x.id, x.posisi].join(' ').toLowerCase().includes(q)) &&
      (!F.status || (F.status === 'g:tindak' ? K.TINDAK.includes(x.status) : x.status === F.status)) &&
      (!F.from || x.tgl >= F.from) && (!F.to || x.tgl <= F.to);
  };
  function renderList() {
    const c = K.counts(), put = (s, v) => { const el = $(s); if (el) el.textContent = v; };
    put('#cTotal', c.total); put('#cMenunggu', c.menunggu); put('#cTindak', c.tindak); put('#cSetuju', c.disetujui);
    $$('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === F.status && F.status !== ''));
    const sel = $('#fStatus'); if (sel) sel.value = F.status;
    const rows = K.list().filter(inFilter);
    $('#countInfo').textContent = `${rows.length} dari ${c.total} pengajuan`;
    $('#tbody').innerHTML = rows.length ? rows.map(x => `
      <tr>
        <td class="fw-semibold">${x.id}${x.recurring ? ' <i class="bi bi-arrow-repeat text-secondary" title="Pengajuan berulang"></i>' : ''}</td>
        <td>${fd(x.tgl)}</td><td>${esc(x.posisi)}</td><td class="text-center">${x.jumlah}</td>
        <td>${esc(x.entitas)}</td><td>${esc(x.tipe.join(', '))}</td>
        <td>${badge(x.status)}</td>
        <td class="text-end text-nowrap">${K.TINDAK.includes(x.status) ? `<a href="#ubah-${x.id}" class="btn btn-sm btn-primary me-1">Revisi</a>` : ''}<a href="#detail-${x.id}" class="btn btn-sm btn-outline-primary">Lihat detail</a></td>
      </tr>`).join('') : '<tr><td colspan="8" class="text-center text-secondary py-4">Tidak ada pengajuan yang cocok dengan filter.</td></tr>';
  }

  // ---------------- 2. DETAIL ----------------
  function renderDetail(id) {
    const x = K.get(id), root = $('#detailRoot');
    if (!x) { root.innerHTML = '<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="#pengajuan">Kembali ke daftar</a></div>'; return; }
    const st = K.STATUS[x.status], tindak = K.TINDAK.includes(x.status);

    let aksi = '';
    if (x.status === 'Menunggu Approval') aksi = `<div class="alert alert-warning mb-4"><i class="bi bi-hourglass-split me-2"></i>Pengajuan sedang ditinjau Kadiv HRD (C-01). Anda akan menerima notifikasi hasilnya.</div>`;
    else if (x.status === 'Disetujui') aksi = `<div class="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4"><span><i class="bi bi-check2-circle me-2"></i>Disetujui. Staff HRD akan menyiapkan lowongan &amp; tautan pelamar (B-01).</span>
      <a href="#ulang-${x.id}" class="btn btn-sm btn-outline-success"><i class="bi bi-arrow-repeat me-1"></i>Ajukan lagi posisi ini</a></div>`;
    else if (tindak) aksi = `<div class="alert alert-${x.status === 'Revisi' ? 'info' : 'danger'} d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4"><span><i class="bi bi-${st.ic} me-2"></i>${x.status === 'Revisi' ? 'Pengajuan perlu direvisi.' : 'Pengajuan ditolak.'} Perbaiki lalu ajukan ulang, atau batalkan pengajuan.</span>
      <span class="text-nowrap"><a href="#ubah-${x.id}" class="btn btn-sm btn-primary me-1"><i class="bi bi-pencil me-1"></i>Revisi &amp; ajukan ulang</a><button type="button" class="btn btn-sm btn-outline-danger" data-cancel="${x.id}"><i class="bi bi-x-lg me-1"></i>Batalkan</button></span></div>`;
    else aksi = `<div class="alert alert-secondary mb-4"><i class="bi bi-slash-circle me-2"></i>Pengajuan dibatalkan.</div>`;

    const demo = x.status === 'Menunggu Approval' ? `
      <div class="card card-secondary card-outline mt-4">
        <div class="card-header"><h3 class="card-title">Simulasi hasil approval (hanya untuk demo)</h3></div>
        <div class="card-body">
          <div class="small text-secondary mb-2">Di sistem asli keputusan dibuat Kadiv HRD di C-01. Tombol ini hanya untuk mencoba tampilan setiap hasil.</div>
          <textarea id="simNote" class="form-control mb-2" rows="2" placeholder="Catatan Kadiv HRD (wajib untuk revisi / ditolak)"></textarea>
          <button type="button" class="btn btn-sm btn-success me-1" data-sim="Disetujui">Setujui</button>
          <button type="button" class="btn btn-sm btn-info me-1" data-sim="Revisi">Minta revisi</button>
          <button type="button" class="btn btn-sm btn-danger" data-sim="Ditolak">Tolak</button>
        </div></div>` : '';

    const alurHTML = K.ALUR.map(a => { const s = x.alur[a.k] || { on: false };
      return `<li class="d-flex gap-2 py-2 border-bottom"><i class="bi ${s.on ? 'bi-check-circle-fill text-success' : 'bi-dash-circle text-secondary'} mt-1"></i>
        <div class="${s.on ? '' : 'text-secondary'}">${a.t}${s.on ? '' : ' <span class="small">(dilewati)</span>'}${s.on && s.micro ? ' <span class="badge text-bg-light border">+ Microteaching</span>' : ''}</div></li>`; }).join('');

    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div><a href="#pengajuan" class="btn btn-sm btn-outline-secondary me-2"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
          <span class="fs-5 fw-semibold">${esc(x.posisi)}</span> ${badge(x.status)} <span class="small text-secondary ms-1">${x.id}</span>${x.recurring ? ' <span class="badge text-bg-light border ms-1"><i class="bi bi-arrow-repeat me-1"></i>Berulang</span>' : ''}</div>
      </div>
      ${aksi}
      <div class="row g-4">
        <div class="col-lg-4"><div class="card card-primary card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Informasi pengaju</h3></div>
          <div class="card-body">${kv([['Diajukan oleh', esc(ME.nama)], ['Jabatan', esc(ME.jabatan)], ['Divisi', esc(ME.divisi)]])}
            <hr>${kv([['Diajukan tanggal', fd(x.tgl)], ['Posisi', esc(x.posisi)], ['Jumlah diminta', x.jumlah + ' orang']])}</div></div></div>
        <div class="col-lg-4"><div class="card card-warning card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Kebutuhan &amp; approval</h3></div>
          <div class="card-body">${kv([['Entitas', esc(x.entitas)], ['Tipe kerja', esc(x.tipe.join(', '))], ['Status kerja', esc(x.kerja.join(', '))], ['Alasan', esc(x.alasan)]])}
            <hr>${kv([['Status', badge(x.status)], ['Keputusan', x.ap ? `${esc(x.ap.by)} · ${fd(x.ap.at)}` : 'Belum ada'], ['Catatan', x.ap ? esc(x.ap.catatan || '-') : '-']])}</div></div></div>
        <div class="col-lg-4"><div class="card card-info card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Riwayat</h3></div>
          <div class="card-body"><ul class="tl">${x.log.slice().reverse().map(([t, s]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(s)}</li>`).join('')}</ul></div></div></div>
        <div class="col-lg-6"><div class="card card-success card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Syarat pelamar</h3></div>
          <div class="card-body">${olist(x.syarat)}</div></div></div>
        <div class="col-lg-6"><div class="card card-primary card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Pertanyaan untuk probing</h3></div>
          <div class="card-body">${olist(x.probing)}</div></div></div>
        <div class="col-lg-6"><div class="card card-info card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Alur rekrutmen</h3></div>
          <div class="card-body"><ul class="list-unstyled mb-0">${alurHTML}</ul></div></div></div>
        <div class="col-lg-6"><div class="card card-warning card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Detail tes skill</h3></div>
          <div class="card-body">${x.alur.tes && x.alur.tes.on ? `<div class="mb-3">${esc(x.tesDetail || '-')}</div>
            <div>${x.pdf ? `<i class="bi bi-file-earmark-pdf text-danger fs-4 me-2 align-middle"></i><b class="align-middle">${esc(x.pdf)}</b>` : '<span class="text-secondary">Soal tes (PDF) belum dilampirkan.</span>'}</div>` : '<span class="text-secondary">Tahap tes skill dilewati.</span>'}</div></div></div>
      </div>${demo}`;
  }

  function simulate(id, s) {
    const x = K.get(id), note = ($('#simNote') || {}).value.trim() || '';
    if (s !== 'Disetujui' && !note) return toast('Isi catatan untuk revisi atau penolakan', 'danger');
    x.status = s; x.ap = { by: 'Kadiv HRD', at: nowISO(), catatan: note };
    K.log(x, ({ Disetujui: 'Disetujui oleh Kadiv HRD (C-01). Lanjut ke B-01: Staff HRD menyiapkan lowongan', Revisi: 'Diminta revisi oleh Kadiv HRD (C-01)', Ditolak: 'Ditolak oleh Kadiv HRD (C-01)' })[s] + (note ? ': ' + note : ''));
    K.save(); K.syncBadge();
    if (window.pushNotif) {
      const T = { Disetujui: ['Pengajuan disetujui', 'success'], Revisi: ['Pengajuan perlu direvisi', 'info'], Ditolak: ['Pengajuan ditolak', 'danger'] }[s];
      window.pushNotif({ role: 'kadiv', ic: K.STATUS[s].ic, c: T[1], t: T[0], d: `${x.id} · ${x.posisi}${note ? '. ' + note : ''}`, h: `kadiv/D01.html#detail-${x.id}` });
      if (s === 'Disetujui') window.pushNotif({ role: 'staff', ic: 'check2-circle', c: 'success', t: 'Permintaan disetujui', d: `${x.id} · ${x.posisi} dari ${ME.nama}. Siap dipersiapkan`, h: 'staff-hrd/B01.html' });
    }
    renderDetail(id); toast(`Hasil approval: ${s}`, 'success');
  }

  function cancel(id) {
    const x = K.get(id);
    if (!confirm(`Batalkan pengajuan ${x.id} (${x.posisi})? Pengajuan yang dibatalkan tidak diproses lagi.`)) return;
    x.status = 'Dibatalkan'; K.log(x, `Pengajuan dibatalkan oleh ${ME.nama}`);
    K.save(); K.syncBadge(); renderDetail(id); toast('Pengajuan dibatalkan', 'secondary');
  }

  // ---------------- 3. FORM (baru / ubah / ulang) ----------------
  let ctx = { mode: 'baru', src: null };
  const blank = () => ({ entitas: '', tipe: [], kerja: [], posisi: '', jumlah: 1, alasan: '', syarat: [], probing: [],
    alur: { form: { on: true }, tes: { on: true }, awal: { on: true, micro: false }, akhir: { on: true, micro: false } }, tesDetail: '', pdf: '', recurring: false });

  function renderForm(mode, src) {
    ctx = { mode, src };
    const v = src ? JSON.parse(JSON.stringify(src)) : blank();
    const locked = mode === 'ulang';
    const title = { baru: 'Form permintaan karyawan baru', ubah: `Revisi pengajuan ${src && src.id}`, ulang: `Ajukan lagi dari ${src && src.id}` }[mode];
    const cb = (cls, val, arr) => `<div class="form-check form-check-inline"><input class="form-check-input ${cls}" type="checkbox" id="${cls}-${val}" value="${val}" ${arr.includes(val) ? 'checked' : ''}><label class="form-check-label" for="${cls}-${val}">${val}</label></div>`;
    const note = mode === 'ubah' && src.ap ? `<div class="alert alert-${src.status === 'Revisi' ? 'info' : 'danger'}"><b>Catatan Kadiv HRD:</b> ${esc(src.ap.catatan || '-')}</div>`
      : locked ? `<div class="alert alert-secondary d-flex flex-wrap justify-content-between align-items-center gap-2"><span><i class="bi bi-lock me-2"></i>Pengajuan berulang: isian dikunci sama seperti ${src.id}. Klik Edit untuk mengubah, perubahan dicatat di riwayat.</span>
        <button type="button" class="btn btn-sm btn-outline-secondary" id="btnUnlock"><i class="bi bi-pencil me-1"></i>Edit</button></div>` : '';

    $('#formRoot').innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="${src ? '#detail-' + src.id : '#pengajuan'}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(title)}</span></div>
      ${note}
      <div class="row g-4">
        <div class="col-lg-4"><div class="card card-primary card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Identitas pengaju</h3></div>
          <div class="card-body">${kv([['Nama', esc(ME.nama)], ['Jabatan', esc(ME.jabatan)], ['Divisi', esc(ME.divisi)], ['Tanggal', fd(nowISO())]])}
            <div class="form-text mt-3">Diambil otomatis dari akun Anda.</div></div></div></div>
        <div class="col-lg-8"><fieldset id="fsMain" ${locked ? 'disabled' : ''} class="d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0">
            <div class="card-header"><h3 class="card-title">Kebutuhan SDM</h3></div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-12"><label class="form-label small fw-semibold d-block">Entitas</label>
                  ${K.ENTITAS.map(e => `<div class="form-check form-check-inline"><input class="form-check-input" type="radio" name="entitas" id="en-${e}" value="${e}" ${v.entitas === e ? 'checked' : ''}><label class="form-check-label" for="en-${e}">${e}</label></div>`).join('')}</div>
                <div class="col-md-8"><label class="form-label small fw-semibold" for="fPosisi">Posisi</label><input id="fPosisi" class="form-control" maxlength="80" value="${esc(v.posisi)}" placeholder="Contoh: Staff Penagihan"></div>
                <div class="col-md-4"><label class="form-label small fw-semibold" for="fJumlah">Jumlah kebutuhan (orang)</label><input id="fJumlah" type="number" min="1" max="99" class="form-control" value="${esc(v.jumlah)}"></div>
                <div class="col-12"><label class="form-label small fw-semibold d-block">Tipe kerja <span class="text-secondary fw-normal">(boleh lebih dari satu)</span></label>${K.TIPE.map(t => cb('f-tipe', t, v.tipe)).join('')}</div>
                <div class="col-12"><label class="form-label small fw-semibold d-block">Status kerja <span class="text-secondary fw-normal">(boleh lebih dari satu)</span></label>${K.KERJA.map(t => cb('f-kerja', t, v.kerja)).join('')}</div>
                <div class="col-12"><label class="form-label small fw-semibold" for="fAlasan">Alasan / detail kebutuhan</label><textarea id="fAlasan" class="form-control" rows="3">${esc(v.alasan)}</textarea></div>
              </div></div></div>

          <div class="card card-success card-outline mb-0">
            <div class="card-header"><h3 class="card-title">Kriteria &amp; probing</h3></div>
            <div class="card-body">
              <label class="form-label small fw-semibold" for="fSyarat">Kriteria / syarat pelamar</label>
              <textarea id="fSyarat" class="form-control mb-1" rows="5" placeholder="Satu syarat per baris">${esc(v.syarat.join('\n'))}</textarea>
              <div class="form-text mb-3">Satu syarat per baris.</div>
              <label class="form-label small fw-semibold" for="fProbing">Pertanyaan probing untuk pelamar</label>
              <textarea id="fProbing" class="form-control mb-1" rows="5" placeholder="Satu pertanyaan per baris">${esc(v.probing.join('\n'))}</textarea>
              <div class="form-text">Satu pertanyaan per baris. Dipakai Staff HRD saat probing awal (B-02).</div>
            </div></div>

          <div class="card card-info card-outline mb-0">
            <div class="card-header"><h3 class="card-title">Alur rekrutmen</h3></div>
            <div class="card-body">
              <div class="small text-secondary mb-3">Centang tahap yang dipakai. Tahap boleh dilewati jika posisi perlu penanganan cepat.</div>
              ${K.ALUR.map(a => { const s = v.alur[a.k] || { on: false };
                return `<div class="alur-step ${s.on ? 'on' : 'off'} mb-2" data-step="${a.k}"><div class="form-check"><input class="form-check-input" type="checkbox" id="al-${a.k}" ${s.on ? 'checked' : ''}><label class="form-check-label fw-semibold" for="al-${a.k}">${a.t}</label></div>
                  ${a.micro ? `<div class="form-check ms-4 mt-1"><input class="form-check-input" type="checkbox" id="mi-${a.k}" ${s.micro ? 'checked' : ''}><label class="form-check-label small" for="mi-${a.k}">Tambahkan microteaching</label></div>` : ''}</div>`; }).join('')}
              <hr>
              <label class="form-label small fw-semibold" for="fTes">Detail tes skill</label>
              <textarea id="fTes" class="form-control mb-3" rows="2" placeholder="Jenis tes, durasi, dan hal lain yang perlu diketahui Staff HRD">${esc(v.tesDetail)}</textarea>
              <label class="form-label small fw-semibold" for="fPdf">Soal tes skill (PDF)</label>
              <input id="fPdf" type="file" accept="application/pdf" class="form-control">
              <div class="form-text" id="pdfNote">${v.pdf ? `Terlampir: ${esc(v.pdf)}. Pilih file baru untuk mengganti.` : 'Opsional saat mengajukan. Staff HRD mengunduhnya di B-01 lalu mengirim ke pelamar lewat WhatsApp.'}</div>
            </div></div>

          <div class="card mb-0"><div class="card-body">
            <div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="fRecur" ${v.recurring ? 'checked' : ''}><label class="form-check-label fw-semibold" for="fRecur">Posisi ini rutin dibuka (recurring)</label></div>
            <div class="form-text">Pengajuan berulang bisa dipakai lagi dari riwayat dengan isian terkunci. Perubahan yang Anda buat dicatat di riwayat.</div>
          </div></div>
        </fieldset></div>
      </div>
      <div class="d-flex justify-content-end gap-2 mt-4">
        <a href="${src ? '#detail-' + src.id : '#pengajuan'}" class="btn btn-outline-secondary">Batal</a>
        <button type="button" class="btn btn-primary" id="btnKirim"><i class="bi bi-send me-1"></i>${mode === 'ubah' ? 'Ajukan ulang' : 'Kirim pengajuan'}</button>
      </div>`;
  }

  function collect() {
    const alur = {};
    K.ALUR.forEach(a => { alur[a.k] = a.micro ? { on: $('#al-' + a.k).checked, micro: $('#mi-' + a.k).checked } : { on: $('#al-' + a.k).checked }; });
    const f = $('#fPdf').files && $('#fPdf').files[0];
    return {
      entitas: ($('input[name=entitas]:checked') || {}).value || '',
      tipe: $$('.f-tipe:checked').map(e => e.value), kerja: $$('.f-kerja:checked').map(e => e.value),
      posisi: $('#fPosisi').value.trim(), jumlah: +$('#fJumlah').value, alasan: $('#fAlasan').value.trim(),
      syarat: lines($('#fSyarat').value), probing: lines($('#fProbing').value),
      alur, tesDetail: $('#fTes').value.trim(), pdf: f ? f.name : (ctx.src ? ctx.src.pdf : ''), recurring: $('#fRecur').checked
    };
  }
  function validate(d) {
    if (!d.entitas) return 'Pilih entitas';
    if (d.posisi.length < 2) return 'Isi posisi';
    if (!(d.jumlah >= 1)) return 'Jumlah kebutuhan minimal 1 orang';
    if (!d.tipe.length) return 'Pilih minimal satu tipe kerja';
    if (!d.kerja.length) return 'Pilih minimal satu status kerja (WFO / WFA / WFH)';
    if (d.alasan.length < 5) return 'Isi alasan kebutuhan';
    if (!d.syarat.length) return 'Isi minimal satu syarat pelamar';
    if (!Object.values(d.alur).some(s => s.on)) return 'Pilih minimal satu tahap rekrutmen';
    return '';
  }
  const changes = (a, b) => Object.keys(LABEL).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => LABEL[k]);

  function submit() {
    const d = collect(), err = validate(d);
    if (err) return toast(err, 'danger');
    const { mode, src } = ctx;
    let x;
    if (mode === 'ubah') {
      const diff = changes(src, d), prev = src.status;
      x = K.get(src.id); Object.assign(x, d); x.status = 'Menunggu Approval'; x.ap = null;
      K.log(x, `Diajukan ulang oleh ${ME.nama} setelah ${prev === 'Revisi' ? 'revisi' : 'penolakan'}. Bagian diubah: ${diff.length ? diff.join(', ') : 'tidak ada'}`);
      K.log(x, SISTEM);
    } else {
      x = { id: K.nextId(), tgl: nowISO().slice(0, 10), ...d, status: 'Menunggu Approval', ap: null, log: [] };
      if (mode === 'ulang') {
        const diff = changes(src, d); x.recurring = true;
        K.log(x, `Pengajuan berulang dibuat oleh ${ME.nama} dari ${src.id}. Bagian diubah: ${diff.length ? diff.join(', ') : 'tidak ada'}`);
      } else K.log(x, `Pengajuan dibuat oleh ${ME.nama}`);
      K.log(x, SISTEM);
      K.add(x);
    }
    K.save(); K.syncBadge();
    if (window.pushNotif) window.pushNotif({ role: 'staff', ic: 'inbox', c: 'info', t: mode === 'ubah' ? 'Pengajuan SDM diajukan ulang' : 'Pengajuan SDM baru', d: `${x.id} · ${x.posisi} dari ${ME.nama} (${ME.divisi})`, h: 'staff-hrd/B01.html' });
    toast(mode === 'ubah' ? 'Pengajuan diajukan ulang' : 'Pengajuan terkirim. Notifikasi WhatsApp dikirim ke Staff HRD, Kadiv HRD & Kepala Leap', 'success');
    location.hash = '#detail-' + x.id;
  }

  // ---------------- ROUTER (hash) ----------------
  const PRESET = { 'pengajuan-menunggu': 'Menunggu Approval', 'pengajuan-tindak': 'g:tindak', 'pengajuan-disetujui': 'Disetujui' };
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'pengajuan';
    const m = h.match(/^(detail|ubah|ulang)-(PSDM-\d+)$/);
    let key = m ? m[1] : h; const id = m ? m[2] : '', x = id ? K.get(id) : null;
    if (PRESET[h]) { F.status = PRESET[h]; key = 'pengajuan'; }
    if (key !== 'baru' && !['detail', 'ubah', 'ulang'].includes(key)) key = 'pengajuan';
    if (m && !x) key = 'pengajuan';
    if (key === 'ubah' && !K.TINDAK.includes(x.status)) key = 'detail';
    if (key === 'ulang' && x.status !== 'Disetujui') key = 'detail';
    const pane = { pengajuan: 'pengajuan', detail: 'detail', baru: 'form', ubah: 'form', ulang: 'form' }[key];
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== pane));
    $$('#d01Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'baru' ? 'baru' : 'pengajuan')));
    if (key === 'pengajuan') renderList();
    if (key === 'detail') renderDetail(id);
    if (key === 'baru') renderForm('baru', null);
    if (key === 'ubah') renderForm('ubah', x);
    if (key === 'ulang') renderForm('ulang', x);
    K.syncBadge();
    window.scrollTo(0, 0);
  }

  // ---------------- INIT ----------------
  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    const opt = (v, t) => `<option value="${v}">${t}</option>`;
    $('#fStatus').innerHTML = opt('', 'Semua status') + opt('g:tindak', 'Perlu tindakan (Revisi / Ditolak)') + Object.keys(K.STATUS).map(s => opt(s, s)).join('');
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderList(); });
    bind('#fStatus', 'change', e => { F.status = e.target.value; renderList(); });
    bind('#fFrom', 'change', e => { F.from = e.target.value; renderList(); });
    bind('#fTo', 'change', e => { F.to = e.target.value; renderList(); });
    bind('#fReset', 'click', () => {
      Object.assign(F, { q: '', status: '', from: '', to: '' });
      ['#fSearch', '#fFrom', '#fTo'].forEach(s => { const el = $(s); if (el) el.value = ''; });
      renderList();
    });
    $$('[data-filter]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); F.status = el.dataset.filter; renderList(); }));

    bind('#detailRoot', 'click', e => {
      const s = e.target.closest('[data-sim]'); if (s) return simulate(location.hash.slice(1).replace('detail-', ''), s.dataset.sim);
      const c = e.target.closest('[data-cancel]'); if (c) cancel(c.dataset.cancel);
    });
    bind('#formRoot', 'click', e => {
      if (e.target.closest('#btnKirim')) return submit();
      if (e.target.closest('#btnUnlock')) { $('#fsMain').disabled = false; e.target.closest('#btnUnlock').remove(); toast('Isian terbuka. Perubahan akan dicatat di riwayat', 'secondary'); }
    });
    bind('#formRoot', 'change', e => {
      const a = e.target.closest('[id^="al-"]'); if (!a) return;
      const st = a.closest('.alur-step'); st.classList.toggle('on', a.checked); st.classList.toggle('off', !a.checked);
    });
    window.addEventListener('hashchange', route);
    route();
  });
})();