/* assets/js/kadiv/d8.js - DATA bersama (bagian atas) + logika halaman D-08 (bagian bawah). Dashboard juga memuat file ini.
   D-08 Resign & Offboarding > verifikasi tahap 1. Role: KADIV LAIN (kepala divisi karyawan yang resign).
   Mengikuti flowchart D-08 (+ C-10, B-12), notulen poin 8:
     1. Karyawan mengajukan resign (surat resign + link delegasi & serah terima). Sistem kirim WA ke Kadiv        [I]
     2. Kadiv memeriksa kelayakan delegasi                                                                         [A]
        Tidak layak -> "Dikembalikan" ke karyawan, karyawan memperbaiki lalu mengajukan ulang
        Layak       -> Kadiv menunjuk pengganti [C] dan boleh langsung memicu permintaan SDM pengganti (-> D-01/B-01)
     3. Lanjut ke B-12 (clearance HR) dan C-10 (Kadiv HRD). Di sini hanya tampil statusnya (baca saja).
   Perlu D-01 (d1.js) dimuat lebih dulu. Semua data = CONTOH (localStorage). ID OFF-xxxx disamakan dengan b12.js. Ganti SEED dengan API. */
(function () {
  'use strict';
  const K = window.KadivStore;
  if (!K) return;
  const { nowISO } = K.util;
  const ME = K.ME;

  const NOTICE = { Tetap: 3, PBJ: 1, Freelance: 1, Magang: 1 };           // bulan (notulen poin 8)
  const TC = { Tetap: 'primary', PBJ: 'info', Freelance: 'warning', Magang: 'secondary' };
  const ST = { verif: ['Perlu diverifikasi', 'warning'], kembali: ['Dikembalikan', 'danger'], setuju: ['Lolos tahap 1', 'success'] };
  // p = tahap lanjutan setelah lolos tahap 1 (1..5); 5 = semua selesai
  const TAHAP = ['Verifikasi tahap 1 (Anda)', 'Clearance aset, seragam, ID Card, utang jam (HR, B-12)', 'Last Day & trigger IT, disetujui Kadiv HRD (C-10)', 'Exit interview & SK pemutusan / Paklaring', 'Akun Landing Page nonaktif otomatis'];
  const TEAM = ['Siti Aminah', 'Andi Prasetyo', 'Dewi Lestari', 'Hana Wijaya', 'Reza Mahendra'];   // rekan divisi (contoh)
  const TIPE_SDM = { Tetap: 'Full Time', PBJ: 'PBJ', Freelance: 'Freelance', Magang: 'Magang' };

  const dayDiff = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
  function addMonths(d, n) {
    const [y, m, t] = d.split('-').map(Number), f = new Date(Date.UTC(y, m - 1 + n, 1));
    f.setUTCDate(Math.min(t, new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate()));
    return f.toISOString().slice(0, 10);
  }
  const WA = 'Sistem mengirim notifikasi WhatsApp ke Kadiv untuk verifikasi tahap 1';
  const H0 = (aju, nama) => [[aju + 'T09:00', `${nama} mengajukan resign: surat resign & delegasi pekerjaan diunggah`], [aju + 'T09:00', WA]];

  // ---------------- SEED (CONTOH) ----------------
  const SEED = () => [
    { id: 'OFF-0009', emp: 'Hana Wijaya', jabatan: 'Staf Penagihan', divisi: ME.divisi, tipe: 'Tetap', masuk: '2024-02-12', aju: '2026-12-05', rencana: '2027-03-05',
      alasan: 'Pindah ke luar kota mengikuti keluarga.', surat: 'Surat_Resign_Hana.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-hana',
      st: 'verif', p: 0, ret: null, kep: null, hist: H0('2026-12-05', 'Hana Wijaya') },
    { id: 'OFF-0010', emp: 'Reza Mahendra', jabatan: 'Staf Verifikasi', divisi: ME.divisi, tipe: 'PBJ', masuk: '2026-03-01', aju: '2026-12-06', rencana: '2026-12-20',
      alasan: 'Tidak memperpanjang kontrak.', surat: 'Surat_Resign_Reza.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-reza',
      st: 'verif', p: 0, ret: null, kep: null, hist: H0('2026-12-06', 'Reza Mahendra') },
    { id: 'OFF-0011', emp: 'Nabila Putri', jabatan: 'Magang Finance', divisi: ME.divisi, tipe: 'Magang', masuk: '2026-08-03', aju: '2026-11-30', rencana: '2026-12-30',
      alasan: 'Masa magang selesai, kembali ke kampus.', surat: 'Surat_Pengunduran_Nabila.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-nabila',
      st: 'kembali', p: 0, kep: null, ret: { at: '2026-12-02T10:00', catatan: 'Folder delegasi belum memuat daftar tugas harian dan lokasi file rekonsiliasi. Mohon dilengkapi.' },
      hist: H0('2026-11-30', 'Nabila Putri').concat([['2026-12-02T10:00', 'Anda mengembalikan ke karyawan: delegasi belum sesuai. Sistem memberi tahu karyawan']]) },
    { id: 'OFF-0001', emp: 'Dewi Lestari', jabatan: 'Staf Kasir', divisi: ME.divisi, tipe: 'Tetap', masuk: '2024-05-06', aju: '2026-11-26', rencana: '2027-02-26',
      alasan: 'Melanjutkan studi S2 di luar kota.', surat: 'Surat_Resign_Dewi_Lestari.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-dewi',
      st: 'setuju', p: 1, ret: null, kep: { at: '2026-12-02T10:15', pengganti: 'Hana Wijaya', catatan: 'Delegasi pekerjaan sudah sesuai dan lengkap.', sdm: 'PSDM-0015' },
      hist: H0('2026-11-26', 'Dewi Lestari').concat([['2026-12-02T10:15', 'Anda menyetujui delegasi. Pengganti: Hana Wijaya. Permintaan SDM pengganti diajukan (PSDM-0015). Lanjut ke HR (B-12)']]) },
    { id: 'OFF-0003', emp: 'Siti Aminah', jabatan: 'Staf Pajak', divisi: ME.divisi, tipe: 'Tetap', masuk: '2023-01-16', aju: '2026-09-15', rencana: '2026-12-31',
      alasan: 'Pindah kerja ke perusahaan lain.', surat: 'Surat_Resign_Siti.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-siti',
      st: 'setuju', p: 2, ret: null, kep: { at: '2026-09-22T11:00', pengganti: 'Andi Prasetyo', catatan: 'Delegasi sudah lengkap.', sdm: 'PSDM-0018' },
      hist: H0('2026-09-15', 'Siti Aminah').concat([['2026-09-22T11:00', 'Anda menyetujui delegasi. Pengganti: Andi Prasetyo. Permintaan SDM pengganti diajukan (PSDM-0018). Lanjut ke HR (B-12)'], ['2026-12-04T11:00', 'HR menyatakan clearance tahap 2 lengkap (B-12)']]) },
    // Divisi lain: TIDAK boleh tampil untuk Kadiv Finance
    { id: 'OFF-0008', emp: 'Budi Santoso', jabatan: 'Staf Marketing', divisi: 'Marketing', tipe: 'Tetap', masuk: '2023-03-01', aju: '2026-09-01', rencana: '2026-12-14',
      alasan: 'Mendirikan usaha sendiri.', surat: 'Surat_Resign_Budi.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-budi',
      st: 'verif', p: 0, ret: null, kep: null, hist: H0('2026-09-01', 'Budi Santoso') }
  ];

  // ---------------- STATE ----------------
  const KEY = 'leap_kadiv_d08_v1';
  let items = null;
  try { items = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!Array.isArray(items)) items = SEED();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* abaikan */ } };
  const mine = () => items.filter(x => x.divisi === ME.divisi);
  const group = x => ({ verif: 'perlu', kembali: 'kembali', setuju: 'lanjut' }[x.st]);

  const Store = {
    ST, TC, TAHAP, TEAM, NOTICE, TIPE_SDM, group, dayDiff,
    list: () => mine().sort((a, b) => b.aju.localeCompare(a.aju)),
    get: id => mine().find(x => x.id === id),
    save,
    log(x, text) { x.hist.push([nowISO(), text]); },
    notice(x) {
      const n = NOTICE[x.tipe], min = addMonths(x.aju, n), ok = x.rencana >= min;
      return { n, min, ok, kurang: ok ? 0 : dayDiff(min, x.rencana), sisa: dayDiff(x.rencana, nowISO().slice(0, 10)) };
    },
    counts() {
      const l = mine(), c = g => l.filter(x => group(x) === g).length;
      return { perlu: c('perlu'), kembali: c('kembali'), lanjut: c('lanjut'), total: l.length };
    },
    // angka di menu sidebar = resign yang menunggu verifikasi Kadiv
    syncBadge() { if (window.setNavBadge) window.setNavBadge('D08.html', Store.counts().perlu); },
    reset() { items = SEED(); save(); }
  };
  window.ResignStore = Store;
})();

