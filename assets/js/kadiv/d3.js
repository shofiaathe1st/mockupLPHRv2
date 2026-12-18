(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const mm = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const clone = o => JSON.parse(JSON.stringify(o));
  const r1 = n => Math.round(n * 10) / 10;
  const jam = n => r1(n).toString().replace('.', ',') + ' jam';
  const ME = 'Coba Akun';

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------- DATA CONTOH [API] ----------
  const DIV = 'Finance';                                   // [API] divisi Kadiv yang login
  const EMP = {
    E02: ['Siti Aminah', 'Finance'], E04: ['Dewi Lestari', 'Finance'],
    E13: ['Maya Anggraini', 'Finance'], E14: ['Reza Firmansyah', 'Finance'], E15: ['Nadia Putri', 'Finance']
  };   // harus sama dengan EMP di b09.js
  const SALDO = {   // [API] tabungan & utang jam tahun berjalan
    E02: { tab: 5, utang: 0 }, E04: { tab: 4, utang: 0 }, E13: { tab: 2, utang: 0 },
    E14: { tab: 0, utang: 8 }, E15: { tab: 7.5, utang: 0 }
  };
  const JENIS = ['Izin Lembur', 'Izin Sakit', 'Izin Sesuai UU'];  // Dinas Luar tidak ikut (diproses HR via Surat Tugas)
  const JC = { 'Izin Lembur': 'primary', 'Izin Sakit': 'info', 'Izin Sesuai UU': 'secondary' };
  const KC = { Disetujui: 'success', Direvisi: 'warning', Ditolak: 'danger' };
  const R = (id, emp, jenis, tgl, mulai, selesai, alasan, lampiran, x) => ({
    id, emp, jenis, tgl, mulai, selesai, alasan, lampiran, kadiv: null, catatan: '', hr: 'menunggu', mendadak: false, grp: '',
    hist: [[(x && x.aju) || tgl + 'T08:00', 'Karyawan mengajukan di LP']], notified: false, ...x
  });
  const SEED = [
    // ----- menunggu keputusan (7) -----
    R('IZN-0101', 'E02', 'Izin Lembur', '2026-12-09', '17:00', '19:30', 'Menyiapkan laporan pajak bulanan', '', { aju: '2026-12-07T14:20' }),
    R('IZN-0102', 'E04', 'Izin Sakit', '2026-12-08', '08:00', '17:00', 'Flu dan demam', '', { aju: '2026-12-08T07:30' }),
    R('IZN-0103', 'E02', 'Izin Sesuai UU', '2026-12-14', '08:00', '17:00', 'Menikah', 'undangan.pdf', { grp: 'G1', aju: '2026-12-05T10:05' }),
    R('IZN-0104', 'E02', 'Izin Sesuai UU', '2026-12-15', '08:00', '17:00', 'Menikah', 'undangan.pdf', { grp: 'G1', aju: '2026-12-05T10:05' }),
    R('IZN-0105', 'E04', 'Izin Lembur', '2026-12-09', '17:00', '20:00', 'Closing akhir bulan', '', { aju: '2026-12-07T16:40' }),
    R('IZN-0106', 'E13', 'Izin Sakit', '2026-12-09', '08:00', '17:00', 'Tifus, rawat jalan', 'surat_dokter.pdf', { aju: '2026-12-08T06:50' }),
    R('IZN-0107', 'E14', 'Izin Lembur', '2026-12-10', '17:00', '18:30', 'Rekonsiliasi bank', '', { aju: '2026-12-08T09:10' }),
    // ----- sudah diputuskan (3) -----
    R('IZN-0108', 'E15', 'Izin Lembur', '2026-12-03', '17:00', '20:00', 'Persiapan audit internal', '', {
      aju: '2026-12-02T09:00', kadiv: 'Disetujui', hr: 'menunggu', notified: true,
      hist: [['2026-12-02T09:00', 'Karyawan mengajukan di LP'], ['2026-12-02T11:00', 'Kadiv: Disetujui (Coba Akun)']] }),
    R('IZN-0109', 'E13', 'Izin Lembur', '2026-12-02', '16:30', '19:00', 'Merapikan arsip', '', {
      aju: '2026-12-01T15:00', kadiv: 'Ditolak', hr: 'na', catatan: 'Bukan prioritas, selesaikan di jam kerja', notified: true,
      hist: [['2026-12-01T15:00', 'Karyawan mengajukan di LP'], ['2026-12-01T16:30', 'Kadiv: Ditolak · Bukan prioritas, selesaikan di jam kerja (Coba Akun)']] }),
    R('IZN-0110', 'E14', 'Izin Lembur', '2026-12-04', '17:00', '20:00', 'Laporan pajak', '', {
      aju: '2026-12-03T10:00', kadiv: 'Direvisi', hr: 'na', catatan: 'Cukup sampai 18:30, silakan ajukan ulang', notified: true,
      hist: [['2026-12-03T10:00', 'Karyawan mengajukan di LP'], ['2026-12-03T13:15', 'Kadiv: Direvisi · Cukup sampai 18:30, silakan ajukan ulang (Coba Akun)']] })
  ];

  // ---------- STATE ----------
  const KEY = 'leap_d03_v2', OUT = 'leap_d03_to_b09_v1', B09 = 'leap_b09_v1', NKEY = 'leap_notif_extra_kadiv';
  // Buka D03.html?reset untuk mengembalikan semua data contoh D-03 ke awal
  if (/[?&]reset\b/.test(location.search)) { [KEY, OUT, 'leap_d03_v1'].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }); }
  let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.req) {   // data baru: buang notifikasi D-03 lama supaya tidak dobel / basi
    S = { req: clone(SEED) };
    try { localStorage.setItem(NKEY, JSON.stringify((JSON.parse(localStorage.getItem(NKEY)) || []).filter(n => !/kadiv\/D03\.html/.test(n.h || '')))); } catch (e) { /* abaikan */ }
    try { localStorage.removeItem(OUT); } catch (e) { /* abaikan */ }
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const reqOf = id => S.req.find(r => r.id === id);
  const mine = () => S.req.filter(r => EMP[r.emp] && EMP[r.emp][1] === DIV);

  // Sinkron status HR dari B-09: final / dikembalikan ke Kadiv
  function sync() {
    let b; try { b = JSON.parse(localStorage.getItem(B09)); } catch (e) { /* abaikan */ }
    if (!b || !b.req) return;
    const out = getOut();
    S.req.forEach(r => {
      const x = b.req.find(y => y.id === r.id);
      if (!x || !r.kadiv || out.some(o => o.id === r.id)) return;   // belum diterima B-09: jangan dibaca dulu
      if (x.hr === 'final' && r.hr !== 'final') { r.hr = 'final'; r.hist.push([nowISO(), 'HR memverifikasi final']); }
      if (x.hr === 'kembali') {
        const n = x.hist[x.hist.length - 1];
        r.hist.push([nowISO(), 'HR mengembalikan: ' + (n ? n[1].replace(/^.*?: /, '') : '')]);
        r.kadiv = null; r.catatan = ''; r.hr = 'menunggu'; r.notified = true;
      }
    });
    save();
  }
  const getOut = () => { try { return JSON.parse(localStorage.getItem(OUT)) || []; } catch (e) { return []; } };

  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }
  const notify = (role, ic, c, t, d, h) => { try { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); } catch (e) { console.error('[D03] notif gagal:', e); } };

  // ---------- ATURAN ----------
  const mdk = r => r.mendadak || r.hist[0][0].slice(0, 10) >= r.tgl;
  const jamOf = r => (r.jenis === 'Izin Lembur' ? r1((mm(r.selesai) - mm(r.mulai)) / 60) : 0);
  function impact(r, act) {
    const e = EMP[r.emp][0];
    if (act === 'Ditolak') return 'Jadwal tetap normal. Jam check-in lebih awal atau pulang lebih lambat tidak dihitung sistem. Staf bisa merevisi atau membatalkan pengajuan.';
    if (act === 'Direvisi') return 'Pengajuan dikembalikan ke staf beserta catatan Anda. Jadwal tetap normal sampai staf mengajukan ulang.';
    if (r.jenis === 'Izin Lembur') return `Jadwal ${fd(r.tgl)} diperbarui dan +${jam(jamOf(r))} masuk tabungan ${e} setelah HR memverifikasi.`;
    if (r.jenis === 'Izin Sakit') return r.lampiran ? 'Sakit dengan surat dokter: tidak memotong cuti maupun jam kerja.' : 'Sakit tanpa surat dokter: otomatis menjadi utang 8 jam kerja.';
    return 'Izin sesuai UU Ketenagakerjaan: tidak memotong cuti maupun jam kerja.';
  }
  const stat = r => {
    if (!r.kadiv) return ['Perlu keputusan', 'danger'];
    if (r.kadiv !== 'Disetujui') return ['Menunggu staf', 'secondary'];
    return r.hr === 'final' ? ['Diverifikasi HR', 'success'] : ['Menunggu verifikasi HR', 'warning'];
  };

  // ---------- RENDER ----------
  const F = { tab: 'keputusan', q: '', jenis: '', kep: '', box: '' };
  const pending = () => mine().filter(r => !r.kadiv);
  const ym = () => nowISO().slice(0, 7);
  const info = (t, i, c, n, k) => `<div class="col-6 col-xl-3"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${F.box === k ? 'active-filter' : ''}" data-box="${k}"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function render() {
    const all = mine(), n = pending().length, mon = ym();
    const cnt = k => all.filter(r => r.kadiv === k && r.hist.some(h => h[0].startsWith(mon) && h[1].startsWith('Kadiv'))).length;
    if (window.setNavBadge) window.setNavBadge('D03.html', n);
    $('#tabBadge').textContent = n; $('#tabBadge').classList.toggle('d-none', !n);
    $('#boxes').innerHTML = info('Menunggu keputusan saya', 'hourglass-split', 'danger', n, 'pending') + info('Disetujui bulan ini', 'check2-circle', 'success', cnt('Disetujui'), 'Disetujui')
      + info('Direvisi bulan ini', 'pencil-square', 'warning', cnt('Direvisi'), 'Direvisi') + info('Ditolak bulan ini', 'x-circle', 'secondary', cnt('Ditolak'), 'Ditolak');

    $$('.leap-tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    $('#listTitle').textContent = F.tab === 'keputusan' ? 'Pengajuan menunggu keputusan' : 'Riwayat keputusan';
    const q = F.q.toLowerCase(), ka = F.box && F.box !== 'pending' ? F.box : F.kep;
    const rows = all.filter(r => (F.tab === 'keputusan' ? !r.kadiv : !!r.kadiv) && (!q || (EMP[r.emp][0] + r.id).toLowerCase().includes(q)) && (!F.jenis || r.jenis === F.jenis) && (!ka || r.kadiv === ka))
      .sort((a, b) => a.tgl.localeCompare(b.tgl) || a.id.localeCompare(b.id));
    $('#count').textContent = `${rows.length} pengajuan`;
    $('#tbody').innerHTML = rows.map(r => {
      const [st, sc] = stat(r), g = r.grp ? S.req.filter(x => x.grp === r.grp).length : 0;
      return `<tr><td><div class="fw-semibold">${esc(EMP[r.emp][0])}</div><div class="small text-secondary">${r.id}</div></td>
      <td><span class="badge rounded-pill text-bg-${JC[r.jenis]}">${r.jenis}</span>${mdk(r) ? ' <span class="badge rounded-pill text-bg-danger">Mendadak</span>' : ''}${g > 1 ? ` <span class="badge rounded-pill text-bg-light border text-secondary">Paket ${g} tanggal</span>` : ''}</td>
      <td class="text-nowrap">${fd(r.tgl)}<div class="small text-secondary">${r.mulai}-${r.selesai}${r.jenis === 'Izin Lembur' ? ' · ' + jam(jamOf(r)) : ''}</div></td>
      <td class="alasan">${esc(r.alasan)} ${r.lampiran ? '<i class="bi bi-paperclip text-secondary" title="Ada lampiran"></i>' : ''}</td>
      <td class="small text-nowrap">${ft(r.hist[0][0])}</td>
      <td>${r.kadiv ? `<span class="badge rounded-pill text-bg-${KC[r.kadiv]}">${r.kadiv}</span><div class="small text-secondary mt-1">${st}</div>` : `<span class="badge rounded-pill text-bg-${sc}">${st}</span>`}</td>
      <td class="text-end"><button class="btn btn-sm ${r.kadiv ? 'btn-outline-primary' : 'btn-primary'}" data-open="${r.id}">${r.kadiv ? 'Detail' : 'Tinjau'}</button></td></tr>`;
    }).join('') || `<tr><td colspan="7" class="text-center text-secondary py-4">${F.tab === 'keputusan' ? 'Tidak ada pengajuan yang menunggu keputusan.' : 'Belum ada riwayat keputusan.'}</td></tr>`;
  }

  // ---------- DETAIL & KEPUTUSAN ----------
  let cur = '';
  const modal = () => bootstrap.Modal.getOrCreateInstance($('#dModal'));
  function openDetail(id) {
    const r = reqOf(id); if (!r) return; cur = id;
    const e = EMP[r.emp], sd = SALDO[r.emp] || { tab: 0, utang: 0 }, can = !r.kadiv;
    const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const rekan = mine().filter(x => x.tgl === r.tgl && x.emp !== r.emp && x.kadiv !== 'Ditolak');
    const g = r.grp ? S.req.filter(x => x.grp === r.grp && !x.kadiv) : [];
    $('#dTitle').innerHTML = `${r.id} · ${esc(e[0])} <span class="badge rounded-pill text-bg-${JC[r.jenis]} ms-1">${r.jenis}</span>${mdk(r) ? ' <span class="badge rounded-pill text-bg-danger">Mendadak</span>' : ''}`;
    $('#dBody').innerHTML = `<div class="row g-3">
      <div class="col-md-6">${kv([['Staf', `${esc(e[0])} · ${esc(e[1])}`], ['Tanggal', fd(r.tgl)], ['Jam', `${r.mulai} - ${r.selesai}`], ['Alasan', esc(r.alasan)], ['Lampiran', r.lampiran ? `<i class="bi bi-paperclip"></i> ${esc(r.lampiran)}` : 'tidak ada']])}</div>
      <div class="col-md-6">${kv([['Saldo tabungan', `<b class="text-success">${jam(sd.tab)}</b>`], ['Utang jam', sd.utang ? `<b class="text-danger">${jam(sd.utang)}</b>` : '0'], ['Rekan izin/lembur di tanggal sama', rekan.length ? rekan.map(x => `${esc(EMP[x.emp][0])} (${x.jenis})`).join(', ') : 'tidak ada']])}</div></div>
      ${mdk(r) ? '<div class="alert alert-danger small py-2 mt-3 mb-0"><i class="bi bi-lightning-charge me-1"></i>Pengajuan mendadak (hari-H atau sudah izin verbal).</div>' : ''}
      ${r.jenis === 'Izin Sakit' && !r.lampiran ? '<div class="alert alert-warning small py-2 mt-3 mb-0"><i class="bi bi-exclamation-triangle me-1"></i>Tanpa surat dokter, izin sakit otomatis menjadi utang jam kerja.</div>' : ''}
      ${can ? `<div class="row g-3 mt-1"><div class="col-md-6"><div class="alert alert-success small mb-0"><b>Jika disetujui</b><div>${esc(impact(r, 'Disetujui'))}</div></div></div>
        <div class="col-md-6"><div class="alert alert-secondary small mb-0"><b>Jika direvisi / ditolak</b><div>${esc(impact(r, 'Ditolak'))}</div></div></div></div>
        <label class="form-label small fw-semibold mt-3" for="dCatatan">Catatan (wajib untuk Revisi dan Tolak)</label><textarea id="dCatatan" class="form-control" rows="2"></textarea>
        ${g.length > 1 ? `<div class="form-check mt-2"><input class="form-check-input" type="checkbox" id="dGrp" checked><label class="form-check-label small" for="dGrp">Terapkan ke semua tanggal dalam pengajuan ini (${g.length} tanggal)</label></div>` : ''}`
      : `<dl class="kv mt-3 mb-0"><dt>Keputusan</dt><dd><span class="badge text-bg-${KC[r.kadiv]}">${r.kadiv}</span></dd><dt>Catatan</dt><dd>${esc(r.catatan || '-')}</dd><dt>Status lanjutan</dt><dd>${stat(r)[0]}</dd></dl>`}
      <div class="small fw-semibold text-secondary mt-3 mb-1">Riwayat</div><ul class="tl mb-0">${r.hist.slice().reverse().map(([w, x]) => `<li><div class="small text-secondary">${ft(w)}</div>${esc(x)}</li>`).join('')}</ul>`;
    $('#dFoot').innerHTML = can
      ? '<button class="btn btn-outline-danger" data-act="Ditolak">Tolak</button><button class="btn btn-outline-warning" data-act="Direvisi">Revisi</button><button class="btn btn-success" data-act="Disetujui"><i class="bi bi-check2 me-1"></i>Setujui</button>'
      : '<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>';
    modal().show();
  }

  function decide(act) {
    const r0 = reqOf(cur), c = ($('#dCatatan') || {}).value ? $('#dCatatan').value.trim() : '';
    if (act !== 'Disetujui' && !c) { $('#dCatatan').classList.add('is-invalid'); return toast('Isi catatan dulu', 'danger'); }
    const grp = $('#dGrp') && $('#dGrp').checked ? S.req.filter(x => x.grp === r0.grp && !x.kadiv) : [r0], out = getOut();
    grp.forEach(r => {
      r.kadiv = act; r.catatan = c; r.hr = act === 'Disetujui' ? 'menunggu' : 'na';
      r.hist.push([nowISO(), `Kadiv: ${act}${c ? ' · ' + c : ''} (${ME})`]);
      const i = out.findIndex(o => o.id === r.id); if (i >= 0) out.splice(i, 1);
      out.push({ ...clone(r), hr: 'menunggu', hist: [[r.hist[0][0], 'Karyawan mengajukan di LP'], [nowISO(), `Kadiv: ${act} via WhatsApp`]] });   // format = B-09
    });
    try { localStorage.setItem(OUT, JSON.stringify(out)); } catch (e) { /* abaikan */ }
    save();
    const e = EMP[r0.emp][0], d = `${r0.id} · ${e} · ${r0.jenis}${grp.length > 1 ? ` (${grp.length} tanggal)` : ''}`;
    notify('karyawan', act === 'Disetujui' ? 'check2-circle' : 'x-circle', act === 'Disetujui' ? 'success' : 'warning', act === 'Disetujui' ? 'Pengajuan disetujui, menunggu verifikasi HR' : `Pengajuan ${act.toLowerCase()}`, d, '#');
    if (act === 'Disetujui') notify('staff-hrd', 'patch-check', 'primary', 'Perizinan menunggu verifikasi', d, 'staff-hrd/B09.html#verifikasi');
    modal().hide(); toast(`Keputusan "${act}" terkirim`, act === 'Disetujui' ? 'success' : 'secondary'); render();
  }

  // Notifikasi "pengajuan baru masuk" di lonceng Kadiv. Satu notifikasi per pengajuan (paket tanggal digabung). [API] ganti dengan push dari server
  function seedNotif() {
    let ch = false;
    pending().filter(r => !r.notified).forEach(r => {
      const g = r.grp ? S.req.filter(x => x.grp === r.grp) : [r];
      g.forEach(x => { x.notified = true; });
      if (g[0] !== r) return;
      if (window.pushNotif) window.pushNotif({ ic: 'calendar-check', c: mdk(r) ? 'danger' : 'primary', t: mdk(r) ? 'Pengajuan mendadak' : 'Pengajuan izin baru',
        d: `${EMP[r.emp][0]} · ${r.jenis}${g.length > 1 ? ` (${g.length} tanggal)` : ''} · ${fd(r.tgl)}`, w: r.hist[0][0], h: 'kadiv/D03.html#detail-' + r.id }, 'kadiv');
      ch = true;
    });
    if (ch) save();
  }

  // ---------- EVENT ----------
  function route() {
    const h = location.hash.slice(1);
    if (h.startsWith('detail-')) { const r = reqOf(h.slice(7)); if (r) { F.tab = r.kadiv ? 'riwayat' : 'keputusan'; render(); openDetail(r.id); return; } }
    F.tab = h === 'riwayat' ? 'riwayat' : 'keputusan'; render();
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('#divName').textContent = DIV;
    const safe = (nama, fn) => { try { fn(); } catch (e) { console.error('[D03] ' + nama + ' gagal:', e); } };   // error di sini tidak boleh menghentikan tampilan
    safe('sync', sync); safe('seedNotif', seedNotif);
    const opt = (el, first, arr) => { $(el).innerHTML = `<option value="">${first}</option>` + arr.map(x => `<option>${x}</option>`).join(''); };
    opt('#fJenis', 'Semua jenis', JENIS); opt('#fKeputusan', 'Semua', ['Disetujui', 'Direvisi', 'Ditolak']);
    $('#fQ').addEventListener('input', e => { F.q = e.target.value.trim(); render(); });
    $('#fJenis').addEventListener('change', e => { F.jenis = e.target.value; render(); });
    $('#fKeputusan').addEventListener('change', e => { F.kep = e.target.value; render(); });
    $('#fReset').addEventListener('click', () => { Object.assign(F, { q: '', jenis: '', kep: '', box: '' }); $('#fQ').value = ''; $('#fJenis').value = ''; $('#fKeputusan').value = ''; render(); });
    $('#boxes').addEventListener('click', e => {
      const b = e.target.closest('[data-box]'); if (!b) return; e.preventDefault();
      const k = b.dataset.box; F.box = F.box === k ? '' : k;
      location.hash = k === 'pending' ? 'keputusan' : 'riwayat'; if (location.hash.slice(1) === F.tab) render();
    });
    $('#tbody').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openDetail(b.dataset.open); });
    $('#dFoot').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) decide(b.dataset.act); });
    $$('.leap-tabs .nav-link').forEach(a => a.addEventListener('click', () => { F.box = ''; F.kep = ''; $('#fKeputusan').value = ''; }));
    $('#dModal').addEventListener('hidden.bs.modal', () => { if (location.hash.startsWith('#detail-')) history.replaceState(null, '', location.pathname + '#' + F.tab); });   // agar klik notifikasi yang sama bisa membuka lagi
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === B09) { sync(); render(); } });
    safe('route', route);
  });
})();