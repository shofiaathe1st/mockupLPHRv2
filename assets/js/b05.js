/* b05.js - B-05 Kontrak Karyawan (Staff HRD).
   Tugas: unduh evaluasi probation, terbitkan kontrak pertama, perpanjang kontrak yang akan berakhir.
   DATA di bawah = contoh. Ganti dengan data asli (API). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const EXPIRY_DAYS = 7;          // batas "akan berakhir" (sama dengan kartu "Jatuh tempo dekat" di dashboard: <= 7 hari)
  const TODAY = '2026-11-27';     // contoh; ganti dengan tanggal hari ini dari sistem
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const daysLeft = d => Math.round((Date.parse(d) - Date.parse(TODAY)) / 864e5);
  const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

  // kl = evaluasi masuk (belum/lolos/tidak), kh = keputusan akhir probation, dl = evaluasi sudah diunduh
  // ks = riwayat kontrak (urut waktu). status: terbit | menunggu | revisi
  const TC = (no, mulai, akhir) => ({ tipe: 'Training', jenis: 'TC', no, mulai, akhir, status: 'terbit' });
  const DATA = [
    { id: 'LP-2026-0012', nama: 'Roronoa Zoro',      pos: 'Staff Admin',      div: 'Operasional', kl: 'lolos', kh: 'belum', dl: false, ks: [TC('TC/2026/08/012', '2026-08-24', '2026-11-23')] },
    { id: 'LP-2026-0013', nama: 'Nami',              pos: 'Staff Marketing',  div: 'Marketing',   kl: 'lolos', kh: 'belum', dl: true,  ks: [TC('TC/2026/08/013', '2026-08-24', '2026-11-23')] },
    { id: 'LP-2026-0010', nama: 'Monkey D. Luffy',   pos: 'Staff Penagihan',  div: 'Keuangan',    kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2026/08/010', '2026-08-10', '2026-11-09')] },
    { id: 'LP-2026-0008', nama: 'Usopp',             pos: 'Staff IT Support', div: 'IT',          kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2026/08/008', '2026-08-10', '2026-11-09')] },
    { id: 'LP-2026-0009', nama: 'Sanji',             pos: 'Staff Gudang',     div: 'Logistik',    kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2026/08/009', '2026-08-10', '2026-11-09'),
        { tipe: 'Kontrak pertama', jenis: 'PKWT', no: 'PKWT/LEAP/2026/118', mulai: '2026-12-01', akhir: '2027-11-30', status: 'menunggu' }] },
    { id: 'LP-2026-0007', nama: 'Tony Tony Chopper', pos: 'Staff Purchasing', div: 'Logistik',    kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2026/07/007', '2026-07-27', '2026-10-26'),
        { tipe: 'Kontrak pertama', jenis: 'PBJ', no: 'PBJ/LEAP/2026/045', mulai: '2026-11-01', akhir: '2027-10-31', status: 'revisi', alasan: 'Nomor kontrak sudah dipakai karyawan lain.' }] },
    { id: 'LP-2026-0005', nama: 'Nico Robin',        pos: 'Staff Admin',      div: 'Operasional', kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2026/06/005', '2026-06-01', '2026-08-31'),
        { tipe: 'Kontrak pertama', jenis: 'PKWT', no: 'PKWT/LEAP/2026/091', mulai: '2026-09-01', akhir: '2026-12-02', status: 'terbit' }] },
    { id: 'LP-2026-0003', nama: 'Jinbe',             pos: 'Staff Gudang',     div: 'Logistik',    kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2026/01/003', '2026-01-05', '2026-02-28'),
        { tipe: 'Kontrak pertama', jenis: 'PKWT', no: 'PKWT/LEAP/2026/060', mulai: '2026-03-01', akhir: '2027-02-28', status: 'terbit' }] },
    { id: 'LP-2026-0002', nama: 'Brook',             pos: 'Staff Marketing',  div: 'Marketing',   kl: 'lolos', kh: 'lolos', dl: true,  ks: [TC('TC/2025/09/002', '2025-09-01', '2025-11-30'),
        { tipe: 'Kontrak pertama', jenis: 'PBJ', no: 'PBJ/LEAP/2025/150', mulai: '2025-12-01', akhir: '2026-11-30', status: 'terbit' },
        { tipe: 'Perpanjangan 1', jenis: 'PBJ', no: 'PBJ/LEAP/2026/130', mulai: '2026-12-01', akhir: '2027-11-30', status: 'menunggu' }] },
    { id: 'LP-2026-0004', nama: 'Franky',            pos: 'Staff Penagihan',  div: 'Keuangan',    kl: 'tidak', kh: 'tidak', dl: true,  ks: [TC('TC/2026/06/004', '2026-06-01', '2026-08-31')] }
  ];

  const last = r => r.ks[r.ks.length - 1];
  const stage = r => {
    if (r.kh === 'tidak') return 'gagal';
    if (r.kh === 'belum') return r.kl === 'belum' ? 'wait' : 'eval';
    const c = last(r);
    if (c.tipe === 'Training') return 'need';
    if (c.status === 'menunggu') return 'pending';
    if (c.status === 'revisi') return 'revisi';
    return daysLeft(c.akhir) <= EXPIRY_DAYS ? 'habis' : 'aktif';
  };
  const TAB = {
    todo:  s => ['eval', 'need', 'revisi', 'pending'].includes(s),
    habis: s => s === 'habis',
    riw:   s => ['aktif', 'gagal'].includes(s)
  };
  const TAHAP = {
    wait:    '<span class="badge text-bg-secondary">Menunggu evaluasi</span>',
    eval:    '<span class="badge text-bg-info">Evaluasi masuk</span>',
    need:    '<span class="badge text-bg-warning">Perlu kontrak</span>',
    pending: '<span class="badge text-bg-primary">Menunggu persetujuan</span>',
    revisi:  '<span class="badge text-bg-danger">Perlu revisi</span>',
    habis:   '<span class="badge text-bg-warning">Akan berakhir</span>',
    aktif:   '<span class="badge text-bg-success">Aktif</span>',
    gagal:   '<span class="badge text-bg-secondary">Tidak lolos</span>'
  };
  const KSTATUS = { terbit: '<span class="badge text-bg-success">Terbit</span>', menunggu: '<span class="badge text-bg-primary">Menunggu persetujuan</span>', revisi: '<span class="badge text-bg-danger">Ditolak</span>' };
  const FILTER = {
    unduh: r => stage(r) === 'eval' && !r.dl,
    nomor: r => ['need', 'revisi'].includes(stage(r)),
    habis: r => stage(r) === 'habis'
  };
  const BOX = [
    { k: 'unduh', t: 'Evaluasi perlu diunduh', c: 'info', i: 'download' },
    { k: 'nomor', t: 'Perlu kontrak', c: 'warning', i: 'file-earmark-text' },
    { k: 'habis', t: `Kontrak berakhir ≤ ${EXPIRY_DAYS} hari`, c: 'danger', i: 'calendar-event' }
  ];
  let tab = 'todo', filt = null, cur = null, mode = 'baru';

  const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600); };

  function render() {
    $('boxes').innerHTML = BOX.map(b => `<div class="col-12 col-md-4">
      <a href="#" class="info-box mb-0 text-reset text-decoration-none ${filt === b.k ? 'active-filter' : ''}" data-filter="${b.k}">
        <span class="info-box-icon text-bg-${b.c} shadow-sm"><i class="bi bi-${b.i}"></i></span>
        <div class="info-box-content"><span class="info-box-text">${b.t}</span><span class="info-box-number">${DATA.filter(FILTER[b.k]).length}</span></div></a></div>`).join('');
    if (window.setNavBadge) window.setNavBadge('B05.html', Object.values(FILTER).reduce((a, f) => a + DATA.filter(f).length, 0));

    $('tabs').innerHTML = [['todo', 'Perlu diproses', 'inboxes'], ['habis', 'Akan berakhir', 'calendar-event'], ['riw', 'Riwayat', 'clock-history']]
      .map(([k, t, i]) => `<li class="nav-item"><a class="nav-link ${tab === k ? 'active' : ''}" href="#" data-tab="${k}"><i class="bi bi-${i} me-1"></i>${t}</a></li>`).join('');

    const list = DATA.filter(r => filt ? FILTER[filt](r) : TAB[tab](stage(r)));
    $('listTitle').textContent = { todo: 'Karyawan yang perlu diproses', habis: 'Kontrak yang akan berakhir', riw: 'Riwayat kontrak' }[filt ? 'todo' : tab];
    $('countInfo').textContent = list.length + ' karyawan';

    const act = r => {
      const s = stage(r);
      if (s === 'eval') return `<button class="btn btn-sm ${r.dl ? 'btn-outline-secondary' : 'btn-outline-primary'}" data-unduh="${r.id}"><i class="bi bi-download me-1"></i>${r.dl ? 'Unduh lagi' : 'Unduh evaluasi'}</button>`;
      if (s === 'need') return `<button class="btn btn-sm btn-primary" data-form="${r.id}">Terbitkan kontrak</button>`;
      if (s === 'revisi') return `<button class="btn btn-sm btn-danger" data-form="${r.id}">Revisi nomor</button>`;
      if (s === 'habis') return `<button class="btn btn-sm btn-warning" data-form="${r.id}">Perpanjang</button>`;
      return '';
    };
    $('rows').innerHTML = list.length ? list.map(r => {
      const c = last(r), s = stage(r), d = daysLeft(c.akhir);
      const sisa = s === 'habis' ? `<div class="small text-danger">${d < 0 ? 'lewat ' + (-d) + ' hari' : d === 0 ? 'hari ini' : d + ' hari lagi'}</div>` : '';
      return `<tr data-row="${r.id}">
        <td><div class="fw-semibold">${esc(r.nama)}</div><div class="small text-secondary">${r.id}</div></td>
        <td>${esc(r.pos)}<div class="small text-secondary">${esc(r.div)}</div></td>
        <td>${esc(c.tipe)}${c.jenis !== 'TC' ? ` <span class="small text-secondary">(${c.jenis})</span>` : ''}</td>
        <td class="text-nowrap">${fd(c.akhir)}${sisa}</td>
        <td>${TAHAP[s]}</td>
        <td class="text-end text-nowrap">${act(r)} <button class="btn btn-sm btn-outline-secondary" data-riwayat="${r.id}" title="Riwayat kontrak" aria-label="Riwayat kontrak"><i class="bi bi-clock-history"></i></button></td></tr>`;
    }).join('') : '<tr><td colspan="6" class="text-center text-secondary py-4">Tidak ada data.</td></tr>';
  }

  // ===== form kontrak: kontrak pertama / perpanjangan / revisi =====
  function openForm(id) {
    cur = DATA.find(r => r.id === id); const c = last(cur), s = stage(cur);
    mode = s === 'revisi' ? 'revisi' : s === 'habis' ? 'perpanjang' : 'baru';
    $('fmTitle').textContent = { baru: 'Terbitkan kontrak pertama', perpanjang: 'Perpanjang kontrak', revisi: 'Revisi nomor kontrak' }[mode];
    $('fmSub').textContent = `${cur.nama} · ${cur.pos}, ${cur.div}`;
    $('fmAlert').innerHTML = mode === 'revisi' ? `<div class="alert alert-danger">Nomor kontrak ditolak. ${esc(c.alasan)} Perbaiki lalu ajukan ulang.</div>`
      : mode === 'perpanjang' ? `<div class="alert alert-info">Kontrak saat ini berakhir ${fd(c.akhir)}.</div>` : '';
    $('fJenis').value = mode === 'revisi' ? c.jenis : (c.jenis === 'PBJ' ? 'PBJ' : 'PKWT');
    $('fNo').value = mode === 'revisi' ? c.no : '';
    $('fMulai').value = mode === 'revisi' ? c.mulai : mode === 'perpanjang' ? addDays(c.akhir, 1) : '';
    $('fAkhir').value = mode === 'revisi' ? c.akhir : '';
    $('fNo').classList.remove('is-invalid');
    $('fErr').textContent = '';
    bootstrap.Modal.getOrCreateInstance($('fm')).show();
  }

  function openRiwayat(id) {
    const r = DATA.find(x => x.id === id);
    $('rwSub').textContent = `${r.nama} · ${r.pos}, ${r.div}`;
    $('rwList').innerHTML = r.ks.map(k => `<li><div class="fw-semibold">${esc(k.tipe)}${k.jenis !== 'TC' ? ` <span class="text-secondary fw-normal">(${k.jenis})</span>` : ''} ${KSTATUS[k.status]}</div>
      <div class="small">${esc(k.no)}</div><div class="small text-secondary">${fd(k.mulai)} - ${fd(k.akhir)}</div></li>`).join('');
    bootstrap.Modal.getOrCreateInstance($('rw')).show();
  }

  document.addEventListener('click', e => {
    const f = e.target.closest('[data-filter]');
    if (f) { e.preventDefault(); filt = filt === f.dataset.filter ? null : f.dataset.filter; tab = filt === 'habis' ? 'habis' : 'todo'; render(); return; }
    const t = e.target.closest('[data-tab]');
    if (t) { e.preventDefault(); tab = t.dataset.tab; filt = null; render(); return; }
    const u = e.target.closest('[data-unduh]');
    if (u) { const r = DATA.find(x => x.id === u.dataset.unduh); r.dl = true; toast(`Data evaluasi ${r.nama} diunduh`); render(); return; }
    const n = e.target.closest('[data-form]'); if (n) { openForm(n.dataset.form); return; }
    const h = e.target.closest('[data-riwayat]'); if (h) { openRiwayat(h.dataset.riwayat); return; }
    if (e.target.closest('#btnAjukan')) {
      const el = $('fNo'), v = el.value.trim(), mu = $('fMulai').value, ak = $('fAkhir').value;
      const editing = mode === 'revisi' ? last(cur) : null;
      const dup = DATA.some(x => x.ks.some(k => k !== editing && k.no.toLowerCase() === v.toLowerCase()));
      const err = !v ? 'Nomor kontrak wajib diisi.' : dup ? 'Nomor ini sudah dipakai.' : !mu || !ak ? 'Tanggal mulai dan berakhir wajib diisi.' : ak <= mu ? 'Tanggal berakhir harus setelah tanggal mulai.' : '';
      el.classList.toggle('is-invalid', !!err && (!v || dup)); $('fNoErr').textContent = dup ? err : 'Nomor kontrak wajib diisi.'; $('fErr').textContent = (!v || dup) ? '' : err;
      if (err) return;
      const data = { jenis: $('fJenis').value, no: v, mulai: mu, akhir: ak, status: 'menunggu', alasan: '' };
      if (mode === 'revisi') Object.assign(last(cur), data);
      else cur.ks.push({ tipe: mode === 'perpanjang' ? 'Perpanjangan ' + (cur.ks.filter(k => k.tipe.startsWith('Perpanjangan')).length + 1) : 'Kontrak pertama', ...data });
      bootstrap.Modal.getInstance($('fm')).hide();
      toast('Kontrak diajukan untuk persetujuan');
      render();
    }
  });

  // dari link notifikasi: B05.html#detail-LP-xxxx
  function fromHash() {
    const m = location.hash.match(/^#detail-(.+)$/); if (!m) return;
    const r = DATA.find(x => x.id === m[1]); if (!r) return;
    const s = stage(r);
    if (['need', 'revisi', 'habis'].includes(s)) { openForm(r.id); return; }
    tab = TAB.todo(s) ? 'todo' : 'riw'; filt = null; render();
    const tr = document.querySelector(`[data-row="${r.id}"]`);
    if (tr) { tr.classList.add('table-active'); tr.scrollIntoView({ block: 'center' }); }
  }
  window.addEventListener('hashchange', fromHash);
  render(); fromHash();
})();