/* ================= D-08 (halaman Resign Bawahan) ================= */
(function () {
  'use strict';
  const K = window.KadivStore, S = window.ResignStore;
  if (!K || !S) return;
  const { $, $$, esc, fd, ft, kv, toast, nowISO } = K.util;
  if (!$('#d08Tabs')) return;   // file ini juga dimuat dashboard (hanya butuh data)
  const ME = K.ME;
  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(S.ST[x.st][0], S.ST[x.st][1]);
  const tipeBadge = x => badge(x.tipe, S.TC[x.tipe]);
  const noticeBadge = n => badge(n.ok ? 'Sesuai notice' : `Kurang ${n.kurang} hari`, n.ok ? 'success' : 'warning');
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const curId = () => (location.hash.match(/^#detail-(OFF-\d+)$/) || [])[1] || '';

  // ---------------- 1. DAFTAR ----------------
  const F = { tab: 'perlu' };
  const TABS = ['perlu', 'kembali', 'lanjut'];
  const box = (t, i, c, n, tab) => `<div class="col-6 col-xl-3"><a href="#${tab}" class="info-box mb-0 text-reset text-decoration-none ${F.tab === tab ? 'active-filter' : ''}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderList() {
    const c = S.counts();
    $('#boxes').innerHTML = box('Perlu saya verifikasi', 'person-check', 'warning', c.perlu, 'perlu')
      + box('Dikembalikan ke karyawan', 'arrow-return-left', 'danger', c.kembali, 'kembali')
      + box('Lolos tahap 1, lanjut', 'arrow-right-circle', 'success', c.lanjut, 'lanjut')
      + box('Total bawahan resign', 'person-dash', 'primary', c.total, 'lanjut');
    $('#tabPerluBadge').textContent = c.perlu; $('#tabPerluBadge').classList.toggle('d-none', !c.perlu);
    $$('#d08Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    const rows = S.list().filter(x => S.group(x) === F.tab);
    $('#listTitle').textContent = { perlu: 'Resign menunggu verifikasi delegasi Anda', kembali: 'Dikembalikan, menunggu karyawan memperbaiki', lanjut: 'Lolos tahap 1, diproses HR & Kadiv HRD' }[F.tab];
    $('#countInfo').textContent = `${rows.length} pengajuan`;
    $('#tbody').innerHTML = rows.length ? rows.map(x => {
      const n = S.notice(x);
      const sub = x.st === 'setuju' ? `<div class="small text-secondary mt-1">${esc(S.TAHAP[Math.min(x.p, 4)])}</div>` : '';
      return `<tr>
        <td class="fw-semibold text-nowrap">${x.id}</td>
        <td><div class="fw-semibold">${esc(x.emp)}</div><div class="small text-secondary">${esc(x.jabatan)}</div></td>
        <td>${tipeBadge(x)}<div class="small text-secondary">Notice ${n.n} bulan</div></td>
        <td class="text-nowrap">${fd(x.aju)}</td>
        <td><div class="text-nowrap fw-semibold">${fd(x.rencana)}</div>${noticeBadge(n)}</td>
        <td>${stBadge(x)}${sub}</td>
        <td class="text-end"><a href="#detail-${x.id}" class="btn btn-sm ${F.tab === 'perlu' ? 'btn-primary' : 'btn-outline-primary'}">${F.tab === 'perlu' ? 'Periksa' : 'Lihat'}</a></td>
      </tr>`; }).join('') : `<tr><td colspan="7" class="text-center text-secondary py-4">${{ perlu: 'Tidak ada resign yang menunggu verifikasi Anda.', kembali: 'Tidak ada pengajuan yang dikembalikan.', lanjut: 'Belum ada resign yang lolos tahap 1.' }[F.tab]}</td></tr>`;
    S.syncBadge();
  }

  // ---------------- 2. DETAIL ----------------
  function panelKeputusan(x) {
    if (x.st === 'verif') return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan verifikasi tahap 1</h3></div><div class="card-body">
      <div class="small text-secondary mb-3">Periksa folder / spreadsheet delegasi di atas, lalu tentukan apakah delegasi pekerjaan sudah layak.</div>
      <div class="fw-semibold small mb-1">Delegasi pekerjaan layak?</div>
      <div class="mb-3">
        <div class="form-check form-check-inline"><input class="form-check-input" type="radio" name="layak" id="ly-ya" value="ya"><label class="form-check-label" for="ly-ya">Ya, layak</label></div>
        <div class="form-check form-check-inline"><input class="form-check-input" type="radio" name="layak" id="ly-tidak" value="tidak"><label class="form-check-label" for="ly-tidak">Tidak, kembalikan</label></div></div>
      <div id="boxYa" class="d-none mb-3">
        <label class="form-label small fw-semibold" for="inPengganti">Pengganti delegasi pekerjaan</label>
        <select id="inPengganti" class="form-select mb-3"><option value="">Pilih rekan divisi</option>${S.TEAM.filter(n => n !== x.emp).map(n => `<option>${esc(n)}</option>`).join('')}</select>
        <div class="form-check"><input class="form-check-input" type="checkbox" id="inSdm" checked><label class="form-check-label" for="inSdm">Ajukan permintaan SDM pengganti untuk posisi <b>${esc(x.jabatan)}</b> (masuk ke D-01)</label></div></div>
      <label class="form-label small fw-semibold" for="inCat" id="lbCat">Catatan</label>
      <textarea id="inCat" class="form-control" rows="3" placeholder="Opsional jika layak. Wajib diisi jika dikembalikan: jelaskan apa yang kurang."></textarea>
      <div class="d-flex flex-wrap gap-2 mt-3">
        <button type="button" class="btn btn-success d-none" data-act="approve"><i class="bi bi-check2 me-1"></i>Setujui &amp; lanjutkan ke HR</button>
        <button type="button" class="btn btn-outline-danger d-none" data-act="return"><i class="bi bi-arrow-return-left me-1"></i>Kembalikan ke karyawan</button></div>
      <div class="form-text">Dikembalikan bukan berarti ditolak: karyawan memperbaiki delegasi lalu mengajukan ulang.</div></div></div>`;
    if (x.st === 'kembali') return `<div class="card card-danger card-outline mb-0"><div class="card-header"><h3 class="card-title">Dikembalikan ke karyawan</h3></div><div class="card-body">
      <div class="small text-secondary mb-1">${ft(x.ret.at)}</div><div style="white-space:pre-wrap">${esc(x.ret.catatan)}</div>
      <div class="rule-box mt-3 border rounded-3 p-3"><div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi (hanya demo)</div>
        <div class="small text-secondary mb-2">Di sistem asli karyawan mengajukan ulang lewat LP. Tombol ini hanya untuk mencoba tampilannya.</div>
        <button type="button" class="btn btn-sm btn-outline-primary" data-act="simUlang">Karyawan mengajukan ulang</button></div></div></div>`;
    const k = x.kep;
    return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Anda</h3></div><div class="card-body">
      ${kv([['Hasil', badge('Delegasi layak', 'success')], ['Tanggal', ft(k.at)], ['Pengganti delegasi', esc(k.pengganti)], ['Catatan', esc(k.catatan || '-')],
        ['SDM pengganti', k.sdm ? `<a href="D01.html#detail-${k.sdm}">${k.sdm}</a>` : '<span class="text-secondary">Tidak diajukan</span>']])}
      <div class="form-text mt-2">Sudah disetujui, jadi tidak bisa diubah. Tahap selanjutnya ditangani HR dan Kadiv HRD.</div></div></div>`;
  }
  function panelProgress(x) {
    if (x.st !== 'setuju') return '';
    return `<div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Progres offboarding (hanya dilihat)</h3></div><div class="card-body"><ul class="list-unstyled mb-0">
      ${S.TAHAP.map((t, i) => { const on = i < x.p, cur = i === x.p;
        return `<li class="d-flex gap-2 py-2 border-bottom"><i class="bi ${on ? 'bi-check-circle-fill text-success' : cur ? 'bi-arrow-right-circle-fill text-primary' : 'bi-circle text-secondary'} mt-1"></i>
          <div class="${on || cur ? '' : 'text-secondary'}">${t}${cur ? ' <span class="badge text-bg-primary">sedang berjalan</span>' : ''}</div></li>`; }).join('')}</ul></div></div>`;
  }
  function renderDetail(id) {
    const x = S.get(id), root = $('#detailRoot');
    if (!x) { root.innerHTML = '<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="#perlu">Kembali ke daftar</a></div>'; return; }
    const n = S.notice(x), g = S.group(x);
    const bn = { perlu: ['warning', 'person-check', 'Karyawan mengajukan resign. Periksa kelayakan delegasi pekerjaan, lalu setujui atau kembalikan.'],
      kembali: ['danger', 'arrow-return-left', 'Anda sudah mengembalikan pengajuan ini. Menunggu karyawan memperbaiki delegasi.'],
      lanjut: ['success', 'check2-circle', 'Anda sudah menyetujui. Pengajuan diproses HR (B-12) dan Kadiv HRD (C-10).'] }[g];
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="#${g}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(x.emp)}</span> ${tipeBadge(x)} ${stBadge(x)} <span class="small text-secondary">${x.id}</span></div>
      <div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Data karyawan</h3></div><div class="card-body">
            ${kv([['Nama', esc(x.emp)], ['Posisi', esc(x.jabatan)], ['Divisi', esc(x.divisi)], ['Status kerja', tipeBadge(x)], ['Tanggal masuk', fd(x.masuk)]])}</div></div>
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Notice period</h3></div><div class="card-body">
            ${kv([['Ketentuan', `${n.n} bulan (${esc(x.tipe)})`], ['Diajukan', fd(x.aju)], ['Last day paling cepat', fd(n.min)], ['Rencana last day', `<b>${fd(x.rencana)}</b>`],
              ['Penilaian', noticeBadge(n)], ['Sisa waktu', n.sisa >= 0 ? `${n.sisa} hari lagi` : `lewat ${-n.sisa} hari`]])}
            ${n.ok ? '' : '<div class="form-text mt-2">Rencana last day lebih awal dari ketentuan. Pertimbangkan dalam menilai kelayakan delegasi; HR yang menetapkan Last Day resmi.</div>'}</div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div><div class="card-body"><ul class="tl">${x.hist.slice().reverse().map(([t, s]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(s)}</li>`).join('')}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-danger card-outline mb-0"><div class="card-header"><h3 class="card-title">Pengajuan &amp; berkas</h3></div><div class="card-body">
            ${kv([['Alasan resign', esc(x.alasan)], ['Surat resign', `<i class="bi bi-paperclip"></i> ${esc(x.surat)}`],
              ['Delegasi &amp; serah terima', `<a href="${esc(x.delegasi)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-link-45deg"></i> Buka folder / spreadsheet</a>`]])}</div></div>
          ${panelKeputusan(x)}
          ${panelProgress(x)}
        </div>
      </div>`;
  }

  // ---------------- AKSI ----------------
  function approve(id) {
    const x = S.get(id); if (!x || x.st !== 'verif') return;
    const peng = $('#inPengganti').value, cat = $('#inCat').value.trim(), sdm = $('#inSdm').checked;
    if (!peng) { $('#inPengganti').classList.add('is-invalid'); return toast('Pilih pengganti delegasi', 'danger'); }
    let sdmId = '';
    if (sdm) {
      sdmId = K.nextId();
      const s = { id: sdmId, tgl: nowISO().slice(0, 10), entitas: 'MIM', tipe: [S.TIPE_SDM[x.tipe]], kerja: ['WFO'], posisi: x.jabatan, jumlah: 1,
        alasan: `Pengganti ${x.emp} yang resign (${x.id}).`, syarat: ['Menyesuaikan kebutuhan posisi ' + x.jabatan], probing: [],
        alur: { form: { on: true }, tes: { on: false }, awal: { on: true, micro: false }, akhir: { on: true, micro: false } },
        tesDetail: '', pdf: '', recurring: false, status: 'Menunggu Approval', ap: null, log: [] };
      K.log(s, `Pengajuan dibuat otomatis dari D-08 (${x.id}) oleh ${ME.nama}. Mohon lengkapi syarat dan entitas bila perlu`);
      K.add(s);
    }
    x.st = 'setuju'; x.p = 1; x.kep = { at: nowISO(), pengganti: peng, catatan: cat, sdm: sdmId };
    S.log(x, `Anda menyetujui delegasi. Pengganti: ${peng}.${sdmId ? ` Permintaan SDM pengganti diajukan (${sdmId}).` : ''} Lanjut ke HR (B-12)`);
    S.save(); S.syncBadge(); K.syncBadge();
    notify('staff-hrd', 'person-dash', 'info', 'Resign lolos verifikasi tahap 1', `${x.emp} · ${x.jabatan}. Siap clearance tahap 2`, 'staff-hrd/B12.html#detail-' + x.id);
    notify('kadiv', 'check2-circle', 'success', 'Resign disetujui, lanjut ke HR', `${x.emp} · ${x.id}`, 'kadiv/D08.html#detail-' + x.id);
    renderDetail(id); toast('Disetujui. Diteruskan ke Staff HRD' + (sdmId ? ` dan ${sdmId} diajukan` : ''), 'success'); window.scrollTo(0, 0);
  }
  function giveBack(id) {
    const x = S.get(id), cat = $('#inCat').value.trim(); if (!x || x.st !== 'verif') return;
    if (cat.length < 10) { $('#inCat').classList.add('is-invalid'); return toast('Tulis catatan minimal 10 karakter: apa yang kurang dari delegasi', 'danger'); }
    x.st = 'kembali'; x.ret = { at: nowISO(), catatan: cat };
    S.log(x, `Anda mengembalikan ke karyawan: ${cat}. Sistem memberi tahu karyawan`);
    S.save(); S.syncBadge();
    notify('karyawan', 'arrow-return-left', 'warning', 'Resign dikembalikan', `${x.id} · perbaiki delegasi lalu ajukan ulang`, 'index.html');
    renderDetail(id); toast('Dikembalikan. Karyawan diminta memperbaiki delegasi', 'secondary'); window.scrollTo(0, 0);
  }
  function simUlang(id) {
    const x = S.get(id); if (!x || x.st !== 'kembali') return;
    x.st = 'verif'; x.ret = null;
    S.log(x, `${x.emp} memperbaiki delegasi dan mengajukan ulang. ${'Sistem mengirim notifikasi WhatsApp ke Kadiv untuk verifikasi tahap 1'}`);
    S.save(); S.syncBadge();
    notify('kadiv', 'inbox', 'info', 'Resign diajukan ulang', `${x.emp} · ${x.id}. Verifikasi delegasi`, 'kadiv/D08.html#detail-' + x.id);
    renderDetail(id); toast('Karyawan mengajukan ulang (simulasi)', 'success');
  }

  // ---------------- ROUTER (hash) ----------------
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^detail-(OFF-\d+)$/);
    const id = m && S.get(m[1]) ? m[1] : '';
    F.tab = TABS.includes(h) ? h : (F.tab || 'perlu');
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (id ? 'detail' : 'daftar')));
    if (id) renderDetail(id); else renderList();
    window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = $('#detailRoot');
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      ({ approve, return: giveBack, simUlang })[b.dataset.act](curId());
    });
    root.addEventListener('change', e => {
      if (e.target.name !== 'layak') return;
      const ya = e.target.value === 'ya';
      $('#boxYa').classList.toggle('d-none', !ya);
      $('[data-act=approve]').classList.toggle('d-none', !ya);
      $('[data-act=return]').classList.toggle('d-none', ya);
      $('#lbCat').textContent = ya ? 'Catatan (opsional)' : 'Catatan untuk karyawan (wajib): apa yang kurang dari delegasi';
    });
    root.addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('hashchange', route);
    route();
  });
})();