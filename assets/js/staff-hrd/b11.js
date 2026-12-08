/* =========================================================
   b11.js - B-11 Employee Development: Talent Pool (role: Staff HRD)
   Alur flowchart B-11, lane Staff HRD:
     1. Staff HRD membuka menu Talent Pool -> sistem menampilkan karyawan aktif
        & kategori expertise (otomatis dari sertifikasi / pelatihan)
     2. Staff HRD melihat kategori talent pool seluruh divisi (filter)
        (pemetaan keahlian & tambah kategori = tugas Kadiv HRD, di sini hanya dilihat)
     3. Staff HRD mengajukan pelatihan untuk karyawan dari talent pool
        -> sistem menyimpan pengajuan & kirim notifikasi ke Kadiv HRD
     4. Staff HRD melakukan tracking rencana pengimbasan (knowledge sharing)
        pasca pelatihan per karyawan -> sistem menyimpan hasil tracking & memperbarui talent pool
   Semua data = CONTOH. Ganti yang bertanda [API] dengan data asli.
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const rp = n => 'Rp ' + (+n || 0).toLocaleString('id-ID');
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const today = () => nowISO().slice(0, 10);
  const clone = o => JSON.parse(JSON.stringify(o));
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const ME = 'Coba Akun';

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------- DATA CONTOH [API] ----------
  // Kategori expertise: dikelola Kadiv HRD (Staff HRD hanya membaca)
  const KATEGORI = ['Digital Marketing', 'Coding', 'Kurikulum', 'Media Sosial', 'Administrasi', 'Perpajakan', 'Desain Grafis'];
  // Karyawan aktif (salinan dari Master Data B-06/B-07; expertise = turunan dari sertifikat). sert: [nama, penyelenggara, tanggal, kategori]
  const EMP = {
    E01: { n: 'Andi Prasetyo', d: 'IT', j: 'Staff IT', sert: [['Laravel Fundamentals', 'Dicoding', '2026-05-12', 'Coding'], ['Web Security Basics', 'Dicoding', '2026-09-02', 'Coding']] },
    E02: { n: 'Siti Aminah', d: 'Finance', j: 'Staff Pajak', sert: [['Brevet A & B', 'IAI', '2026-03-20', 'Perpajakan']] },
    E03: { n: 'Budi Santoso', d: 'Marketing', j: 'Staff Marketing', sert: [['Meta Ads Specialist', 'Meta Blueprint', '2026-06-14', 'Digital Marketing'], ['Social Media Strategy', 'Hubspot Academy', '2026-08-01', 'Media Sosial']] },
    E04: { n: 'Dewi Lestari', d: 'Finance', j: 'Staff Keuangan', sert: [] },
    E05: { n: 'Rizky Pratama', d: 'Marketing', j: 'Staff Marketing', sert: [['SEO Intermediate', 'Google Skillshop', '2026-04-09', 'Digital Marketing']] },
    E06: { n: 'Karina', d: 'Human Resource', j: 'Staff HRD', sert: [['Dasar Administrasi SDM', 'Kemnaker', '2026-02-11', 'Administrasi']] },
    E07: { n: 'Winter', d: 'Operasional', j: 'Staff Operasional', sert: [['Kurikulum Merdeka', 'Kemdikbud', '2026-01-25', 'Kurikulum'], ['Asesmen Pembelajaran', 'Kemdikbud', '2026-07-30', 'Kurikulum']] },
    E08: { n: 'Giselle', d: 'General Affair', j: 'Staff GA', sert: [['Desain Poster Canva', 'Skill Academy', '2026-05-05', 'Desain Grafis']] },
    E09: { n: 'Ningning', d: 'IT', j: 'Staff IT', sert: [['JavaScript Lanjut', 'Dicoding', '2026-06-22', 'Coding'], ['UI Dasar', 'Skill Academy', '2026-10-03', 'Desain Grafis']] },
    E10: { n: 'Jungwon', d: 'Operasional', j: 'Staff Operasional', sert: [] },
    E11: { n: 'James Kurniawan', d: 'General Affair', j: 'Kurir', sert: [] },
    E12: { n: 'Pharita Putri', d: 'General Affair', j: 'Admin Jaringan', sert: [['CCNA Introduction', 'Cisco', '2026-08-18', 'Coding']] }
  };
  const SKEMA = ['Full Subsidi', 'Parsial', 'Biaya Sendiri'];
  const FORMAT = ['Online', 'Offline'];
  const SEED = {
    pel: [
      { id: 'PLT-0001', emp: 'E09', nama: 'React untuk Pemula', org: 'Dicoding', kat: 'Coding', format: 'Online', mulai: '2026-11-10', selesai: '2026-11-28', biaya: 1500000, skema: 'Full Subsidi', relevan: 'Dashboard internal LEAP memakai JavaScript modern', link: '', by: 'Coba Akun', at: '2026-11-03T09:30' },
      { id: 'PLT-0002', emp: 'E03', nama: 'Content Creator Bootcamp', org: 'Skill Academy', kat: 'Media Sosial', format: 'Offline', mulai: '2026-11-05', selesai: '2026-11-07', biaya: 2400000, skema: 'Parsial', relevan: 'Meningkatkan konten sosial media LEAP', link: '', by: 'Coba Akun', at: '2026-10-28T13:10' },
      { id: 'PLT-0003', emp: 'E05', nama: 'Google Analytics 4 Mahir', org: 'Google Skillshop', kat: 'Digital Marketing', format: 'Online', mulai: '2026-12-02', selesai: '2026-12-20', biaya: 0, skema: 'Full Subsidi', relevan: 'Pelaporan performa campaign', link: '', by: 'Coba Akun', at: '2026-11-25T10:00' },
      { id: 'PLT-0004', emp: 'E07', nama: 'Desain Pembelajaran Berbasis Proyek', org: 'Kemdikbud', kat: 'Kurikulum', format: 'Online', mulai: '2027-01-12', selesai: '2027-01-14', biaya: 800000, skema: 'Full Subsidi', relevan: 'Pembaruan modul kurikulum', link: '', by: 'Coba Akun', at: '2026-12-01T08:45' }
    ],
    trk: [
      { id: 'KS-0001', emp: 'E03', pel: 'PLT-0002', topik: 'Teknik membuat konten reels untuk tim marketing', target: 'Tim Marketing (6 orang)', tgl: '2026-12-12', format: 'Workshop tatap muka', status: 'Direncanakan', catatan: '', at: '2026-11-20T09:00' }
    ]
  };

  // ---------- STATE ----------
  const KEY = 'leap_b11_v1';
  let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.pel) S = clone(SEED);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const pelOf = id => S.pel.find(p => p.id === id);
  const trkOf = id => S.trk.find(k => k.id === id);
  const nextId = (pre, arr) => `${pre}-${String(arr.reduce((m, x) => Math.max(m, +x.id.split('-')[1]), 0) + 1).padStart(4, '0')}`;

  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }
  // notif.js belum punya pushNotif: bila ditambahkan, notifikasi ikut muncul di lonceng
  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d, w: nowISO(), h }); };

  // ---------- TURUNAN ----------
  const expertise = id => [...new Set(EMP[id].sert.map(s => s[3]))];
  const sesiSelesai = id => S.trk.filter(k => k.emp === id && k.status === 'Selesai').length;
  function statusPel(id) {
    const t = today(), list = S.pel.filter(p => p.emp === id);
    if (list.some(p => p.mulai <= t && t <= p.selesai)) return ['Sedang pelatihan', 'primary'];
    if (list.some(p => p.mulai > t)) return ['Terjadwal', 'info'];
    return ['-', ''];
  }
  // Pelatihan yang sudah lewat tanggal selesai dan belum punya rencana pengimbasan
  const perluTracking = () => S.pel.filter(p => p.selesai < today() && !S.trk.some(k => k.pel === p.id));
  const badges = () => {
    const n = perluTracking().length;
    if (window.setNavBadge) window.setNavBadge('B11.html', n);
    $('#tabBadge').textContent = n; $('#tabBadge').classList.toggle('d-none', !n);
  };
  const info = (t, i, c, n) => `<div class="col-6 col-xl-3"><div class="info-box mb-0"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></div></div>`;
  const modal = id => bootstrap.Modal.getOrCreateInstance($(id));
  const opts = (arr, sel) => arr.map(x => `<option${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const empOpts = sel => Object.keys(EMP).map(i => `<option value="${i}"${i === sel ? ' selected' : ''}>${esc(EMP[i].n)} · ${esc(EMP[i].d)}</option>`).join('');

  // ---------- TAB 1: TALENT POOL ----------
  const F = { q: '', div: '', st: '', kat: '' };
  function renderT() {
    const ids = Object.keys(EMP), t = today();
    const sedang = ids.filter(i => statusPel(i)[0] === 'Sedang pelatihan').length;
    $('#tBoxes').innerHTML = info('Karyawan aktif', 'people', 'primary', ids.length) + info('Punya expertise', 'award', 'success', ids.filter(i => expertise(i).length).length)
      + info('Sedang pelatihan', 'mortarboard', 'info', sedang) + info('Perlu tracking pengimbasan', 'diagram-3', 'danger', perluTracking().length);

    $('#tKat').innerHTML = `<button type="button" class="kat-chip ${F.kat ? '' : 'active'}" data-kat="">Semua<b>${ids.length}</b></button>`
      + KATEGORI.map(k => `<button type="button" class="kat-chip ${F.kat === k ? 'active' : ''}" data-kat="${esc(k)}">${esc(k)}<b>${ids.filter(i => expertise(i).includes(k)).length}</b></button>`).join('');

    const dv = $('#tDiv').value;
    $('#tDiv').innerHTML = '<option value="">Semua divisi</option>' + [...new Set(ids.map(i => EMP[i].d))].sort().map(d => `<option${d === dv ? ' selected' : ''}>${esc(d)}</option>`).join('');
    const st = $('#tSt').value;
    $('#tSt').innerHTML = '<option value="">Semua status</option>' + ['Sedang pelatihan', 'Terjadwal'].map(s => `<option${s === st ? ' selected' : ''}>${s}</option>`).join('');

    const q = F.q.toLowerCase();
    const rows = ids.filter(i => {
      const e = EMP[i];
      return (!q || [e.n, e.j, e.d, ...e.sert.map(s => s[0])].join(' ').toLowerCase().includes(q))
        && (!$('#tDiv').value || e.d === $('#tDiv').value) && (!$('#tSt').value || statusPel(i)[0] === $('#tSt').value)
        && (!F.kat || expertise(i).includes(F.kat));
    });
    $('#tCount').textContent = `${rows.length} dari ${ids.length} karyawan`;
    $('#tBody').innerHTML = rows.map(i => {
      const e = EMP[i], [sl, sc] = statusPel(i), ex = expertise(i);
      return `<tr><td><a href="#" class="fw-semibold text-reset text-decoration-none" data-detail="${i}">${esc(e.n)}</a><div class="small text-secondary">${esc(e.j)} · ${esc(e.d)}</div></td>
      <td>${ex.length ? ex.map(x => `<span class="badge rounded-pill text-bg-success me-1">${esc(x)}</span>`).join('') : '<span class="small text-secondary">Belum ada</span>'}</td>
      <td class="text-center">${e.sert.length}</td><td class="text-center">${sesiSelesai(i)}</td>
      <td>${sc ? `<span class="badge rounded-pill text-bg-${sc}">${sl}</span>` : '<span class="text-secondary">-</span>'}</td>
      <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-secondary" data-detail="${i}">Detail</button> <button class="btn btn-sm btn-primary" data-new-pel="${i}">Ajukan pelatihan</button></td></tr>`;
    }).join('') || '<tr><td colspan="6" class="text-center text-secondary py-4">Tidak ada karyawan yang cocok dengan filter.</td></tr>';
  }

  function openDetail(id) {
    const e = EMP[id], ex = expertise(id), pl = S.pel.filter(p => p.emp === id), tk = S.trk.filter(k => k.emp === id);
    $('#dTitle').textContent = e.n;
    $('#dBody').innerHTML = `<div class="row g-4"><div class="col-md-6">
      ${kv([['Jabatan', esc(e.j)], ['Divisi', esc(e.d)], ['Expertise', ex.map(x => `<span class="badge rounded-pill text-bg-success me-1">${esc(x)}</span>`).join('') || '-'], ['Pengimbasan selesai', sesiSelesai(id)]])}
      <div class="small fw-semibold text-secondary mt-3 mb-1">Sertifikat</div>
      ${e.sert.length ? `<ul class="chk">${e.sert.map(s => `<li><i class="bi bi-patch-check text-success me-1"></i>${esc(s[0])}<div class="small text-secondary ms-4">${esc(s[1])} · ${fd(s[2])} · ${esc(s[3])}</div></li>`).join('')}</ul>` : '<span class="small text-secondary">Belum ada sertifikat.</span>'}</div>
      <div class="col-md-6"><div class="small fw-semibold text-secondary mb-1">Riwayat pelatihan (dari pengajuan HR)</div>
      <ul class="tl mb-3">${pl.map(p => `<li><div class="small text-secondary">${fd(p.mulai)} s/d ${fd(p.selesai)}</div>${esc(p.nama)}<div class="small text-secondary">${esc(p.org)} · ${esc(p.skema)}</div></li>`).join('') || '<li class="text-secondary">Belum ada.</li>'}</ul>
      <div class="small fw-semibold text-secondary mb-1">Pengimbasan</div>
      <ul class="tl mb-0">${tk.map(k => `<li><div class="small text-secondary">${fd(k.tgl)} · ${esc(k.status)}</div>${esc(k.topik)}</li>`).join('') || '<li class="text-secondary">Belum ada.</li>'}</ul></div></div>`;
    $('#dFoot').innerHTML = `<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button><button class="btn btn-primary" data-new-pel="${id}"><i class="bi bi-mortarboard me-1"></i>Ajukan pelatihan</button>`;
    modal('#dModal').show();
  }

  // ---------- TAB 2: PENGAJUAN PELATIHAN ----------
  function renderP() {
    const rows = S.pel.slice().sort((a, b) => b.at.localeCompare(a.at));
    $('#pCount').textContent = `${rows.length} pengajuan`;
    $('#pBody').innerHTML = rows.map(p => `<tr><td class="text-nowrap">${p.id}</td>
      <td><div class="fw-semibold">${esc(EMP[p.emp].n)}</div><div class="small text-secondary">${esc(EMP[p.emp].d)}</div></td>
      <td><div class="fw-semibold">${esc(p.nama)}</div><div class="small text-secondary">${esc(p.org)} · ${esc(p.format)} · <span class="badge rounded-pill text-bg-secondary">${esc(p.kat)}</span></div></td>
      <td class="text-nowrap">${fd(p.mulai)}<div class="small text-secondary">s/d ${fd(p.selesai)}</div></td>
      <td class="text-nowrap">${rp(p.biaya)}<div class="small text-secondary">${esc(p.skema)}</div></td>
      <td><span class="badge rounded-pill text-bg-secondary">Diajukan ke Kadiv HRD</span><div class="small text-secondary mt-1">${ft(p.at)}</div></td>
      <td class="text-end"><button class="btn btn-sm btn-outline-primary" data-pel-detail="${p.id}">Detail</button></td></tr>`).join('')
      || '<tr><td colspan="7" class="text-center text-secondary py-4">Belum ada pengajuan. Pilih karyawan dari talent pool lalu ajukan pelatihan.</td></tr>';
  }

  function openPelForm(empId) {
    const f = (id, label, input, col = 'col-md-6') => `<div class="${col}"><label class="form-label small fw-semibold" for="${id}">${label}</label>${input}</div>`;
    $('#fTitle').textContent = 'Ajukan pelatihan dari talent pool';
    $('#fBody').innerHTML = `<div class="row g-3">
      ${f('pEmp', 'Karyawan', `<select id="pEmp" class="form-select">${empOpts(empId)}</select>`, 'col-12')}
      ${f('pNama', 'Nama pelatihan / sertifikasi', '<input id="pNama" class="form-control" maxlength="80">')}
      ${f('pOrg', 'Penyelenggara', '<input id="pOrg" class="form-control" maxlength="60">')}
      ${f('pKat', 'Kategori expertise yang dituju', `<select id="pKat" class="form-select">${opts(KATEGORI)}</select>`)}
      ${f('pFormat', 'Format', `<select id="pFormat" class="form-select">${opts(FORMAT)}</select>`)}
      ${f('pMulai', 'Tanggal mulai', '<input id="pMulai" type="date" class="form-control">')}
      ${f('pSelesai', 'Tanggal selesai', '<input id="pSelesai" type="date" class="form-control">')}
      ${f('pBiaya', 'Estimasi biaya (Rp)', '<input id="pBiaya" type="number" min="0" step="1000" class="form-control" value="0">')}
      ${f('pSkema', 'Skema pembiayaan', `<select id="pSkema" class="form-select">${opts(SKEMA)}</select>`)}
      ${f('pRelevan', 'Relevansi dengan perusahaan / LEAP', '<textarea id="pRelevan" rows="2" class="form-control"></textarea>', 'col-12')}
      ${f('pLink', 'Tautan informasi / poster (opsional)', '<input id="pLink" type="url" class="form-control" placeholder="https://">', 'col-12')}
    </div><div class="form-text mt-2">Setelah diajukan, sistem menyimpan pengajuan dan mengirim notifikasi ke Kadiv HRD.</div>`;
    $('#fFoot').innerHTML = '<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" data-act="save-pel"><i class="bi bi-send me-1"></i>Ajukan</button>';
    modal('#dModal').hide(); modal('#fModal').show();
  }

  function savePel() {
    const v = id => $('#' + id).value.trim(), bad = [];
    ['pNama', 'pOrg', 'pMulai', 'pSelesai', 'pRelevan'].forEach(id => { if (!v(id)) bad.push(id); });
    if (!bad.length && v('pSelesai') < v('pMulai')) bad.push('pSelesai');
    $$('#fBody .is-invalid').forEach(x => x.classList.remove('is-invalid'));
    if (bad.length) { bad.forEach(id => $('#' + id).classList.add('is-invalid')); return toast(bad.includes('pSelesai') && v('pSelesai') ? 'Tanggal selesai harus setelah tanggal mulai' : 'Lengkapi isian yang ditandai', 'danger'); }
    const p = { id: nextId('PLT', S.pel), emp: v('pEmp'), nama: v('pNama'), org: v('pOrg'), kat: v('pKat'), format: v('pFormat'), mulai: v('pMulai'), selesai: v('pSelesai'),
      biaya: +v('pBiaya') || 0, skema: v('pSkema'), relevan: v('pRelevan'), link: v('pLink'), by: ME, at: nowISO() };
    S.pel.push(p); save();
    notify('mortarboard', 'info', 'Pengajuan pelatihan baru', `${p.id} · ${EMP[p.emp].n} · ${p.nama}`, 'B11.html#pelatihan');
    modal('#fModal').hide(); toast('Pengajuan disimpan. Notifikasi terkirim ke Kadiv HRD', 'success');
    location.hash === '#pelatihan' ? route() : (location.hash = 'pelatihan');
  }

  function openPelDetail(id) {
    const p = pelOf(id), l = p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">Buka tautan</a>` : '-';
    $('#dTitle').textContent = `${p.id} · ${EMP[p.emp].n}`;
    $('#dBody').innerHTML = kv([['Pelatihan', esc(p.nama)], ['Penyelenggara', esc(p.org)], ['Kategori', esc(p.kat)], ['Format', esc(p.format)], ['Jadwal', `${fd(p.mulai)} s/d ${fd(p.selesai)}`],
      ['Estimasi biaya', rp(p.biaya)], ['Skema', esc(p.skema)], ['Relevansi', esc(p.relevan)], ['Tautan / poster', l], ['Diajukan', `${ft(p.at)} oleh ${esc(p.by)}`]]);
    $('#dFoot').innerHTML = '<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>';
    modal('#dModal').show();
  }

  // ---------- TAB 3: TRACKING PENGIMBASAN ----------
  const KC = { Direncanakan: 'secondary', Berjalan: 'info', Selesai: 'success' };
  function renderK() {
    const todo = perluTracking();
    $('#kTodo').innerHTML = todo.map(p => `<div class="todo-row"><div><div class="fw-semibold">${esc(EMP[p.emp].n)} · ${esc(p.nama)}</div><div class="small text-secondary">Selesai ${fd(p.selesai)} · ${esc(p.kat)}</div></div>
      <button class="btn btn-sm btn-primary text-nowrap" data-new-trk="${p.id}">Buat rencana</button></div>`).join('')
      || '<span class="text-secondary small"><i class="bi bi-check-circle me-1"></i>Semua pelatihan yang selesai sudah punya rencana pengimbasan.</span>';
    const rows = S.trk.slice().sort((a, b) => b.tgl.localeCompare(a.tgl));
    $('#kCount').textContent = `${rows.length} rencana`;
    $('#kBody').innerHTML = rows.map(k => `<tr><td><div class="fw-semibold">${esc(EMP[k.emp].n)}</div><div class="small text-secondary">${esc(EMP[k.emp].d)}</div></td>
      <td>${esc(pelOf(k.pel) ? pelOf(k.pel).nama : '-')}</td>
      <td>${esc(k.topik)}<div class="small text-secondary">${esc(k.format)} · ${esc(k.target)}</div></td>
      <td class="text-nowrap">${fd(k.tgl)}</td><td><span class="badge rounded-pill text-bg-${KC[k.status]}">${k.status}</span></td>
      <td class="text-end"><button class="btn btn-sm btn-outline-primary" data-edit-trk="${k.id}">Update</button></td></tr>`).join('')
      || '<tr><td colspan="6" class="text-center text-secondary py-4">Belum ada rencana pengimbasan.</td></tr>';
  }

  function openTrkForm(pelId, trkId) {
    const k = trkId ? trkOf(trkId) : { pel: pelId, emp: pelOf(pelId).emp, topik: '', target: '', tgl: '', format: 'Workshop tatap muka', status: 'Direncanakan', catatan: '' };
    const p = pelOf(k.pel), f = (id, label, input, col = 'col-md-6') => `<div class="${col}"><label class="form-label small fw-semibold" for="${id}">${label}</label>${input}</div>`;
    $('#fTitle').textContent = trkId ? `Update pengimbasan · ${EMP[k.emp].n}` : `Rencana pengimbasan · ${EMP[k.emp].n}`;
    $('#fBody').innerHTML = `<div class="alert alert-light border small mb-3"><i class="bi bi-mortarboard me-1"></i>Pelatihan: <b>${esc(p.nama)}</b> (${fd(p.mulai)} s/d ${fd(p.selesai)})</div><div class="row g-3">
      ${f('kTopik', 'Materi yang dibagikan', `<input id="kTopik" class="form-control" maxlength="100" value="${esc(k.topik)}">`, 'col-12')}
      ${f('kTarget', 'Sasaran peserta', `<input id="kTarget" class="form-control" maxlength="60" placeholder="Mis. Tim Marketing" value="${esc(k.target)}">`)}
      ${f('kTgl', 'Tanggal pelaksanaan', `<input id="kTgl" type="date" class="form-control" value="${esc(k.tgl)}">`)}
      ${f('kFormat', 'Bentuk pengimbasan', `<select id="kFormat" class="form-select">${opts(['Workshop tatap muka', 'Presentasi online', 'Dokumen / modul', 'Pendampingan langsung'], k.format)}</select>`)}
      ${f('kStatus', 'Status', `<select id="kStatus" class="form-select">${opts(['Direncanakan', 'Berjalan', 'Selesai'], k.status)}</select>`)}
      ${f('kCatatan', 'Catatan hasil', `<textarea id="kCatatan" rows="2" class="form-control">${esc(k.catatan)}</textarea>`, 'col-12')}
    </div><div class="form-text mt-2">Setelah disimpan, sistem menyimpan hasil tracking dan memperbarui talent pool.</div>`;
    $('#fFoot').innerHTML = `<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button><button class="btn btn-primary" data-act="save-trk" data-id="${trkId || ''}" data-pel="${k.pel}"><i class="bi bi-save me-1"></i>Simpan</button>`;
    modal('#fModal').show();
  }

  function saveTrk(trkId, pelId) {
    const v = id => $('#' + id).value.trim(), bad = ['kTopik', 'kTarget', 'kTgl'].filter(id => !v(id));
    $$('#fBody .is-invalid').forEach(x => x.classList.remove('is-invalid'));
    if (bad.length) { bad.forEach(id => $('#' + id).classList.add('is-invalid')); return toast('Lengkapi isian yang ditandai', 'danger'); }
    const data = { topik: v('kTopik'), target: v('kTarget'), tgl: v('kTgl'), format: v('kFormat'), status: v('kStatus'), catatan: v('kCatatan') };
    if (trkId) Object.assign(trkOf(trkId), data);
    else S.trk.push({ id: nextId('KS', S.trk), pel: pelId, emp: pelOf(pelId).emp, at: nowISO(), ...data });
    save(); modal('#fModal').hide();
    toast(data.status === 'Selesai' ? 'Tracking disimpan. Talent pool diperbarui' : 'Tracking disimpan', 'success'); route();
  }

  // ---------- ROUTER & EVENT ----------
  function route() {
    const h = location.hash.slice(1), key = ['talent', 'pelatihan', 'tracking'].includes(h) ? h : 'talent';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('.leap-tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === key));
    ({ talent: renderT, pelatihan: renderP, tracking: renderK })[key](); badges();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#tQ').addEventListener('input', e => { F.q = e.target.value.trim(); renderT(); });
    ['#tDiv', '#tSt'].forEach(s => $(s).addEventListener('change', renderT));
    $('#tReset').addEventListener('click', () => { Object.assign(F, { q: '', kat: '' }); $('#tQ').value = ''; $('#tDiv').value = ''; $('#tSt').value = ''; renderT(); });
    document.addEventListener('click', e => {
      const t = e.target, c = s => t.closest(s);
      let b;
      if ((b = c('[data-kat]'))) { F.kat = b.dataset.kat; renderT(); }
      else if ((b = c('[data-detail]'))) { e.preventDefault(); openDetail(b.dataset.detail); }
      else if ((b = c('[data-new-pel]'))) { openPelForm(b.dataset.newPel); }
      else if ((b = c('[data-pel-detail]'))) { openPelDetail(b.dataset.pelDetail); }
      else if ((b = c('[data-new-trk]'))) { openTrkForm(b.dataset.newTrk, ''); }
      else if ((b = c('[data-edit-trk]'))) { openTrkForm(null, b.dataset.editTrk); }
      else if ((b = c('[data-act="save-pel"]'))) { savePel(); }
      else if ((b = c('[data-act="save-trk"]'))) { saveTrk(b.dataset.id, b.dataset.pel); }
    });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === KEY) { try { S = JSON.parse(e.newValue) || S; } catch (x) { /* abaikan */ } route(); } });
    route();
  });
})();