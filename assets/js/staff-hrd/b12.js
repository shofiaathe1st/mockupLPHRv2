/* =========================================================
   B-12 Putus Kerja Sama & Offboarding - Staff HRD (AdminLTE 4)
   Mengikuti flowchart B-12 (lane Staff HRD), A-11 (pemicu) dan C-10 (approval Kadiv HRD):
     0. Masuk dari A-11 / D-08: karyawan mengajukan resign, Kadiv Divisi Lain menyetujui verifikasi tahap 1
     1. Staff HRD verifikasi tahap 2 (clearance): aset GA, seragam, ID card, utang jam, laporan & surat tugas
        Semua lengkap? Tidak -> status "Dikembalikan" (bukan Ditolak), kembali ke karyawan (A-11)
     2. Staff HRD input tanggal Last Day
     3. Staff HRD memicu IT (hapus / ganti nama email & cabut akses) -> persetujuan Kadiv HRD (C-10)
        Ditolak -> Staff HRD revisi lalu ajukan ulang
     4. Last Day: exit interview & exit document
     5. Staff HRD menerbitkan SK pemutusan / Paklaring / Berita Acara -> persetujuan Kadiv HRD (C-10)
     6. SISTEM: notifikasi SK ke karyawan, Kadiv, PIC IT, PIC GA; akun LP nonaktif otomatis setelah Last Day
   Semua data di bawah = CONTOH. Ganti SEED dengan data asli (API).
   Utang jam dibaca dari B-09 (SEED_LED = salinan b09.js + localStorage 'leap_b09_ledger_v1').
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const clone = o => JSON.parse(JSON.stringify(o));
  const ME = 'Coba Akun';       // Staff HRD yang login (ambil dari akun)
  const KADIV = 'Kadiv HRD';
  const TODAY = '2026-12-07';   // contoh; ganti dengan tanggal dari sistem (sama gaya dengan B08 / B09)
  // Kapan sistem mengirim notifikasi ke PIC IT:
  //   'picu' = begitu Staff HRD memicu IT (sesuai flowchart B-12) | 'acc' = setelah Kadiv HRD menyetujui (C-10)
  const NOTIF_IT_SAAT = 'picu';
  const nowTS = () => TODAY + 'T' + new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(11, 16);
  const addD = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5);
  function addMonths(d, n) {
    const [y, m, t] = d.split('-').map(Number), f = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate();
    f.setUTCDate(Math.min(t, last)); return f.toISOString().slice(0, 10);
  }
  const jam = n => (Math.round(n * 10) / 10).toString().replace('.', ',') + ' jam';

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------------- ATURAN & KONSTANTA ----------------
  // Notice period (notulen poin 8): pegawai tetap 3 bulan, PBJ / Freelance / Magang 1 bulan
  const NOTICE = { Tetap: 3, PBJ: 1, Freelance: 1, Magang: 1 };
  const TC = { Tetap: 'primary', PBJ: 'info', Freelance: 'warning', Magang: 'secondary' };
  const tipeLabel = r => r.tipe + (r.jam ? ' · ' + r.jam : '');
  const CHK = [
    ['aset', 'Aset GA (peminjaman alat / inventaris)'], ['seragam', 'Seragam'], ['idcard', 'ID Card'],
    ['utang', 'Utang jam kerja sudah lunas'], ['laporan', 'Laporan kegiatan & surat tugas']
  ];
  const IT_AKUN = [['email', 'Email sch.id'], ['gws', 'Google Workspace / Drive'], ['app', 'Aplikasi internal (ERP / LMS)'], ['vpn', 'VPN & jaringan'], ['dev', 'Perangkat & akun lokal']];
  const akunLabel = k => (IT_AKUN.find(x => x[0] === k) || [k, k])[1];
  const AKSI_EMAIL = { hapus: 'Hapus email', ganti: 'Ganti nama email' };
  const SK_JENIS = ['SK Pemutusan Kerja Sama', 'Surat Rekomendasi (Paklaring)', 'Berita Acara'];
  const ALASAN = ['Pindah kerja', 'Melanjutkan studi', 'Alasan keluarga', 'Kesehatan', 'Usaha sendiri', 'Lainnya'];

  // Tahap (diturunkan dari data, tidak disimpan)
  const ST = {
    V: 'Perlu verifikasi tahap 2', D: 'Dikembalikan', L: 'Input Last Day & picu IT', IT: 'Menunggu ACC trigger IT',
    X: 'Exit interview & SK', SK: 'Menunggu ACC SK', REV: 'Perlu revisi', OK: 'SK disetujui', DONE: 'Selesai'
  };
  const SC = { [ST.V]: 'warning', [ST.D]: 'danger', [ST.L]: 'primary', [ST.IT]: 'secondary', [ST.X]: 'info', [ST.SK]: 'secondary', [ST.REV]: 'danger', [ST.OK]: 'success', [ST.DONE]: 'success' };
  const ACTION = [ST.V, ST.L, ST.X, ST.REV];                   // butuh tindakan Staff HRD
  const ORDER = [ST.V, ST.REV, ST.X, ST.L, ST.SK, ST.IT, ST.D, ST.OK, ST.DONE];

  // ---------------- DATA CONTOH [API] ----------------
  // Salinan ledger B-09 (b09.js: ubah keduanya). Dipakai untuk menampilkan utang jam saat clearance.
  const SEED_LED = [
    { emp: 'E04', tgl: '2026-12-01', jenis: 'lembur', jam: 4, ket: 'Lembur disetujui · IZN-0008' },
    { emp: 'E01', tgl: '2026-03-10', jenis: 'lembur', jam: 6, ket: 'Lembur disetujui' },
    { emp: 'E01', tgl: '2026-08-14', jenis: 'pakai', jam: 2, ket: 'Tabungan dipakai (pulang lebih awal)' },
    { emp: 'E11', tgl: '2026-05-20', jenis: 'utang', jam: 8, ket: 'Sakit tanpa surat dokter' },
    { emp: 'E11', tgl: '2026-06-02', jenis: 'lunas', jam: 3, ket: 'Pelunasan utang jam kerja' },
    { emp: 'E09', tgl: '2026-02-18', jenis: 'lembur', jam: 3, ket: 'Lembur disetujui' },
    { emp: 'E02', tgl: '2026-10-09', jenis: 'lembur', jam: 5, ket: 'Lembur disetujui' }
  ];
  const ledNew = () => { try { return JSON.parse(localStorage.getItem('leap_b09_ledger_v1')) || []; } catch (e) { return []; } };
  function saldo(emp) {
    const L = SEED_LED.concat(ledNew().filter(x => !SEED_LED.some(s => s.ket.endsWith(x.ref || '#')))).filter(x => x.emp === emp && x.tgl.slice(0, 4) === TODAY.slice(0, 4));
    const s = j => L.filter(x => x.jenis === j).reduce((t, x) => t + x.jam, 0);
    return { sisa: Math.max(0, s('lembur') - s('pakai')), utang: Math.max(0, s('utang') - s('lunas')) };
  }

  const blankItems = () => Object.fromEntries(CHK.map(([k]) => [k, { ok: false, cat: '' }]));
  const okAll = () => Object.fromEntries(CHK.map(([k]) => [k, { ok: true, cat: '' }]));
  const mk = o => Object.assign({ jam: 'Full Time', alasan: '', d: {}, last: null, it: null, exit: null, sk: null }, o,
    { c: Object.assign({ items: blankItems(), round: 1, returned: null, verified: null }, o.c || {}) });
  const H = (aju, by, t1) => [[aju + 'T09:00', 'Karyawan mengajukan resign di LP: surat resign & delegasi pekerjaan diunggah (A-11)'], [t1 + 'T10:15', `${by} menyetujui verifikasi tahap 1 (D-08). Sistem meneruskan ke Staff HRD`]];
  const T_CLR = at => [at, `Clearance tahap 2 dinyatakan lengkap oleh ${ME}`];
  const T_LAST = (at, tgl) => [at, `Last Day ${fd(tgl)} disimpan oleh ${ME}`];
  const T_IT = at => [at, `Trigger IT diajukan oleh ${ME} (pengajuan ke-1). ${NOTIF_IT_SAAT === 'picu' ? 'Sistem mengirim notifikasi ke PIC IT dan meminta ACC Kadiv HRD (C-10)' : 'Sistem meminta ACC Kadiv HRD (C-10)'}`];
  const T_ITOK = at => [at, `${KADIV} menyetujui trigger IT (C-10)`];

  const SEED = [
    mk({ id: 'OFF-0001', emp: 'E04', nama: 'Dewi Lestari', leap: 'LP-2024-0021', posisi: 'Staff Keuangan', divisi: 'Finance', tipe: 'Tetap', aju: '2026-11-26',
      alasan: 'Melanjutkan studi S2 di luar kota.', surat: 'Surat_Resign_Dewi_Lestari.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-dewi',
      t1: { by: 'Kadiv Finance', at: '2026-12-02T10:15', catatan: 'Delegasi pekerjaan sudah sesuai dan lengkap.' }, psdm: 'PSDM-0015',
      hist: H('2026-11-26', 'Kadiv Finance', '2026-12-02') }),
    mk({ id: 'OFF-0002', emp: 'E11', nama: 'James Kurniawan', leap: 'LEAP-26-0131', posisi: 'Kurir', divisi: 'General Affair', tipe: 'PBJ', aju: '2026-11-20',
      alasan: 'Pindah domisili mengikuti keluarga.', surat: 'Surat_Resign_James.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-james',
      t1: { by: 'Kadiv General Affair', at: '2026-11-24T14:00', catatan: 'Rute pengiriman sudah dialihkan ke Kurir lain.' }, psdm: null,
      c: { items: Object.assign(okAll(), { idcard: { ok: false, cat: 'ID Card belum dikembalikan' }, utang: { ok: false, cat: 'Masih berutang jam kerja' } }), round: 1,
        returned: { at: '2026-12-03T09:30', by: ME, alasan: 'Mohon kembalikan ID Card dan lunasi utang jam kerja terlebih dahulu.', daftar: 'ID Card (ID Card belum dikembalikan); Utang jam kerja sudah lunas (Masih berutang jam kerja)' } },
      hist: H('2026-11-20', 'Kadiv General Affair', '2026-11-24').concat([['2026-12-03T09:30', `Dikembalikan ke karyawan oleh ${ME} (status Dikembalikan, bukan Ditolak): ID Card, utang jam kerja. Kembali ke A-11. Sistem mengirim notifikasi ke karyawan`]]) }),
    mk({ id: 'OFF-0003', emp: 'E02', nama: 'Siti Aminah', leap: 'LP-2023-0014', posisi: 'Staff Akuntansi', divisi: 'Finance', tipe: 'Tetap', aju: '2026-09-15',
      alasan: 'Pindah kerja ke perusahaan lain.', surat: 'Surat_Resign_Siti.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-siti',
      t1: { by: 'Kadiv Finance', at: '2026-09-22T11:00', catatan: 'Delegasi sudah lengkap.' }, psdm: 'PSDM-0018',
      c: { items: okAll(), verified: { at: '2026-12-04T11:00', by: ME } },
      hist: H('2026-09-15', 'Kadiv Finance', '2026-09-22').concat([T_CLR('2026-12-04T11:00')]) }),
    mk({ id: 'OFF-0004', emp: 'E10', nama: 'Jungwon', leap: 'LP-2026-0033', posisi: 'Magang Operasional', divisi: 'Operasional', tipe: 'Magang', jam: '', aju: '2026-11-05',
      alasan: 'Masa magang selesai, kembali ke kampus.', surat: 'Surat_Pengunduran_Jungwon.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-jungwon',
      t1: { by: 'Kadiv Operasional', at: '2026-11-09T09:40', catatan: 'Tidak ada pekerjaan yang tertunda.' }, psdm: null,
      c: { items: okAll(), verified: { at: '2026-11-27T11:00', by: ME } }, last: { tgl: '2026-12-07', alasan: '', by: ME, at: '2026-11-30T09:00' },
      it: { aksi: 'hapus', akun: ['email', 'gws'], cat: '', sent: '2026-11-30T09:05', round: 1, notif: '2026-11-30T09:05', decision: { res: 'acc', at: '2026-12-01T10:00', by: KADIV, alasan: '' } },
      hist: H('2026-11-05', 'Kadiv Operasional', '2026-11-09').concat([T_CLR('2026-11-27T11:00'), T_LAST('2026-11-30T09:00', '2026-12-07'), T_IT('2026-11-30T09:05'), T_ITOK('2026-12-01T10:00')]) }),
    mk({ id: 'OFF-0005', emp: 'E09', nama: 'Ningning', leap: 'LP-2025-0027', posisi: 'Staff IT Support', divisi: 'IT', tipe: 'PBJ', aju: '2026-11-10',
      alasan: 'Tidak memperpanjang kontrak.', surat: 'Surat_Resign_Ningning.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-ningning',
      t1: { by: 'Kadiv IT', at: '2026-11-13T15:20', catatan: 'Dokumentasi server sudah diserahkan.' }, psdm: 'PSDM-0017',
      c: { items: okAll(), verified: { at: '2026-12-02T10:00', by: ME } }, last: { tgl: '2026-12-31', alasan: '', by: ME, at: '2026-12-04T13:50' },
      it: { aksi: 'ganti', akun: ['email', 'gws', 'app', 'vpn'], cat: 'Email diarsipkan, tidak dihapus.', sent: '2026-12-04T14:00', round: 1, notif: '2026-12-04T14:00', decision: null },
      hist: H('2026-11-10', 'Kadiv IT', '2026-11-13').concat([T_CLR('2026-12-02T10:00'), T_LAST('2026-12-04T13:50', '2026-12-31'), T_IT('2026-12-04T14:00')]) }),
    mk({ id: 'OFF-0006', emp: 'E05', nama: 'Rizky Pratama', leap: 'LP-2025-0035', posisi: 'Marketing Executive', divisi: 'Marketing', tipe: 'Freelance', jam: '', aju: '2026-11-02',
      alasan: 'Fokus ke usaha sendiri.', surat: 'Surat_Resign_Rizky.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-rizky',
      t1: { by: 'Kadiv Marketing', at: '2026-11-05T10:30', catatan: 'Klien sudah dialihkan.' }, psdm: null,
      c: { items: okAll(), verified: { at: '2026-11-18T10:00', by: ME } }, last: { tgl: '2026-12-03', alasan: '', by: ME, at: '2026-11-19T09:00' },
      it: { aksi: 'hapus', akun: ['email'], cat: '', sent: '2026-11-19T09:10', round: 1, notif: '2026-11-19T09:10', decision: { res: 'acc', at: '2026-11-20T09:00', by: KADIV, alasan: '' } },
      exit: { tgl: '2026-12-03', alasan: 'Usaha sendiri', rehire: 'Mungkin', cat: 'Berpisah baik-baik, terbuka untuk kerja sama proyek.', doc: 'Exit_Document_Rizky.pdf', by: ME, at: '2026-12-03T16:00' },
      sk: { jenis: ['SK Pemutusan Kerja Sama', 'Surat Rekomendasi (Paklaring)'], no: 'SK/HRD/XII/2026/0098', tgl: '2026-12-04', cat: '', sent: '2026-12-04T10:00', round: 1, decision: null },
      hist: H('2026-11-02', 'Kadiv Marketing', '2026-11-05').concat([T_CLR('2026-11-18T10:00'), T_LAST('2026-11-19T09:00', '2026-12-03'), T_IT('2026-11-19T09:10'), T_ITOK('2026-11-20T09:00'),
        ['2026-12-03T16:00', `Exit interview & exit document dicatat oleh ${ME}`], ['2026-12-04T10:00', `Dokumen SK diajukan ke ${KADIV} oleh ${ME} (pengajuan ke-1) (C-10)`]]) }),
    mk({ id: 'OFF-0007', emp: 'E01', nama: 'Andi Prasetyo', leap: 'LP-2022-0003', posisi: 'Staff IT Support', divisi: 'IT', tipe: 'Tetap', aju: '2026-08-28',
      alasan: 'Pindah kerja ke luar kota.', surat: 'Surat_Resign_Andi.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-andi',
      t1: { by: 'Kadiv IT', at: '2026-09-04T09:00', catatan: 'Delegasi lengkap.' }, psdm: 'PSDM-0016',
      c: { items: okAll(), verified: { at: '2026-11-20T10:00', by: ME } }, last: { tgl: '2026-12-04', alasan: '', by: ME, at: '2026-11-21T09:00' },
      it: { aksi: 'ganti', akun: ['email', 'gws', 'app'], cat: '', sent: '2026-11-21T09:10', round: 1, notif: '2026-11-21T09:10', decision: { res: 'acc', at: '2026-11-22T09:00', by: KADIV, alasan: '' } },
      exit: { tgl: '2026-12-04', alasan: 'Pindah kerja', rehire: 'Ya', cat: 'Kinerja baik, direkomendasikan untuk dipekerjakan kembali.', doc: 'Exit_Document_Andi.pdf', by: ME, at: '2026-12-04T15:00' },
      sk: { jenis: ['SK Pemutusan Kerja Sama', 'Surat Rekomendasi (Paklaring)'], no: 'SK/HRD/XII/2026/0097', tgl: '2026-12-04', cat: '', sent: '2026-12-04T15:10', round: 1, decision: { res: 'acc', at: '2026-12-04T16:30', by: KADIV, alasan: '' } },
      hist: H('2026-08-28', 'Kadiv IT', '2026-09-04').concat([T_CLR('2026-11-20T10:00'), T_LAST('2026-11-21T09:00', '2026-12-04'), T_IT('2026-11-21T09:10'), T_ITOK('2026-11-22T09:00'),
        ['2026-12-04T15:00', `Exit interview & exit document dicatat oleh ${ME}`], ['2026-12-04T15:10', `Dokumen SK diajukan ke ${KADIV} oleh ${ME} (pengajuan ke-1) (C-10)`],
        ['2026-12-04T16:30', `${KADIV} menyetujui dokumen SK (C-10). Sistem mengirim notifikasi SK; akun LP otomatis nonaktif setelah Last Day`]]) }),
    mk({ id: 'OFF-0008', emp: 'E03', nama: 'Budi Santoso', leap: 'LP-2023-0009', posisi: 'Staff Marketing', divisi: 'Marketing', tipe: 'Tetap', aju: '2026-09-01',
      alasan: 'Mendirikan usaha sendiri.', surat: 'Surat_Resign_Budi.pdf', delegasi: 'https://docs.google.com/spreadsheets/d/delegasi-budi',
      t1: { by: 'Kadiv Marketing', at: '2026-09-08T13:00', catatan: 'Delegasi sudah sesuai.' }, psdm: 'PSDM-0019',
      c: { items: okAll(), verified: { at: '2026-12-01T10:00', by: ME } }, last: { tgl: '2026-12-14', alasan: '', by: ME, at: '2026-12-02T09:00' },
      it: { aksi: 'hapus', akun: ['email'], cat: '', sent: '2026-12-02T09:10', round: 1, notif: '2026-12-02T09:10', decision: { res: 'tolak', at: '2026-12-03T10:00', by: KADIV, alasan: 'Daftar akses belum mencantumkan akun Google Workspace dan aplikasi internal.' } },
      hist: H('2026-09-01', 'Kadiv Marketing', '2026-09-08').concat([T_CLR('2026-12-01T10:00'), T_LAST('2026-12-02T09:00', '2026-12-14'), T_IT('2026-12-02T09:10'),
        ['2026-12-03T10:00', `${KADIV} menolak trigger IT: Daftar akses belum mencantumkan akun Google Workspace dan aplikasi internal. Kembali ke B-12 untuk revisi`]]) })
  ];

  // ---------------- STATE (localStorage, opsional) ----------------
  const KEY = 'leap_b12_state_v1';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !Array.isArray(S.req)) S = { req: clone(SEED) };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const get = id => S.req.find(x => x.id === id);
  const dv = (r, k, def) => (r.d && k in r.d ? r.d[k] : def);
  const setD = (r, k, v) => { (r.d = r.d || {})[k] = v; };
  const clr = (r, prefix) => { Object.keys(r.d || {}).filter(k => k.startsWith(prefix)).forEach(k => delete r.d[k]); };
  const log = (r, t) => r.hist.push([nowTS(), t]);
  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d, w: nowTS(), h }); };

  // ---------------- TURUNAN ----------------
  const revKind = r => (r.sk && r.sk.decision && r.sk.decision.res === 'tolak' ? 'sk' : 'it');
  function stage(r) {
    if (r.sk && r.sk.decision && r.sk.decision.res === 'acc') return TODAY > r.last.tgl ? ST.DONE : ST.OK;
    if (r.sk && r.sk.decision && r.sk.decision.res === 'tolak') return ST.REV;
    if (r.sk && r.sk.sent) return ST.SK;
    if (r.it && r.it.decision && r.it.decision.res === 'tolak') return ST.REV;
    if (r.it && r.it.decision && r.it.decision.res === 'acc') return ST.X;
    if (r.it && r.it.sent) return ST.IT;
    if (r.c.verified) return ST.L;
    return r.c.returned ? ST.D : ST.V;
  }
  const cDone = r => CHK.filter(([k]) => r.c.items[k].ok).length;
  const canEditIT = (r, st) => !!r.c.verified && (st === ST.L || (st === ST.REV && revKind(r) === 'it'));
  const noticeInfo = (r, last) => { const n = NOTICE[r.tipe], min = addMonths(r.aju, n); return { n, min, ok: last ? last >= min : null, kurang: last ? Math.max(0, dayDiff(min, last)) : 0 }; };
  const needCount = () => S.req.filter(r => ACTION.includes(stage(r))).length;
  const updateBadges = () => { if (window.setNavBadge) window.setNavBadge('B12.html', needCount()); };
  function subOf(r, st) {
    if (st === ST.V) return `${cDone(r)} dari ${CHK.length} syarat lengkap`;
    if (st === ST.D) return 'Menunggu karyawan melengkapi';
    if (st === ST.L) return r.last ? 'Last Day tersimpan, picu IT' : 'Last Day belum diinput';
    if (st === ST.IT) return 'C-10 · Kadiv HRD';
    if (st === ST.SK) return 'C-10 · Kadiv HRD';
    if (st === ST.REV) return revKind(r) === 'sk' ? 'Revisi dokumen SK' : 'Revisi trigger IT';
    if (st === ST.X) return !r.exit ? (TODAY < r.last.tgl ? `Exit interview pada ${fd(r.last.tgl)}` : 'Exit interview belum dilaksanakan') : 'Dokumen SK belum diajukan';
    if (st === ST.OK) return `Akun LP nonaktif setelah ${fd(r.last.tgl)}`;
    return `Akun LP nonaktif sejak ${fd(addD(r.last.tgl, 1))}`;
  }

  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
  }
  const bad = s => { const el = $(s); if (el) el.classList.add('is-invalid'); };

  // ---------------- 1. DAFTAR ----------------
  const F = { q: '', tahap: '', tipe: '', box: '', tab: 'proses' };
  const BOX = [
    ['V', 'Perlu verifikasi tahap 2', 'hourglass-split', 'warning', [ST.V]],
    ['D', 'Dikembalikan ke karyawan', 'arrow-return-left', 'danger', [ST.D]],
    ['L', 'Last Day & trigger IT', 'calendar-event', 'primary', [ST.L]],
    ['A', 'Menunggu ACC Kadiv HRD', 'patch-question', 'secondary', [ST.IT, ST.SK]],
    ['X', 'Exit interview & SK', 'chat-square-text', 'info', [ST.X]],
    ['R', 'Perlu revisi', 'exclamation-circle', 'danger', [ST.REV]]
  ];
  function noticeCell(r) {
    if (!r.last) { const ni = noticeInfo(r, null); return `<span class="text-secondary">Belum diinput</span><div class="small text-secondary text-nowrap">Min. ${fd(ni.min)}</div>`; }
    const ni = noticeInfo(r, r.last.tgl);
    return `<div class="text-nowrap fw-semibold">${fd(r.last.tgl)}${r.last.tgl === TODAY ? ' <span class="badge text-bg-primary">hari ini</span>' : ''}</div>
      <span class="badge rounded-pill text-bg-${ni.ok ? 'success' : 'warning'}">${ni.ok ? 'Sesuai notice' : `Kurang ${ni.kurang} hari`}</span>`;
  }
  function renderList() {
    updateBadges();
    const tab = F.tab, all = S.req.filter(r => (tab === 'riwayat') === (stage(r) === ST.DONE));
    $('#boxes').classList.toggle('d-none', tab === 'riwayat');
    $('#listTitle').textContent = tab === 'riwayat' ? 'Riwayat resign selesai (akun LP sudah nonaktif)' : 'Pengajuan resign / pemutusan kerja sama';
    $('#boxes').innerHTML = BOX.map(([k, t, i, c, sts]) => `<div class="col-6 col-md-4 col-xl-2"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${F.box === k ? 'active-filter' : ''}" data-box="${k}">
      <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span>
      <div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${all.filter(r => sts.includes(stage(r))).length}</span></div></a></div>`).join('');
    const q = F.q.toLowerCase(), boxSts = (BOX.find(b => b[0] === F.box) || [0, 0, 0, 0, null])[4];
    const rows = all.filter(r => (!q || [r.nama, r.leap, r.divisi, r.posisi, r.id].join(' ').toLowerCase().includes(q))
      && (!F.tahap || stage(r) === F.tahap) && (!F.tipe || r.tipe === F.tipe) && (!boxSts || boxSts.includes(stage(r))))
      .sort((a, b) => ORDER.indexOf(stage(a)) - ORDER.indexOf(stage(b)) || b.aju.localeCompare(a.aju));
    $('#countInfo').textContent = `${rows.length} dari ${all.length} pengajuan`;
    const BTN = { [ST.V]: 'Verifikasi', [ST.L]: 'Input Last Day', [ST.REV]: 'Revisi', [ST.X]: 'Exit & SK' };
    $('#tbody').innerHTML = rows.length ? rows.map(r => {
      const st = stage(r), act = ACTION.includes(st);
      return `<tr>
        <td class="fw-semibold text-nowrap">${r.id}</td>
        <td><div class="fw-semibold">${esc(r.nama)}</div><div class="small text-secondary">${esc(r.posisi)} · ${esc(r.divisi)}</div></td>
        <td><span class="badge rounded-pill text-bg-${TC[r.tipe]} text-nowrap">${esc(tipeLabel(r))}</span><div class="small text-secondary">Notice ${NOTICE[r.tipe]} bulan</div></td>
        <td class="text-nowrap">${fd(r.aju)}</td>
        <td>${noticeCell(r)}</td>
        <td><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span><div class="small text-secondary mt-1">${esc(subOf(r, st))}</div></td>
        <td class="text-nowrap">${r.psdm ? `<a href="B01.html#detail-${r.psdm}">${r.psdm}</a>` : '<span class="text-secondary">-</span>'}</td>
        <td class="text-end text-nowrap"><a href="#detail-${r.id}" class="btn btn-sm ${act ? 'btn-primary' : 'btn-outline-primary'}">${BTN[st] && act ? BTN[st] : 'Detail'}</a></td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" class="text-center text-secondary py-4">Tidak ada pengajuan yang cocok dengan filter.</td></tr>';
  }

  // ---------------- 2. DETAIL ----------------
  const stepHead = (no, t, ok) => `<div class="card-header"><h3 class="card-title">${no}. ${t}</h3><div class="card-tools">${ok ? '<span class="badge text-bg-success">Selesai</span>' : ''}</div></div>`;
  const lock = t => `<div class="alert alert-secondary small py-2 mb-0"><i class="bi bi-lock me-1"></i>${t}</div>`;
  const rejBox = (d, t) => `<div class="alert alert-danger small py-2"><b>${t} ${esc(d.by)}</b> · ${ft(d.at)}<br>${esc(d.alasan)}<br>Perbaiki lalu ajukan ulang.</div>`;
  const c10sim = kind => `<div class="rule-box mt-3"><div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi prototipe (hapus saat tersambung ke role ${KADIV} / C-10)</div>
    <input id="simAl-${kind}" class="form-control form-control-sm mb-2" placeholder="Alasan jika ditolak (wajib untuk menolak)">
    <div class="d-flex gap-2"><button type="button" class="btn btn-sm btn-success" data-act="simAcc" data-kind="${kind}">ACC sebagai ${KADIV}</button><button type="button" class="btn btn-sm btn-outline-danger" data-act="simTolak" data-kind="${kind}">Tolak</button></div></div>`;

  // --- Langkah 1: clearance ---
  function step1(r, st) {
    const edit = st === ST.V, sd = saldo(r.emp), c = r.c, n = cDone(r), tot = CHK.length;
    const rows = CHK.map(([k, l]) => {
      const it = c.items[k];
      const extra = k === 'utang' ? `<div class="small mt-1 ${sd.utang ? 'text-danger' : 'text-success'}"><i class="bi bi-database me-1"></i>Data B-09: ${sd.utang ? `masih berutang ${jam(sd.utang)}` : 'tidak ada utang jam kerja'} · sisa tabungan ${jam(sd.sisa)} <a href="B09.html#tabungan">Buka B-09</a></div>` : '';
      if (edit) return `<div class="py-2 border-bottom"><div class="form-check"><input class="form-check-input" type="checkbox" id="ck-${k}" data-ck="${k}" ${it.ok ? 'checked' : ''}><label class="form-check-label fw-semibold" for="ck-${k}">${l}</label></div>${extra}
        <input class="form-control form-control-sm mt-2" data-cat="${k}" placeholder="Catatan (opsional)" value="${esc(it.cat)}" aria-label="Catatan ${l}"></div>`;
      return `<div class="py-2 border-bottom"><i class="bi ${it.ok ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'} me-2"></i><span class="fw-semibold">${l}</span>${it.cat ? `<div class="small text-secondary ms-4">${esc(it.cat)}</div>` : ''}${extra}</div>`;
    }).join('');
    let foot = '';
    if (edit) {
      foot = `<div class="d-flex justify-content-between small mb-1 mt-3"><span class="text-secondary">${n} dari ${tot} syarat lengkap</span><b>${Math.round(n / tot * 100)}%</b></div>
        <div class="progress mb-3" style="height:6px"><div class="progress-bar ${n === tot ? 'bg-success' : 'bg-warning'}" style="width:${n / tot * 100}%"></div></div>
        ${n < tot ? `<label class="form-label small fw-semibold" for="inRet">Catatan untuk karyawan (wajib jika dikembalikan)</label><textarea id="inRet" data-d="retAl" class="form-control mb-3" rows="2" placeholder="Jelaskan apa yang harus dilengkapi">${esc(dv(r, 'retAl', ''))}</textarea>` : ''}
        <div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-success" data-act="verify" ${n < tot ? 'disabled' : ''}><i class="bi bi-check2 me-1"></i>Semua lengkap, lanjutkan</button>
          <button type="button" class="btn btn-outline-danger" data-act="return" ${n === tot ? 'disabled' : ''}><i class="bi bi-arrow-return-left me-1"></i>Kembalikan ke karyawan</button></div>
        <div class="form-text">Jika ada syarat yang belum lengkap, status menjadi "Dikembalikan" (bukan "Ditolak") dan karyawan melengkapi dulu (kembali ke A-11).</div>`;
    } else if (st === ST.D) {
      foot = `<div class="alert alert-danger small py-2 mt-3 mb-0"><b>Dikembalikan ke karyawan</b> · ${ft(c.returned.at)} oleh ${esc(c.returned.by)}<br>${esc(c.returned.alasan)}<br><span class="text-secondary">Belum lengkap: ${esc(c.returned.daftar)}</span></div>
        <div class="rule-box mt-3"><div class="small fw-semibold mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Simulasi prototipe (hapus saat tersambung ke LP karyawan / A-11)</div>
        <button type="button" class="btn btn-sm btn-outline-primary" data-act="simKaryawan">Karyawan sudah melengkapi dan mengajukan ulang</button></div>`;
    } else if (c.verified) {
      foot = `<div class="mt-3 text-success"><i class="bi bi-check-circle-fill me-1"></i>Clearance lengkap · ${ft(c.verified.at)} oleh ${esc(c.verified.by)}</div>`;
    }
    return `<div class="card card-warning card-outline mb-0">${stepHead(1, 'Verifikasi tahap 2 (clearance GA / HR)', !!c.verified)}<div class="card-body">${rows}${foot}</div></div>`;
  }

  // --- Langkah 2: Last Day ---
  function lastHint(r, v) {
    if (!v) return '';
    if (v < TODAY) return '<span class="text-danger small fw-semibold"><i class="bi bi-x-circle-fill me-1"></i>Tanggal sudah lewat.</span>';
    const ni = noticeInfo(r, v);
    return ni.ok ? '<span class="text-success small"><i class="bi bi-check-circle-fill me-1"></i>Sesuai ketentuan notice.</span>'
      : `<span class="text-warning-emphasis small fw-semibold"><i class="bi bi-exclamation-triangle-fill me-1"></i>Kurang ${ni.kurang} hari dari ketentuan notice. Alasan wajib diisi.</span>`;
  }
  function step2(r, st) {
    if (!r.c.verified) return `<div class="card card-info card-outline mb-0">${stepHead(2, 'Tanggal Last Day', false)}<div class="card-body">${lock('Terbuka setelah clearance tahap 2 dinyatakan lengkap.')}</div></div>`;
    const ni = noticeInfo(r, r.last && r.last.tgl);
    const note = `<div class="small text-secondary mb-3"><i class="bi bi-info-circle me-1"></i>Notice ${ni.n} bulan untuk ${esc(tipeLabel(r))}: Last Day paling cepat <b>${fd(ni.min)}</b> (pengajuan ${fd(r.aju)}).</div>`;
    let body;
    if (canEditIT(r, st)) {
      const v = dv(r, 'last', r.last ? r.last.tgl : ''), al = dv(r, 'lastAlasan', r.last ? r.last.alasan : '');
      body = `${note}<div class="row g-3"><div class="col-md-5"><label class="form-label small fw-semibold" for="inLast">Tanggal Last Day</label><input id="inLast" data-d="last" type="date" min="${TODAY}" class="form-control" value="${esc(v)}"></div>
        <div class="col-md-7 d-flex align-items-end pb-2"><div id="lastHint">${lastHint(r, v)}</div></div>
        <div class="col-12"><label class="form-label small fw-semibold" for="inLastAl">Alasan jika Last Day lebih awal dari notice</label><textarea id="inLastAl" data-d="lastAlasan" class="form-control" rows="2">${esc(al)}</textarea></div></div>
        <button type="button" class="btn btn-primary mt-3" data-act="saveLast"><i class="bi bi-calendar-check me-1"></i>Simpan Last Day</button>
        <div class="form-text">Last Day bisa diubah sampai trigger IT diajukan. Setelah itu terkunci.</div>`;
    } else if (r.last) {
      body = `${note}${kv([['Last Day', `<b>${fd(r.last.tgl)}</b>`], ['Ketentuan notice', ni.ok ? '<span class="badge text-bg-success">Sesuai</span>' : `<span class="badge text-bg-warning">Kurang ${ni.kurang} hari</span>`],
        ['Alasan lebih awal', esc(r.last.alasan || '-')], ['Diinput', `${ft(r.last.at)} oleh ${esc(r.last.by)}`]])}`;
    } else body = lock('Belum ada Last Day.');
    return `<div class="card card-info card-outline mb-0">${stepHead(2, 'Tanggal Last Day', !!r.last && !canEditIT(r, st))}<div class="card-body">${body}</div></div>`;
  }

  // --- Langkah 3: trigger IT ---
  function step3(r, st) {
    const head = (ok, x) => `<div class="card card-primary card-outline mb-0">${stepHead(3, 'Trigger IT (email & akses)', ok)}<div class="card-body">${x}</div></div>`;
    if (!r.last) return head(false, lock('Terbuka setelah Last Day disimpan.'));
    const notifTxt = NOTIF_IT_SAAT === 'picu' ? 'Sistem langsung mengirim notifikasi ke PIC IT dan meminta persetujuan Kadiv HRD (C-10).' : 'Sistem meminta persetujuan Kadiv HRD (C-10). Notifikasi ke PIC IT dikirim setelah disetujui.';
    if (canEditIT(r, st)) {
      const rej = r.it && r.it.decision && r.it.decision.res === 'tolak' ? rejBox(r.it.decision, 'Ditolak') : '';
      const aksi = dv(r, 'itAksi', r.it ? r.it.aksi : 'hapus'), akun = new Set(dv(r, 'itAkun', r.it ? r.it.akun : ['email']));
      return head(false, `${rej}<div class="row g-3">
        <div class="col-md-6"><label class="form-label small fw-semibold" for="inItAksi">Tindakan email sch.id</label>
          <select id="inItAksi" data-d="itAksi" class="form-select">${Object.entries(AKSI_EMAIL).map(([k, v]) => `<option value="${k}" ${aksi === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="col-12"><div class="small fw-semibold mb-1">Akses yang dicabut oleh PIC IT</div>
          ${IT_AKUN.map(([k, l]) => `<div class="form-check"><input class="form-check-input" type="checkbox" id="ak-${k}" data-akun="${k}" ${akun.has(k) ? 'checked' : ''}><label class="form-check-label" for="ak-${k}">${l}</label></div>`).join('')}
          <div class="form-text">Akun Landing Page (LP) tidak perlu dicantumkan: dinonaktifkan otomatis oleh sistem setelah Last Day.</div></div>
        <div class="col-12"><label class="form-label small fw-semibold" for="inItCat">Catatan untuk PIC IT (opsional)</label><textarea id="inItCat" data-d="itCat" class="form-control" rows="2">${esc(dv(r, 'itCat', r.it ? r.it.cat : ''))}</textarea></div></div>
        <button type="button" class="btn btn-primary mt-3" data-act="sendIT"><i class="bi bi-send me-1"></i>${r.it ? 'Ajukan ulang' : 'Picu IT & ajukan ACC Kadiv HRD'}</button>
        <div class="form-text">${notifTxt}</div>`);
    }
    if (!r.it) return head(false, lock('Belum dipicu.'));
    const it = r.it, d = it.decision;
    const c10 = !d ? `<span class="text-secondary"><i class="bi bi-clock-history me-1"></i>Menunggu ACC ${KADIV} sejak ${ft(it.sent)}</span>`
      : d.res === 'acc' ? `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Disetujui ${esc(d.by)} · ${ft(d.at)}</span>`
        : `<span class="text-danger"><i class="bi bi-x-circle-fill me-1"></i>Ditolak ${esc(d.by)} · ${ft(d.at)}</span>`;
    return head(!!d && d.res === 'acc', kv([['Email sch.id', esc(AKSI_EMAIL[it.aksi])], ['Akses dicabut', it.akun.map(k => esc(akunLabel(k))).join(', ')], ['Catatan', esc(it.cat || '-')],
      ['Diajukan', `${ft(it.sent)} · pengajuan ke-${it.round}`], ['Persetujuan (C-10)', c10], ['Notifikasi PIC IT', it.notif ? `Terkirim · ${ft(it.notif)}` : 'Belum dikirim (menunggu ACC)']]) + (st === ST.IT ? c10sim('it') : ''));
  }

  // --- Langkah 4: exit interview ---
  function step4(r, st) {
    const head = (ok, x) => `<div class="card card-warning card-outline mb-0">${stepHead(4, 'Exit interview & exit document', ok)}<div class="card-body">${x}</div></div>`;
    if (r.exit) { const e = r.exit; return head(true, kv([['Tanggal', fd(e.tgl)], ['Alasan utama', esc(e.alasan)], ['Bersedia direkrut kembali', esc(e.rehire)], ['Catatan hasil', esc(e.cat)],
      ['Exit document', `<i class="bi bi-paperclip"></i> ${esc(e.doc)}`], ['Dicatat', `${ft(e.at)} oleh ${esc(e.by)}`]])); }
    if (!r.it || !r.it.decision || r.it.decision.res !== 'acc') return head(false, lock('Terbuka setelah trigger IT disetujui Kadiv HRD (C-10).'));
    if (TODAY < r.last.tgl) return head(false, lock(`Dilaksanakan pada Last Day, ${fd(r.last.tgl)} (${dayDiff(r.last.tgl, TODAY)} hari lagi).`));
    const doc = dv(r, 'exDoc', '');
    return head(false, `<div class="row g-3">
      <div class="col-md-4"><label class="form-label small fw-semibold" for="inExTgl">Tanggal pelaksanaan</label><input id="inExTgl" data-d="exTgl" type="date" min="${r.last.tgl}" max="${TODAY}" class="form-control" value="${esc(dv(r, 'exTgl', TODAY))}"></div>
      <div class="col-md-4"><label class="form-label small fw-semibold" for="inExAl">Alasan utama berhenti</label><select id="inExAl" data-d="exAlasan" class="form-select"><option value="">Pilih alasan</option>${ALASAN.map(a => `<option ${dv(r, 'exAlasan', '') === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="col-md-4"><label class="form-label small fw-semibold" for="inExRe">Bersedia direkrut kembali?</label><select id="inExRe" data-d="exRehire" class="form-select">${['Ya', 'Mungkin', 'Tidak'].map(a => `<option ${dv(r, 'exRehire', 'Mungkin') === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="col-12"><label class="form-label small fw-semibold" for="inExCat">Catatan hasil exit interview</label><textarea id="inExCat" data-d="exCat" class="form-control" rows="3">${esc(dv(r, 'exCat', ''))}</textarea></div>
      <div class="col-12"><label class="form-label small fw-semibold" for="inExDoc">Exit document (hasil isian)</label><input id="inExDoc" type="file" class="form-control" accept=".pdf,.doc,.docx"><div class="form-text" id="exDocName">${doc ? `File dipilih: ${esc(doc)}` : 'Belum ada file. Unggah exit document yang sudah diisi.'}</div></div></div>
      <button type="button" class="btn btn-primary mt-3" data-act="saveExit"><i class="bi bi-save me-1"></i>Simpan hasil exit interview</button>
      <div class="form-text">Di prototipe, file hanya dicatat namanya (belum terhubung ke penyimpanan).</div>`);
  }

  // --- Langkah 5: SK / Paklaring ---
  function step5(r, st) {
    const head = (ok, x) => `<div class="card card-success card-outline mb-0">${stepHead(5, 'SK pemutusan / Paklaring / Berita Acara', ok)}<div class="card-body">${x}</div></div>`;
    if (!r.exit) return head(false, lock('Terbuka setelah exit interview & exit document tersimpan.'));
    if (st === ST.X || (st === ST.REV && revKind(r) === 'sk')) {
      const rej = r.sk && r.sk.decision && r.sk.decision.res === 'tolak' ? rejBox(r.sk.decision, 'Ditolak') : '';
      const js = new Set(dv(r, 'skJenis', r.sk ? r.sk.jenis : []));
      return head(false, `${rej}<div class="row g-3">
        <div class="col-12"><div class="small fw-semibold mb-1">Dokumen yang diterbitkan</div>
          ${SK_JENIS.map((j, i) => `<div class="form-check"><input class="form-check-input" type="checkbox" id="skj-${i}" data-skj="${esc(j)}" ${js.has(j) ? 'checked' : ''}><label class="form-check-label" for="skj-${i}">${j}</label></div>`).join('')}</div>
        <div class="col-md-7"><label class="form-label small fw-semibold" for="inSkNo">Nomor dokumen</label><input id="inSkNo" data-d="skNo" class="form-control" maxlength="40" placeholder="SK/HRD/XII/2026/0000" value="${esc(dv(r, 'skNo', r.sk ? r.sk.no : ''))}"></div>
        <div class="col-md-5"><label class="form-label small fw-semibold" for="inSkTgl">Tanggal terbit</label><input id="inSkTgl" data-d="skTgl" type="date" class="form-control" value="${esc(dv(r, 'skTgl', r.sk ? r.sk.tgl : TODAY))}"></div>
        <div class="col-12"><label class="form-label small fw-semibold" for="inSkCat">Catatan untuk Kadiv HRD (opsional)</label><textarea id="inSkCat" data-d="skCat" class="form-control" rows="2">${esc(dv(r, 'skCat', r.sk ? r.sk.cat : ''))}</textarea></div></div>
        <button type="button" class="btn btn-success mt-3" data-act="sendSK"><i class="bi bi-send me-1"></i>${r.sk ? 'Ajukan ulang' : 'Ajukan ke Kadiv HRD'}</button>
        <div class="form-text">Setelah diajukan, ${KADIV} memeriksa dan mengesahkan di C-10. Jika disetujui, sistem mengirim notifikasi SK.</div>`);
    }
    if (!r.sk) return head(false, lock('Belum diajukan.'));
    const s = r.sk, d = s.decision;
    const c10 = !d ? `<span class="text-secondary"><i class="bi bi-clock-history me-1"></i>Menunggu pengesahan ${KADIV} sejak ${ft(s.sent)}</span>`
      : `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Disahkan ${esc(d.by)} · ${ft(d.at)}</span>`;
    return head(!!d && d.res === 'acc', kv([['Dokumen', s.jenis.map(esc).join('<br>')], ['Nomor', `<b>${esc(s.no)}</b>`], ['Tanggal terbit', fd(s.tgl)], ['Catatan', esc(s.cat || '-')], ['Diajukan', `${ft(s.sent)} · pengajuan ke-${s.round}`], ['Pengesahan (C-10)', c10]]) + (st === ST.SK ? c10sim('sk') : ''));
  }

  // --- Langkah 6: otomatis sistem ---
  function step6(r, st) {
    const acc = r.sk && r.sk.decision && r.sk.decision.res === 'acc', at = acc ? ft(r.sk.decision.at) : '', done = st === ST.DONE;
    const row = (ok, t, sub) => `<div class="sys-row"><i class="bi ${ok ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} mt-1"></i><div><div class="fw-semibold">${t}</div><div class="small text-secondary">${sub}</div></div></div>`;
    const sub = ok => ok ? `Terkirim · ${at}` : 'Menunggu SK disetujui Kadiv HRD';
    return `<div class="card card-secondary card-outline mb-0"><div class="card-header"><h3 class="card-title">6. Otomatis oleh sistem</h3><div class="card-tools">${done ? '<span class="badge text-bg-success">Selesai</span>' : ''}</div></div><div class="card-body">
      ${row(acc, 'Notifikasi SK ke karyawan & Kadiv Divisi Lain', sub(acc))}
      ${row(acc, 'Notifikasi SK ke PIC GA', acc ? `Terkirim · ${at}. PIC GA memastikan aset & ID Card sudah dikembalikan` : 'Menunggu SK disetujui Kadiv HRD')}
      ${row(acc, 'Notifikasi Last Day & akun LP nonaktif ke PIC IT', acc ? `Terkirim · ${at}. PIC IT memastikan email & akses sudah dicabut` : 'Menunggu SK disetujui Kadiv HRD')}
      ${row(done, 'Akun Landing Page nonaktif otomatis', done ? `Nonaktif sejak ${fd(addD(r.last.tgl, 1))}` : r.last ? `Otomatis setelah Last Day (${fd(r.last.tgl)}), setelah SK disetujui` : 'Otomatis setelah Last Day, setelah SK disetujui')}
    </div></div>`;
  }

  function renderDetail(id) {
    const r = get(id), root = $('#detailRoot');
    if (!r) { root.innerHTML = '<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="#proses">Kembali ke daftar</a></div>'; return; }
    const st = stage(r), ni = noticeInfo(r, r.last && r.last.tgl), hist = r.hist.slice().sort((a, b) => b[0].localeCompare(a[0]));
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#proses" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(r.nama)}</span><span class="badge rounded-pill text-bg-${TC[r.tipe]}">${esc(tipeLabel(r))}</span><span class="badge rounded-pill text-bg-${SC[st]}">${st}</span><span class="small text-secondary">${r.id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Data karyawan</h3></div><div class="card-body">
            ${kv([['Nama', esc(r.nama)], ['LEAP ID', esc(r.leap)], ['Posisi', esc(r.posisi)], ['Divisi', esc(r.divisi)], ['Status kerja', esc(tipeLabel(r))],
              ['Notice period', `${ni.n} bulan · paling cepat ${fd(ni.min)}`], ['Last Day', r.last ? `<b>${fd(r.last.tgl)}</b>` : '<span class="text-secondary">Belum diinput</span>']])}</div></div>
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Pengajuan &amp; verifikasi tahap 1</h3></div><div class="card-body">
            ${kv([['Diajukan', fd(r.aju)], ['Alasan', esc(r.alasan)], ['Surat resign', `<i class="bi bi-paperclip"></i> ${esc(r.surat)}`],
              ['Delegasi & serah terima', `<a href="${esc(r.delegasi)}" target="_blank" rel="noopener">Buka folder / spreadsheet</a>`],
              ['Tahap 1 disetujui', `${esc(r.t1.by)}<div class="small text-secondary">${ft(r.t1.at)}</div>`], ['Catatan Kadiv', esc(r.t1.catatan || '-')],
              ['SDM pengganti', r.psdm ? `<a href="B01.html#detail-${r.psdm}">${r.psdm}</a>` : '<span class="text-secondary">Belum ada permintaan</span>']])}</div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div>
            <div class="card-body"><ul class="tl">${hist.map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">${step1(r, st)}${step2(r, st)}${step3(r, st)}${step4(r, st)}${step5(r, st)}${step6(r, st)}</div>
      </div>`;
  }

  // ---------------- AKSI ----------------
  function act(id, a, kind) {
    const r = get(id), st = stage(r);
    if (a === 'verify') {
      if (st !== ST.V || cDone(r) < CHK.length) return toast('Masih ada syarat yang belum lengkap', 'danger');
      r.c.verified = { at: nowTS(), by: ME }; clr(r, 'retAl');
      log(r, `Clearance tahap 2 dinyatakan lengkap oleh ${ME}`); toast('Clearance lengkap. Lanjut input Last Day', 'success');
    }
    if (a === 'return') {
      const belum = CHK.filter(([k]) => !r.c.items[k].ok), al = dv(r, 'retAl', '').trim();
      if (st !== ST.V || !belum.length) return toast('Semua syarat lengkap, tidak ada yang dikembalikan', 'secondary');
      if (!al) { bad('#inRet'); return toast('Isi catatan untuk karyawan dulu', 'danger'); }
      const daftar = belum.map(([k, l]) => l + (r.c.items[k].cat ? ` (${r.c.items[k].cat})` : '')).join('; ');
      r.c.returned = { at: nowTS(), by: ME, alasan: al, daftar }; clr(r, 'retAl');
      log(r, `Dikembalikan ke karyawan oleh ${ME} (status Dikembalikan, bukan Ditolak): ${belum.map(x => x[1]).join(', ')}. Kembali ke A-11. Sistem mengirim notifikasi ke karyawan`);
      notify('arrow-return-left', 'warning', 'Resign dikembalikan ke karyawan', `${r.nama} · ${r.id}`, `B12.html#detail-${r.id}`);
      toast(`Dikembalikan. Notifikasi dikirim ke ${r.nama}`, 'secondary');
    }
    if (a === 'simKaryawan') {
      if (st !== ST.D) return;
      r.c.returned = null; r.c.round++;
      log(r, 'Karyawan menyatakan sudah melengkapi dan mengajukan ulang (A-11). Menunggu verifikasi ulang Staff HRD');
      toast('Karyawan mengajukan ulang. Silakan verifikasi lagi', 'success');
    }
    if (a === 'saveLast') {
      if (!canEditIT(r, st)) return;
      const tgl = dv(r, 'last', r.last ? r.last.tgl : ''), al = dv(r, 'lastAlasan', r.last ? r.last.alasan : '').trim();
      if (!tgl) { bad('#inLast'); return toast('Isi tanggal Last Day', 'danger'); }
      if (tgl < TODAY) { bad('#inLast'); return toast('Last Day tidak boleh di masa lalu', 'danger'); }
      const ni = noticeInfo(r, tgl);
      if (!ni.ok && !al) { bad('#inLastAl'); return toast(`Last Day kurang ${ni.kurang} hari dari notice. Isi alasan`, 'danger'); }
      r.last = { tgl, alasan: ni.ok ? '' : al, by: ME, at: nowTS() }; clr(r, 'last');
      log(r, `Last Day ${fd(tgl)} disimpan oleh ${ME}${ni.ok ? '' : ` (kurang ${ni.kurang} hari dari notice: ${al})`}`);
      toast('Last Day tersimpan. Lanjut picu IT', 'success');
    }
    if (a === 'sendIT') {
      if (!canEditIT(r, st) || !r.last) return toast('Simpan Last Day dulu', 'danger');
      const akun = dv(r, 'itAkun', r.it ? r.it.akun : ['email']), aksi = dv(r, 'itAksi', r.it ? r.it.aksi : 'hapus'), cat = dv(r, 'itCat', r.it ? r.it.cat : '').trim();
      if (!akun.length) return toast('Pilih minimal satu akses yang dicabut', 'danger');
      const ts = nowTS(), round = (r.it ? r.it.round : 0) + 1;
      r.it = { aksi, akun, cat, sent: ts, round, notif: NOTIF_IT_SAAT === 'picu' ? ts : null, decision: null }; clr(r, 'it');
      log(r, `Trigger IT diajukan oleh ${ME} (pengajuan ke-${round}). ${NOTIF_IT_SAAT === 'picu' ? 'Sistem mengirim notifikasi ke PIC IT dan meminta ACC Kadiv HRD (C-10)' : 'Sistem meminta ACC Kadiv HRD (C-10)'}`);
      notify('shield-lock', 'info', 'Trigger IT resign diajukan', `${r.nama} · Last Day ${fd(r.last.tgl)}`, `B12.html#detail-${r.id}`);
      toast(NOTIF_IT_SAAT === 'picu' ? 'Diajukan. Notifikasi terkirim ke PIC IT dan Kadiv HRD' : 'Diajukan ke Kadiv HRD (C-10)', 'success');
    }
    if (a === 'saveExit') {
      if (st !== ST.X || r.exit) return;
      const tgl = dv(r, 'exTgl', TODAY), al = dv(r, 'exAlasan', ''), re = dv(r, 'exRehire', 'Mungkin'), cat = dv(r, 'exCat', '').trim(), doc = dv(r, 'exDoc', '');
      if (tgl < r.last.tgl || tgl > TODAY) { bad('#inExTgl'); return toast('Exit interview dilaksanakan pada atau setelah Last Day', 'danger'); }
      if (!al) { bad('#inExAl'); return toast('Pilih alasan utama berhenti', 'danger'); }
      if (cat.length < 5) { bad('#inExCat'); return toast('Isi catatan hasil exit interview', 'danger'); }
      if (!doc) { bad('#inExDoc'); return toast('Unggah exit document dulu', 'danger'); }
      r.exit = { tgl, alasan: al, rehire: re, cat, doc, by: ME, at: nowTS() }; clr(r, 'ex');
      log(r, `Exit interview & exit document dicatat oleh ${ME}`); toast('Exit interview tersimpan. Lanjut ajukan SK', 'success');
    }
    if (a === 'sendSK') {
      if (!r.exit || !(st === ST.X || (st === ST.REV && revKind(r) === 'sk'))) return;
      const js = dv(r, 'skJenis', r.sk ? r.sk.jenis : []), no = dv(r, 'skNo', r.sk ? r.sk.no : '').trim(), tgl = dv(r, 'skTgl', r.sk ? r.sk.tgl : TODAY), cat = dv(r, 'skCat', r.sk ? r.sk.cat : '').trim();
      if (!js.length) return toast('Pilih minimal satu dokumen', 'danger');
      if (no.length < 4) { bad('#inSkNo'); return toast('Isi nomor dokumen', 'danger'); }
      const round = (r.sk ? r.sk.round : 0) + 1;
      r.sk = { jenis: SK_JENIS.filter(j => js.includes(j)), no, tgl, cat, sent: nowTS(), round, decision: null }; clr(r, 'sk');
      log(r, `Dokumen SK diajukan ke ${KADIV} oleh ${ME} (pengajuan ke-${round}) (C-10)`);
      notify('file-earmark-text', 'info', 'Dokumen SK resign diajukan', `${r.nama} · ${no}`, `B12.html#detail-${r.id}`);
      toast('Diajukan ke Kadiv HRD (C-10)', 'success');
    }
    if (a === 'simAcc' || a === 'simTolak') {
      const ok = a === 'simAcc', o = kind === 'it' ? r.it : r.sk, lbl = kind === 'it' ? 'trigger IT' : 'dokumen SK';
      if (!o || o.decision) return;
      const al = ($('#simAl-' + kind) || { value: '' }).value.trim();
      if (!ok && !al) { bad('#simAl-' + kind); return toast('Isi alasan penolakan dulu', 'danger'); }
      o.decision = { res: ok ? 'acc' : 'tolak', at: nowTS(), by: KADIV, alasan: ok ? '' : al };
      if (!ok) { log(r, `${KADIV} menolak ${lbl}: ${al}. Kembali ke B-12 untuk revisi`); toast('Ditolak. Staff HRD diminta merevisi', 'secondary'); }
      else {
        log(r, `${KADIV} menyetujui ${lbl} (C-10)`);
        if (kind === 'it' && NOTIF_IT_SAAT === 'acc') { o.notif = nowTS(); log(r, 'Sistem mengirim notifikasi trigger IT ke PIC IT'); }
        if (kind === 'sk') log(r, `Sistem mengirim notifikasi SK ke karyawan & Kadiv Divisi Lain; PIC GA dan PIC IT diberi tahu. Akun LP otomatis nonaktif setelah Last Day (${fd(r.last.tgl)})`);
        toast(kind === 'sk' ? 'Disahkan. Notifikasi SK terkirim, akun LP nonaktif setelah Last Day' : 'Di-ACC. Lanjut exit interview pada Last Day', 'success');
      }
    }
    save(); updateBadges(); renderDetail(id);
  }

  // ---------------- ROUTER (hash) ----------------
  let curId = '';
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'proses', m = h.match(/^detail-(OFF-\d+)$/);
    curId = m && get(m[1]) ? m[1] : '';
    if (!curId && (h === 'proses' || h === 'riwayat')) F.tab = h;
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (curId ? 'detail' : 'daftar')));
    $$('#b12Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    if (curId) renderDetail(curId); else renderList();
    updateBadges(); window.scrollTo(0, 0);
  }

  // ---------------- INIT ----------------
  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    $('#fTahap').innerHTML = '<option value="">Semua tahap</option>' + Object.values(ST).map(t => `<option>${esc(t)}</option>`).join('');
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderList(); });
    bind('#fTahap', 'change', e => { F.tahap = e.target.value; renderList(); });
    bind('#fTipe', 'change', e => { F.tipe = e.target.value; renderList(); });
    bind('#fReset', 'click', () => { Object.assign(F, { q: '', tahap: '', tipe: '', box: '' }); $('#fSearch').value = ''; $('#fTahap').value = ''; $('#fTipe').value = ''; renderList(); });
    bind('#boxes', 'click', e => { const b = e.target.closest('[data-box]'); if (!b) return; e.preventDefault(); F.box = F.box === b.dataset.box ? '' : b.dataset.box; renderList(); });
    bind('#detailRoot', 'click', e => { const b = e.target.closest('[data-act]'); if (b && curId) { e.preventDefault(); act(curId, b.dataset.act, b.dataset.kind); } });
    // Isian disimpan sebagai draft tiap diketik (tanpa render ulang, supaya kursor tidak loncat)
    bind('#detailRoot', 'input', e => {
      const t = e.target, r = curId && get(curId); if (!r) return;
      if (t.dataset.ck) { r.c.items[t.dataset.ck].ok = t.checked; save(); return renderDetail(curId); }
      if (t.dataset.cat) { r.c.items[t.dataset.cat].cat = t.value; save(); return; }
      if (t.dataset.akun) { const s = new Set(dv(r, 'itAkun', r.it ? r.it.akun : ['email'])); t.checked ? s.add(t.dataset.akun) : s.delete(t.dataset.akun); setD(r, 'itAkun', [...s]); save(); return; }
      if (t.dataset.skj) { const s = new Set(dv(r, 'skJenis', r.sk ? r.sk.jenis : [])); t.checked ? s.add(t.dataset.skj) : s.delete(t.dataset.skj); setD(r, 'skJenis', [...s]); save(); return; }
      if (t.type === 'file') { const n = t.files[0] ? t.files[0].name : ''; setD(r, 'exDoc', n); t.classList.remove('is-invalid'); $('#exDocName').textContent = n ? `File dipilih: ${n}` : 'Belum ada file. Unggah exit document yang sudah diisi.'; save(); return; }
      if (t.dataset.d) {
        setD(r, t.dataset.d, t.value); t.classList.remove('is-invalid'); save();
        if (t.dataset.d === 'last') $('#lastHint').innerHTML = lastHint(r, t.value);
      }
    });
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === KEY) { try { S = JSON.parse(e.newValue) || S; } catch (x) { /* abaikan */ } route(); } });
    route();
  });
})();