(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const to100 = a => Math.round(avg(a) * 20);              // skala 1-5 -> 100
  const MAXQ = 10;

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------- DATA CONTOH [API] ----------
  const DIV = 'Finance';
  const EMP = {
    E01: ['Rina Wulandari', 'Staf Pajak'], E02: ['Siti Aminah', 'Staf Pajak'], E03: ['Budi Santoso', 'Staf Akuntansi'],
    E04: ['Dewi Lestari', 'Staf Kasir'], E05: ['Andi Prasetyo', 'Staf Akuntansi'], E06: ['Rizky Pratama', 'Staf Penagihan'],
    E07: ['Maya Putri', 'Staf Kasir'], E08: ['Fajar Nugroho', 'Staf Pajak'], E09: ['Nadia Kusuma', 'Staf Penagihan'], E10: ['Hendra Wijaya', 'Staf Akuntansi']
  };
  const KAT = s => (s >= 80 ? ['OK', 'success'] : s >= 60 ? ['Cukup', 'warning'] : ['Kurang', 'danger']);   // [API] kategori resmi ditetapkan HR
  const HIST = {
    E01: [['Q2 2026', 84], ['Q3 2026', 88]], E02: [['Q2 2026', 82], ['Q3 2026', 86]], E03: [['Q2 2026', 72], ['Q3 2026', 76]],
    E04: [['Q2 2026', 55], ['Q3 2026', 58]], E05: [['Q2 2026', 74], ['Q3 2026', 81]], E06: [['Q2 2026', 58], ['Q3 2026', 52]],
    E07: [['Q2 2026', 90], ['Q3 2026', 92]], E08: [['Q2 2026', 66], ['Q3 2026', 79]], E09: [['Q2 2026', 61], ['Q3 2026', 70]], E10: [['Q2 2026', 85], ['Q3 2026', 74]]
  };
  const ALL = Object.keys(EMP);
  const SEED = {
    tpl: [
      { id: 'KPI-01', nama: 'KPI Q4 2026', periode: 'Okt - Des 2026', tSelf: '2026-12-12', tNilai: '2026-12-19', status: 'Ditugaskan',
        q: ['Ketepatan waktu penyelesaian tugas', 'Kualitas hasil kerja', 'Kerja sama tim', 'Inisiatif dan tanggung jawab', 'Kepatuhan pada SOP'], emp: ALL.slice() },
      { id: 'KPI-00', nama: 'KPI Q3 2026', periode: 'Jul - Sep 2026', tSelf: '2026-09-12', tNilai: '2026-09-19', status: 'Selesai', q: ['(dikunci)'], emp: ALL.slice() }
    ],
    as: {
      'KPI-01|E01': { self: [5, 4, 5, 4, 4], kadiv: [4, 4, 5, 4, 4] },
      'KPI-01|E02': { self: [4, 5, 4, 4, 5], kadiv: null },
      'KPI-01|E03': { self: [3, 4, 4, 3, 4], kadiv: [3, 3, 4, 3, 4] },
      'KPI-01|E04': { self: null, kadiv: null },
      'KPI-01|E05': { self: [3, 4, 3, 4, 4], kadiv: null },
      'KPI-01|E06': { self: null, kadiv: null },
      'KPI-01|E07': { self: [5, 5, 4, 5, 5], kadiv: [5, 4, 5, 5, 5] },
      'KPI-01|E08': { self: [4, 3, 4, 4, 3], kadiv: null },
      'KPI-01|E09': { self: null, kadiv: null },
      'KPI-01|E10': { self: [4, 4, 3, 4, 4], kadiv: null }
    }
  };

  // ---------- STATE ----------
  const KEY = 'leap_d04_v2';
  let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.tpl) S = clone(SEED);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const active = () => S.tpl.find(t => t.status === 'Ditugaskan');
  const A = (t, e) => S.as[t.id + '|' + e] || { self: null, kadiv: null };
  const modal = () => bootstrap.Modal.getOrCreateInstance($('#dModal'));
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }

  // Streak dari riwayat: 2x OK berturut-turut / 2x kurang berturut-turut (info saja, keputusan di HR)
  function streak(e) {
    const c = (HIST[e] || []).slice(-2).map(h => KAT(h[1])[0]);
    if (c.length === 2 && c.every(x => x === 'OK')) return '<span class="badge rounded-pill text-bg-success">2× OK berturut-turut</span>';
    if (c.length === 2 && c.every(x => x === 'Kurang')) return '<span class="badge rounded-pill text-bg-danger">2× kurang berturut-turut</span>';
    return '<span class="text-secondary">-</span>';
  }
  const st = (t, e) => { const a = A(t, e); return !a.self ? 'tunggu-self' : !a.kadiv ? 'tunggu-nilai' : 'selesai'; };

  // ---------- RENDER ----------
  const F = { tab: 'pantau', box: '' };
  const box = (t, i, c, n, k) => `<div class="col-6 col-xl-3"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${F.box === k ? 'active-filter' : ''}" data-box="${k}"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function render() {
    const t = active(), ids = t ? t.emp : [], c = k => ids.filter(e => st(t, e) === k).length;
    if (window.setNavBadge) window.setNavBadge('D04.html', c('tunggu-nilai'));
    $('#tabBadge').textContent = c('tunggu-nilai'); $('#tabBadge').classList.toggle('d-none', !c('tunggu-nilai'));
    $('#boxes').innerHTML = box('Karyawan divisi', 'people', 'primary', ids.length, '') + box('Menunggu self-assessment', 'hourglass-split', 'warning', c('tunggu-self'), 'tunggu-self')
      + box('Menunggu nilai saya', 'pencil-square', 'danger', c('tunggu-nilai'), 'tunggu-nilai') + box('Selesai', 'check2-circle', 'success', c('selesai'), 'selesai');
    $$('.leap-tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    $('#tabBody').innerHTML = { pantau: paneMonitor, template: paneTemplate, riwayat: paneRiwayat }[F.tab](t);
  }

  function paneMonitor(t) {
    if (!t) return '<div class="alert alert-info">Belum ada periode aktif. Buat dan tugaskan template di tab Template KPI.</div>';
    const rows = t.emp.filter(e => !F.box || st(t, e) === F.box).map(e => {
      const a = A(t, e), s = a.self && to100(a.self), k = a.kadiv && to100(a.kadiv.map(x => x)), r = s != null && k != null ? Math.round((s + k) / 2) : null;
      const [kt, kc] = r != null ? KAT(r) : ['', ''];
      const aksi = !a.self ? `<button class="btn btn-sm btn-outline-secondary" data-remind="${e}">Ingatkan</button>`
        : `<button class="btn btn-sm ${a.kadiv ? 'btn-outline-primary' : 'btn-primary'}" data-nilai="${e}">${a.kadiv ? 'Detail' : 'Nilai'}</button>`;
      return `<tr><td><div class="fw-semibold">${esc(EMP[e][0])}</div><div class="small text-secondary">${esc(EMP[e][1])}</div></td>
        <td>${a.self ? '<span class="badge rounded-pill text-bg-success">Sudah</span>' : '<span class="badge rounded-pill text-bg-warning">Menunggu karyawan</span>'}</td>
        <td>${a.kadiv ? '<span class="badge rounded-pill text-bg-success">Sudah</span>' : '<span class="badge rounded-pill text-bg-secondary">Belum</span>'}</td>
        <td class="d04-score">${s ?? '-'}</td><td class="d04-score">${k ?? '-'}</td><td class="d04-score">${r ?? '-'}</td>
        <td>${r != null ? `<span class="badge rounded-pill text-bg-${kc}">${kt}</span><div class="small text-secondary">Final oleh HR</div>` : '-'}</td>
        <td>${streak(e)}</td><td class="text-end">${aksi}</td></tr>`;
    }).join('') || '<tr><td colspan="9" class="text-center text-secondary py-4">Tidak ada data.</td></tr>';
    return `<div class="card card-primary card-outline"><div class="card-header"><h3 class="card-title">${esc(t.nama)} · ${esc(t.periode)}</h3>
      <div class="card-tools small text-secondary">Self-assessment s.d. ${fd(t.tSelf)} · Penilaian Kadiv s.d. ${fd(t.tNilai)}</div></div>
      <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>Karyawan</th><th>Self-assessment</th><th>Nilai Kadiv</th><th>Skor self</th><th>Skor Kadiv</th><th>Rata-rata</th><th>Kategori</th><th>Streak</th><th class="text-end">Aksi</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="card-footer bg-transparent small text-secondary">Skor skala 100. Streak hanya informasi; keputusan promosi, demosi, dan exit ada di HR.</div></div>`;
  }

  function paneTemplate() {
    const rows = S.tpl.map(t => `<tr><td class="fw-semibold">${esc(t.nama)}</td><td>${esc(t.periode)}</td><td>${t.q.length} pertanyaan</td>
      <td><span class="badge rounded-pill text-bg-${{ Draft: 'secondary', Ditugaskan: 'primary', Selesai: 'success' }[t.status]}">${t.status}</span></td>
      <td class="text-end"><button class="btn btn-sm btn-outline-primary" data-tpl="${t.id}">${t.status === 'Draft' ? 'Edit' : 'Lihat'}</button></td></tr>`).join('');
    return `<div class="card card-primary card-outline"><div class="card-header"><h3 class="card-title">Template KPI</h3><div class="card-tools"><button class="btn btn-sm btn-primary" data-tpl="new"><i class="bi bi-plus-lg me-1"></i>Template baru</button></div></div>
      <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>Nama</th><th>Periode</th><th>Isi</th><th>Status</th><th class="text-end">Aksi</th></tr></thead><tbody>${rows}</tbody></table></div></div></div>`;
  }

  function paneRiwayat() {
    const rows = Object.keys(EMP).map(e => `<tr><td class="fw-semibold">${esc(EMP[e][0])}</td>${HIST[e].map(h => `<td class="d04-score">${h[1]} <span class="badge rounded-pill text-bg-${KAT(h[1])[1]}">${KAT(h[1])[0]}</span></td>`).join('')}<td>${streak(e)}</td></tr>`).join('');
    return `<div class="card card-primary card-outline"><div class="card-header"><h3 class="card-title">Riwayat skor per periode</h3></div><div class="card-body p-0"><div class="table-responsive"><table class="table align-middle mb-0"><thead class="table-light"><tr><th>Karyawan</th><th>Q2 2026</th><th>Q3 2026</th><th>Streak</th></tr></thead><tbody>${rows}</tbody></table></div></div></div>`;
  }

  // ---------- PENILAIAN ----------
  let cur = '';
  function openNilai(e) {
    const t = active(), a = A(t, e); cur = e; const done = !!a.kadiv;
    $('#dTitle').textContent = `Penilaian · ${EMP[e][0]}`;
    $('#dBody').innerHTML = `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>Pertanyaan</th><th class="text-center">Self</th><th style="width:110px">Nilai Kadiv</th></tr></thead><tbody>
      ${t.q.map((q, i) => `<tr><td>${esc(q)}</td><td class="text-center">${a.self[i]}</td><td>${done ? a.kadiv[i] : `<select class="form-select form-select-sm" data-k="${i}"><option value="">-</option>${[1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></div>
      <div class="alert alert-info small mb-0">Skala 1-5, dikonversi otomatis ke skala 100. Self: <b>${to100(a.self)}</b>${done ? ` · Kadiv: <b>${to100(a.kadiv)}</b> · Rata-rata: <b>${Math.round((to100(a.self) + to100(a.kadiv)) / 2)}</b>` : ''}</div>`;
    $('#dFoot').innerHTML = done ? '<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>' : '<button class="btn btn-primary" data-submit>Kirim nilai</button>';
    modal().show();
  }
  function submitNilai() {
    const v = $$('#dBody select').map(s => +s.value);
    if (v.some(x => !x)) return toast('Isi semua nilai 1-5 dulu', 'danger');
    const t = active(); A(t, cur); S.as[t.id + '|' + cur].kadiv = v; save();
    notify('staff-hrd', 'graph-up', 'primary', 'Nilai KPI masuk', `${EMP[cur][0]} · ${t.nama}`, 'staff-hrd/B10.html');
    modal().hide(); toast('Nilai terkirim', 'success'); render();
  }

  // ---------- BUILDER TEMPLATE ----------
  let draft = null;
  function openTpl(id) {
    draft = id === 'new' ? { id: 'KPI-' + String(S.tpl.length).padStart(2, '0'), nama: '', periode: '', tSelf: '', tNilai: '', status: 'Draft', q: [''], emp: Object.keys(EMP) } : clone(S.tpl.find(t => t.id === id));
    const lock = draft.status !== 'Draft';
    $('#dTitle').textContent = lock ? draft.nama : 'Template KPI';
    $('#dFoot').innerHTML = lock ? '<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>'
      : '<button class="btn btn-outline-secondary" data-tsave="Draft">Simpan draft</button><button class="btn btn-primary" data-tsave="Ditugaskan">Tugaskan</button>';
    drawTpl(lock); modal().show();
  }
  function drawTpl(lock) {
    const d = draft, dis = lock ? 'disabled' : '', ex = to100([4.2]);
    $('#dBody').innerHTML = `<div class="row g-3 mb-3">
      <div class="col-md-6"><label class="form-label small">Nama template</label><input class="form-control" id="tNama" value="${esc(d.nama)}" ${dis}></div>
      <div class="col-md-6"><label class="form-label small">Periode</label><input class="form-control" id="tPer" value="${esc(d.periode)}" placeholder="Jan - Mar 2027" ${dis}></div>
      <div class="col-md-6"><label class="form-label small">Tenggat self-assessment</label><input type="date" class="form-control" id="tSelf" value="${d.tSelf}" ${dis}></div>
      <div class="col-md-6"><label class="form-label small">Tenggat penilaian Kadiv</label><input type="date" class="form-control" id="tNilai" value="${d.tNilai}" ${dis}></div></div>
      <div class="d-flex justify-content-between mb-2"><b>Pertanyaan</b><span class="small text-secondary">${d.q.length}/${MAXQ} · skala 1-5</span></div>
      ${d.q.map((q, i) => `<div class="d04-q"><span class="no">${i + 1}</span><input class="form-control form-control-sm" data-q="${i}" value="${esc(q)}" ${dis}>
        ${lock ? '' : `<button class="btn btn-sm btn-outline-secondary" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Naik"><i class="bi bi-arrow-up"></i></button><button class="btn btn-sm btn-outline-danger" data-del="${i}" ${d.q.length > 1 ? '' : 'disabled'} aria-label="Hapus"><i class="bi bi-trash"></i></button>`}</div>`).join('')}
      ${lock ? '' : `<button class="btn btn-sm btn-outline-primary" data-add ${d.q.length >= MAXQ ? 'disabled' : ''}><i class="bi bi-plus-lg me-1"></i>Tambah pertanyaan</button>`}
      <div class="alert alert-info small mt-3 mb-2">Nilai dikonversi otomatis ke skala 100. Contoh: rata-rata 4,2 menjadi <b>${ex}</b>.</div>
      <div class="small text-secondary">Sasaran: ${d.emp.length} karyawan (seluruh divisi). Setelah ditugaskan, pertanyaan dikunci.</div>`;
  }
  function readTpl() { const d = draft; d.nama = $('#tNama').value.trim(); d.periode = $('#tPer').value.trim(); d.tSelf = $('#tSelf').value; d.tNilai = $('#tNilai').value; d.q = $$('[data-q]').map(i => i.value.trim()); }
  function saveTpl(status) {
    readTpl(); const d = draft;
    if (!d.nama) return toast('Isi nama template', 'danger');
    if (status === 'Ditugaskan') {
      if (!d.periode || !d.tSelf || !d.tNilai || d.q.some(x => !x)) return toast('Lengkapi periode, tenggat, dan semua pertanyaan', 'danger');
      if (active()) return toast('Masih ada periode aktif', 'danger');
      if (!confirm(`Tugaskan ke ${d.emp.length} karyawan? Mereka akan menerima notifikasi dan pertanyaan tidak bisa diubah lagi.`)) return;
      d.emp.forEach(e => { S.as[d.id + '|' + e] = { self: null, kadiv: null }; });
      notify('karyawan', 'clipboard-check', 'primary', 'Self-assessment KPI', `${d.nama} · isi sebelum ${fd(d.tSelf)}`, 'karyawan/');
    }
    d.status = status; const i = S.tpl.findIndex(t => t.id === d.id); i >= 0 ? S.tpl[i] = d : S.tpl.unshift(d);
    save(); modal().hide(); toast(status === 'Draft' ? 'Draft tersimpan' : 'Template ditugaskan', 'success'); render();
  }

  // ---------- EVENT ----------
  document.addEventListener('DOMContentLoaded', () => {
    $('#divName').textContent = DIV;
    const route = () => { const h = location.hash.slice(1); F.tab = ['template', 'riwayat'].includes(h) ? h : 'pantau'; render();
      if (h.startsWith('detail-') && EMP[h.slice(7)] && active() && A(active(), h.slice(7)).self) openNilai(h.slice(7)); };
    window.addEventListener('hashchange', route);
    $('#boxes').addEventListener('click', ev => { const b = ev.target.closest('[data-box]'); if (!b) return; ev.preventDefault(); F.box = F.box === b.dataset.box ? '' : b.dataset.box; F.tab = 'pantau'; render(); });
    $('#tabBody').addEventListener('click', ev => {
      const g = k => ev.target.closest(`[data-${k}]`);
      if (g('nilai')) openNilai(g('nilai').dataset.nilai);
      else if (g('remind')) { notify('karyawan', 'alarm', 'warning', 'Ingat isi self-assessment KPI', `${active().nama} · tenggat ${fd(active().tSelf)}`, 'karyawan/'); toast('Pengingat terkirim', 'success'); }
      else if (g('tpl')) openTpl(g('tpl').dataset.tpl);
    });
    $('#dFoot').addEventListener('click', ev => {
      if (ev.target.closest('[data-submit]')) submitNilai();
      const s = ev.target.closest('[data-tsave]'); if (s) saveTpl(s.dataset.tsave);
    });
    $('#dBody').addEventListener('click', ev => {
      if (!draft) return; const b = ev.target.closest('button'); if (!b) return; readTpl();
      if (b.hasAttribute('data-add') && draft.q.length < MAXQ) draft.q.push('');
      else if (b.dataset.del) draft.q.splice(+b.dataset.del, 1);
      else if (b.dataset.up) { const i = +b.dataset.up; [draft.q[i - 1], draft.q[i]] = [draft.q[i], draft.q[i - 1]]; }
      else return; drawTpl(false);
    });
    route();
  });
})();