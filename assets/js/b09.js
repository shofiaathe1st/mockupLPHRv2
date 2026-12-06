/* =========================================================
   B-09 Perizinan, Lembur & Tabungan Jam - Staff HRD
   Alur: karyawan ajukan di LP -> WA ke Kadiv (Disetujui/Direvisi/Ditolak)
         -> Staff HRD verifikasi final di sini -> jadwal & tabungan/utang jam terupdate.
   Semua data = CONTOH. Ganti yang bertanda [API] dengan data asli.
   Ledger final disimpan di localStorage 'leap_b09_ledger_v1' (dibaca B08).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BLNF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const mm = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const clone = o => JSON.parse(JSON.stringify(o));
  const r1 = n => Math.round(n * 10) / 10;
  const jam = n => r1(n).toString().replace('.', ',') + ' jam';
  const ME = 'Coba Akun', KADIV = 'Kadiv HRD';
  const TODAY = '2026-12-04'; // sama dengan B08; ganti dengan tanggal sistem
  const YEAR = TODAY.slice(0, 4);

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------- DATA CONTOH [API] ----------
  // Salinan EMP dari b08.js (ubah keduanya)
  const EMP = {
    E01: ['Andi Prasetyo', 'IT'], E02: ['Siti Aminah', 'Finance'], E03: ['Budi Santoso', 'Marketing'], E04: ['Dewi Lestari', 'Finance'],
    E05: ['Rizky Pratama', 'Marketing'], E06: ['Karina', 'Human Resource'], E07: ['Winter', 'Operasional'], E08: ['Giselle', 'General Affair'],
    E09: ['Ningning', 'IT'], E10: ['Jungwon', 'Operasional'], E11: ['James Kurniawan', 'General Affair'], E12: ['Pharita Putri', 'General Affair']
  };
  const JENIS = ['Izin Lembur', 'Izin Sakit', 'Izin Sesuai UU', 'Dinas Luar'];
  const JC = { 'Izin Lembur': 'primary', 'Izin Sakit': 'info', 'Izin Sesuai UU': 'secondary', 'Dinas Luar': 'dark' };
  const R = (id, emp, jenis, tgl, mulai, selesai, alasan, lampiran, kadiv, catatan, extra) => ({ id, emp, jenis, tgl, mulai, selesai, alasan, lampiran, kadiv, catatan: catatan || '', hr: 'menunggu', hist: [[tgl + 'T08:00', 'Karyawan mengajukan di LP'], [tgl + 'T10:00', `Kadiv: ${kadiv} via WhatsApp`]], ...extra });
  const SEED = [
    R('IZN-0001', 'E01', 'Izin Lembur', '2026-12-03', '17:00', '19:00', 'Deploy rilis bulanan', '', 'Disetujui'),
    R('IZN-0002', 'E02', 'Izin Sakit', '2026-12-02', '08:00', '17:00', 'Demam tinggi', 'surat_dokter.pdf', 'Disetujui'),
    R('IZN-0003', 'E03', 'Izin Sakit', '2026-12-03', '08:00', '17:00', 'Sakit perut', '', 'Disetujui'),
    R('IZN-0004', 'E05', 'Izin Lembur', '2026-12-03', '17:00', '19:00', 'Closing campaign', '', 'Direvisi', 'Cukup sampai 18:00', { rev: { mulai: '17:00', selesai: '18:00' } }),
    R('IZN-0005', 'E06', 'Izin Sesuai UU', '2026-12-01', '08:00', '17:00', 'Duka keluarga (orang tua)', 'surat_duka.pdf', 'Disetujui'),
    R('IZN-0006', 'E08', 'Dinas Luar', '2026-12-04', '08:00', '17:00', 'Kunjungan Dinas Pendidikan Jatim', 'ST-0112', 'Disetujui'),
    R('IZN-0007', 'E10', 'Izin Lembur', '2026-12-02', '16:30', '19:00', 'Merapikan arsip', '', 'Ditolak', 'Bukan prioritas'),
    Object.assign(R('IZN-0008', 'E04', 'Izin Lembur', '2026-12-01', '17:00', '21:00', 'Closing akhir bulan', '', 'Disetujui'), { hr: 'final', hist: [['2026-12-01T10:00', 'Kadiv: Disetujui'], ['2026-12-02T09:00', 'Diverifikasi final oleh Coba Akun']] })
  ];
  const SEED_LED = [ // ledger tahun berjalan [API]
    { emp: 'E04', tgl: '2026-12-01', jenis: 'lembur', jam: 4, ket: 'Lembur disetujui · IZN-0008' },
    { emp: 'E01', tgl: '2026-03-10', jenis: 'lembur', jam: 6, ket: 'Lembur disetujui' },
    { emp: 'E01', tgl: '2026-08-14', jenis: 'pakai', jam: 2, ket: 'Tabungan dipakai (pulang lebih awal)' },
    { emp: 'E11', tgl: '2026-05-20', jenis: 'utang', jam: 8, ket: 'Sakit tanpa surat dokter' },
    { emp: 'E11', tgl: '2026-06-02', jenis: 'lunas', jam: 3, ket: 'Pelunasan utang jam kerja' },
    { emp: 'E09', tgl: '2026-02-18', jenis: 'lembur', jam: 3, ket: 'Lembur disetujui' },
    { emp: 'E02', tgl: '2026-10-09', jenis: 'lembur', jam: 5, ket: 'Lembur disetujui' }
  ];
  const SEED_CAL = [ // fallback jika B08 belum menyimpan state
    { tgl: '2026-12-11', nama: 'Cuti Bersama BOS', jenis: 'Libur Khusus / Cuti Bersama Internal', grup: 'Semua', ganti: true },
    { tgl: '2026-12-25', nama: 'Hari Raya Natal', jenis: 'Libur Nasional', grup: 'Semua', ganti: false },
    { tgl: '2027-01-01', nama: 'Tahun Baru Masehi', jenis: 'Libur Nasional', grup: 'Semua', ganti: false }
  ];

  // ---------- STATE ----------
  const KEY = 'leap_b09_v1', LKEY = 'leap_b09_ledger_v1';
  let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.req) S = { req: clone(SEED) };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const getNew = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) { return []; } };
  const ledger = () => SEED_LED.concat(getNew().filter(x => !SEED_LED.some(s => s.ket.endsWith(x.ref || '#')))).sort((a, b) => a.tgl.localeCompare(b.tgl));
  const calendar = () => { try { const b = JSON.parse(localStorage.getItem('leap_b08_state_v2')); if (b && b.live) return b.live.kalender; } catch (e) { /* abaikan */ } return SEED_CAL; };
  const reqOf = id => S.req.find(r => r.id === id);

  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }
  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d, w: nowISO(), h }); };

  // ---------- ATURAN DAMPAK ----------
  const jamOf = r => { const m = r.rev || r; return r.jenis === 'Izin Lembur' ? r1((mm(m.selesai) - mm(m.mulai)) / 60) : 0; };
  function impact(r) {
    const e = EMP[r.emp][0], base = { emp: r.emp, tgl: r.tgl, ref: r.id };
    if (r.jenis === 'Dinas Luar') return { txt: 'Diproses lewat Surat Tugas (GA). Tidak ada perubahan tabungan atau utang dari halaman ini.', led: [], ro: true };
    if (r.kadiv === 'Ditolak') return { txt: 'Jadwal tetap normal. Jam check-in lebih awal atau pulang lebih lambat tidak dihitung sistem.', led: [], warn: 'Pastikan karyawan tidak mengharapkan jam tambahan dihitung.' };
    if (r.jenis === 'Izin Lembur') { const j = jamOf(r); return { txt: `Jadwal ${fd(r.tgl)} diperbarui dan +${jam(j)} masuk tabungan ${e}.`, led: [{ ...base, jenis: 'lembur', jam: j, ket: `Lembur disetujui · ${r.id}` }] }; }
    if (r.jenis === 'Izin Sakit') return r.lampiran
      ? { txt: 'Sakit dengan surat dokter: tidak memotong cuti maupun jam kerja.', led: [] }
      : { txt: 'Sakit tanpa surat dokter: otomatis menjadi utang 8 jam kerja.', led: [{ ...base, jenis: 'utang', jam: 8, ket: `Sakit tanpa surat dokter · ${r.id}` }], warn: 'Tidak ada surat dokter terlampir.' };
    return { txt: 'Izin sesuai UU Ketenagakerjaan: tidak memotong cuti maupun jam kerja. (Nama jenis final masih ditentukan tim HR.)', led: [] };
  }
  function saldo(emp) {
    const L = ledger().filter(x => x.emp === emp && x.tgl.slice(0, 4) === YEAR), s = j => L.filter(x => x.jenis === j).reduce((t, x) => t + x.jam, 0);
    const earn = s('lembur'), used = s('pakai'), debt = s('utang'), paid = s('lunas');
    return { earn, used, sisa: Math.max(0, earn - used), debt, paid, utang: Math.max(0, debt - paid), L };
  }

  // ---------- BADGE ----------
  const waiting = () => S.req.filter(r => r.hr === 'menunggu' && r.jenis !== 'Dinas Luar');
  function badges() { const n = waiting().length; if (window.setNavBadge) window.setNavBadge('B09.html', n); $('#tabBadge').textContent = n; $('#tabBadge').classList.toggle('d-none', !n); }

  // ---------- TAB 1: VERIFIKASI ----------
  const F = { q: '', jenis: '', kadiv: '', hr: '', box: '' };
  const KC = { Disetujui: 'success', Direvisi: 'warning', Ditolak: 'danger' }, HC = { menunggu: ['Menunggu verifikasi', 'warning'], final: ['Final', 'success'], kembali: ['Dikembalikan ke Kadiv', 'secondary'] };
  const info = (t, i, c, n, k) => `<div class="col-6 col-xl-3"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${k && F.box === k ? 'active-filter' : ''}" data-box="${k}"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;
  function renderV() {
    badges();
    const mon = TODAY.slice(0, 7), lem = S.req.filter(r => r.jenis === 'Izin Lembur' && r.hr === 'final' && r.kadiv !== 'Ditolak' && r.tgl.startsWith(mon)).reduce((t, r) => t + jamOf(r), 0);
    const ids = Object.keys(EMP), tU = ids.reduce((t, i) => t + saldo(i).utang, 0);
    $('#vBoxes').innerHTML = info('Menunggu verifikasi HR', 'hourglass-split', 'primary', waiting().length, 'menunggu') + info('Lembur final bulan ini', 'clock-history', 'success', jam(lem), 'lembur')
      + info('Total utang jam belum lunas', 'exclamation-circle', 'danger', jam(tU), 'go:tabungan') + info('Tabungan hangus 31 Des', 'piggy-bank', 'warning', jam(ids.reduce((t, i) => t + saldo(i).sisa, 0)), 'go:tabungan');
    const q = F.q.toLowerCase();
    const rows = S.req.filter(r => (!q || (EMP[r.emp].join(' ') + r.id).toLowerCase().includes(q)) && (!F.jenis || r.jenis === F.jenis) && (!F.kadiv || r.kadiv === F.kadiv) && (!F.hr || r.hr === F.hr) && (F.box !== 'menunggu' || r.hr === 'menunggu') && (F.box !== 'lembur' || (r.jenis === 'Izin Lembur' && r.hr === 'final' && r.kadiv !== 'Ditolak' && r.tgl.startsWith(mon))))
      .sort((a, b) => (a.hr === 'menunggu' ? 0 : 1) - (b.hr === 'menunggu' ? 0 : 1) || b.tgl.localeCompare(a.tgl));
    $('#vCount').textContent = `${rows.length} dari ${S.req.length} pengajuan`;
    $('#vBody').innerHTML = rows.map(r => {
      const [ht, hc] = r.jenis === 'Dinas Luar' ? ['Diproses di Surat Tugas (GA)', 'dark'] : HC[r.hr], rv = r.rev ? ` → ${r.rev.mulai}-${r.rev.selesai}` : '';
      return `<tr><td class="text-nowrap">${r.id}</td><td><div class="fw-semibold">${esc(EMP[r.emp][0])}</div><div class="small text-secondary">${esc(EMP[r.emp][1])}</div></td>
      <td><span class="badge rounded-pill text-bg-${JC[r.jenis]}">${r.jenis}</span></td><td class="text-nowrap">${fd(r.tgl)}<div class="small text-secondary">${r.mulai}-${r.selesai}${rv}</div></td>
      <td><span class="badge rounded-pill text-bg-${KC[r.kadiv]}">${r.kadiv}</span></td><td><span class="badge rounded-pill text-bg-${hc}">${ht}</span></td>
      <td class="text-end"><button class="btn btn-sm ${r.hr === 'menunggu' && r.jenis !== 'Dinas Luar' ? 'btn-primary' : 'btn-outline-primary'}" data-open="${r.id}">${r.hr === 'menunggu' && r.jenis !== 'Dinas Luar' ? 'Verifikasi' : 'Detail'}</button></td></tr>`;
    }).join('') || '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada pengajuan.</td></tr>';
  }

  // ---------- DETAIL / VERIFIKASI ----------
  let cur = '';
  const modal = () => bootstrap.Modal.getOrCreateInstance($('#dModal'));
  function openDetail(id) {
    const r = reqOf(id), im = impact(r), e = EMP[r.emp], can = r.hr === 'menunggu' && !im.ro; cur = id;
    $('#dTitle').innerHTML = `${r.id} · ${esc(e[0])} <span class="badge rounded-pill text-bg-${JC[r.jenis]} ms-1">${r.jenis}</span>`;
    const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    $('#dBody').innerHTML = `<div class="row g-3"><div class="col-md-6">${kv([['Karyawan', `${esc(e[0])} · ${esc(e[1])}`], ['Tanggal', fd(r.tgl)], ['Jam', `${r.mulai} - ${r.selesai}`], ['Alasan', esc(r.alasan)], ['Lampiran', r.lampiran ? `<i class="bi bi-paperclip"></i> ${esc(r.lampiran)}` : 'tidak ada']])}</div>
      <div class="col-md-6">${kv([['Keputusan Kadiv', `<span class="badge text-bg-${KC[r.kadiv]}">${r.kadiv}</span>`], ['Catatan Kadiv', esc(r.catatan || '-')], ['Jam setelah revisi', r.rev ? `${r.rev.mulai} - ${r.rev.selesai}` : '-']])}</div></div>
      <div class="alert alert-${im.ro ? 'secondary' : 'info'} mt-3 mb-2 small"><b><i class="bi bi-lightning-charge me-1"></i>Dampak sistem saat diverifikasi final</b><div>${esc(im.txt)}</div></div>
      ${im.warn ? `<div class="alert alert-warning small py-2 mb-2"><i class="bi bi-exclamation-triangle me-1"></i>${esc(im.warn)}</div>` : ''}
      ${can ? '<label class="form-label small fw-semibold mt-2" for="dCatatan">Catatan HR (wajib jika dikembalikan ke Kadiv)</label><textarea id="dCatatan" class="form-control" rows="2"></textarea>' : ''}
      <div class="small fw-semibold text-secondary mt-3 mb-1">Riwayat</div><ul class="tl mb-0">${r.hist.slice().reverse().map(([w, x]) => `<li><div class="small text-secondary">${ft(w)}</div>${esc(x)}</li>`).join('')}</ul>`;
    $('#dFoot').innerHTML = can ? '<button class="btn btn-outline-danger" data-act="kembali">Kembalikan ke Kadiv</button><button class="btn btn-success" data-act="final"><i class="bi bi-check2 me-1"></i>Verifikasi Final</button>' : '<button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>';
    modal().show();
  }
  function decide(act) {
    const r = reqOf(cur), c = ($('#dCatatan') || {}).value ? $('#dCatatan').value.trim() : '';
    if (act === 'kembali') {
      if (!c) { $('#dCatatan').classList.add('is-invalid'); return toast('Isi catatan dulu', 'danger'); }
      r.hr = 'kembali'; r.hist.push([nowISO(), `Dikembalikan ke ${KADIV} oleh ${ME}: ${c}`]);
      notify('arrow-return-left', 'warning', 'Perizinan dikembalikan', `${r.id} · ${EMP[r.emp][0]}`, 'B09.html#verifikasi');
    } else {
      const im = impact(r), L = getNew(); im.led.forEach(x => L.push(x));
      try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) { /* abaikan */ }
      r.hr = 'final'; r.hist.push([nowISO(), `Diverifikasi final oleh ${ME}. ${im.txt}`]);
      notify('check2-circle', 'success', 'Perizinan diverifikasi', `${r.id} · ${EMP[r.emp][0]} · ${r.jenis}`, 'B09.html#verifikasi');
    }
    save(); modal().hide(); toast(act === 'final' ? 'Verifikasi final tersimpan' : 'Dikembalikan ke Kadiv', act === 'final' ? 'success' : 'secondary'); route();
  }

  // ---------- TAB 2: TABUNGAN & UTANG ----------
  const open = new Set();
  function renderT() {
    const q = ($('#tQ').value || '').trim().toLowerCase(), ids = Object.keys(EMP).filter(i => !q || EMP[i].join(' ').toLowerCase().includes(q));
    const all = Object.keys(EMP).map(saldo), sisa = all.reduce((t, s) => t + s.sisa, 0), ut = all.reduce((t, s) => t + s.utang, 0);
    const box = (t, i, c, n) => `<div class="col-12 col-md-4"><div class="info-box mb-0"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></div></div>`;
    $('#tBoxes').innerHTML = box('Total tabungan jam', 'piggy-bank', 'success', jam(sisa)) + box('Total utang jam', 'exclamation-circle', 'danger', jam(ut)) + box('Karyawan berutang', 'person-exclamation', 'warning', all.filter(s => s.utang).length);
    const sisaHari = Math.round((new Date(`${YEAR}-12-31`) - new Date(TODAY)) / 864e5), LJ = { lembur: ['success', 'Tabungan +'], pakai: ['secondary', 'Dipakai -'], utang: ['danger', 'Utang +'], lunas: ['info', 'Lunas -'] };
    $('#tBody').innerHTML = ids.map(i => {
      const s = saldo(i), net = s.sisa - s.utang;
      return `<tr><td><a href="#" class="fw-semibold text-reset" data-tg="${i}">${esc(EMP[i][0])} <i class="bi bi-chevron-down small text-secondary"></i></a><div class="small text-secondary">${esc(EMP[i][1])}</div></td>
      <td class="text-end">${s.sisa ? `<b class="text-success">${jam(s.sisa)}</b>` : '<span class="text-secondary">0</span>'}<div class="small text-secondary">+${r1(s.earn)} / -${r1(s.used)}</div></td>
      <td class="text-end">${s.utang ? `<b class="text-danger">${jam(s.utang)}</b>` : '<span class="text-secondary">0</span>'}<div class="small text-secondary">+${r1(s.debt)} / -${r1(s.paid)}</div></td>
      <td class="text-end fw-semibold ${net < 0 ? 'text-danger' : ''}">${jam(net)}</td>
      <td>${s.sisa ? `<span class="badge text-bg-${sisaHari <= 60 ? 'warning' : 'light border text-secondary'}">31 Des ${YEAR} (${sisaHari} hari)</span>` : '-'}</td></tr>
      <tr class="${open.has(i) ? '' : 'd-none'}"><td colspan="5" class="bg-body-tertiary"><div class="small fw-semibold text-secondary mb-1">Riwayat ${YEAR}</div>${s.L.length ? `<table class="table table-sm mb-0 bg-transparent"><tbody>${s.L.map(x => `<tr><td class="text-nowrap">${fd(x.tgl)}</td><td><span class="badge text-bg-${LJ[x.jenis][0]}">${LJ[x.jenis][1]}</span></td><td class="text-nowrap">${jam(x.jam)}</td><td>${esc(x.ket)}</td></tr>`).join('')}</tbody></table>` : '<span class="small text-secondary">Belum ada catatan.</span>'}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="text-center text-secondary py-4">Tidak ada karyawan.</td></tr>';
  }

  // ---------- TAB 3: KALENDER (hanya tampil; edit di B08) ----------
  const C = { y: +TODAY.slice(0, 4), m: +TODAY.slice(5, 7) };
  function renderC() {
    const cal = calendar(), map = {}; cal.forEach(c => { map[c.tgl] = c; });
    const first = (new Date(Date.UTC(C.y, C.m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(C.y, C.m, 0)).getUTCDate();
    $('#cTitle').textContent = `${BLNF[C.m - 1]} ${C.y}`;
    let h = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<div class="h">${d}</div>`).join('') + '<div class="h"></div>'.repeat(0) + '<div style="border:0;min-height:0"></div>'.repeat(first);
    for (let d = 1; d <= n; d++) {
      const k = `${C.y}-${String(C.m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, c = map[k], w = (first + d - 1) % 7;
      h += `<div class="${c ? (c.jenis === 'Libur Nasional' ? 'nas' : 'int') : w > 4 ? 'off' : ''}"><b>${d}</b>${k === TODAY ? ' <span class="badge text-bg-primary">hari ini</span>' : ''}${c ? `<div>${esc(c.nama)}</div>` : ''}</div>`;
    }
    $('#cGrid').innerHTML = h;
    $('#cList').innerHTML = cal.slice().sort((a, b) => a.tgl.localeCompare(b.tgl)).map(c => `<tr><td class="text-nowrap">${fd(c.tgl)}</td><td class="fw-semibold">${esc(c.nama)}</td><td><span class="badge rounded-pill text-bg-${c.jenis === 'Libur Nasional' ? 'danger' : 'warning'}">${c.jenis === 'Libur Nasional' ? 'Libur Nasional' : 'Cuti Bersama Internal'}</span></td><td>${esc(c.grup)}</td>
      <td>${c.ganti ? '+1 jam/hari selama 8 hari kerja (hari pengganti 9 jam, bukan lembur)' : '-'}</td></tr>`).join('');
  }

  // ---------- ROUTER & EVENT ----------
  function route() {
    const h = location.hash.slice(1), key = ['verifikasi', 'tabungan', 'kalender'].includes(h) ? h : 'verifikasi';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('.leap-tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === key));
    ({ verifikasi: renderV, tabungan: renderT, kalender: renderC })[key](); badges();
  }
  document.addEventListener('DOMContentLoaded', () => {
    const opt = (el, first, arr) => { $(el).innerHTML = `<option value="">${first}</option>` + arr.map(x => `<option value="${x[0] ?? x}">${x[1] ?? x}</option>`).join(''); };
    opt('#vJenis', 'Semua jenis', JENIS); opt('#vKadiv', 'Semua keputusan', ['Disetujui', 'Direvisi', 'Ditolak']); opt('#vHr', 'Semua status', [['menunggu', 'Menunggu verifikasi'], ['final', 'Final'], ['kembali', 'Dikembalikan']]);
    $('#vQ').addEventListener('input', e => { F.q = e.target.value.trim(); renderV(); });
    [['#vJenis', 'jenis'], ['#vKadiv', 'kadiv'], ['#vHr', 'hr']].forEach(([s, k]) => $(s).addEventListener('change', e => { F[k] = e.target.value; renderV(); }));
    $('#vReset').addEventListener('click', () => { Object.assign(F, { q: '', jenis: '', kadiv: '', hr: '', box: '' }); $('#vQ').value = ''; ['#vJenis', '#vKadiv', '#vHr'].forEach(s => { $(s).value = ''; }); renderV(); });
    $('#vBoxes').addEventListener('click', e => { const b = e.target.closest('[data-box]'); if (!b) return; e.preventDefault(); if (b.dataset.box.startsWith('go:')) { location.hash = b.dataset.box.slice(3); return; } F.box = F.box === b.dataset.box ? '' : b.dataset.box; renderV(); });
    $('#vBody').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openDetail(b.dataset.open); });
    $('#dFoot').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) decide(b.dataset.act); });
    $('#tQ').addEventListener('input', renderT);
    $('#tBody').addEventListener('click', e => { const a = e.target.closest('[data-tg]'); if (!a) return; e.preventDefault(); open.has(a.dataset.tg) ? open.delete(a.dataset.tg) : open.add(a.dataset.tg); renderT(); });
    $('#cPrev').addEventListener('click', () => { C.m--; if (C.m < 1) { C.m = 12; C.y--; } renderC(); });
    $('#cNext').addEventListener('click', () => { C.m++; if (C.m > 12) { C.m = 1; C.y++; } renderC(); });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if ([KEY, LKEY, 'leap_b08_state_v2'].includes(e.key)) { try { S = JSON.parse(localStorage.getItem(KEY)) || S; } catch (x) { /* abaikan */ } route(); } });
    route();
  });
})();