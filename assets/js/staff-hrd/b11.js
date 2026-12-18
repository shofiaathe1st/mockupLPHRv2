(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const rp = n => 'Rp ' + (+n || 0).toLocaleString('id-ID');
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const today = () => nowISO().slice(0, 10);
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const ME = 'Coba Akun';
  const ACARA_URL = 'acara.html'; // [API] halaman Buat Acara

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------- DATA KARYAWAN (dari B06-B07) ----------
  const KATEGORI_DASAR = ['Digital Marketing', 'Coding', 'Kurikulum', 'Media Sosial', 'Administrasi', 'Perpajakan', 'Desain Grafis'];
  let EMP = {};
  // DATA CONTOH untuk uji coba: dipakai bila B06-B07 belum mengirim data. Hapus / set USE_CONTOH = false saat live.
  const USE_CONTOH = true;
  const sr = (nama, penyelenggara, kategori) => ({ nama, penyelenggara, kompetensi: kategori, kategori });
  const EMP_CONTOH = {
    'LP-2026-0011': { n: 'Monkey D. Luffy', d: 'Keuangan', j: 'Staff Penagihan', sert: [] },
    'LP-2026-0012': { n: 'Roronoa Zoro', d: 'Operasional', j: 'Staff Admin', sert: [sr('Dasar Administrasi SDM', 'Kemnaker', 'Administrasi')] },
    'LP-2026-0013': { n: 'Nami', d: 'Marketing', j: 'Staff Marketing', sert: [sr('Meta Ads Specialist', 'Meta Blueprint', 'Digital Marketing'), sr('Social Media Strategy', 'Hubspot Academy', 'Media Sosial')] },
    'LP-2026-0008': { n: 'Usopp', d: 'IT', j: 'Staff IT Support', sert: [sr('Laravel Fundamentals', 'Dicoding', 'Coding'), sr('JavaScript Lanjut', 'Dicoding', 'Coding')] },
    'LP-2026-0009': { n: 'Sanji', d: 'Logistik', j: 'Staff Gudang', sert: [] },
    'LP-2026-0007': { n: 'Tony Tony Chopper', d: 'Logistik', j: 'Staff Purchasing', sert: [sr('Brevet A & B', 'IAI', 'Perpajakan')] },
    'LP-2026-0005': { n: 'Nico Robin', d: 'Operasional', j: 'Staff Admin', sert: [sr('Kurikulum Merdeka', 'Kemdikbud', 'Kurikulum'), sr('Pelatihan Administrasi', 'Contoh Academy', 'Administrasi')] },
    'LP-2023-0002': { n: 'Trafalgar Law', d: 'General Affair', j: 'Admin Gudang', sert: [sr('Desain Poster Canva', 'Skill Academy', 'Desain Grafis')] },
    'LEAP-26-0142': { n: 'Ruka Safitri', d: 'Finance', j: 'Staff Pajak', sert: [sr('Brevet A & B', 'IAI', 'Perpajakan')] },
    'LEAP-26-0139': { n: 'Jiwoo Anggraini', d: 'Finance', j: 'Staff Pajak', sert: [] },
    'LEAP-26-0140': { n: 'Pharita Putri', d: 'General Affair', j: 'Admin Jaringan', sert: [sr('CCNA Introduction', 'Cisco', 'Coding')] },
    'LEAP-26-0131': { n: 'James Kurniawan', d: 'General Affair', j: 'Kurir', sert: [] }
  };
  function loadEmp() {
    let list = []; try { list = JSON.parse(localStorage.getItem('leap_emp_v1')) || []; } catch (e) { /* abaikan */ }
    EMP = Object.fromEntries(list.map(k => [k.id, { n: k.nama, d: k.divisi, j: k.jabatan, sert: k.sertifikat || [] }]));
    if (!list.length && USE_CONTOH) EMP = JSON.parse(JSON.stringify(EMP_CONTOH));
  }
  loadEmp();
  const kategori = () => [...new Set([...KATEGORI_DASAR, ...Object.values(EMP).flatMap(e => e.sert.map(s => s.kategori))])];

  // ---------- STATE ----------
  const KEY = 'leap_b11_v3';
  let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  // Seed uji coba: 1 sedang berjalan, 1 selesai (perlu rencana pengimbasan), 1 disetujui Kadiv (perlu input data), 1 ditolak, 1 sudah ada tracking
  const SEED = { pel: [
    { id: 'PLT-0001', emp: 'LP-2026-0008', nama: 'React untuk Pemula', org: 'Dicoding', kat: 'Coding', format: 'Online', mulai: '2026-12-10', selesai: '2026-12-28', biaya: 1500000, skema: 'Full Subsidi', relevan: 'Dashboard internal LEAP', src: 'HRD', status: 'Terdaftar', alasan: '', by: ME, at: '2026-12-03T09:30' },
    { id: 'PLT-0002', emp: 'LP-2026-0013', nama: 'Content Creator Bootcamp', org: 'Skill Academy', kat: 'Media Sosial', format: 'Offline', mulai: '2026-11-05', selesai: '2026-11-07', biaya: 2400000, skema: 'Parsial', relevan: 'Konten sosial media LEAP', src: 'HRD', status: 'Terdaftar', alasan: '', by: ME, at: '2026-10-28T13:10' },
    { id: 'PLT-0003', emp: 'LP-2026-0012', nama: 'Excel untuk Administrasi', org: 'Skill Academy', kat: 'Administrasi', format: 'Online', mulai: '2026-11-10', selesai: '2026-11-12', biaya: 500000, skema: 'Full Subsidi', relevan: 'Rekap data operasional', src: 'HRD', status: 'Terdaftar', alasan: '', by: ME, at: '2026-11-01T10:00' },
    { id: 'PLT-0004', emp: 'LP-2026-0005', nama: 'Desain Pembelajaran Berbasis Proyek', org: '', kat: 'Kurikulum', format: 'Online', mulai: '', selesai: '', biaya: 0, skema: 'Full Subsidi', relevan: 'Pembaruan modul kurikulum', src: 'Karyawan', status: 'Disetujui Kadiv', alasan: '', by: 'Nico Robin', at: '2026-12-15T08:45' },
    { id: 'PLT-0005', emp: 'LP-2026-0007', nama: 'Public Speaking', org: 'Skill Academy', kat: 'Administrasi', format: 'Offline', mulai: '2027-01-10', selesai: '2027-01-12', biaya: 900000, skema: 'Parsial', relevan: 'Presentasi ke vendor', src: 'Karyawan', status: 'Ditolak Kadiv', alasan: 'Tidak relevan dengan target divisi Logistik Q1', by: 'Tony Tony Chopper', at: '2026-12-14T09:00' }
  ], trk: [
    { id: 'KS-0001', emp: 'LP-2026-0013', pel: 'PLT-0002', topik: 'Teknik membuat konten reels untuk tim marketing', target: 'Tim Marketing', tgl: '2026-12-12', real: '', format: 'Workshop tatap muka', status: 'Berjalan', catatan: '', at: '2026-11-20T09:00', verif: null }
  ] };
  if (!S || !S.pel) S = USE_CONTOH ? JSON.parse(JSON.stringify(SEED)) : { pel: [], trk: [] };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const pelOf = id => S.pel.find(p => p.id === id);
  const trkOf = id => S.trk.find(k => k.id === id);
  const nextId = (pre, arr) => `${pre}-${String(arr.reduce((m, x) => Math.max(m, +x.id.split('-')[1]), 0) + 1).padStart(4, '0')}`;
  const nama = id => (EMP[id] ? EMP[id].n : id);

  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }
  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d, w: nowISO(), h }); };
  const modal = id => bootstrap.Modal.getOrCreateInstance($(id));
  const opts = (arr, sel) => arr.map(x => `<option${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const field = (id, label, input, col = 'col-md-6') => `<div class="${col}"><label class="form-label small fw-semibold" for="${id}">${label}</label>${input}</div>`;

  // ---------- TURUNAN ----------
  const expertise = id => [...new Set(EMP[id].sert.map(s => s.kategori))];
  const sesiSelesai = id => S.trk.filter(k => k.emp === id && k.status === 'Selesai' && k.verif).length; // hanya yang terverifikasi
  const terdaftar = p => p.status === 'Terdaftar' || p.status === 'Diajukan ke Kadiv';
  function statusPel(id) {
    const t = today(), l = S.pel.filter(p => p.emp === id && terdaftar(p) && p.mulai);
    if (l.some(p => p.mulai <= t && t <= p.selesai)) return ['Sedang pelatihan', 'primary'];
    if (l.some(p => p.mulai > t)) return ['Terjadwal', 'info'];
    return ['-', ''];
  }
  const perluInput = () => S.pel.filter(p => p.status === 'Disetujui Kadiv');
  const perluTracking = () => S.pel.filter(p => p.status === 'Terdaftar' && p.selesai < today() && !S.trk.some(k => k.pel === p.id));
  const badges = () => {
    const n = perluTracking().length + perluInput().length;
    if (window.setNavBadge) window.setNavBadge('B11.html', n);
    $('#tabBadge').textContent = n; $('#tabBadge').classList.toggle('d-none', !n);
  };
  const info = (t, i, c, n) => `<div class="col-6 col-xl-3"><div class="info-box mb-0"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></div></div>`;
  const empty = '<tr><td colspan="7" class="text-center text-secondary py-4">Belum ada data.</td></tr>';

  // ---------- TAB 1: PENGAJUAN PELATIHAN ----------
  const PC = { 'Diajukan ke Kadiv': 'secondary', 'Menunggu Kadiv': 'secondary', 'Disetujui Kadiv': 'warning', 'Ditolak Kadiv': 'danger', Terdaftar: 'success' };
  function renderP() {
    const rows = S.pel.slice().sort((a, b) => b.at.localeCompare(a.at));
    $('#pCount').textContent = `${rows.length} pengajuan`;
    const n = perluInput().length;
    if ($('#pInfo')) $('#pInfo').innerHTML = n ? `<div class="alert alert-warning small mb-0 rounded-0"><i class="bi bi-bell me-1"></i>${n} pengajuan disetujui Kadiv, menunggu input data pelatihan.</div>` : '';
    $('#pBody').innerHTML = rows.map(p => `<tr><td class="text-nowrap">${p.id}</td>
      <td><div class="fw-semibold">${esc(nama(p.emp))}</div><div class="small text-secondary">${p.emp in EMP ? esc(EMP[p.emp].d) : ''}${p.src === 'Karyawan' ? ' · dari karyawan' : ''}</div></td>
      <td><div class="fw-semibold">${esc(p.nama)}</div><div class="small text-secondary">${esc(p.org || '-')} · ${esc(p.format)} · ${esc(p.kat)}</div></td>
      <td class="text-nowrap">${p.mulai ? `${fd(p.mulai)}<div class="small text-secondary">s/d ${fd(p.selesai)}</div>` : '-'}</td>
      <td class="text-nowrap">${rp(p.biaya)}<div class="small text-secondary">${esc(p.skema)}</div></td>
      <td><span class="badge rounded-pill text-bg-${PC[p.status]}">${p.status}</span>${p.status === 'Ditolak Kadiv' ? `<div class="small text-danger mt-1">Alasan: ${esc(p.alasan || '-')}</div>` : ''}</td>
      <td class="text-end text-nowrap">${p.status === 'Disetujui Kadiv' ? `<button class="btn btn-sm btn-primary" data-new-pel="${p.emp}" data-pel-id="${p.id}">Input data</button>` : ''}</td></tr>`).join('') || empty;
  }

  function openPelForm(empId, pelId) {
    const e = pelId ? pelOf(pelId) : {}, v = k => esc(e[k] ?? '');
    $('#fTitle').textContent = pelId ? 'Input data pelatihan (disetujui Kadiv)' : 'Ajukan pelatihan';
    $('#fBody').innerHTML = `<div class="row g-3">
      ${field('pEmp', 'Karyawan', `<select id="pEmp" class="form-select"${pelId ? ' disabled' : ''}>${Object.keys(EMP).map(i => `<option value="${i}"${i === empId ? ' selected' : ''}>${esc(EMP[i].n)} · ${esc(i)} · ${esc(EMP[i].d)}</option>`).join('')}</select>`, 'col-12')}
      ${field('pNama', 'Nama pelatihan', `<input id="pNama" class="form-control" maxlength="80" value="${v('nama')}">`)}
      ${field('pOrg', 'Penyelenggara', `<input id="pOrg" class="form-control" maxlength="60" value="${v('org')}">`)}
      ${field('pKat', 'Kategori expertise', `<select id="pKat" class="form-select">${opts(kategori(), e.kat)}</select>`)}
      ${field('pFormat', 'Format', `<select id="pFormat" class="form-select">${opts(['Online', 'Offline'], e.format)}</select>`)}
      ${field('pMulai', 'Tanggal mulai', `<input id="pMulai" type="date" class="form-control" value="${v('mulai')}">`)}
      ${field('pSelesai', 'Tanggal selesai', `<input id="pSelesai" type="date" class="form-control" value="${v('selesai')}">`)}
      ${field('pBiaya', 'Biaya (Rp)', `<input id="pBiaya" type="number" min="0" step="1000" class="form-control" value="${e.biaya || 0}">`)}
      ${field('pSkema', 'Skema pembiayaan', `<select id="pSkema" class="form-select">${opts(['Full Subsidi', 'Parsial', 'Biaya Sendiri'], e.skema)}</select>`)}
      ${field('pRelevan', 'Relevansi dengan LEAP', `<textarea id="pRelevan" rows="2" class="form-control">${v('relevan')}</textarea>`, 'col-12')}
    </div><div class="form-text mt-2">${pelId ? 'Setelah disimpan, status menjadi Terdaftar dan karyawan masuk Talent Pool.' : 'Setelah diajukan, sistem mengirim notifikasi ke Kadiv HRD.'}</div>`;
    $('#fFoot').innerHTML = `<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" data-act="save-pel" data-id="${pelId || ''}">${pelId ? 'Simpan data' : 'Ajukan'}</button>`;
    modal('#dModal').hide(); modal('#fModal').show();
  }

  function savePel(pelId) {
    const v = id => $('#' + id).value.trim();
    const bad = ['pNama', 'pOrg', 'pMulai', 'pSelesai', 'pRelevan'].filter(id => !v(id));
    if (!bad.length && v('pSelesai') < v('pMulai')) bad.push('pSelesai');
    $$('#fBody .is-invalid').forEach(x => x.classList.remove('is-invalid'));
    if (bad.length) { bad.forEach(id => $('#' + id).classList.add('is-invalid')); return toast('Lengkapi isian yang ditandai (tanggal selesai harus setelah mulai)', 'danger'); }
    const d = { nama: v('pNama'), org: v('pOrg'), kat: v('pKat'), format: v('pFormat'), mulai: v('pMulai'), selesai: v('pSelesai'), biaya: +v('pBiaya') || 0, skema: v('pSkema'), relevan: v('pRelevan') };
    if (pelId) Object.assign(pelOf(pelId), d, { status: 'Terdaftar' });
    else S.pel.push({ id: nextId('PLT', S.pel), emp: v('pEmp'), src: 'HRD', status: 'Diajukan ke Kadiv', alasan: '', by: ME, at: nowISO(), ...d });
    save(); modal('#fModal').hide();
    if (!pelId) notify('mortarboard', 'info', 'Pengajuan pelatihan baru', `${nama(v('pEmp'))} · ${d.nama}`, 'B11.html#pelatihan');
    toast(pelId ? 'Data pelatihan tersimpan, Talent Pool diperbarui' : 'Pengajuan disimpan, notifikasi terkirim ke Kadiv HRD', 'success'); route();
  }

  // ---------- TAB 2: TALENT POOL ----------
  const F = { q: '', kat: '' };
  function renderT() {
    const ids = Object.keys(EMP);
    $('#tBoxes').innerHTML = info('Karyawan aktif', 'people', 'primary', ids.length) + info('Punya expertise', 'award', 'success', ids.filter(i => expertise(i).length).length)
      + info('Sedang pelatihan', 'mortarboard', 'info', ids.filter(i => statusPel(i)[0] === 'Sedang pelatihan').length) + info('Perlu tracking', 'diagram-3', 'danger', perluTracking().length);
    $('#tKat').innerHTML = `<button type="button" class="kat-chip ${F.kat ? '' : 'active'}" data-kat="">Semua<b>${ids.length}</b></button>`
      + kategori().map(k => `<button type="button" class="kat-chip ${F.kat === k ? 'active' : ''}" data-kat="${esc(k)}">${esc(k)}<b>${ids.filter(i => expertise(i).includes(k)).length}</b></button>`).join('');
    const dv = $('#tDiv').value;
    $('#tDiv').innerHTML = '<option value="">Semua divisi</option>' + [...new Set(ids.map(i => EMP[i].d))].sort().map(d => `<option${d === dv ? ' selected' : ''}>${esc(d)}</option>`).join('');
    const q = F.q.toLowerCase();
    const rows = ids.filter(i => { const e = EMP[i];
      return (!q || [i, e.n, e.j, e.d, ...e.sert.map(s => s.nama)].join(' ').toLowerCase().includes(q)) && (!$('#tDiv').value || e.d === $('#tDiv').value) && (!F.kat || expertise(i).includes(F.kat)); });
    $('#tCount').textContent = `${rows.length} dari ${ids.length} karyawan`;
    $('#tBody').innerHTML = rows.map(i => { const e = EMP[i], [sl, sc] = statusPel(i), ex = expertise(i);
      return `<tr><td><a href="#" class="fw-semibold text-reset text-decoration-none" data-detail="${i}">${esc(e.n)}</a><div class="small text-secondary">${esc(i)} · ${esc(e.j)} · ${esc(e.d)}</div></td>
      <td>${ex.map(x => `<span class="badge rounded-pill text-bg-success me-1">${esc(x)}</span>`).join('') || '<span class="small text-secondary">Belum ada</span>'}</td>
      <td class="text-center">${e.sert.length}</td><td class="text-center">${sesiSelesai(i)}</td>
      <td>${sc ? `<span class="badge rounded-pill text-bg-${sc}">${sl}</span>` : '-'}</td>
      <td class="text-end"><button class="btn btn-sm btn-outline-secondary" data-detail="${i}">Detail</button></td></tr>`; }).join('')
      || `<tr><td colspan="6" class="text-center text-secondary py-4">${ids.length ? 'Tidak ada karyawan yang cocok.' : 'Data karyawan belum tersedia. Buka menu Database Karyawan (B06-B07) sekali.'}</td></tr>`;
  }

  function openDetail(id) {
    const e = EMP[id], pl = S.pel.filter(p => p.emp === id && p.status === 'Terdaftar'), tk = S.trk.filter(k => k.emp === id);
    $('#dTitle').textContent = e.n;
    $('#dBody').innerHTML = `<div class="row g-4"><div class="col-md-6">${kv([['LEAP ID', esc(id)], ['Jabatan', esc(e.j)], ['Divisi', esc(e.d)], ['Expertise', expertise(id).map(esc).join(', ') || '-'], ['Pengimbasan selesai', sesiSelesai(id)]])}
      <div class="small fw-semibold text-secondary mt-3 mb-1">Sertifikat</div>${e.sert.map(s => `<div class="small"><i class="bi bi-patch-check text-success me-1"></i>${esc(s.nama)} · ${esc(s.penyelenggara)}</div>`).join('') || '<span class="small text-secondary">Belum ada.</span>'}</div>
      <div class="col-md-6"><div class="small fw-semibold text-secondary mb-1">Pelatihan</div>${pl.map(p => `<div class="small mb-1">${esc(p.nama)} · ${fd(p.mulai)} s/d ${fd(p.selesai)}</div>`).join('') || '<span class="small text-secondary">Belum ada.</span>'}
      <div class="small fw-semibold text-secondary mt-3 mb-1">Pengimbasan</div>${tk.map(k => `<div class="small mb-1">${esc(k.topik)} · ${k.status}${k.verif ? ' (terverifikasi)' : ''}</div>`).join('') || '<span class="small text-secondary">Belum ada.</span>'}</div></div>`;
    $('#dFoot').innerHTML = `<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button><button class="btn btn-primary" data-new-pel="${id}">Ajukan pelatihan</button>`;
    modal('#dModal').show();
  }

  // ---------- TAB 3: TRACKING PENGIMBASAN ----------
  const KC = { Direncanakan: 'secondary', Berjalan: 'info', Selesai: 'success' };
  function renderK() {
    $('#kTodo').innerHTML = perluTracking().map(p => `<div class="todo-row"><div><div class="fw-semibold">${esc(nama(p.emp))} · ${esc(p.nama)}</div><div class="small text-secondary">Selesai ${fd(p.selesai)}</div></div>
      <button class="btn btn-sm btn-primary text-nowrap" data-new-trk="${p.id}">Buat rencana</button></div>`).join('')
      || '<span class="text-secondary small"><i class="bi bi-check-circle me-1"></i>Semua pelatihan selesai sudah punya rencana pengimbasan.</span>';
    const rows = S.trk.slice().sort((a, b) => b.tgl.localeCompare(a.tgl));
    $('#kCount').textContent = `${rows.length} rencana`;
    $('#kBody').innerHTML = rows.map(k => `<tr><td><div class="fw-semibold">${esc(nama(k.emp))}</div></td><td>${esc(pelOf(k.pel) ? pelOf(k.pel).nama : '-')}</td>
      <td>${esc(k.topik)}<div class="small text-secondary">${esc(k.format)} · ${esc(k.target)}</div></td>
      <td class="text-nowrap">${fd(k.tgl)}<div class="small text-secondary">Realisasi: ${fd(k.real)}</div></td>
      <td><span class="badge rounded-pill text-bg-${KC[k.status]}">${k.status === 'Berjalan' ? 'Sedang berjalan' : k.status}</span>${k.status === 'Selesai' ? (k.verif ? `<div><span class="badge rounded-pill text-bg-success mt-1">Terverifikasi</span></div><div class="small text-secondary">${esc(k.verif.by)} · ${fd(k.verif.at)}</div>` : '<div><span class="badge rounded-pill text-bg-warning mt-1">Belum diverifikasi</span></div>') : ''}</td>
      <td class="text-end text-nowrap">${k.status === 'Selesai' && !k.verif ? `<button class="btn btn-sm btn-success" data-verif-trk="${k.id}">Verifikasi</button> ` : ''}<button class="btn btn-sm btn-outline-primary" data-edit-trk="${k.id}">Edit</button></td></tr>`).join('')
      || '<tr><td colspan="6" class="text-center text-secondary py-4">Belum ada rencana pengimbasan.</td></tr>';
  }

  function openTrkForm(pelId, trkId) {
    const k = trkId ? trkOf(trkId) : { pel: pelId, emp: pelOf(pelId).emp, topik: '', target: '', tgl: '', real: '', format: 'Workshop tatap muka', status: 'Direncanakan', catatan: '' };
    const p = pelOf(k.pel);
    $('#fTitle').textContent = `${trkId ? 'Edit' : 'Rencana'} pengimbasan · ${nama(k.emp)}`;
    $('#fBody').innerHTML = `<div class="alert alert-light border small mb-3">Pelatihan: <b>${esc(p ? p.nama : '-')}</b></div><div class="row g-3">
      ${field('kTopik', 'Materi yang dibagikan', `<input id="kTopik" class="form-control" maxlength="100" value="${esc(k.topik)}">`, 'col-12')}
      ${field('kTarget', 'Sasaran peserta', `<input id="kTarget" class="form-control" maxlength="60" value="${esc(k.target)}">`)}
      ${field('kFormat', 'Bentuk pengimbasan', `<select id="kFormat" class="form-select">${opts(['Workshop tatap muka', 'Presentasi online', 'Dokumen / modul', 'Pendampingan langsung'], k.format)}</select>`)}
      ${field('kTgl', 'Tanggal rencana', `<input id="kTgl" type="date" class="form-control" value="${esc(k.tgl)}">`)}
      ${field('kReal', 'Tanggal realisasi', `<input id="kReal" type="date" class="form-control" value="${esc(k.real || '')}">`)}
      ${field('kStatus', 'Status', `<select id="kStatus" class="form-select">${opts(['Direncanakan', 'Berjalan', 'Selesai'], k.status)}</select>`)}
      ${trkId ? `<div class="col-md-6 d-flex align-items-end"><a class="btn btn-outline-primary" href="${ACARA_URL}?ref=${k.id}&judul=${encodeURIComponent(k.topik)}&tgl=${k.tgl}"><i class="bi bi-calendar-plus me-1"></i>Buat acara</a></div>` : ''}
      ${field('kCatatan', 'Catatan hasil', `<textarea id="kCatatan" rows="2" class="form-control">${esc(k.catatan)}</textarea>`, 'col-12')}
    </div><div class="form-text mt-2">Status Selesai wajib berisi tanggal realisasi dan perlu diverifikasi sebelum dihitung di Talent Pool.</div>`;
    $('#fFoot').innerHTML = `<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" data-act="save-trk" data-id="${trkId || ''}" data-pel="${k.pel}">Simpan</button>`;
    modal('#fModal').show();
  }

  function saveTrk(trkId, pelId) {
    const v = id => $('#' + id).value.trim(), bad = ['kTopik', 'kTarget', 'kTgl'].filter(id => !v(id));
    if (v('kStatus') === 'Selesai' && !v('kReal')) bad.push('kReal');
    $$('#fBody .is-invalid').forEach(x => x.classList.remove('is-invalid'));
    if (bad.length) { bad.forEach(id => $('#' + id).classList.add('is-invalid')); return toast('Lengkapi isian yang ditandai', 'danger'); }
    const d = { topik: v('kTopik'), target: v('kTarget'), tgl: v('kTgl'), real: v('kReal'), format: v('kFormat'), status: v('kStatus'), catatan: v('kCatatan') };
    if (trkId) { const k = trkOf(trkId); if (d.status !== 'Selesai' || d.real !== k.real) k.verif = null; Object.assign(k, d); }
    else S.trk.push({ id: nextId('KS', S.trk), pel: pelId, emp: pelOf(pelId).emp, at: nowISO(), verif: null, ...d });
    save(); modal('#fModal').hide(); toast('Tracking disimpan', 'success'); route();
  }

  function verifTrk(id) {
    trkOf(id).verif = { by: ME, at: nowISO() }; save();
    toast('Pengimbasan terverifikasi, Talent Pool diperbarui', 'success'); route();
  }

  // ---------- ROUTER & EVENT ----------
  function route() {
    const h = location.hash.slice(1), key = ['pelatihan', 'talent', 'tracking'].includes(h) ? h : 'pelatihan';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('.leap-tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === key));
    ({ pelatihan: renderP, talent: renderT, tracking: renderK })[key](); badges();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#tQ').addEventListener('input', e => { F.q = e.target.value.trim(); renderT(); });
    $('#tDiv').addEventListener('change', renderT);
    $('#tReset').addEventListener('click', () => { Object.assign(F, { q: '', kat: '' }); $('#tQ').value = ''; $('#tDiv').value = ''; renderT(); });
    document.addEventListener('click', e => {
      const c = s => e.target.closest(s); let b;
      if ((b = c('[data-kat]'))) { F.kat = b.dataset.kat; renderT(); }
      else if ((b = c('[data-detail]'))) { e.preventDefault(); openDetail(b.dataset.detail); }
      else if ((b = c('[data-new-pel]'))) { openPelForm(b.dataset.newPel, b.dataset.pelId); }
      else if ((b = c('[data-new-trk]'))) { openTrkForm(b.dataset.newTrk, ''); }
      else if ((b = c('[data-edit-trk]'))) { openTrkForm(null, b.dataset.editTrk); }
      else if ((b = c('[data-verif-trk]'))) { verifTrk(b.dataset.verifTrk); }
      else if ((b = c('[data-act="save-pel"]'))) { savePel(b.dataset.id); }
      else if ((b = c('[data-act="save-trk"]'))) { saveTrk(b.dataset.id, b.dataset.pel); }
    });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => {
      if (e.key === 'leap_emp_v1') loadEmp();
      if (e.key === KEY) { try { S = JSON.parse(e.newValue) || S; } catch (x) { /* abaikan */ } }
      if (e.key === KEY || e.key === 'leap_emp_v1') route();
    });
    route();
  });
})();