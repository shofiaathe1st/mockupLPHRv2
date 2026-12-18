(function () {
  'use strict';
  const K = window.KadivStore;
  if (!K) return;
  const { fd, fdl, nowISO } = K.util;
  const ME = K.ME;

  const STATUS = {
    'Menunggu Keputusan': { c: 'warning', ic: 'hourglass-split' },
    'Menunggu Final (C-09)': { c: 'info', ic: 'send-check' },
    'Disetujui Final': { c: 'success', ic: 'check2-circle' },
    'Ditolak Final': { c: 'danger', ic: 'x-circle' },
    Ditolak: { c: 'secondary', ic: 'slash-circle' }
  };
  const SKEMA = { 'Full Subsidi': 'success', Parsial: 'info', 'Biaya Sendiri': 'secondary' };
  const FORMAT = ['Online', 'Offline'];
  // Jam kerja standar untuk simulasi utang jam (menit dari 00:00). Senin-Jumat, dihitung per menit.
  const WORK = { s: 8 * 60, e: 17 * 60, label: 'Senin-Jumat, 08:00-17:00' };

  const fm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return (h ? h + ' jam' : '') + (h && r ? ' ' : '') + (r ? r + ' menit' : '') || '0 menit'; };
  const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const tanggung = x => { const p = x.skema === 'Full Subsidi' ? x.biaya : x.skema === 'Parsial' ? Math.round(x.biaya * (x.subsidi || 0) / 100) : 0; return { perusahaan: p, sendiri: x.biaya - p }; };

  // Irisan jadwal pelatihan dengan jam kerja (hanya hari kerja)
  const ms = s => { const [d, t] = s.split('T'), [y, m, dd] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number); return Date.UTC(y, m - 1, dd, h, mi); };
  function jamKerja(mulai, selesai) {
    const a = ms(mulai), b = ms(selesai); let menit = 0; const rinci = [];
    for (let day = a - (a % 864e5); day <= b; day += 864e5) {
      const w = new Date(day).getUTCDay(); if (w === 0 || w === 6) continue;
      const o = Math.min(b, day + WORK.e * 6e4) - Math.max(a, day + WORK.s * 6e4);
      if (o > 0) { menit += o / 6e4; rinci.push([new Date(day).toISOString().slice(0, 10), o / 6e4]); }
    }
    return { menit, rinci };
  }

  // ---------------- SEED (CONTOH) ----------------
  const base = (t, who) => [[t, `${who} mengajukan pelatihan/sertifikasi lewat Landing Page (A-10)`], [t, 'Sistem menyimpan pengajuan dan mengirim notifikasi LP ke Kadiv Lain dan Staff HRD']];
  const SEED = () => [
    { id: 'PLT-0008', tgl: '2026-12-14', divisi: ME.divisi, pengaju: 'Siti Aminah', jabatan: 'Staff Akuntansi', peran: 'Karyawan',
      nama: 'Sertifikasi Brevet Pajak A dan B', penyelenggara: 'IAI Jawa Timur', tema: 'Perpajakan', format: 'Offline',
      mulai: '2026-12-22T09:00', selesai: '2026-12-23T16:00', biaya: 3500000, skema: 'Parsial', subsidi: 50,
      relevansi: 'Divisi Finance mulai menangani pelaporan pajak sendiri mulai Q1 2027, sertifikasi ini mendukung kebutuhan tersebut.',
      poster: 'Poster_Brevet_AB.png', link: 'https://example.com/brevet-ab',
      status: 'Menunggu Keputusan', kep: null, fin: null, log: base('2026-12-14T09:20', 'Siti Aminah') },
    { id: 'PLT-0009', tgl: '2026-12-15', divisi: ME.divisi, pengaju: 'Dewi Lestari', jabatan: 'Staff Kasir', peran: 'Karyawan',
      nama: 'Excel for Financial Modelling', penyelenggara: 'Kelas Finansial', tema: 'Analisis keuangan', format: 'Online',
      mulai: '2026-12-19T09:00', selesai: '2026-12-19T13:00', biaya: 450000, skema: 'Biaya Sendiri', subsidi: 0,
      relevansi: 'Ingin memperdalam pemodelan keuangan untuk menunjang pekerjaan rekap kas.',
      poster: '', link: 'https://example.com/excel-fin',
      status: 'Menunggu Keputusan', kep: null, fin: null, log: base('2026-12-15T13:05', 'Dewi Lestari') },
    { id: 'PLT-0007', tgl: '2026-12-07', divisi: ME.divisi, pengaju: 'Siti Aminah', jabatan: 'Staff Akuntansi', peran: 'Karyawan',
      nama: 'Workshop Laporan Keuangan PSAK', penyelenggara: 'Akademi Akuntan', tema: 'Pelaporan keuangan', format: 'Online',
      mulai: '2026-12-10T13:00', selesai: '2026-12-10T15:00', biaya: 1200000, skema: 'Full Subsidi', subsidi: 100,
      relevansi: 'Relevan dengan penyusunan laporan keuangan bulanan divisi.', poster: '', link: 'https://example.com/psak',
      status: 'Menunggu Final (C-09)',
      kep: { ya: true, at: '2026-12-08T10:00', catatan: 'Relevan dengan pekerjaan divisi.', perl: 'izin', utang: 0 }, fin: null,
      log: base('2026-12-07T10:40', 'Siti Aminah').concat([['2026-12-08T10:00', 'Anda menyetujui pengajuan (izin jam kerja, tidak dihitung utang)'], ['2026-12-08T10:00', 'Sistem meneruskan ke approval final Kadiv HRD (C-09)']]) },
    { id: 'PLT-0005', tgl: '2026-11-20', divisi: ME.divisi, pengaju: 'Dewi Lestari', jabatan: 'Staff Kasir', peran: 'PIC',
      nama: 'Public Speaking untuk Staff', penyelenggara: 'Komunika Training', tema: 'Soft skill', format: 'Offline',
      mulai: '2026-11-25T10:00', selesai: '2026-11-25T12:00', biaya: 750000, skema: 'Full Subsidi', subsidi: 100,
      relevansi: 'Ingin meningkatkan kemampuan presentasi.', poster: '', link: '',
      status: 'Ditolak', kep: { ya: false, at: '2026-11-21T14:00', catatan: 'Tidak berhubungan langsung dengan kebutuhan divisi saat ini dan bentrok dengan jam kerja.', perl: '', utang: 0 }, fin: null,
      log: base('2026-11-20T09:00', 'Dewi Lestari').concat([['2026-11-21T14:00', 'Anda menolak pengajuan: Tidak berhubungan langsung dengan kebutuhan divisi saat ini dan bentrok dengan jam kerja.'], ['2026-11-21T14:00', 'Sistem mengirim notifikasi penolakan ke pengaju dan PIC']]) },
    { id: 'PLT-0004', tgl: '2026-11-10', divisi: ME.divisi, pengaju: 'Siti Aminah', jabatan: 'Staff Akuntansi', peran: 'Karyawan',
      nama: 'Sertifikasi CFA Level 1', penyelenggara: 'CFA Institute', tema: 'Investasi dan keuangan', format: 'Offline',
      mulai: '2026-12-05T08:00', selesai: '2026-12-05T17:00', biaya: 15000000, skema: 'Full Subsidi', subsidi: 100,
      relevansi: 'Pengembangan karir di bidang keuangan.', poster: '', link: 'https://example.com/cfa',
      status: 'Ditolak Final',
      kep: { ya: true, at: '2026-11-11T09:30', catatan: 'Silakan dipertimbangkan Kadiv HRD.', perl: 'izin', utang: 0 },
      fin: { at: '2026-11-14T11:00', catatan: 'Anggaran pelatihan kuartal ini belum tersedia untuk skema full subsidi.' },
      log: base('2026-11-10T08:50', 'Siti Aminah').concat([['2026-11-11T09:30', 'Anda menyetujui pengajuan'], ['2026-11-11T09:30', 'Sistem meneruskan ke approval final Kadiv HRD (C-09)'], ['2026-11-14T11:00', 'Ditolak final oleh Kadiv HRD (C-09): Anggaran pelatihan kuartal ini belum tersedia untuk skema full subsidi.']]) },
    { id: 'PLT-0002', tgl: '2026-11-05', divisi: ME.divisi, pengaju: 'Siti Aminah', jabatan: 'Staff Akuntansi', peran: 'Karyawan',
      nama: 'Pelatihan Accurate 5', penyelenggara: 'CV Solusi Akuntansi', tema: 'Software akuntansi', format: 'Offline',
      mulai: '2026-11-18T09:00', selesai: '2026-11-18T17:00', biaya: 2000000, skema: 'Parsial', subsidi: 50,
      relevansi: 'Software Accurate dipakai divisi untuk pencatatan transaksi.', poster: 'Poster_Accurate5.pdf', link: '',
      status: 'Disetujui Final',
      kep: { ya: true, at: '2026-11-06T09:00', catatan: 'Relevan, tetapi di jam kerja penuh.', perl: 'utang', utang: 480 },
      fin: { at: '2026-11-09T10:00', catatan: 'Disetujui, subsidi 50%.' },
      log: base('2026-11-05T10:10', 'Siti Aminah').concat([['2026-11-06T09:00', 'Anda menyetujui pengajuan (dihitung utang jam kerja 8 jam)'], ['2026-11-06T09:00', 'Sistem meneruskan ke approval final Kadiv HRD (C-09)'], ['2026-11-09T10:00', 'Disetujui final oleh Kadiv HRD (C-09): Disetujui, subsidi 50%.'], ['2026-11-09T10:00', 'Sistem mencatat status final dan menambahkan data keahlian setelah sertifikat diunggah']]) }
  ];

  // ---------------- STATE ----------------
  const KEY = 'leap_kadiv_d07_v1';
  let items = null;
  try { items = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!Array.isArray(items)) items = SEED();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* abaikan */ } };
  const num = id => +String(id).replace(/\D/g, '');
  const mine = () => items.filter(x => x.divisi === ME.divisi);   // hanya pengajuan bawahan di divisi Kadiv ini
  const group = x => (x.status === 'Menunggu Keputusan' ? 'perlu' : x.status === 'Ditolak' ? 'ditolak' : 'diteruskan');
  const log = (x, t) => x.log.push([nowISO(), t]);

  const Store = {
    STATUS, SKEMA, FORMAT, WORK, group, jamKerja, fm, rp, tanggung,
    list: () => mine().sort((a, b) => b.tgl.localeCompare(a.tgl) || num(b.id) - num(a.id)),
    get: id => mine().find(x => x.id === id),
    // [A] Kadiv Lain: ya = teruskan ke C-09, tidak = tolak. perl: 'izin' | 'utang' (hanya jika jadwal bentrok jam kerja)
    decide(id, ya, catatan, perl) {
      const x = Store.get(id); if (!x || x.status !== 'Menunggu Keputusan') return null;
      const jk = jamKerja(x.mulai, x.selesai), utang = ya && perl === 'utang' ? Math.round(jk.menit) : 0;
      x.kep = { ya, at: nowISO(), catatan, perl: ya ? perl || '' : '', utang };
      if (ya) {
        x.status = 'Menunggu Final (C-09)';
        log(x, 'Anda menyetujui pengajuan' + (perl === 'utang' ? ` (dihitung utang jam kerja ${fm(utang)})` : perl === 'izin' ? ' (izin jam kerja, tidak dihitung utang)' : '') + (catatan ? `: ${catatan}` : ''));
        log(x, 'Sistem meneruskan ke approval final Kadiv HRD (C-09)');
      } else {
        x.status = 'Ditolak';
        log(x, `Anda menolak pengajuan: ${catatan}`);
        log(x, 'Sistem mengirim notifikasi penolakan ke pengaju dan PIC');
      }
      save(); Store.syncBadge(); return x;
    },
    // Hasil C-09 (Kadiv HRD). Hanya dipakai tombol simulasi demo di halaman.
    finalize(id, status, catatan) {
      const x = Store.get(id); if (!x || x.status !== 'Menunggu Final (C-09)') return null;
      x.status = status; x.fin = { at: nowISO(), catatan };
      log(x, (status === 'Disetujui Final' ? 'Disetujui final' : 'Ditolak final') + ' oleh Kadiv HRD (C-09)' + (catatan ? `: ${catatan}` : ''));
      if (status === 'Disetujui Final') log(x, 'Sistem mencatat status final dan menambahkan data keahlian setelah sertifikat diunggah');
      save(); return x;
    },
    counts() {
      const l = mine(), c = s => l.filter(x => x.status === s).length;
      return { total: l.length, perlu: c('Menunggu Keputusan'), final: c('Menunggu Final (C-09)'), setuju: c('Disetujui Final'), tolakFinal: c('Ditolak Final'), ditolak: c('Ditolak') };
    },
    syncBadge() { if (window.setNavBadge) window.setNavBadge('D07.html', Store.counts().perlu); },
    reset() { items = SEED(); save(); }
  };
  window.PltStore = Store;
})();

