/* =========================================================
   D-02 Seleksi Pelamar Divisi - role Kadiv Lain (AdminLTE 4)
   Mengikuti flowchart D-02 (+ A-12 dan C-02):
     1. Kadiv menerima notifikasi penugasan PIC
     2. Di-assign sebagai PIC? Ya -> isi catatan tahap miliknya (auto-save), tandai selesai
                                 Tidak -> langsung ke langkah 3
     3. Kadiv menerima hasil seleksi & meninjau catatan pelamar divisinya
     4. Kadiv memberi MASUKAN keputusan ke Kadiv HRD (C). Penentu akhir hanya HR.
   Hanya pelamar divisinya yang tampil. Data sensitif (kesehatan, medsos, psikotes) tidak ditampilkan.
   Semua data = CONTOH. Ganti SEED / PELAMAR dengan data asli (API).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const hm = d => d.slice(11, 16);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

  // Akun Kadiv: ikut KadivStore (d1.js) kalau dimuat, supaya sama di semua halaman Kadiv
  const ACC = (window.KadivStore && window.KadivStore.ME) || { nama: 'Jennie', divisi: 'Finance' };
  const ME = ACC.nama;
  const DIVISI = ACC.divisi;
  const STAGES = ['Probing', 'Tes Skill', 'Interview Awal', 'Interview Akhir'];

  // ---------------- DATA CONTOH ----------------
  const LOW = {
    'PSDM-0010': { posisi: 'Staff Pajak', divisi: 'Finance' },
    'PSDM-0018': { posisi: 'Staff Kasir', divisi: 'Finance' },
    'PSDM-0015': { posisi: 'Staff Penagihan', divisi: 'Finance' },
    'PSDM-0009': { posisi: 'Admin Jaringan', divisi: 'General Affair' }   // divisi lain: tidak boleh tampil
  };
  const DRIVE = { 'PSDM-0010': 'https://drive.google.com/drive/folders/pajak-0010', 'PSDM-0018': 'https://drive.google.com/drive/folders/kasir-0018', 'PSDM-0015': 'https://drive.google.com/drive/folders/penagihan-0015', 'PSDM-0009': 'https://drive.google.com/drive/folders/jaringan-0009' };
  // [id, lowongan, nama, tgl melamar, domisili, pendidikan, pengalaman, aplikasi, paling cepat mulai]
  const PELAMAR = [
    ['PSDM-0010-0', 'PSDM-0010', 'Martin', '2026-11-09', 'Surabaya', 'S1 Akuntansi', '2 tahun sebagai staf pajak', 'PPh 21/23, e-Faktur, Accurate', '2026-12-01'],
    ['PSDM-0010-1', 'PSDM-0010', 'Jiwoo', '2026-11-09', 'Sidoarjo', 'D3 Perpajakan', '1 tahun sebagai tax assistant', 'PPN, e-Bupot, Excel menengah', '2026-12-15'],
    ['PSDM-0010-2', 'PSDM-0010', 'Ruka', '2026-11-10', 'Gresik', 'S1 Akuntansi', '3 tahun di KAP', 'PPh badan, rekonsiliasi fiskal, Zahir', '2026-11-30'],
    ['PSDM-0018-0', 'PSDM-0018', 'Dewi Anggraeni', '2026-11-25', 'Surabaya', 'SMK Akuntansi', '2 tahun kasir minimarket', 'Aplikasi kasir, Excel dasar', '2026-12-01'],
    ['PSDM-0018-1', 'PSDM-0018', 'Bima Saputra', '2026-11-25', 'Sidoarjo', 'SMA', '1 tahun kasir kafe', 'Aplikasi kasir', '2026-12-05'],
    ['PSDM-0018-2', 'PSDM-0018', 'Fajar Nugroho', '2026-11-26', 'Surabaya', 'SMK Akuntansi', '1 tahun kasir toko bangunan', 'Aplikasi kasir, Excel dasar', '2026-12-03'],
    ['PSDM-0018-3', 'PSDM-0018', 'Putri Maharani', '2026-11-26', 'Gresik', 'D3 Akuntansi', '6 bulan admin keuangan', 'Excel menengah, Accurate', '2026-12-10'],
    ['PSDM-0015-0', 'PSDM-0015', 'Salsa Rahma', '2026-11-24', 'Surabaya', 'D3 Akuntansi', '1 tahun admin penagihan', 'Excel menengah, Google Sheets', '2026-12-08'],
    ['PSDM-0015-1', 'PSDM-0015', 'Rizal Firmansyah', '2026-11-24', 'Sidoarjo', 'S1 Manajemen Keuangan', '2 tahun collection officer', 'Excel, aplikasi penagihan', '2026-12-01'],
    ['PSDM-0015-2', 'PSDM-0015', 'Nadia Putri', '2026-11-25', 'Surabaya', 'S1 Akuntansi', '3 tahun di bagian piutang', 'Accurate, Excel lanjutan', '2026-12-15'],
    ['PSDM-0009-0', 'PSDM-0009', 'Carmen', '2026-11-02', 'Surabaya', 'D3 Teknik Informatika', '2 tahun sebagai teknisi jaringan', 'Mikrotik, LAN/WAN', '2026-12-01']
  ].map(([id, low, nama, tgl, domisili, pend, peng, skill, mulai]) => ({ id, low, nama, tgl, domisili, pend, peng, skill, mulai }));

  // s = 4 tahap [pic, selesai pada, catatan]; m = masukan Kadiv; h = keputusan akhir HRD
  const T = (pic, done, note) => ({ pic, done: done || null, note: note || '' });
  const SEED = {
    'PSDM-0010-0': { s: [T('Karina', '2026-11-12T10:00', 'Jawaban probing runtut, paham PPh 21/23.'), T('Karina', '2026-11-14T15:00', 'Tes skill pajak: nilai 80.'), T(ME), T('Kadiv HRD')], m: null, h: null },
    'PSDM-0010-1': { s: [T('Karina', '2026-11-12T11:00', 'Probing lancar, pengalaman masih level asisten.'), T('Karina', '2026-11-14T16:00', 'Tes skill: nilai 72.'), T('Winter', '2026-11-18T11:00', 'Komunikasi baik, perlu pendampingan untuk pajak badan.'), T('Kadiv HRD', '2026-11-20T10:00', 'Lanjut ke tahap keputusan.')], m: null, h: null },
    'PSDM-0010-2': { s: [T('Karina', '2026-11-12T11:18', 'Sangat relevan, pernah menangani banyak klien.'), T('Karina', '2026-11-14T16:30', 'Tes skill: nilai 90.'), T(ME, '2026-11-19T13:30', 'Menguasai pajak badan dan rekonsiliasi fiskal. Cocok untuk kebutuhan tim Finance.'), T('Kadiv HRD', '2026-11-21T10:00', 'Siap diputuskan.')],
      m: { rek: 'Direkomendasikan', fit: 'Sangat sesuai', alasan: 'Pengalaman KAP 3 tahun, langsung bisa menangani pelaporan bulanan tanpa pendampingan.', at: '2026-11-22T09:00' }, h: null },
    'PSDM-0018-0': { s: [T('Karina', '2026-11-26T10:00', 'Probing baik, teliti soal kas.'), T('Karina', '2026-11-26T14:00', 'Tes hitung kas: tanpa selisih.'), T(ME, '2026-11-27T11:00', 'Sopan, cekatan, pengalaman kasir sesuai.'), T('Kadiv HRD', '2026-11-28T10:00', 'Disetujui lanjut.')],
      m: { rek: 'Direkomendasikan', fit: 'Sesuai', alasan: 'Teliti dan berpengalaman, cocok untuk pengganti kasir.', at: '2026-11-29T09:00' }, h: { res: 'Diterima', at: '2026-11-30T14:00' } },
    'PSDM-0018-1': { s: [T('Karina', '2026-11-26T10:30', 'Pengalaman terbatas.'), T('Karina', '2026-11-26T14:30', 'Tes hitung kas: 2 selisih.'), T('Winter', '2026-11-27T11:30', 'Kurang teliti saat simulasi transaksi.'), T('Kadiv HRD', '2026-11-28T11:00', 'Belum memenuhi kebutuhan.')],
      m: { rek: 'Tidak direkomendasikan', fit: 'Kurang sesuai', alasan: 'Ketelitian belum memadai untuk memegang uang tunai.', at: '2026-11-29T09:30' }, h: { res: 'Ditolak', at: '2026-11-30T14:05' } },
    'PSDM-0018-2': { s: [T('Karina', '2026-11-27T10:00', 'Probing cukup baik.'), T('Karina', '2026-11-27T14:00', 'Tes hitung kas: 1 selisih kecil.'), T('Winter', '2026-11-28T11:00', 'Ramah, perlu latihan ketelitian.'), T('Kadiv HRD', '2026-11-29T10:00', 'Lanjut ke tahap keputusan.')],
      m: { rek: 'Dipertimbangkan', fit: 'Cukup sesuai', alasan: 'Sikap baik, tapi ketelitian masih perlu dipantau selama probation.', at: '2026-12-01T09:00' }, h: null },
    'PSDM-0018-3': { s: [T('Karina', '2026-11-27T10:30', 'Latar belakang akuntansi baik.'), T('Karina', '2026-11-27T14:30', 'Tes hitung kas: nilai 85.'), T(ME, '2026-11-28T13:00', 'Paham pencatatan, tetapi belum pernah memegang kas langsung.'), T('Kadiv HRD', '2026-11-29T11:00', 'Siap diputuskan.')],
      m: { rek: 'Dipertimbangkan', fit: 'Cukup sesuai', alasan: 'Cocok untuk admin keuangan, kurang pas untuk posisi kasir.', at: '2026-11-30T09:00' }, h: { res: 'Ditolak', at: '2026-12-02T10:00' } },
    'PSDM-0015-0': { s: [T('Karina', '2026-11-28T10:00', 'Probing lancar, pengalaman penagihan siswa.'), T('Karina', '2026-11-28T15:00', 'Tes skill: nilai 78.'), T('Winter'), T('Kadiv HRD')], m: null, h: null },
    'PSDM-0015-1': { s: [T('Karina', '2026-11-28T10:30', 'Pengalaman collection kuat.'), T('Karina', '2026-11-28T15:30', 'Tes skill: nilai 88.'), T(ME, null, 'Komunikasi tegas tapi sopan. Perlu dicek cara menghadapi orang tua yang menunggak.'), T('Kadiv HRD')], m: null, h: null },
    'PSDM-0015-2': { s: [T('Karina', '2026-11-28T11:00', 'Sangat paham alur piutang.'), T('Karina', '2026-11-28T16:00', 'Tes skill: nilai 92.'), T('Winter', '2026-12-01T11:00', 'Matang dan komunikatif.'), T('Kadiv HRD', '2026-12-03T10:00', 'Hasil seleksi lengkap, menunggu masukan divisi.')], m: null, h: null },
    'PSDM-0009-0': { s: [T('Winter', '2026-11-03T10:00', 'Sertifikat MTCNA terlampir.'), T('Winter'), T('Giselle'), T('Kadiv HRD')], m: null, h: null }
  };

  // ---------------- STATE (localStorage, opsional) ----------------
  const KEY = 'leap_d02_state_v2';
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  const S = {};
  PELAMAR.forEach(p => { S[p.id] = raw && raw[p.id] ? raw[p.id] : JSON.parse(JSON.stringify(SEED[p.id])); });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

  const MINE = PELAMAR.filter(p => LOW[p.low].divisi === DIVISI);   // hanya divisi sendiri
  const byId = id => MINE.find(p => p.id === id);
  const allDone = p => S[p.id].s.every(x => x.done);
  const isPic = p => S[p.id].s.some(x => x.pic === ME);

  // Status dari sudut pandang Kadiv
  function stat(p) {
    const s = S[p.id];
    if (s.h) return 'final';
    if (s.s.some(x => x.pic === ME && !x.done)) return 'pic';
    if (s.m) return 'terkirim';
    if (allDone(p)) return 'tunggu';
    return 'proses';
  }
  const ST = { pic: ['Catatan PIC belum diisi', 'warning'], tunggu: ['Menunggu masukan divisi', 'info'], terkirim: ['Masukan terkirim', 'primary'], proses: ['Seleksi berjalan', 'secondary'] };
  function badge(p) {
    const k = stat(p), h = S[p.id].h;
    if (k === 'final') return `<span class="badge rounded-pill text-bg-${h.res === 'Diterima' ? 'success' : 'danger'}">${h.res} HRD</span>`;
    return `<span class="badge rounded-pill text-bg-${ST[k][1]}">${ST[k][0]}</span>`;
  }
  const curStage = p => { const s = S[p.id]; if (s.h) return 'Selesai'; const i = s.s.findIndex(x => !x.done); return i < 0 ? 'Menunggu keputusan HRD' : STAGES[i]; };
  const REK = { 'Direkomendasikan': 'success', 'Dipertimbangkan': 'warning', 'Tidak direkomendasikan': 'danger' };

  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
  }
  const indicator = (t) => t ? `<span class="text-secondary"><i class="bi bi-cloud-check me-1"></i>Tersimpan otomatis · ${hm(t)}</span>` : '<span class="text-secondary">Auto-save aktif</span>';

  // ---------------- 1. DAFTAR ----------------
  const F = { q: '', st: '', low: '' };
  function inFilter(p) {
    const q = F.q.toLowerCase();
    return (!F.st || stat(p) === F.st) && (!F.low || p.low === F.low) &&
      (!q || [p.nama, LOW[p.low].posisi, p.low].join(' ').toLowerCase().includes(q));
  }
  function renderList() {
    const c = k => MINE.filter(p => stat(p) === k).length;
    $('#cPic').textContent = c('pic'); $('#cTunggu').textContent = c('tunggu');
    $('#cKirim').textContent = c('terkirim'); $('#cFinal').textContent = c('final');
    $$('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === F.st && F.st !== ''));
    const rows = MINE.filter(inFilter).sort((a, b) => b.tgl.localeCompare(a.tgl));
    $('#countInfo').textContent = `${rows.length} dari ${MINE.length} pelamar`;
    $('#tbody').innerHTML = rows.length ? rows.map(p => {
      const k = stat(p), s = S[p.id];
      const btn = k === 'pic' ? 'Isi catatan' : k === 'tunggu' ? 'Beri masukan' : 'Detail';
      return `<tr>
        <td><div class="fw-semibold">${esc(p.nama)}</div><div class="small text-secondary">Melamar ${fd(p.tgl)}</div></td>
        <td>${esc(LOW[p.low].posisi)}<div class="small text-secondary">${p.low}</div></td>
        <td>${curStage(p)}</td>
        <td>${isPic(p) ? '<span class="badge text-bg-primary">PIC penilai</span>' : '<span class="badge text-bg-secondary">Pemberi masukan</span>'}</td>
        <td>${badge(p)}${s.m ? `<div class="small text-secondary mt-1">Masukan: ${s.m.rek}</div>` : ''}</td>
        <td class="text-end"><a href="#detail-${p.id}" class="btn btn-sm ${k === 'pic' || k === 'tunggu' ? 'btn-primary' : 'btn-outline-primary'}">${btn}</a></td>
      </tr>`; }).join('') : '<tr><td colspan="6" class="text-center text-secondary py-4">Tidak ada pelamar yang cocok dengan filter.</td></tr>';
    if (window.setNavBadge) window.setNavBadge('D02.html', c('pic') + c('tunggu'));
  }

  // ---------------- 2. DETAIL ----------------
  const BANNER = {
    pic: ['warning', 'person-check', 'Ditugaskan sebagai PIC penilai. Isi catatan tahap ini, lalu tandai selesai.'],
    tunggu: ['info', 'inbox', 'Hasil seleksi siap ditinjau. Silakan beri masukan keputusan ke Kadiv HRD.'],
    terkirim: ['primary', 'send-check', 'Masukan sudah terkirim. Masih bisa diperbarui sampai HRD memutuskan.'],
    proses: ['secondary', 'hourglass-split', 'Seleksi masih berjalan. Masukan bisa dikirim setelah semua tahap selesai.']
  };
  function stageBlock(p, i) {
    const x = S[p.id].s[i], mine = x.pic === ME, locked = !!S[p.id].h, edit = mine && !x.done && !locked;
    const bd = x.done ? `<span class="badge text-bg-success">Selesai · ${fd(x.done)}</span>` : mine ? '<span class="badge text-bg-warning">Perlu diisi PIC</span>' : '<span class="badge text-bg-secondary">Belum selesai</span>';
    const body = edit
      ? `<textarea class="form-control" rows="3" data-note="${i}" placeholder="Catat hasil tahap ${STAGES[i]}...">${esc(x.note)}</textarea>
         <div class="d-flex justify-content-between align-items-center mt-2"><span class="small" id="save${i}">${indicator(null)}</span>
         <button type="button" class="btn btn-sm btn-success" data-done="${i}"><i class="bi bi-check2 me-1"></i>Tandai tahap selesai</button></div>`
      : x.note ? `<div class="small" style="white-space:pre-wrap">${esc(x.note)}</div>` : '<span class="text-secondary small">Belum ada catatan.</span>';
    return `<div class="border rounded-3 p-3 mb-3">
      <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
        <div><b>${i + 1}. ${STAGES[i]}</b><div class="small text-secondary">PIC: ${esc(x.pic)}</div></div>${bd}</div>${body}</div>`;
  }
  function inputPanel(p) {
    const s = S[p.id], m = s.m;
    const ro = m ? `<div class="border rounded-3 p-3 mb-3"><span class="badge text-bg-${REK[m.rek]}">${m.rek}</span> <span class="small text-secondary ms-1">Kesesuaian: ${m.fit} · ${ft(m.at)}</span><div class="small mt-2" style="white-space:pre-wrap">${esc(m.alasan)}</div></div>` : '';
    if (s.h) return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Masukan untuk Kadiv HRD</h3></div><div class="card-body">${ro || '<div class="text-secondary small">Tidak ada masukan yang dikirim.</div>'}<div class="form-text">Sudah diputuskan HRD, jadi masukan tidak bisa diubah.</div></div></div>`;
    if (!allDone(p)) {
      const pend = s.s.findIndex(x => x.pic === ME && !x.done);
      return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Masukan untuk Kadiv HRD</h3></div><div class="card-body"><div class="alert alert-secondary mb-0">${pend >= 0 ? `Isi dan tandai selesai tahap <b>${STAGES[pend]}</b> dulu. ` : ''}Masukan bisa dikirim setelah semua tahap seleksi selesai.</div></div></div>`;
    }
    const radio = ['Direkomendasikan', 'Dipertimbangkan', 'Tidak direkomendasikan'].map((r, i) =>
      `<div class="form-check"><input class="form-check-input" type="radio" name="rek" id="rek${i}" value="${r}" ${m && m.rek === r ? 'checked' : ''}><label class="form-check-label" for="rek${i}">${r}</label></div>`).join('');
    const fit = ['Sangat sesuai', 'Sesuai', 'Cukup sesuai', 'Kurang sesuai'].map(f => `<option ${m && m.fit === f ? 'selected' : ''}>${f}</option>`).join('');
    return `<div class="card card-success card-outline mb-0">
      <div class="card-header"><h3 class="card-title">Masukan untuk Kadiv HRD</h3></div>
      <div class="card-body">
        <div class="small text-secondary mb-3">Ini masukan, bukan keputusan. Penentu akhir penerimaan hanya Kadiv HRD.${m ? ` Terakhir dikirim ${ft(m.at)}.` : ''}</div>
        <div class="fw-semibold small mb-1">Rekomendasi</div><div class="mb-3">${radio}</div>
        <label class="form-label small fw-semibold" for="inFit">Kesesuaian kandidat dengan divisi</label>
        <select id="inFit" class="form-select mb-3">${fit}</select>
        <label class="form-label small fw-semibold" for="inAlasan">Alasan / pertimbangan</label>
        <textarea id="inAlasan" class="form-control" rows="3" placeholder="Tuliskan pertimbangan untuk Kadiv HRD">${m ? esc(m.alasan) : ''}</textarea>
        <button type="button" class="btn btn-primary mt-3" data-send><i class="bi bi-send me-1"></i>${m ? 'Perbarui masukan' : 'Kirim masukan'}</button>
      </div></div>`;
  }
  let curId = '', timer = null;
  function renderDetail(id) {
    const p = byId(id), root = $('#detailRoot'), l = LOW[p.low], s = S[id], k = stat(p), drv = DRIVE[p.low];
    const bn = s.h ? [s.h.res === 'Diterima' ? 'success' : 'danger', s.h.res === 'Diterima' ? 'check-circle' : 'x-circle', `Keputusan akhir HRD: <b>${s.h.res}</b> · ${ft(s.h.at)}. Halaman ini hanya bisa dibaca.`] : BANNER[k];
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="#pelamar" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(p.nama)}</span> ${badge(p)}
        <span class="small text-secondary">melamar ${esc(l.posisi)} · ${p.low}</span></div>
      <div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>
      <div class="row g-4">
        <div class="col-lg-4"><div class="card card-primary card-outline mb-0">
          <div class="card-header"><h3 class="card-title">Profil ringkas</h3></div>
          <div class="card-body">
            <div class="d-flex align-items-center gap-3 mb-3"><span class="pel-avatar">${esc(p.nama.slice(0, 2).toUpperCase())}</span>
              <div><div class="fw-semibold">${esc(p.nama)}</div><div class="small text-secondary">Melamar ${fd(p.tgl)}</div></div></div>
            ${kv([['Posisi', esc(l.posisi)], ['Domisili', esc(p.domisili)], ['Pendidikan', esc(p.pend)], ['Pengalaman', esc(p.peng)], ['Aplikasi dikuasai', esc(p.skill)], ['Paling cepat mulai', fd(p.mulai)]])}
            <hr><a href="${esc(drv)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary"><i class="bi bi-folder2-open me-1"></i>Buka berkas (Google Drive)</a>
            <div class="form-text mt-2">Berkas terbuka di tab baru. Data kesehatan, media sosial, dan hasil psikotes hanya dilihat HRD.</div>
          </div></div></div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0">
            <div class="card-header"><h3 class="card-title">Tahapan seleksi &amp; catatan</h3></div>
            <div class="card-body">${STAGES.map((_, i) => stageBlock(p, i)).join('')}</div></div>
          ${inputPanel(p)}
        </div>
      </div>`;
    if (window.setNavBadge) window.setNavBadge('D02.html', MINE.filter(x => ['pic', 'tunggu'].includes(stat(x))).length);
  }

  function bindDetail() {
    const root = $('#detailRoot');
    root.addEventListener('input', e => {
      const n = e.target.closest('[data-note]'); if (!n || !S[curId]) return;
      const i = +n.dataset.note; S[curId].s[i].note = n.value;
      $('#save' + i).innerHTML = '<span class="text-secondary">Menyimpan...</span>';
      clearTimeout(timer);
      timer = setTimeout(() => { save(); const t = $('#save' + i); if (t) t.innerHTML = indicator(nowISO()); }, 600);
    });
    root.addEventListener('click', e => {
      const d = e.target.closest('[data-done]'), sd = e.target.closest('[data-send]');
      if (d) {
        const i = +d.dataset.done, x = S[curId].s[i];
        if (x.note.trim().length < 5) return toast('Isi catatan tahap ini dulu', 'danger');
        if (!confirm(`Tandai tahap ${STAGES[i]} selesai? Catatan tidak bisa diubah lagi.`)) return;
        clearTimeout(timer); x.done = nowISO(); save(); renderDetail(curId); toast('Tahap ditandai selesai', 'success');
      }
      if (sd) {
        const rek = $('input[name="rek"]:checked', root), alasan = $('#inAlasan').value.trim();
        if (!rek) return toast('Pilih rekomendasi dulu', 'danger');
        if (alasan.length < 10) { $('#inAlasan').classList.add('is-invalid'); return toast('Tulis alasan minimal 10 karakter', 'danger'); }
        const baru = !S[curId].m;
        S[curId].m = { rek: rek.value, fit: $('#inFit').value, alasan, at: nowISO() };
        save(); renderDetail(curId); toast(baru ? 'Masukan dikirim ke Kadiv HRD' : 'Masukan diperbarui', 'success');
      }
    });
  }

  // ---------------- ROUTER (hash) ----------------
  function route() {
    const m = decodeURIComponent(location.hash.slice(1)).match(/^detail-(PSDM-\d+-\d+)$/);
    const id = m && byId(m[1]) ? m[1] : '';
    curId = id;
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (id ? 'detail' : 'pelamar')));
    if (id) renderDetail(id); else renderList();
    window.scrollTo(0, 0);
  }

  // ---------------- INIT ----------------
  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    $('#divName').textContent = DIVISI;
    $('#fStatus').innerHTML = '<option value="">Semua status</option>' + Object.entries(ST).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('') + '<option value="final">Sudah diputuskan HRD</option>';
    $('#fPosisi').innerHTML = '<option value="">Semua posisi</option>' + [...new Set(MINE.map(p => p.low))].map(l => `<option value="${l}">${esc(LOW[l].posisi)}</option>`).join('');
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderList(); });
    bind('#fStatus', 'change', e => { F.st = e.target.value; renderList(); });
    bind('#fPosisi', 'change', e => { F.low = e.target.value; renderList(); });
    bind('#fReset', 'click', () => {
      Object.assign(F, { q: '', st: '', low: '' });
      ['#fSearch', '#fStatus', '#fPosisi'].forEach(s => { $(s).value = ''; }); renderList();
    });
    $$('[data-filter]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault(); F.st = F.st === el.dataset.filter ? '' : el.dataset.filter; $('#fStatus').value = F.st; renderList();
    }));
    bindDetail();
    window.addEventListener('hashchange', route);
    route();
  });
})();