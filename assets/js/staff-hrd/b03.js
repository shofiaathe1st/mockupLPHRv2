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
  const ME = 'Coba Akun';

  // Kalau ada error JavaScript di halaman ini, tampilkan di layar supaya tidak gagal diam-diam.
  window.addEventListener('error', e => {
    if (!/b03\.js/.test(e.filename || '')) return;
    const box = document.querySelector('.app-content');
    if (box) box.insertAdjacentHTML('afterbegin', `<div class="alert alert-danger m-3"><b>Halaman Onboarding gagal dimuat.</b> ${String(e.message).replace(/</g, '&lt;')} (baris ${e.lineno})</div>`);
  });
  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------------- DATA CONTOH ----------------
  const ST = ['Validasi LEAP ID', 'Nomor kontrak training', 'Kirim materi', 'Hari pertama', 'Selesai'];
  const SC = { [ST[0]]: 'warning', [ST[1]]: 'secondary', [ST[2]]: 'warning', [ST[3]]: 'info', [ST[4]]: 'success' };

  // Karyawan baru = pelamar berstatus 'diterima' di B-02.
  const NEW = [
    { id: 'ONB-0001', nama: 'Ruka Safitri', low: 'PSDM-0010', posisi: 'Staff Pajak', divisi: 'Finance', wa: '081234567803', email: 'ruka@mail.com', diterima: '2026-11-23', mulai: '2026-11-30', leap: 'LEAP-26-0142' },
    { id: 'ONB-0002', nama: 'Jiwoo Anggraini', low: 'PSDM-0010', posisi: 'Staff Pajak', divisi: 'Finance', wa: '081234567802', email: 'jiwoo@mail.com', diterima: '2026-11-18', mulai: '2026-11-27', leap: 'LEAP-26-0139' },
    { id: 'ONB-0003', nama: 'Pharita Putri', low: 'PSDM-0009', posisi: 'Admin Jaringan', divisi: 'General Affair', wa: '081234567822', email: 'pharita@mail.com', diterima: '2026-11-20', mulai: '2026-11-25', leap: 'LEAP-26-0140' },
    { id: 'ONB-0004', nama: 'James Kurniawan', low: 'PSDM-0008', posisi: 'Kurir', divisi: 'General Affair', wa: '081234567811', email: 'james@mail.com', diterima: '2026-11-10', mulai: '2026-11-24', leap: 'LEAP-26-0131' }
  ];
  // Data nomor kontrak & validitas LEAP ID dibagi dengan halaman Nomor Kontrak lewat localStorage (ganti dengan API).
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
  const read = (key, seed) => { try { let v = JSON.parse(localStorage.getItem(key)); if (v == null) localStorage.setItem(key, JSON.stringify(v = seed)); return v && typeof v === 'object' && !Array.isArray(v) ? v : JSON.parse(JSON.stringify(seed)); } catch (e) { return JSON.parse(JSON.stringify(seed)); } };
  const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const ONB = {
    KC, KI,
    kontrak: () => read(KC, SEED_K),
    idOk: () => read(KI, SEED_I),
    setIdOk: (id, t) => { const k = read(KI, SEED_I); if (k[id] !== t) { k[id] = t; write(KI, k); } }
  };

  // Bank Data Materi (diisi di tab Bank Data Materi): [{ id, jenis, judul, divisi, posisi, url, file }]
  const BK = 'leap_bank_materi_v1';
  const bank = () => { try { const v = JSON.parse(localStorage.getItem(BK)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const JENIS = { youtube: 'Video YouTube', pdf: 'PDF', jobdesc: 'Jobdesc', struktur: 'Struktur organisasi', sop: 'SOP' };
  // Materi yang cocok: divisi sama (atau "Semua") dan posisi sama (kalau materinya khusus satu posisi)
  const cocok = (i, n) => (i.divisi === 'Semua' || i.divisi === n.divisi) && (!i.posisi || i.posisi.toLowerCase() === n.posisi.toLowerCase());
  const selOf = n => { const all = bank(); return (S[n.id].sel || all.filter(i => cocok(i, n)).map(i => i.id)).filter(id => all.some(i => i.id === id)); };

  const SEED = {
    'ONB-0002': { idOk: '2026-11-19T09:00', hist: [['2026-11-19T09:00', 'LEAP ID divalidasi benar oleh Karina']] },
    'ONB-0003': { idOk: '2026-11-21T08:40', hist: [['2026-11-21T08:40', 'LEAP ID divalidasi benar oleh Karina']] },
    'ONB-0004': { idOk: '2026-11-11T09:00', pub: '2026-11-13T11:00', materi: [{ judul: 'Video orientasi', jenis: 'youtube', divisi: 'Semua' }, { judul: 'Panduan LP Training General Affair', jenis: 'pdf', divisi: 'General Affair' }],
      profil: '2026-11-23T16:00', absen: '2026-11-24T07:52',
      hist: [['2026-11-11T09:00', 'LEAP ID divalidasi benar oleh Karina'], ['2026-11-13T11:00', 'Materi orientasi dikirim ke karyawan baru oleh Karina'], ['2026-11-23T16:00', 'Karyawan melengkapi data diri (H-1)'], ['2026-11-24T07:52', 'Karyawan absen hari pertama di LP']] }
  };

  const KEY = 'leap_b03_state_v4'; // kunci ini juga dibaca halaman Database Karyawan (B06-B07) untuk LEAP ID terbaru
  const blank = () => ({ idOk: null, leap: null, wait: null, kontrak: null, sel: null, materi: null, pub: null, profil: null, absen: null, intro: false, umum: null, done: null, hist: [] });
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = null;
  const S = {};
  NEW.forEach(n => { S[n.id] = Object.assign(blank(), raw && raw[n.id] ? raw[n.id] : JSON.parse(JSON.stringify(SEED[n.id] || {}))); if (!Array.isArray(S[n.id].hist)) S[n.id].hist = []; if (!Array.isArray(S[n.id].materi)) S[n.id].materi = S[n.id].pub ? [] : null; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

  const byId = id => NEW.find(n => n.id === id);
  // Nomor kontrak dianggap selesai hanya kalau sudah DITERBITKAN di halaman Nomor Kontrak.
  function syncKontrak() {
    const k = ONB.kontrak();
    NEW.forEach(n => { const s = S[n.id], r = k[n.id] || null; if (s.idOk) ONB.setIdOk(n.id, s.idOk); s.kontrakRec = r; s.kontrak = r && r.status === 'terbit' ? { no: r.no, periode: r.periode, at: r.terbitAt } : null; });
  }
  const leapOf = n => S[n.id].leap || n.leap;
  const stage = id => { const s = S[id]; return s.done ? ST[4] : !s.idOk ? ST[0] : !s.kontrak ? ST[1] : !s.pub ? ST[2] : ST[3]; };
  // aksi = tugas yang dikerjakan di halaman ini; nomor kontrak dikerjakan di halaman Nomor Kontrak (angkanya dihitung di sana)
  const grp = id => { const st = stage(id); return st === ST[4] ? 'selesai' : st === ST[1] || (st === ST[3] && !S[id].absen) ? 'tunggu' : 'aksi'; };
  const log = (id, t) => S[id].hist.push([nowISO(), t]);
  const updateBadges = () => { if (window.setNavBadge) window.setNavBadge('B03.html', NEW.filter(n => grp(n.id) === 'aksi').length); };
  const ID_FORMAT = null; // Format LEAP ID BELUM ditetapkan. Isi regex di sini jika sudah.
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
  function renderList() {
    const cnt = g => NEW.filter(n => grp(n.id) === g).length, q = F.q.toLowerCase();
    $('#cTotal').textContent = NEW.length; $('#cAksi').textContent = cnt('aksi'); $('#cTunggu').textContent = cnt('tunggu'); $('#cSelesai').textContent = cnt('selesai');
    updateBadges();
    $$('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === F.tahap && F.tahap !== ''));
    const rows = NEW.filter(n => {
      const okT = !F.tahap || (F.tahap.startsWith('g:') ? grp(n.id) === F.tahap.slice(2) : stage(n.id) === F.tahap);
      return okT && (!q || [n.nama, leapOf(n), n.posisi, n.divisi].join(' ').toLowerCase().includes(q));
    });
    $('#countInfo').textContent = `${rows.length} dari ${NEW.length} karyawan`;
    $('#tbody').innerHTML = rows.length ? rows.map(n => { const st = stage(n.id); return `
      <tr>
        <td><div class="fw-semibold">${esc(n.nama)}</div><div class="small text-secondary">${esc(n.posisi)} · ${esc(n.divisi)}</div></td>
        <td>${leapOf(n)}</td><td>${fd(n.mulai)}</td>
        <td><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span></td>
        <td class="text-end"><a href="#detail-${n.id}" class="btn btn-sm btn-outline-primary">Lihat detail</a></td>
      </tr>`; }).join('') : '<tr><td colspan="5" class="text-center text-secondary py-4">Tidak ada karyawan yang cocok dengan filter.</td></tr>';
  }

  // ---------------- 2. DETAIL ----------------
  const row = (ok, t, v) => `<li class="d-flex gap-2 py-2 border-bottom"><i class="bi ${ok ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} mt-1"></i><div><div class="fw-semibold">${t}</div><div class="small text-secondary">${v}</div></div></li>`;
  function idChecks(n) {
    const id = leapOf(n), dup = NEW.find(x => x.id !== n.id && leapOf(x) === id);
    return [
      ...(ID_FORMAT ? [[ID_FORMAT.test(id), 'Format nomor sesuai', 'Mengikuti format yang ditetapkan']] : []),
      [!dup, 'Tidak dipakai karyawan lain', dup ? `Sudah dipakai ${esc(dup.nama)}` : 'Nomor unik'],
      [!!(n.nama && n.posisi && n.divisi && n.mulai), 'Data identitas lengkap', 'Nama, posisi, divisi, tanggal mulai']
    ];
  }
  function renderDetail(id) {
    const n = byId(id), root = $('#detailRoot');
    if (!n) { root.innerHTML = '<div class="alert alert-warning">Karyawan tidak ditemukan. <a href="#daftar">Kembali ke daftar</a></div>'; return; }
    const s = S[id], st = stage(id), chk = idChecks(n), chkOk = chk.every(x => x[0]), kr = s.kontrakRec;
    const KS = { ajukan: 'Menunggu ACC Kadiv HRD', revisi: 'Perlu revisi', acc: 'Disetujui, belum diterbitkan', terbit: 'Diterbitkan' };
    const hist = [[n.diterima + 'T08:00', 'Pelamar dinyatakan diterima. Sistem menerbitkan LEAP ID']].concat(s.kontrak ? [[s.kontrak.at, `Nomor kontrak training diterbitkan: ${s.kontrak.no}`]] : [], s.hist).sort((a, b) => b[0].localeCompare(a[0]));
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

    // 2. Nomor kontrak training (diurus di halaman Nomor Kontrak, di sini hanya status)
    const c2 = card('warning', '2. Nomor kontrak training', !s.idOk ? idle('Menunggu LEAP ID divalidasi.')
      : s.kontrak ? ok(`Diterbitkan · <b>${esc(s.kontrak.no)}</b>${s.kontrak.periode ? ' · ' + esc(s.kontrak.periode) : ''}`)
      : `<div class="mb-2">${kr ? `<span class="badge text-bg-secondary">${KS[kr.status]}</span> <b>${esc(kr.no)}</b>${kr.status === 'revisi' ? `<div class="small text-danger mt-1">Catatan Kadiv HRD: ${esc(kr.revNote || '-')}</div>` : ''}` : '<span class="small text-secondary">Nomor kontrak belum diinput.</span>'}</div><a href="B04-B05.html#detail-${n.id}" class="btn btn-sm btn-outline-primary">Buka halaman nomor kontrak</a>`);

    // 3. Kirim materi: Staff HRD cukup mencentang materi dari Bank Data Materi
    const items = bank().slice().sort((a, b) => cocok(b, n) - cocok(a, n)), chosen = selOf(n);
    const itemRow = i => `<label class="list-group-item d-flex gap-2 align-items-start"><input class="form-check-input mt-1" type="checkbox" data-sel="${esc(i.id)}" ${chosen.includes(i.id) ? 'checked' : ''}><div class="flex-grow-1"><div class="fw-semibold">${esc(i.judul)}</div><div class="small text-secondary">${JENIS[i.jenis] || esc(i.jenis)} · ${esc(i.divisi)}${i.posisi ? ' · ' + esc(i.posisi) : ''}</div></div></label>`;
    const sentRow = i => `<li class="d-flex gap-2 py-2 border-bottom"><i class="bi bi-check-circle-fill text-success mt-1"></i><div><div class="fw-semibold">${esc(i.judul)}</div><div class="small text-secondary">${JENIS[i.jenis] || esc(i.jenis)}${i.divisi ? ' · ' + esc(i.divisi) : ''}</div></div></li>`;
    const msg = `Halo ${n.nama}, mohon lengkapi data diri kamu di LP sebelum mulai belajar materi orientasi. Terima kasih.`;
    const c3 = card('info', '3. Kirim materi orientasi', !s.kontrak ? idle('Terbuka setelah nomor kontrak training diterbitkan.')
      : s.pub ? `<ul class="list-unstyled mb-3">${(s.materi || []).map(sentRow).join('')}
          ${row(!!s.profil, 'Data diri karyawan (wajib diisi sebelum belajar mandiri)', s.profil ? ft(s.profil) : `Belum diisi · <a href="${wa(n.wa)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" data-act="remind">Ingatkan lewat WhatsApp</a>`)}</ul>${ok(`Terkirim ke karyawan · ${ft(s.pub)}`)}`
      : items.length ? `<div class="small text-secondary mb-2">Centang materi yang mau dikirim. Materi yang cocok dengan divisi <b>${esc(n.divisi)}</b> dan posisi <b>${esc(n.posisi)}</b> sudah tercentang otomatis.</div>
          <div class="list-group mb-3">${items.map(itemRow).join('')}</div>
          <button type="button" class="btn btn-primary" data-act="pub" ${chosen.length ? '' : 'disabled'}><i class="bi bi-send me-1"></i>Kirim ${chosen.length} materi ke karyawan baru</button>`
      : `<div class="small text-secondary mb-2">Bank Data Materi masih kosong.</div><a href="#materi" class="btn btn-outline-primary">Buka Bank Data Materi</a>`);

    // 4. Hari pertama: sesi pengenalan & pengumuman. Onboarding selesai otomatis kalau keduanya sudah.
    const c4 = card('success', '4. Hari pertama & penyambutan', !s.pub ? idle('Terbuka setelah materi dikirim.') : `
      <ul class="list-unstyled mb-3">${row(!!s.absen, 'Karyawan absen hari pertama di LP', s.absen ? ft(s.absen) : `Belum absen. Mulai kerja ${fd(n.mulai)}`)}</ul>
      ${!s.absen ? '<div class="small text-secondary"><i class="bi bi-hourglass-split me-1"></i>Menunggu karyawan absen di hari pertama. Setelah itu, di sini kamu mengisi sesi pengenalan tim dan menayangkan pengumuman penyambutan.</div>' : `
      <div class="form-check mb-3"><input class="form-check-input" type="checkbox" id="chkIntro" ${s.intro ? 'checked' : ''} ${s.done ? 'disabled' : ''}><label class="form-check-label" for="chkIntro">Sesi pengenalan tim/kolega (±20 menit) sudah dilaksanakan</label></div>
      <label class="form-label small fw-semibold" for="inUmum">Pengumuman penyambutan di dashboard LP</label>
      <textarea id="inUmum" class="form-control mb-2" rows="2" ${s.umum ? 'readonly' : ''}>${esc(s.umumTxt || `Selamat bergabung, ${n.nama}! Bergabung di ${n.divisi} sebagai ${n.posisi}.`)}</textarea>
      ${s.umum ? `<div class="small text-success mb-2"><i class="bi bi-megaphone me-1"></i>Tayang di dashboard LP · ${ft(s.umum)}</div>` : '<button type="button" class="btn btn-outline-primary mb-2" data-act="announce"><i class="bi bi-megaphone me-1"></i>Tayangkan pengumuman</button>'}
      ${s.done ? ok(`Onboarding selesai · ${ft(s.done)}`) : '<div class="form-text">Onboarding otomatis selesai setelah sesi pengenalan dicentang dan pengumuman ditayangkan.</div>'}`}`);

    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#daftar" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(n.nama)}</span><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span><span class="small text-secondary">${n.id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          ${card('primary', 'Data karyawan baru', kv([['Email', esc(n.email)], ['No WA', `${n.wa} (<a href="${wa(n.wa)}" target="_blank" rel="noopener">Link WA</a>)`], ['Diterima', fd(n.diterima)], ['Mulai kerja', fd(n.mulai)]]))}
          ${card('info', 'Riwayat', `<ul class="tl">${hist.map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul>`)}
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">${c1}${c2}${c3}${c4}</div>
      </div>`;
  }
  function finish(id) { S[id].done = nowISO(); log(id, 'Sesi pengenalan dan pengumuman selesai. Onboarding selesai'); toast('Onboarding selesai', 'success'); }
  function act(id, a) {
    const s = S[id], n = byId(id);
    if (a === 'idOk') { s.idOk = nowISO(); ONB.setIdOk(id, s.idOk); log(id, `LEAP ID divalidasi benar oleh ${ME}`); toast('LEAP ID divalidasi. Lanjut urus nomor kontrak training', 'success'); }
    if (a === 'idBad') {
      const note = $('#inIdNote').value.trim();
      if (!note) { $('#inIdNote').classList.add('is-invalid'); return toast('Isi alasan LEAP ID salah dulu', 'danger'); }
      s.wait = note; log(id, `LEAP ID ${leapOf(n)} ditolak oleh ${ME}: ${note}`); toast('Permintaan terbit ulang dikirim ke sistem', 'secondary');
    }
    if (a === 'sysReissue') { s.leap = 'LEAP-26-' + String(200 + Object.values(S).filter(x => x.leap).length + 1).padStart(4, '0'); s.wait = null; log(id, `Sistem menerbitkan ulang LEAP ID: ${s.leap}`); notify('person-badge', 'info', 'LEAP ID baru diterbitkan', `${n.nama} · nomor baru perlu divalidasi`, `B03.html#detail-${id}`); toast('LEAP ID baru diterima, silakan validasi ulang', 'success'); }
    if (a === 'pub') {
      const sel = selOf(n); if (!sel.length) return toast('Centang minimal satu materi', 'danger');
      s.materi = bank().filter(i => sel.includes(i.id)).map(i => ({ id: i.id, judul: i.judul, jenis: i.jenis, divisi: i.divisi, posisi: i.posisi || '' }));
      s.pub = nowISO(); log(id, `${s.materi.length} materi orientasi dikirim ke karyawan baru oleh ${ME}`); toast(`Notifikasi dikirim ke ${n.nama}`, 'success');
    }
    if (a === 'announce') { const t = $('#inUmum').value.trim(); if (!t) return toast('Isi teks pengumuman dulu', 'danger'); s.umumTxt = t; s.umum = nowISO(); log(id, `Pengumuman penyambutan ditayangkan di dashboard LP oleh ${ME}`); toast('Pengumuman tayang di dashboard LP', 'success'); if (s.intro && !s.done) finish(id); }
    if (a === 'remind') { log(id, `Pengingat isi data diri dikirim ke ${n.nama} lewat WhatsApp oleh ${ME}`); save(); setTimeout(() => renderDetail(id), 80); return; }
    save(); updateBadges(); renderDetail(id);
  }

  // ---------------- 3. BANK DATA MATERI ----------------
  // Metadata di localStorage (dibaca kartu 'Kirim materi'). File PDF di IndexedDB supaya tidak hilang saat refresh.
  // Agar permanen & bisa dibuka dari komputer lain, file dan data harus disimpan di server/database (API).
  const DIVISI = ['Finance', 'General Affair', 'IT', 'Marketing']; // ganti dengan daftar divisi asli
  const YT = /^https:\/\/(drive\.google\.com|docs\.google\.com|www\.youtube\.com|youtube\.com|youtu\.be)\/\S+$/i;
  const setBank = l => { try { localStorage.setItem(BK, JSON.stringify(l)); } catch (e) { toast('Penyimpanan penuh atau diblokir browser', 'danger'); } };

  // File PDF disimpan di IndexedDB (bisa besar, tahan refresh)
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open('leap_bank', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('files', mode), rq = fn(t.objectStore('files')); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); };
  const putFile = (k, blob) => tx('readwrite', s => s.put(blob, k));
  const getFile = k => tx('readonly', s => s.get(k));
  const delFile = k => tx('readwrite', s => s.delete(k));

  const Q = { q: '', jenis: '', div: '' };
  function renderBank() {
    const all = bank(), q = Q.q.toLowerCase();
    const rows = all.filter(i => (!Q.jenis || i.jenis === Q.jenis) && (!Q.div || i.divisi === Q.div) && (!q || [i.judul, i.posisi, i.dari].join(' ').toLowerCase().includes(q)));
    $('#bCount').textContent = `${rows.length} dari ${all.length} materi`;
    $('#bBody').innerHTML = rows.length ? rows.map(i => `
      <tr>
        <td><div class="fw-semibold">${esc(i.judul)}</div><div class="small text-secondary">Ditambahkan ${fd(i.at)}</div></td>
        <td><span class="badge text-bg-secondary">${JENIS[i.jenis] || esc(i.jenis)}</span></td>
        <td>${esc(i.divisi)}${i.posisi ? `<div class="small text-secondary">${esc(i.posisi)}</div>` : ''}</td>
        <td>${i.file ? `<a href="#" data-open="${esc(i.id)}"><i class="bi bi-file-earmark-pdf text-danger me-1"></i>${esc(i.file.nama)}</a>` : `<a href="${esc(i.url)}" target="_blank" rel="noopener">Buka link</a>`}</td>
        <td>${i.dari ? esc(i.dari) : '<span class="text-secondary">-</span>'}</td>
        <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger" data-del="${esc(i.id)}">Hapus</button></td>
      </tr>`).join('') : '<tr><td colspan="6" class="text-center text-secondary py-4">Belum ada materi. Tambahkan lewat form di atas.</td></tr>';
  }

  async function addMateri() {
    $$('.is-invalid').forEach(x => x.classList.remove('is-invalid'));
    const jenis = $('#fJenisAdd').value, judul = $('#fJudul').value.trim(), url = $('#fUrl').value.trim(), file = $('#fFile').files[0];
    const bad = (id, m) => { $(id).classList.add('is-invalid'); toast(m, 'danger'); };
    if (!judul) return bad('#fJudul', 'Isi judul materi dulu');
    if (!url && !file) return bad('#fUrl', 'Isi link atau unggah PDF');
    if (url && !YT.test(url)) return bad('#fUrl', 'Link harus Google Drive atau YouTube (https://...)');
    if (jenis === 'youtube' && !/youtu/i.test(url)) return bad('#fUrl', 'Jenis Video YouTube butuh link YouTube');
    if (file && (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf'))) return bad('#fFile', 'File harus berformat PDF');
    if (file && file.size > 10 * 1048576) return bad('#fFile', 'Ukuran PDF maksimal 10 MB');
    const id = 'bm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const item = { id, jenis, judul, divisi: $('#fDivAdd').value, posisi: $('#fPosAdd').value.trim(), dari: $('#fDari').value.trim(), url: file ? '' : url, file: null, at: nowISO() };
    if (file) {
      try { await putFile(id, file); item.file = { nama: file.name, size: file.size }; }
      catch (e) { return toast('PDF gagal disimpan di browser ini', 'danger'); }
    }
    setBank([...bank(), item]);
    ['#fJudul', '#fUrl', '#fPosAdd', '#fDari', '#fFile'].forEach(s => { $(s).value = ''; });
    renderBank(); toast('Materi disimpan di bank data', 'success');
  }


  // ---------------- ROUTER (hash) ----------------
  let curId = '';
  function route() {
    syncKontrak();
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^detail-(ONB-\d+)$/);
    curId = m && byId(m[1]) ? m[1] : '';
    const key = curId ? 'detail' : h === 'materi' ? 'materi' : 'daftar';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('#b03Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'materi' ? 'materi' : 'daftar')));
    if (curId) renderDetail(curId); else if (key === 'materi') renderBank(); else renderList();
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
      const sl = e.target.closest('[data-sel]');
      if (sl && curId) { const cur = selOf(byId(curId)), id = sl.dataset.sel; S[curId].sel = sl.checked ? [...new Set([...cur, id])] : cur.filter(x => x !== id); save(); renderDetail(curId); return; }
      const c = e.target.closest('#chkIntro'); if (!c || !curId) return;
      const s = S[curId]; s.intro = c.checked;
      if (s.intro && s.umum && !s.done) finish(curId);
      save(); updateBadges(); renderDetail(curId);
    });
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    const divs = ['Semua', ...DIVISI];
    $('#fJenisAdd').innerHTML = Object.entries(JENIS).map(([k, v]) => opt(k, v)).join('');
    $('#fDivAdd').innerHTML = divs.map(d => opt(d, d === 'Semua' ? 'Semua divisi' : d)).join('');
    $('#qJenis').innerHTML = opt('', 'Semua jenis') + Object.entries(JENIS).map(([k, v]) => opt(k, v)).join('');
    $('#qDiv').innerHTML = opt('', 'Semua divisi') + divs.map(d => opt(d, d)).join('');
    $('#btnAddMateri').addEventListener('click', addMateri);
    $('#qCari').addEventListener('input', e => { Q.q = e.target.value.trim(); renderBank(); });
    $('#qJenis').addEventListener('change', e => { Q.jenis = e.target.value; renderBank(); });
    $('#qDiv').addEventListener('change', e => { Q.div = e.target.value; renderBank(); });
    $('#qReset').addEventListener('click', () => { Object.assign(Q, { q: '', jenis: '', div: '' }); $('#qCari').value = ''; $('#qJenis').value = ''; $('#qDiv').value = ''; renderBank(); });
    $('#bBody').addEventListener('click', async e => {
      const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
      if (o) { e.preventDefault(); try { const b = await getFile(o.dataset.open); if (b) window.open(URL.createObjectURL(b), '_blank'); else toast('File tidak ditemukan di browser ini', 'danger'); } catch (err) { toast('File gagal dibuka', 'danger'); } }
      if (d) { const it = bank().find(i => i.id === d.dataset.del); if (it && it.file) { try { await delFile(it.id); } catch (err) { /* abaikan */ } } setBank(bank().filter(i => i.id !== d.dataset.del)); renderBank(); toast('Materi dihapus dari bank data', 'secondary'); }
    });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === KC || e.key === KI || e.key === BK) route(); }); // data berubah di tab lain
    route();
  });
})();