/* ================= D-07 (halaman Approval Pelatihan Bawahan) ================= */
(function () {
  'use strict';
  const K = window.KadivStore, P = window.PltStore;
  if (!K || !P) return;
  const { $, $$, esc, fd, fdl, ft, kv, toast } = K.util;
  if (!$('#d07Tabs')) return;   // file ini juga dimuat dashboard (hanya butuh data)

  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(x.status, P.STATUS[x.status].c);
  const skBadge = x => badge(x.skema === 'Parsial' ? `Parsial ${x.subsidi}%` : x.skema, P.SKEMA[x.skema]);
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const jadwal = x => {
    const a = x.mulai, b = x.selesai;
    return a.slice(0, 10) === b.slice(0, 10) ? `${fd(a)} · ${a.slice(11, 16)}\u2013${b.slice(11, 16)}` : `${fd(a)} ${a.slice(11, 16)} \u2013 ${fd(b)} ${b.slice(11, 16)}`;
  };
  const bentrok = x => { const jk = P.jamKerja(x.mulai, x.selesai); return jk.menit > 0 ? badge('Bentrok ' + P.fm(jk.menit), 'warning') : badge('Di luar jam kerja', 'light border text-secondary'); };

  // ---------------- 1. DAFTAR ----------------
  const F = { tab: 'perlu', q: '', skema: '', format: '', from: '', to: '' };
  const TABS = ['perlu', 'diteruskan', 'ditolak', 'semua'];
  const inFilter = x => {
    const q = F.q.toLowerCase();
    return (!q || [x.id, x.nama, x.pengaju, x.penyelenggara].join(' ').toLowerCase().includes(q)) &&
      (!F.skema || x.skema === F.skema) && (!F.format || x.format === F.format) &&
      (!F.from || x.tgl >= F.from) && (!F.to || x.tgl <= F.to);
  };
  const box = (t, i, c, n, tab) => `<div class="col-6 col-xl-3"><a href="#${tab}" class="info-box mb-0 text-reset text-decoration-none ${F.tab === tab ? 'active-filter' : ''}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderList() {
    const c = P.counts(), all = P.list();
    $('#boxes').innerHTML = box('Menunggu keputusan saya', 'hourglass-split', 'warning', c.perlu, 'perlu')
      + box('Diteruskan, menunggu final (C-09)', 'send-check', 'info', c.final, 'diteruskan')
      + box('Disetujui final', 'check2-circle', 'success', c.setuju, 'diteruskan')
      + box('Ditolak oleh saya', 'x-circle', 'secondary', c.ditolak, 'ditolak');
    $('#tabPerluBadge').textContent = c.perlu; $('#tabPerluBadge').classList.toggle('d-none', !c.perlu);
    $$('#d07Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    const rows = all.filter(x => (F.tab === 'semua' || P.group(x) === F.tab) && inFilter(x));
    $('#listTitle').textContent = { perlu: 'Pengajuan menunggu keputusan Anda', diteruskan: 'Pengajuan yang sudah diteruskan ke Kadiv HRD (C-09)', ditolak: 'Pengajuan yang Anda tolak', semua: 'Semua pengajuan pelatihan bawahan' }[F.tab];
    $('#countInfo').textContent = `${rows.length} pengajuan`;
    $('#tbody').innerHTML = rows.length ? rows.map(x => `<tr>
      <td><div class="fw-semibold">${x.id}</div><div class="small text-secondary">${fd(x.tgl)}</div></td>
      <td><div class="fw-semibold">${esc(x.pengaju)}</div><div class="small text-secondary">${esc(x.jabatan)}${x.peran === 'PIC' ? ' · PIC' : ''}</div></td>
      <td style="min-width:200px"><div class="fw-semibold">${esc(x.nama)}</div><div class="small text-secondary">${esc(x.penyelenggara)}</div></td>
      <td class="small"><div>${esc(x.format)}</div><div class="text-secondary text-nowrap">${jadwal(x)}</div></td>
      <td class="small text-nowrap"><div>${P.rp(x.biaya)}</div>${skBadge(x)}</td>
      <td>${bentrok(x)}</td>
      <td>${stBadge(x)}</td>
      <td class="text-end"><a href="#detail-${x.id}" class="btn btn-sm ${P.group(x) === 'perlu' ? 'btn-primary' : 'btn-outline-primary'}">${P.group(x) === 'perlu' ? 'Tinjau' : 'Lihat'}</a></td>
    </tr>`).join('') : `<tr><td colspan="8" class="text-center text-secondary py-4">${{ perlu: 'Tidak ada pengajuan yang menunggu keputusan Anda.', diteruskan: 'Belum ada pengajuan yang diteruskan.', ditolak: 'Belum ada pengajuan yang Anda tolak.', semua: 'Tidak ada pengajuan yang cocok dengan filter.' }[F.tab]}</td></tr>`;
    P.syncBadge();
  }

  // ---------------- 2. DETAIL ----------------
  const BANNER = {
    perlu: ['warning', 'hourglass-split', 'Tinjau relevansi pelatihan dengan divisi, skema pembiayaan, dan dampak jam kerja, lalu putuskan. Jika disetujui, pengajuan diteruskan ke Kadiv HRD (C-09).'],
    'Menunggu Final (C-09)': ['info', 'send-check', 'Anda sudah menyetujui. Pengajuan menunggu approval final Kadiv HRD (C-09). Halaman ini hanya bisa dibaca.'],
    'Disetujui Final': ['success', 'check2-circle', 'Disetujui final oleh Kadiv HRD (C-09). Keahlian akan ditambahkan ke profil karyawan setelah sertifikat diunggah.'],
    'Ditolak Final': ['danger', 'x-circle', 'Ditolak pada approval final Kadiv HRD (C-09).'],
    Ditolak: ['secondary', 'slash-circle', 'Anda menolak pengajuan ini. Pengaju dan PIC sudah diberi tahu.']
  };

  function panelDampak(x) {
    const jk = P.jamKerja(x.mulai, x.selesai), k = x.kep;
    if (!jk.menit) return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Dampak jam kerja</h3></div><div class="card-body">
      <div class="d-flex gap-2"><i class="bi bi-check-circle text-success fs-5"></i><div>Jadwal pelatihan tidak bentrok dengan jam kerja (${P.WORK.label}). Tidak ada utang jam kerja, apa pun keputusan Anda.</div></div></div></div>`;
    const rinci = jk.rinci.map(([d, m]) => `<div class="b06-field"><span class="label">${fdl(d)}</span><span class="nilai">${P.fm(m)}</span></div>`).join('');
    const hasil = k ? (k.ya ? (k.perl === 'utang' ? `Dihitung utang jam kerja <b>${P.fm(k.utang)}</b>` : 'Izin, tidak dihitung utang jam kerja') : 'Ditolak, tidak ada izin di jam kerja')
      : `<ul class="mb-0 ps-3"><li>Setuju + izin: utang jam kerja <b>0</b></li><li>Setuju + dihitung utang: <b>${P.fm(jk.menit)}</b></li><li>Tolak: tidak ada izin, karyawan tetap bekerja pada jam tersebut</li></ul>`;
    return `<div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Dampak jam kerja</h3></div><div class="card-body">
      <div class="small text-secondary mb-2">Jam kerja standar ${P.WORK.label}. Irisan jadwal pelatihan dengan jam kerja:</div>${rinci}
      <div class="b06-field"><span class="label fw-semibold">Total bentrok</span><span class="nilai">${P.fm(jk.menit)}</span></div>
      <div class="small fw-semibold mt-3 mb-1">${k ? 'Hasil perhitungan sistem' : 'Simulasi sistem'}</div><div class="small">${hasil}</div></div></div>`;
  }

  function panelKeputusan(x) {
    const k = x.kep;
    if (k) return `<div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Anda</h3></div><div class="card-body">
      ${kv([['Keputusan', k.ya ? badge('Disetujui, diteruskan ke C-09', 'success') : badge('Ditolak', 'secondary')], ['Waktu', ft(k.at)], ['Catatan', esc(k.catatan || '-')]])}
      <div class="form-text mt-2">Keputusan sudah dikirim dan tidak bisa diubah dari sini.</div></div></div>`
      + (x.fin ? `<div class="card card-${x.status === 'Disetujui Final' ? 'success' : 'danger'} card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan final Kadiv HRD (C-09)</h3></div><div class="card-body">
        ${kv([['Hasil', stBadge(x)], ['Waktu', ft(x.fin.at)], ['Catatan', esc(x.fin.catatan || '-')]])}</div></div>` : '');
    const jk = P.jamKerja(x.mulai, x.selesai);
    const perl = jk.menit ? `<div class="mb-3"><div class="fw-semibold small mb-1">Perlakuan jam kerja jika disetujui <span class="text-danger">*</span></div>
      <div class="form-check"><input class="form-check-input" type="radio" name="perl" id="perl-izin" value="izin"><label class="form-check-label" for="perl-izin">Izin: ${P.fm(jk.menit)} tidak dihitung utang jam kerja</label></div>
      <div class="form-check"><input class="form-check-input" type="radio" name="perl" id="perl-utang" value="utang"><label class="form-check-label" for="perl-utang">Dihitung utang jam kerja: ${P.fm(jk.menit)}</label></div></div>` : '';
    return `<div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Anda</h3></div><div class="card-body">
      <div class="small text-secondary mb-3">Anda hanya memutuskan setuju atau tolak. Subsidi dan keputusan final ada di Kadiv HRD (C-09).</div>
      ${perl}
      <label class="form-label small fw-semibold" for="inCatatan">Catatan <span class="text-secondary fw-normal">(wajib jika menolak, min. 10 karakter)</span></label>
      <textarea id="inCatatan" class="form-control" rows="3" placeholder="Pertimbangan Anda: relevansi dengan divisi, pembiayaan, atau beban kerja."></textarea>
      <div class="d-flex flex-wrap gap-2 mt-3">
        <button type="button" class="btn btn-success" data-dec="ya"><i class="bi bi-check2-circle me-1"></i>Setujui &amp; teruskan ke C-09</button>
        <button type="button" class="btn btn-outline-danger" data-dec="tidak"><i class="bi bi-x-circle me-1"></i>Tolak</button></div></div></div>`;
  }

  function panelSim(x) {
    if (x.status !== 'Menunggu Final (C-09)') return '';
    return `<div class="card card-secondary card-outline mb-0"><div class="card-header"><h3 class="card-title">Simulasi hasil approval final (hanya untuk demo)</h3></div><div class="card-body">
      <div class="small text-secondary mb-2">Di sistem asli keputusan dibuat Kadiv HRD di C-09. Tombol ini hanya untuk mencoba tampilan setiap hasil.</div>
      <textarea id="simNote" class="form-control mb-2" rows="2" placeholder="Catatan Kadiv HRD (wajib jika ditolak)"></textarea>
      <button type="button" class="btn btn-sm btn-success me-1" data-sim="Disetujui Final">Setujui final</button>
      <button type="button" class="btn btn-sm btn-danger" data-sim="Ditolak Final">Tolak final</button></div></div>`;
  }

  function renderDetail(id) {
    const x = P.get(id), root = $('#detailRoot');
    if (!x) { root.innerHTML = '<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="#perlu">Kembali ke daftar</a></div>'; return; }
    const g = P.group(x), bn = BANNER[g === 'perlu' ? 'perlu' : x.status], t = P.tanggung(x);
    const link = /^https?:\/\//i.test(x.link || '') ? `<a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-link-45deg"></i> Buka tautan informasi</a>` : '';
    const materi = [x.poster ? `<div><i class="bi bi-file-earmark-image me-1"></i>${esc(x.poster)}</div>` : '', link].filter(Boolean).join('') || '<span class="text-secondary">-</span>';
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="#${g}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(x.nama)}</span> ${stBadge(x)} <span class="small text-secondary">${x.id}</span></div>
      <div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Pengaju</h3></div><div class="card-body">
            ${kv([['Nama', esc(x.pengaju)], ['Jabatan', esc(x.jabatan)], ['Divisi', esc(x.divisi)], ['Diajukan oleh', x.peran === 'PIC' ? 'PIC' : 'Karyawan sendiri'], ['Tanggal', fd(x.tgl)]])}</div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div><div class="card-body"><ul class="tl">${x.log.slice().reverse().map(([t, s]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(s)}</li>`).join('')}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Pelatihan / sertifikasi</h3></div><div class="card-body">
            ${kv([['Nama', esc(x.nama)], ['Penyelenggara', esc(x.penyelenggara)], ['Tema', esc(x.tema)], ['Format', esc(x.format)], ['Jadwal', jadwal(x)],
              ['Relevansi', `<span style="white-space:pre-wrap">${esc(x.relevansi)}</span>`], ['Poster / info', materi]])}</div></div>
          <div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Pembiayaan</h3></div><div class="card-body">
            ${kv([['Estimasi biaya', P.rp(x.biaya)], ['Skema', skBadge(x)], ['Ditanggung perusahaan', P.rp(t.perusahaan)], ['Ditanggung karyawan', P.rp(t.sendiri)]])}
            <div class="form-text mt-2">Skema yang diajukan. Persetujuan subsidi final ada di Kadiv HRD (C-09).</div></div></div>
          ${panelDampak(x)}
          ${panelKeputusan(x)}
          ${panelSim(x)}
        </div>
      </div>`;
  }

  // ---------------- 3. AKSI ----------------
  const curId = () => decodeURIComponent(location.hash.slice(1)).replace('detail-', '');

  function decide(ya) {
    const id = curId(), x = P.get(id); if (!x || x.status !== 'Menunggu Keputusan') return;
    const cat = $('#inCatatan').value.trim(), jk = P.jamKerja(x.mulai, x.selesai), perl = $('input[name="perl"]:checked', $('#detailRoot'));
    if (!ya && cat.length < 10) { $('#inCatatan').classList.add('is-invalid'); return toast('Tulis alasan penolakan minimal 10 karakter', 'danger'); }
    if (ya && jk.menit > 0 && !perl) return toast('Pilih perlakuan jam kerja dulu', 'danger');
    if (!confirm(ya ? `Setujui ${x.id} (${x.nama}) dan teruskan ke Kadiv HRD (C-09)?` : `Tolak ${x.id} (${x.nama})? Pengaju dan PIC akan menerima notifikasi penolakan.`)) return;
    P.decide(id, ya, cat, perl ? perl.value : '');
    if (!ya) notify('karyawan', 'x-circle', 'danger', 'Pengajuan pelatihan ditolak', `${x.nama} · ditolak oleh Kadiv. ${cat}`, 'index.html');
    renderDetail(id);
    toast(ya ? 'Disetujui dan diteruskan ke Kadiv HRD (C-09)' : 'Penolakan dikirim ke pengaju dan PIC', ya ? 'success' : 'secondary');
  }

  function sim(s) {
    const id = curId(), note = ($('#simNote') || {}).value.trim() || '';
    if (s === 'Ditolak Final' && !note) return toast('Isi catatan untuk penolakan final', 'danger');
    const x = P.finalize(id, s, note); if (!x) return;
    const ok = s === 'Disetujui Final';
    notify('kadiv', P.STATUS[s].ic, ok ? 'success' : 'danger', ok ? 'Keputusan final: pelatihan disetujui' : 'Keputusan final: pelatihan ditolak', `${x.pengaju} · ${x.nama}${note ? '. ' + note : ''}`, `kadiv/D07.html#detail-${x.id}`);
    renderDetail(id); toast(`Hasil approval final: ${s}`, 'success');
  }

  // ---------------- ROUTER (hash) ----------------
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^detail-(PLT-\d+)$/);
    const id = m && P.get(m[1]) ? m[1] : '';
    if (TABS.includes(h)) F.tab = h;
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (id ? 'detail' : 'daftar')));
    if (id) renderDetail(id); else renderList();
    window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const opt = (v, t) => `<option value="${v}">${t}</option>`;
    $('#fSkema').innerHTML = opt('', 'Semua skema') + Object.keys(P.SKEMA).map(s => opt(s, s)).join('');
    $('#fFormat').innerHTML = opt('', 'Semua format') + P.FORMAT.map(s => opt(s, s)).join('');
    const bind = (s, ev, fn) => $(s).addEventListener(ev, fn);
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderList(); });
    bind('#fSkema', 'change', e => { F.skema = e.target.value; renderList(); });
    bind('#fFormat', 'change', e => { F.format = e.target.value; renderList(); });
    bind('#fFrom', 'change', e => { F.from = e.target.value; renderList(); });
    bind('#fTo', 'change', e => { F.to = e.target.value; renderList(); });
    bind('#fReset', 'click', () => {
      Object.assign(F, { q: '', skema: '', format: '', from: '', to: '' });
      ['#fSearch', '#fSkema', '#fFormat', '#fFrom', '#fTo'].forEach(s => { $(s).value = ''; });
      renderList();
    });
    const root = $('#detailRoot');
    root.addEventListener('click', e => {
      const d = e.target.closest('[data-dec]'); if (d) return decide(d.dataset.dec === 'ya');
      const s = e.target.closest('[data-sim]'); if (s) sim(s.dataset.sim);
    });
    root.addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('hashchange', route);
    route();
  });
})();