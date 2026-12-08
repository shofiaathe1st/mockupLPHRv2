/* =========================================================
   D-05 Ajukan Warning Letter - role Kadiv Lain (semua divisi)
   Alur (flowchart D-05, B-10, C-07):
     Kadiv Lain mengajukan (karyawan + alasan + link bukti Drive)
     -> [SISTEM] WA ke Staff HRD & Kadiv HRD
     -> Kadiv HRD memutuskan, Staff HRD menerbitkan, karyawan terima / tolak (B-10)
     -> [SISTEM] hasil (diterbitkan / ditolak / dibatalkan) diberitahukan ke Kadiv Lain
   Kadiv Lain hanya mengajukan dan melihat hasil. Penentuan SP1/SP2/SP3, nomor surat,
   dan masa berlaku ada di HR (read-only di sini).
   Data pengajuan memakai store yang sama dengan B-10 ('leap_b10_v1').
   Pengajuan baru ditulis ke 'leap_d05_inbox_v1', B-10 menggabungkannya saat dibuka.
   Semua data karyawan = CONTOH (salinan b10.js). Ganti yang bertanda [API].
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d && d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const dd = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const TODAY = '2026-12-04';   // sama dengan B08 / B09 / B10; ganti dengan tanggal sistem
  const stamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`;
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } };
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------- DATA CONTOH [API] ----------
  const KADIV_OF = { 'Business Development': 'Joy', Finance: 'Nayeon', 'General Affair': 'Irene', Pendidikan: 'Momo' };   // hanya Kadiv Lain
  // s = status kerja. Freelance tidak memakai SP. E14 = target kasus khusus (C-07).
  const EMP = {
    E01: { n: 'Andi Prasetyo', d: 'Business Development', s: 'Full Time' },
    E02: { n: 'Siti Aminah', d: 'Finance', s: 'Full Time' },
    E03: { n: 'Budi Santoso', d: 'Business Development', s: 'Full Time' },
    E04: { n: 'Dewi Lestari', d: 'Finance', s: 'Part Time' },
    E05: { n: 'Rizky Pratama', d: 'Business Development', s: 'Full Time' },
    E06: { n: 'Karina', d: 'Human Resource Department', s: 'Full Time' },
    E07: { n: 'Winter', d: 'Pendidikan', s: 'Full Time' },
    E08: { n: 'Giselle', d: 'General Affair', s: 'Full Time' },
    E09: { n: 'Ningning', d: 'Pendidikan', s: 'Full Time' },
    E10: { n: 'Jungwon', d: 'Pendidikan', s: 'Magang' },
    E11: { n: 'James Kurniawan', d: 'General Affair', s: 'Full Time' },
    E12: { n: 'Pharita Putri', d: 'General Affair', s: 'Full Time' },
    E13: { n: 'Yeji Hartono', d: 'Pendidikan', s: 'Freelance' },
    E14: { n: 'Kadiv HRD', d: 'Human Resource Department', s: 'Full Time' }
  };
  const KHUSUS = 'E14';
  const LV = { SP1: 1, SP2: 2, SP3: 3 };
  const KCOL = { SP1: 'warning', SP2: 'danger', SP3: 'dark', 'Surat Keberatan': 'info', 'Penghentian Kontrak': 'secondary' };
  const JENIS_L = { SP: 'Surat Peringatan (SP)', SKPK: 'Surat Keberatan / Penghentian Kontrak' };
  const katBadge = k => (k ? `<span class="badge rounded-pill text-bg-${KCOL[k] || 'secondary'}">${esc(k)}</span>` : '<span class="text-secondary">-</span>');
  const jenisOf = e => (e.s === 'Freelance' ? 'SKPK' : 'SP');

  // Status dari sisi Kadiv Lain: [label, warna, kelompok]
  const VIEW = {
    kadiv: ['Menunggu Kadiv HRD', 'secondary', 'proses'],
    terbitkan: ['Disetujui, surat disiapkan HR', 'primary', 'proses'],
    masa: ['Disetujui, surat disiapkan HR', 'primary', 'proses'],
    resp: ['Menunggu respon karyawan', 'info', 'resp'],
    diskusi: ['Karyawan menolak, perlu masukan Anda', 'warning', 'tolak'],
    kepala: ['Menunggu keputusan Kepala LEAP', 'secondary', 'proses'],
    tolak_kadiv: ['Pengajuan tidak disetujui', 'dark', 'selesai'],
    berlaku: ['Surat berlaku', 'success', 'selesai'],
    batal: ['Surat dibatalkan', 'dark', 'selesai']
  };
  function view(r) {
    if (r.st === 'berlaku' && r.akhir && r.akhir < TODAY) return ['Surat kadaluarsa', 'secondary', 'selesai'];
    return VIEW[r.st] || [r.st, 'secondary', 'proses'];
  }
  const sb = r => { const v = view(r); return `<span class="badge rounded-pill text-bg-${v[1]}">${v[0]}</span>`; };

  // ---------- STORE ----------
  const K_B10 = 'leap_b10_v1', K_IN = 'leap_d05_inbox_v1', K_DIV = 'leap_d05_div';
  const loadAll = () => {
    const st = (jget(K_B10, {}).req) || [], inbox = jget(K_IN, []);
    return st.concat(inbox.filter(i => !st.some(r => r.id === i.id)));
  };
  const isAktif = r => r.st === 'berlaku' && !!r.akhir && r.akhir >= TODAY;
  const sisa = r => (r.akhir ? dd(TODAY, r.akhir) : null);
  const spAktif = (all, emp) => all.filter(r => r.emp === emp && r.jenis === 'SP' && isAktif(r)).sort((a, b) => (LV[b.kat] || 0) - (LV[a.kat] || 0))[0];
  const pending = (all, emp) => all.filter(r => r.emp === emp && ['proses', 'resp', 'tolak'].includes(view(r)[2]));

  // ---------- STATE ----------
  let DIV = jget(K_DIV, '');
  if (!KADIV_OF[DIV]) DIV = 'Finance';
  let ME = KADIV_OF[DIV];
  const F = { tab: 'ajukan', box: '' };
  const mine = all => all.filter(r => EMP[r.emp] && (EMP[r.emp].d === DIV || r.kadiv === ME)).sort((a, b) => b.at.localeCompare(a.at));
  const modal = () => bootstrap.Modal.getOrCreateInstance($('#dModal'));
  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
  }

  // ---------- RENDER ----------
  const box = (t, i, c, n, k) => `<div class="col-6 col-xl-3"><a href="#riwayat" class="info-box mb-0 text-reset text-decoration-none ${F.box === k && F.tab === 'riwayat' ? 'active-filter' : ''}" data-box="${k}"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderTop() {
    const list = mine(loadAll()), c = g => list.filter(r => view(r)[2] === g).length;
    $('#boxes').innerHTML = box('Sedang diproses', 'hourglass-split', 'primary', c('proses'), 'proses')
      + box('Menunggu respon karyawan', 'envelope-paper', 'info', c('resp'), 'resp')
      + box('Karyawan menolak (perlu masukan)', 'exclamation-circle', 'warning', c('tolak'), 'tolak')
      + box('Selesai', 'check2-circle', 'success', c('selesai'), 'selesai');
    const n = c('tolak');
    $('#tabBadge').textContent = n; $('#tabBadge').classList.toggle('d-none', !n);
    if (window.setNavBadge) window.setNavBadge('D05.html', n);
    document.querySelectorAll('.leap-tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
  }
  function renderBody() {
    const all = loadAll();
    $('#tabBody').innerHTML = { ajukan: paneForm, riwayat: paneRiwayat, aktif: paneAktif }[F.tab](all);
    if (F.tab === 'ajukan') fillEmp();
  }
  const renderAll = () => { renderTop(); renderBody(); };

  // ----- Tab: Ajukan Baru -----
  function paneForm() {
    return `<div class="row g-4">
      <div class="col-lg-7"><div class="card card-primary card-outline h-100 mb-0"><div class="card-header"><h3 class="card-title">Form pengajuan</h3></div><div class="card-body">
        <form id="fForm" novalidate>
          <div class="mb-3"><label class="form-label small fw-semibold" for="fEmp">Karyawan</label><select id="fEmp" class="form-select"></select>
            <div class="form-check mt-2"><input class="form-check-input" type="checkbox" id="fKhusus"><label class="form-check-label small" for="fKhusus">Kasus khusus: pengajuan untuk Kadiv HRD (diminta Kepala LEAP)</label></div></div>
          <div class="mb-3"><label class="form-label small fw-semibold" for="fJenis">Jenis pengajuan</label><input id="fJenis" class="form-control" disabled value="Pilih karyawan dulu"></div>
          <div class="mb-3"><label class="form-label small fw-semibold" for="fAlasan">Alasan pelanggaran</label><textarea id="fAlasan" class="form-control" rows="4" placeholder="Jelaskan kejadian: apa, kapan, dan dampaknya (minimal 20 karakter)"></textarea></div>
          <div class="mb-3"><label class="form-label small fw-semibold" for="fDrive">Tautan bukti (Google Drive)</label><input id="fDrive" type="url" class="form-control" placeholder="https://drive.google.com/...">
            <div class="form-text">Pastikan akses tautan sudah dibuka untuk HR.</div></div>
          <div class="alert alert-danger d-none mb-3" id="fErr" role="alert"></div>
          <div class="alert alert-light border small mb-3"><i class="bi bi-whatsapp me-1"></i>Setelah dikirim, sistem memberi tahu Staff HRD dan Kadiv HRD lewat WhatsApp. Keputusan penerbitan ada di HR, hasilnya diberitahukan kepada Anda.</div>
          <button type="submit" class="btn btn-primary"><i class="bi bi-send me-1"></i>Kirim pengajuan</button>
        </form></div></div></div>
      <div class="col-lg-5"><div id="fCtx"></div></div></div>`;
  }
  function fillEmp() {
    const all = loadAll(), k = $('#fKhusus').checked, cur = $('#fEmp').value;
    const ids = k ? [KHUSUS] : Object.keys(EMP).filter(i => EMP[i].d === DIV && i !== KHUSUS);
    $('#fEmp').innerHTML = `<option value="">${k ? 'Pilih Kadiv HRD' : `Pilih karyawan divisi ${esc(DIV)}`}</option>` + ids.map(i => {
      const a = spAktif(all, i);
      return `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(EMP[i].n)} · ${EMP[i].s}${a ? ` · ${a.kat} aktif` : ''}</option>`;
    }).join('');
    updateCtx();
  }
  function updateCtx() {
    const id = $('#fEmp').value, all = loadAll();
    if (!id) { $('#fJenis').value = 'Pilih karyawan dulu'; $('#fCtx').innerHTML = '<div class="card card-info card-outline mb-0"><div class="card-body text-secondary small"><i class="bi bi-info-circle me-1"></i>Pilih karyawan untuk melihat status SP aktif dan pengajuan yang sedang berjalan.</div></div>'; return; }
    const e = EMP[id], j = jenisOf(e), a = spAktif(all, id), pend = pending(all, id), hist = all.filter(r => r.emp === id && r.no).sort((x, y) => y.terbit.localeCompare(x.terbit));
    $('#fJenis').value = JENIS_L[j];
    let info;
    if (j === 'SKPK') info = '<div class="alert alert-info small py-2">Karyawan berstatus <b>Freelance</b>: tidak memakai SP. HR akan menerbitkan Surat Keberatan atau Penghentian Kontrak.</div>';
    else if (a) info = `<div class="alert alert-warning small py-2"><b>${a.kat}</b> masih aktif sampai ${fd(a.akhir)} (sisa ${sisa(a)} hari), ${esc(a.no)}. Pelanggaran baru sebelum masa berlaku habis dapat memicu SP lanjutan. Tingkat SP ditentukan HR.</div>`;
    else info = '<div class="alert alert-success small py-2">Tidak ada SP aktif (status netral).</div>';
    if (id === KHUSUS) info += '<div class="alert alert-secondary small py-2"><b>Kasus khusus (C-07).</b> Persetujuan penerbitan untuk Kadiv HRD dilakukan oleh Kepala LEAP.</div>';
    if (pend.length) info += `<div class="alert alert-danger small py-2"><i class="bi bi-exclamation-triangle me-1"></i>Masih ada pengajuan lain yang berjalan untuk karyawan ini: ${pend.map(r => `<a href="#detail-${r.id}">${r.id}</a> (${view(r)[0]})`).join(', ')}.</div>`;
    $('#fCtx').innerHTML = `<div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">${esc(e.n)}</h3></div><div class="card-body">${info}
      <div class="small fw-semibold text-secondary mb-1">Riwayat surat</div>${hist.length ? `<ul class="list-unstyled small mb-0">${hist.map(r => `<li class="py-1 border-bottom">${katBadge(r.kat)} ${esc(r.no)}<div class="text-secondary">${fd(r.terbit)}${r.akhir ? ` s.d. ${fd(r.akhir)}` : ''} · ${view(r)[0]}</div></li>`).join('')}</ul>` : '<span class="small text-secondary">Belum ada surat.</span>'}</div></div>`;
  }
  function fail(msg, sel) {
    const b = $('#fErr'); b.textContent = msg; b.classList.remove('d-none');
    if (sel) $(sel).classList.add('is-invalid');
  }
  function submit() {
    ['#fEmp', '#fAlasan', '#fDrive'].forEach(s => $(s).classList.remove('is-invalid')); $('#fErr').classList.add('d-none');
    const emp = $('#fEmp').value, alasan = $('#fAlasan').value.trim(), drive = $('#fDrive').value.trim();
    if (!emp) return fail('Pilih karyawan dulu.', '#fEmp');
    if (alasan.length < 20) return fail('Alasan pelanggaran minimal 20 karakter.', '#fAlasan');
    if (!/^https:\/\/(drive|docs)\.google\.com\/\S+$/.test(drive)) return fail('Tautan bukti harus berupa link Google Drive (https://drive.google.com/...).', '#fDrive');
    const e = EMP[emp], j = jenisOf(e), all = loadAll();
    if (!confirm(`Kirim pengajuan ${JENIS_L[j]} untuk ${e.n}? HR akan diberi tahu lewat WhatsApp.`)) return;
    const id = 'PSP-' + String(Math.max(10, ...all.map(r => +(/(\d+)$/.exec(r.id) || [0, 0])[1])) + 1).padStart(4, '0'), at = stamp();
    const r = { id, emp, jenis: j, kadiv: ME, alasan, drive, at, st: 'kadiv', kh: '', khAlasan: '', no: '', kat: '', perihal: '', terbit: '', mulai: '', akhir: '', resp: null, ba: null, kep: '', t: {}, khusus: emp === KHUSUS };
    r.hist = [[at, `${ME} (Kadiv) mengajukan ${j === 'SP' ? 'warning letter' : 'surat keberatan / penghentian kontrak'} dengan bukti link Drive`], [at, 'Sistem mengirim WA ke Staff HRD dan Kadiv HRD']];
    const inbox = jget(K_IN, []); inbox.push(r); jset(K_IN, inbox);
    if (window.pushNotif) window.pushNotif({ ic: 'envelope-exclamation', c: 'warning', t: 'Pengajuan warning letter baru', d: `${r.id} · ${e.n} · diajukan ${ME}`, h: `staff-hrd/B10.html#detail-${id}` }, 'staff-hrd');
    toast(`Pengajuan ${id} terkirim. HR sudah diberi tahu`, 'success');
    F.box = ''; location.hash = 'riwayat';
    if (F.tab === 'riwayat') renderAll();
  }

  // ----- Tab: Riwayat -----
  function paneRiwayat(all) {
    const list = mine(all).filter(r => !F.box || view(r)[2] === F.box);
    const rows = list.map(r => {
      const e = EMP[r.emp], perlu = view(r)[2] === 'tolak';
      return `<tr><td class="text-nowrap">${r.id}</td><td><div class="fw-semibold">${esc(e.n)}</div><div class="small text-secondary">${esc(e.d)} · ${e.s}</div></td>
        <td><span class="badge rounded-pill text-bg-${r.jenis === 'SP' ? 'primary' : 'info'}">${r.jenis === 'SP' ? 'SP' : 'Keberatan / Penghentian'}</span>${r.kat ? `<div class="mt-1">${katBadge(r.kat)}</div>` : ''}</td>
        <td class="text-nowrap">${fd(r.at)}</td><td>${sb(r)}</td>
        <td class="text-end"><a class="btn btn-sm ${perlu ? 'btn-warning' : 'btn-outline-primary'}" href="#detail-${r.id}">Detail</a></td></tr>`;
    }).join('') || '<tr><td colspan="6" class="text-center text-secondary py-4">Tidak ada pengajuan.</td></tr>';
    return `<div class="card card-primary card-outline"><div class="card-header"><h3 class="card-title">Riwayat pengajuan${F.box ? ' (difilter)' : ''}</h3>
      <div class="card-tools small text-secondary">${list.length} pengajuan${F.box ? ' · <a href="#riwayat" data-box="">tampilkan semua</a>' : ''}</div></div>
      <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>ID</th><th>Karyawan</th><th>Jenis / kategori</th><th>Diajukan</th><th>Status</th><th class="text-end">Aksi</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="card-footer bg-transparent small text-secondary">Status diperbarui otomatis saat HR memproses. Anda diberi notifikasi saat surat diterbitkan, ditolak, atau dibatalkan, dan saat karyawan menolak surat.</div></div>`;
  }
  function openDetail(id) {
    const r = loadAll().find(x => x.id === id); if (!r || !EMP[r.emp]) return;
    const e = EMP[r.emp], v = view(r), s = sisa(r);
    $('#dTitle').textContent = `${r.id} · ${e.n}`;
    const surat = r.no ? `<hr>${kv([['Nomor surat', esc(r.no)], ['Kategori', katBadge(r.kat)], ['Perihal', esc(r.perihal)], ['Tanggal terbit', fd(r.terbit)],
      ['Masa berlaku', r.akhir ? `${fd(r.mulai)} s.d. ${fd(r.akhir)}${r.st === 'berlaku' ? ` <span class="small text-secondary">(${s >= 0 ? `sisa ${s} hari` : `berakhir ${-s} hari lalu`})</span>` : ''}` : (r.kat === 'Penghentian Kontrak' ? 'Tidak ada masa berlaku' : 'Belum ditetapkan')]])}` : '';
    const resp = r.resp ? `<div class="small mt-3">Respon karyawan: <b>${r.resp.hasil === 'diterima' ? 'Diterima' : 'Ditolak'}</b> · ${ft(r.resp.at)}${r.resp.alasan ? `<br>Alasan: ${esc(r.resp.alasan)}` : ''}</div>` : '';
    const kep = r.kep ? `<div class="small mt-2">Keputusan Kepala LEAP: <b>${r.kep === 'ya' ? 'Surat berlaku' : 'Surat dibatalkan'}</b></div>` : '';
    const note = r.st === 'diskusi' ? '<div class="alert alert-warning small mt-3 mb-0">Karyawan menolak surat. Sistem sudah mengirim WhatsApp kepada Anda untuk diminta pendapat dalam diskusi internal (di luar sistem). Hasil akhirnya diputuskan Kepala LEAP.</div>'
      : r.st === 'tolak_kadiv' ? `<div class="alert alert-dark small mt-3 mb-0">Kadiv HRD tidak menyetujui penerbitan. Alasan: ${esc(r.khAlasan)}</div>` : '';
    $('#dBody').innerHTML = `<div class="d-flex flex-wrap gap-2 align-items-center mb-3"><span class="badge rounded-pill text-bg-${v[1]}">${v[0]}</span><span class="small text-secondary">Diajukan ${ft(r.at)} oleh ${esc(r.kadiv)}</span></div>
      <div class="row g-4"><div class="col-lg-7">${kv([['Karyawan', esc(e.n)], ['Divisi', esc(e.d)], ['Status kerja', e.s], ['Jenis pengajuan', JENIS_L[r.jenis]], ['Alasan pelanggaran', esc(r.alasan)],
        ['Bukti', /^https:\/\//.test(r.drive) ? `<a href="${esc(r.drive)}" target="_blank" rel="noopener"><i class="bi bi-link-45deg"></i> Buka tautan Google Drive</a>` : esc(r.drive)]])}${surat}${resp}${kep}${note}</div>
        <div class="col-lg-5"><div class="small fw-semibold text-secondary mb-2">Riwayat</div><ul class="tl">${(r.hist || []).slice().reverse().map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul></div></div>`;
    modal().show();
  }

  // ----- Tab: SP Aktif Divisi -----
  function paneAktif(all) {
    const ids = Object.keys(EMP).filter(i => EMP[i].d === DIV && i !== KHUSUS);
    const rows = ids.map(i => {
      const e = EMP[i], a = spAktif(all, i), n = all.filter(r => r.emp === i && r.no).length;
      let sp, no = '-', akhir = '-', sis = '-';
      if (e.s === 'Freelance') sp = '<span class="badge text-bg-light border text-secondary">Tidak memakai SP</span>';
      else if (a) { sp = katBadge(a.kat); no = `<a href="#detail-${a.id}">${esc(a.no)}</a>`; akhir = fd(a.akhir); sis = `${sisa(a)} hari`; }
      else sp = '<span class="badge text-bg-light border text-secondary">Netral</span>';
      return `<tr><td class="fw-semibold">${esc(e.n)}</td><td>${e.s}</td><td>${sp}</td><td class="text-nowrap">${no}</td><td class="text-nowrap">${akhir}</td><td>${sis}</td><td class="text-end">${n}</td></tr>`;
    }).join('') || '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada karyawan.</td></tr>';
    return `<div class="card card-warning card-outline"><div class="card-header"><h3 class="card-title">SP aktif karyawan divisi ${esc(DIV)}</h3></div>
      <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>Karyawan</th><th>Status kerja</th><th>SP aktif</th><th>Nomor surat</th><th>Berlaku s.d.</th><th>Sisa</th><th class="text-end">Jumlah surat</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="card-footer bg-transparent small text-secondary">Hanya informasi. Masa berlaku 6 bulan ditetapkan HR. Jika tidak ada pelanggaran berulang sampai masa berlaku habis, status kembali netral.</div></div>`;
  }

  // ---------- EVENT ----------
  document.addEventListener('DOMContentLoaded', () => {
    $('#divName').textContent = DIV;
    $('#simDiv').innerHTML = Object.keys(KADIV_OF).map(d => `<option${d === DIV ? ' selected' : ''}>${esc(d)}</option>`).join('');
    $('#simDiv').addEventListener('change', e => { DIV = e.target.value; ME = KADIV_OF[DIV]; jset(K_DIV, DIV); F.box = ''; $('#divName').textContent = DIV; renderAll(); });

    const route = () => {
      const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^detail-(PSP-\d+)$/);
      F.tab = m ? 'riwayat' : ['ajukan', 'riwayat', 'aktif'].includes(h) ? h : 'ajukan';
      if (F.tab !== 'riwayat') F.box = '';
      renderAll();
      if (m) openDetail(m[1]);
    };
    window.addEventListener('hashchange', route);
    $('#dModal').addEventListener('hidden.bs.modal', () => { if (location.hash.startsWith('#detail-')) history.replaceState(null, '', '#riwayat'); });

    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-box]'); if (!b) return;
      ev.preventDefault(); F.box = F.box === b.dataset.box ? '' : b.dataset.box;
      if (location.hash === '#riwayat') renderAll(); else location.hash = 'riwayat';
    });
    const body = $('#tabBody');
    body.addEventListener('submit', ev => { if (ev.target.id === 'fForm') { ev.preventDefault(); submit(); } });
    body.addEventListener('change', ev => { if (ev.target.id === 'fKhusus') { $('#fEmp').value = ''; fillEmp(); } else if (ev.target.id === 'fEmp') updateCtx(); });
    body.addEventListener('input', ev => ev.target.classList.remove('is-invalid'));

    // HR memproses di tab lain: perbarui angka, dan isi tab (kecuali form sedang diisi)
    window.addEventListener('storage', ev => {
      if (ev.key !== K_B10 && ev.key !== K_IN) return;
      renderTop(); if (F.tab !== 'ajukan') renderBody();
    });
    route();
  });
})();