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
  const H = s => '#ajukan/' + s;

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
  // Dipakai kalau B-10 belum pernah dibuka / belum ada data. Kalau id yang sama ada di store B-10, store B-10 yang dipakai.
  // PSP-0001 s.d. 0010 = salinan seed b10.js. PSP-0101 s.d. 0108 = tambahan khusus untuk mencoba D-05.
  const DRV = n => `https://drive.google.com/drive/folders/bukti-psp-${n}`;
  const mkHist = r => {
    const t = r.t || {}, h = [
      [r.at, `${r.kadiv} (Kadiv) mengajukan ${r.jenis === 'SP' ? 'warning letter' : 'surat keberatan / penghentian kontrak'} dengan bukti link Drive`],
      [r.at, 'Sistem mengirim WA ke Staff HRD dan Kadiv HRD']];
    if (t.kh) h.push([t.kh, r.kh === 'ya' ? 'Kadiv HRD meninjau bukti dan diskusi internal: penerbitan disetujui' : `Kadiv HRD tidak menyetujui penerbitan: ${r.khAlasan}`]);
    if (t.doc) h.push([t.doc, `Staff HRD menginput nomor ${r.no} dan memilih kategori ${r.kat}`]);
    if (t.masa) h.push([t.masa, `Kadiv HRD menetapkan masa berlaku ${fd(r.mulai)} s.d. ${fd(r.akhir)}. Surat tampil di tab Warning Letter karyawan`]);
    if (t.resp) h.push([t.resp, r.resp.hasil === 'diterima' ? 'Karyawan menerima surat' : `Karyawan menolak surat: ${r.resp.alasan}`]);
    if (t.ba) h.push([t.ba, `Berita acara diskusi internal diunggah (${r.ba.nama})`]);
    if (t.kep) h.push([t.kep, r.kep === 'ya' ? 'Kepala LEAP memutuskan surat berlaku. Karyawan dan Kadiv diberi tahu' : 'Kepala LEAP membatalkan surat. Karyawan dan Kadiv diberi tahu']);
    return h;
  };
  const R = o => { const r = Object.assign({ kh: '', khAlasan: '', no: '', kat: '', perihal: '', terbit: '', mulai: '', akhir: '', resp: null, ba: null, kep: '', t: {} }, o); r.hist = mkHist(r); return r; };
  const P = { SP1: 'Surat Peringatan Pertama (SP1)', SP2: 'Surat Peringatan Kedua (SP2)', SK: 'Surat Keberatan atas Pelanggaran' };
  const OK = (at, extra) => Object.assign({ hasil: 'diterima', at, alasan: '' }, extra);
  const SEED = [
    // --- salinan seed B-10 ---
    R({ id: 'PSP-0001', emp: 'E03', jenis: 'SP', kadiv: 'Joy', alasan: 'Tidak hadir tanpa kabar 3 hari berturut-turut (1-3 Des) dan tidak membalas pesan atasan.', drive: DRV('0001'), at: '2026-12-04T09:15', st: 'kadiv' }),
    R({ id: 'PSP-0002', emp: 'E02', jenis: 'SP', kadiv: 'Nayeon', alasan: 'Terlambat lebih dari 15 menit sebanyak 9 kali dalam 3 minggu terakhir meski sudah ditegur.', drive: DRV('0002'), at: '2026-11-30T10:20', st: 'terbitkan', kh: 'ya', t: { kh: '2026-12-02T14:00' } }),
    R({ id: 'PSP-0003', emp: 'E11', jenis: 'SP', kadiv: 'Irene', alasan: 'Paket klien hilang karena serah-terima tidak sesuai SOP.', drive: DRV('0003'), at: '2026-11-27T11:00', st: 'masa', kh: 'ya', no: 'SP1/014/HRD/XII/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-12-03', t: { kh: '2026-11-30T10:00', doc: '2026-12-03T09:30' } }),
    R({ id: 'PSP-0004', emp: 'E07', jenis: 'SP', kadiv: 'Momo', alasan: 'Membagikan materi ujian ke peserta sebelum jadwal yang ditentukan.', drive: DRV('0004'), at: '2026-11-20T09:00', st: 'diskusi', kh: 'ya', no: 'SP2/013/HRD/XI/2026', kat: 'SP2', perihal: P.SP2, terbit: '2026-11-24', mulai: '2026-11-24', akhir: '2027-05-24', resp: { hasil: 'ditolak', at: '2026-11-26T10:30', alasan: 'Materi tersebut sudah menjadi bahan latihan terbuka dan tidak ada aturan tertulis yang dilanggar.' }, t: { kh: '2026-11-22T10:00', doc: '2026-11-23T11:00', masa: '2026-11-24T09:00', resp: '2026-11-26T10:30' } }),
    R({ id: 'PSP-0005', emp: 'E13', jenis: 'SKPK', kadiv: 'Momo', alasan: 'Tidak hadir pada 2 sesi mengajar tanpa pemberitahuan.', drive: DRV('0005'), at: '2026-12-02T13:40', st: 'terbitkan', kh: 'ya', t: { kh: '2026-12-03T10:00' } }),
    R({ id: 'PSP-0006', emp: 'E02', jenis: 'SP', kadiv: 'Nayeon', alasan: 'Selisih kas kecil tidak dilaporkan dalam 2 hari kerja.', drive: DRV('0006'), at: '2026-09-08T10:00', st: 'berlaku', kh: 'ya', no: 'SP1/009/HRD/IX/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-09-15', mulai: '2026-09-15', akhir: '2027-03-15', resp: OK('2026-09-16T08:30'), t: { kh: '2026-09-12T10:00', doc: '2026-09-14T09:00', masa: '2026-09-15T09:00', resp: '2026-09-16T08:30' } }),
    R({ id: 'PSP-0007', emp: 'E07', jenis: 'SP', kadiv: 'Momo', alasan: 'Meninggalkan kelas sebelum waktu selesai tanpa izin.', drive: DRV('0007'), at: '2026-06-10T09:30', st: 'berlaku', kh: 'ya', no: 'SP1/006/HRD/VI/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-06-18', mulai: '2026-06-18', akhir: '2026-12-18', resp: OK('2026-06-19T09:00'), t: { kh: '2026-06-15T10:00', doc: '2026-06-17T09:00', masa: '2026-06-18T09:00', resp: '2026-06-19T09:00' } }),
    R({ id: 'PSP-0008', emp: 'E11', jenis: 'SP', kadiv: 'Irene', alasan: 'Kendaraan operasional dipakai di luar keperluan kantor.', drive: DRV('0008'), at: '2026-02-24T09:00', st: 'berlaku', kh: 'ya', no: 'SP1/003/HRD/III/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-03-02', mulai: '2026-03-02', akhir: '2026-09-02', resp: OK('2026-03-03T09:00'), t: { kh: '2026-02-27T10:00', doc: '2026-03-01T09:00', masa: '2026-03-02T09:00', resp: '2026-03-03T09:00' } }),
    R({ id: 'PSP-0009', emp: 'E05', jenis: 'SP', kadiv: 'Joy', alasan: 'Terlambat 3 kali dalam seminggu.', drive: DRV('0009'), at: '2026-11-09T09:00', st: 'tolak_kadiv', kh: 'tidak', khAlasan: 'Cukup teguran lisan dan pantau 2 minggu ke depan.', t: { kh: '2026-11-10T11:00' } }),
    R({ id: 'PSP-0010', emp: 'E12', jenis: 'SP', kadiv: 'Irene', alasan: 'Menolak penugasan lembur yang sudah disepakati.', drive: DRV('0010'), at: '2026-09-28T09:00', st: 'batal', kh: 'ya', no: 'SP1/011/HRD/X/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-10-05', mulai: '2026-10-05', akhir: '2027-04-05', resp: { hasil: 'ditolak', at: '2026-10-06T09:00', alasan: 'Penugasan lembur belum disetujui tertulis oleh saya.' }, ba: { nama: 'BA_diskusi_PSP-0010.pdf', ringkas: 'Penugasan lembur ternyata belum ada persetujuan tertulis. Kadiv HRD menyarankan SP dibatalkan.', at: '2026-10-09T15:00', by: 'Coba Akun' }, kep: 'tidak', t: { kh: '2026-10-02T10:00', doc: '2026-10-04T09:00', masa: '2026-10-05T09:00', resp: '2026-10-06T09:00', ba: '2026-10-09T15:00', kep: '2026-10-12T10:00' } }),
    // --- tambahan untuk mencoba D-05 ---
    R({ id: 'PSP-0101', emp: 'E04', jenis: 'SP', kadiv: 'Nayeon', alasan: 'Laporan kas harian terlambat disetor 4 kali dalam sebulan tanpa pemberitahuan.', drive: DRV('0101'), at: '2026-11-25T09:00', st: 'resp', kh: 'ya', no: 'SP1/015/HRD/XII/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-12-03', mulai: '2026-12-03', akhir: '2027-06-03', t: { kh: '2026-11-28T10:00', doc: '2026-12-02T09:00', masa: '2026-12-03T09:00' } }),
    R({ id: 'PSP-0102', emp: 'E02', jenis: 'SP', kadiv: 'Nayeon', alasan: 'Kembali terlambat menyerahkan rekonsiliasi bank, padahal SP1 masih berlaku.', drive: DRV('0102'), at: '2026-12-01T10:00', st: 'diskusi', kh: 'ya', no: 'SP2/016/HRD/XII/2026', kat: 'SP2', perihal: P.SP2, terbit: '2026-12-08', mulai: '2026-12-08', akhir: '2027-06-08', resp: { hasil: 'ditolak', at: '2026-12-10T09:30', alasan: 'Keterlambatan karena akses sistem bank diblokir, sudah saya laporkan ke IT.' }, t: { kh: '2026-12-04T10:00', doc: '2026-12-07T09:00', masa: '2026-12-08T09:00', resp: '2026-12-10T09:30' } }),
    R({ id: 'PSP-0103', emp: 'E01', jenis: 'SP', kadiv: 'Joy', alasan: 'Menjanjikan diskon ke klien di luar kebijakan harga.', drive: DRV('0103'), at: '2026-11-18T09:00', st: 'kepala', kh: 'ya', no: 'SP1/012/HRD/XI/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-11-24', mulai: '2026-11-24', akhir: '2027-05-24', resp: { hasil: 'ditolak', at: '2026-11-26T10:00', alasan: 'Diskon sudah disetujui lisan oleh atasan langsung.' }, ba: { nama: 'BA_diskusi_PSP-0103.pdf', ringkas: 'Perlu klarifikasi persetujuan lisan. Menunggu keputusan Kepala LEAP.', at: '2026-12-03T15:00', by: 'Coba Akun' }, t: { kh: '2026-11-21T10:00', doc: '2026-11-23T09:00', masa: '2026-11-24T09:00', resp: '2026-11-26T10:00', ba: '2026-12-03T15:00' } }),
    R({ id: 'PSP-0104', emp: 'E05', jenis: 'SP', kadiv: 'Joy', alasan: 'Tidak mengirim laporan aktivitas mingguan selama 3 minggu berturut-turut.', drive: DRV('0104'), at: '2026-12-14T11:20', st: 'kadiv' }),
    R({ id: 'PSP-0105', emp: 'E08', jenis: 'SP', kadiv: 'Irene', alasan: 'Beberapa kali meninggalkan ruang arsip dalam keadaan tidak terkunci.', drive: DRV('0105'), at: '2026-11-12T09:00', st: 'tolak_kadiv', kh: 'tidak', khAlasan: 'Bukti belum cukup, cukup diberi teguran lisan dan pantau sebulan.', t: { kh: '2026-11-14T11:00' } }),
    R({ id: 'PSP-0106', emp: 'E12', jenis: 'SP', kadiv: 'Irene', alasan: 'Absen tanpa kabar pada jadwal piket.', drive: DRV('0106'), at: '2026-06-20T09:00', st: 'berlaku', kh: 'ya', no: 'SP1/007/HRD/VII/2026', kat: 'SP1', perihal: P.SP1, terbit: '2026-06-28', mulai: '2026-06-28', akhir: '2026-12-28', resp: OK('2026-06-29T09:00'), t: { kh: '2026-06-24T10:00', doc: '2026-06-27T09:00', masa: '2026-06-28T09:00', resp: '2026-06-29T09:00' } }),
    R({ id: 'PSP-0107', emp: 'E13', jenis: 'SKPK', kadiv: 'Momo', alasan: 'Membatalkan sesi mengajar H-1 tanpa pengganti, merugikan peserta.', drive: DRV('0107'), at: '2026-12-05T13:00', st: 'resp', kh: 'ya', no: 'SK/017/HRD/XII/2026', kat: 'Surat Keberatan', perihal: P.SK, terbit: '2026-12-10', mulai: '2026-12-10', akhir: '', t: { kh: '2026-12-08T10:00', doc: '2026-12-10T09:00' } }),
    R({ id: 'PSP-0108', emp: 'E14', jenis: 'SP', kadiv: 'Momo', alasan: 'Keputusan penerbitan SP bawahan diubah sepihak tanpa diskusi dengan Kadiv terkait.', drive: DRV('0108'), at: '2026-12-15T09:30', st: 'kadiv', khusus: true })
  ];

  const loadAll = () => {
    const st = (jget(K_B10, {}).req) || [], inbox = jget(K_IN, []), seen = new Set(st.map(r => r.id));
    const rest = inbox.concat(SEED).filter(r => !seen.has(r.id) && seen.add(r.id));
    return st.concat(rest);
  };
  const isAktif = r => r.st === 'berlaku' && !!r.akhir && r.akhir >= TODAY;
  const sisa = r => (r.akhir ? dd(TODAY, r.akhir) : null);
  const spAktif = (all, emp) => all.filter(r => r.emp === emp && r.jenis === 'SP' && isAktif(r)).sort((a, b) => (LV[b.kat] || 0) - (LV[a.kat] || 0))[0];
  const pending = (all, emp) => all.filter(r => r.emp === emp && ['proses', 'resp', 'tolak'].includes(view(r)[2]));

  // ---------- STATE ----------
  let DIV = jget(K_DIV, '');
  if (!KADIV_OF[DIV]) DIV = 'Finance';
  let ME = KADIV_OF[DIV];
  const F = { tab: 'baru', box: '' };
  const mine = all => all.filter(r => EMP[r.emp] && (EMP[r.emp].d === DIV || r.kadiv === ME)).sort((a, b) => b.at.localeCompare(a.at));
  const modal = () => bootstrap.Modal.getOrCreateInstance($('#aModal'));
  function toast(msg, type = 'dark') {
    const t = document.createElement('div'); t.className = `toast-lite text-bg-${type}`; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
  }

  // ---------- RENDER ----------
  const box = (t, i, c, n, k) => `<div class="col-6 col-xl-3"><a href="${H('riwayat')}" class="info-box mb-0 text-reset text-decoration-none ${F.box === k && F.tab === 'riwayat' ? 'active-filter' : ''}" data-box="${k}"><span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderTop() {
    const list = mine(loadAll()), c = g => list.filter(r => view(r)[2] === g).length;
    $('#aBoxes').innerHTML = box('Sedang diproses', 'hourglass-split', 'primary', c('proses'), 'proses')
      + box('Menunggu respon karyawan', 'envelope-paper', 'info', c('resp'), 'resp')
      + box('Karyawan menolak (perlu masukan)', 'exclamation-circle', 'warning', c('tolak'), 'tolak')
      + box('Selesai', 'check2-circle', 'success', c('selesai'), 'selesai');
    const n = c('tolak');
    $('#aTabBadge').textContent = n; $('#aTabBadge').classList.toggle('d-none', !n);
    document.querySelectorAll('#aTabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
  }
  function renderBody() {
    const all = loadAll();
    $('#aBody').innerHTML = { baru: paneForm, riwayat: paneRiwayat, aktif: paneAktif }[F.tab](all);
    if (F.tab === 'baru') fillEmp();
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
    if (id === KHUSUS) info += '<div class="alert alert-secondary small py-2"><b>Kasus khusus (C-07).</b> Persetujuan penerbitan untuk Kadiv HRD dilakukan oleh Kepala LEAP. Untuk kasus ini gunakan bagian <a href="#kadivhrd/baru">SP untuk Kadiv HRD</a>.</div>';
    if (pend.length) info += `<div class="alert alert-danger small py-2"><i class="bi bi-exclamation-triangle me-1"></i>Masih ada pengajuan lain yang berjalan untuk karyawan ini: ${pend.map(r => `<a href="${H('detail-' + r.id)}">${r.id}</a> (${view(r)[0]})`).join(', ')}.</div>`;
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
    F.box = ''; location.hash = H('riwayat');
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
        <td class="text-end"><a class="btn btn-sm ${perlu ? 'btn-warning' : 'btn-outline-primary'}" href="${H('detail-' + r.id)}">Detail</a></td></tr>`;
    }).join('') || '<tr><td colspan="6" class="text-center text-secondary py-4">Tidak ada pengajuan.</td></tr>';
    return `<div class="card card-primary card-outline"><div class="card-header"><h3 class="card-title">Riwayat pengajuan${F.box ? ' (difilter)' : ''}</h3>
      <div class="card-tools small text-secondary">${list.length} pengajuan${F.box ? ` · <a href="${H('riwayat')}" data-box="">tampilkan semua</a>` : ''}</div></div>
      <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>ID</th><th>Karyawan</th><th>Jenis / kategori</th><th>Diajukan</th><th>Status</th><th class="text-end">Aksi</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="card-footer bg-transparent small text-secondary">Status diperbarui otomatis saat HR memproses. Anda diberi notifikasi saat surat diterbitkan, ditolak, atau dibatalkan, dan saat karyawan menolak surat. Untuk memberi masukan pada SP yang ditolak karyawan, buka bagian <a href="#diskusi/perlu">Diskusi SP Ditolak</a>.</div></div>`;
  }
  function openDetail(id) {
    const r = loadAll().find(x => x.id === id); if (!r || !EMP[r.emp]) return;
    const e = EMP[r.emp], v = view(r), s = sisa(r);
    $('#aTitle').textContent = `${r.id} · ${e.n}`;
    const surat = r.no ? `<hr>${kv([['Nomor surat', esc(r.no)], ['Kategori', katBadge(r.kat)], ['Perihal', esc(r.perihal)], ['Tanggal terbit', fd(r.terbit)],
      ['Masa berlaku', r.akhir ? `${fd(r.mulai)} s.d. ${fd(r.akhir)}${r.st === 'berlaku' ? ` <span class="small text-secondary">(${s >= 0 ? `sisa ${s} hari` : `berakhir ${-s} hari lalu`})</span>` : ''}` : (r.kat === 'Penghentian Kontrak' ? 'Tidak ada masa berlaku' : 'Belum ditetapkan')]])}` : '';
    const resp = r.resp ? `<div class="small mt-3">Respon karyawan: <b>${r.resp.hasil === 'diterima' ? 'Diterima' : 'Ditolak'}</b> · ${ft(r.resp.at)}${r.resp.alasan ? `<br>Alasan: ${esc(r.resp.alasan)}` : ''}</div>` : '';
    const kep = r.kep ? `<div class="small mt-2">Keputusan Kepala LEAP: <b>${r.kep === 'ya' ? 'Surat berlaku' : 'Surat dibatalkan'}</b></div>` : '';
    const note = r.st === 'diskusi' ? `<div class="alert alert-warning small mt-3 mb-0">Karyawan menolak surat. Sistem sudah mengirim WhatsApp kepada Anda untuk diminta pendapat dalam diskusi internal. Beri masukan di bagian <a href="#diskusi/detail-${r.id}" data-bs-dismiss="modal">Diskusi SP Ditolak</a>. Hasil akhirnya diputuskan Kepala LEAP.</div>`
      : r.st === 'tolak_kadiv' ? `<div class="alert alert-dark small mt-3 mb-0">Kadiv HRD tidak menyetujui penerbitan. Alasan: ${esc(r.khAlasan)}</div>` : '';
    $('#aModalBody').innerHTML = `<div class="d-flex flex-wrap gap-2 align-items-center mb-3"><span class="badge rounded-pill text-bg-${v[1]}">${v[0]}</span><span class="small text-secondary">Diajukan ${ft(r.at)} oleh ${esc(r.kadiv)}</span></div>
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
      else if (a) { sp = katBadge(a.kat); no = `<a href="${H('detail-' + a.id)}">${esc(a.no)}</a>`; akhir = fd(a.akhir); sis = `${sisa(a)} hari`; }
      else sp = '<span class="badge text-bg-light border text-secondary">Netral</span>';
      return `<tr><td class="fw-semibold">${esc(e.n)}</td><td>${e.s}</td><td>${sp}</td><td class="text-nowrap">${no}</td><td class="text-nowrap">${akhir}</td><td>${sis}</td><td class="text-end">${n}</td></tr>`;
    }).join('') || '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada karyawan.</td></tr>';
    return `<div class="card card-warning card-outline"><div class="card-header"><h3 class="card-title">SP aktif karyawan divisi ${esc(DIV)}</h3></div>
      <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr><th>Karyawan</th><th>Status kerja</th><th>SP aktif</th><th>Nomor surat</th><th>Berlaku s.d.</th><th>Sisa</th><th class="text-end">Jumlah surat</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="card-footer bg-transparent small text-secondary">Hanya informasi. Masa berlaku 6 bulan ditetapkan HR. Jika tidak ada pelanggaran berulang sampai masa berlaku habis, status kembali netral.</div></div>`;
  }

  function route(sub) {
    const m = sub.match(/^detail-(PSP-\d+)$/);
    F.tab = m ? 'riwayat' : ['baru', 'riwayat', 'aktif'].includes(sub) ? sub : 'baru';
    if (F.tab !== 'riwayat') F.box = '';
    renderAll();
    if (m) openDetail(m[1]);
  }
  function init() {
    $('#aModal').addEventListener('hidden.bs.modal', () => { if (location.hash.startsWith('#ajukan/detail-')) history.replaceState(null, '', H('riwayat')); });
    $('#secAjukan').addEventListener('click', ev => {
      const b = ev.target.closest('[data-box]'); if (!b) return;
      ev.preventDefault(); F.box = F.box === b.dataset.box ? '' : b.dataset.box;
      if (location.hash === H('riwayat')) renderAll(); else location.hash = H('riwayat');
    });
    const body = $('#aBody');
    body.addEventListener('submit', ev => { if (ev.target.id === 'fForm') { ev.preventDefault(); submit(); } });
    body.addEventListener('change', ev => { if (ev.target.id === 'fKhusus') { $('#fEmp').value = ''; fillEmp(); } else if (ev.target.id === 'fEmp') updateCtx(); });
    body.addEventListener('input', ev => ev.target.classList.remove('is-invalid'));
    // HR memproses di tab lain: perbarui angka, dan isi tab (kecuali form sedang diisi)
    window.addEventListener('storage', ev => {
      if (ev.key !== K_B10 && ev.key !== K_IN) return;
      renderTop(); if (F.tab !== 'baru') renderBody();
    });
  }
  window.SpPageAjukan = {
    init, route,
    getDiv: () => DIV,
    setDiv(d) { if (!KADIV_OF[d]) return; DIV = d; ME = KADIV_OF[d]; jset(K_DIV, DIV); F.box = ''; },
    divisions: () => Object.keys(KADIV_OF)
  };
})();

/* ===================================================================
   BAGIAN 2 - DISKUSI SP DITOLAK (dulu D-06). Data dari window.SpStore (d6.js).
   Kadiv Lain hanya memberi MASUKAN. Tidak menerbitkan / membatalkan / merevisi SP.
   =================================================================== */
(function () {
  'use strict';
  const K = window.KadivStore, S = window.SpStore;
  if (!K || !S) return;
  const { $, $$, esc, fd, ft, kv, toast, nowISO } = K.util;
  const H = s => '#diskusi/' + s;
  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(S.ST[x.st][0], S.ST[x.st][1]);
  const kat = x => badge(x.kat, x.kat === 'SP1' ? 'warning' : x.kat === 'SP2' ? 'danger' : 'dark');
  const rekBadge = m => badge(S.REK[m.rek].t, S.REK[m.rek].c);
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const sisaHari = x => Math.round((Date.parse(x.akhir + 'T00:00:00Z') - Date.parse(nowISO().slice(0, 10) + 'T00:00:00Z')) / 864e5);
  const group = S.group;
  const F = { tab: 'perlu' };
  const TABS = ['perlu', 'proses', 'riwayat'];
  const box = (t, i, c, n, tab) => `<div class="col-6 col-xl-3"><a href="${H(tab)}" class="info-box mb-0 text-reset text-decoration-none ${F.tab === tab ? 'active-filter' : ''}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderList() {
    const c = S.counts(), all = S.list();
    $('#dBoxes').innerHTML = box('Menunggu masukan saya', 'chat-square-text', 'warning', c.perlu, 'perlu')
      + box('Sudah saya beri masukan', 'send-check', 'primary', c.proses, 'proses')
      + box('Selesai: SP berlaku', 'shield-exclamation', 'dark', c.berlaku, 'riwayat')
      + box('Selesai: SP dibatalkan', 'slash-circle', 'secondary', c.batal, 'riwayat');
    $('#dTabBadge').textContent = c.perlu; $('#dTabBadge').classList.toggle('d-none', !c.perlu);
    $$('#dTabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    const rows = all.filter(x => (F.tab === 'riwayat' ? group(x) === 'final' : group(x) === F.tab));
    $('#dListTitle').textContent = { perlu: 'SP ditolak, menunggu masukan Anda', proses: 'Masukan terkirim, menunggu keputusan', riwayat: 'Riwayat SP yang sudah diputuskan' }[F.tab];
    $('#dCount').textContent = `${rows.length} SP`;
    $('#dTbody').innerHTML = rows.length ? rows.map(x => `<tr>
      <td><div class="fw-semibold">${esc(x.no)}</div><div class="small text-secondary">${x.id}</div></td>
      <td><div class="fw-semibold">${esc(x.emp)}</div><div class="small text-secondary">${esc(x.jabatan)}</div></td>
      <td>${kat(x)}</td>
      <td class="text-nowrap">${fd(x.resp.at)}</td>
      <td>${stBadge(x)}${x.m ? `<div class="small text-secondary mt-1">Masukan Anda: ${esc(S.REK[x.m.rek].t)}</div>` : ''}</td>
      <td class="text-end"><a href="${H('detail-' + x.id)}" class="btn btn-sm ${F.tab === 'perlu' ? 'btn-warning' : 'btn-outline-primary'}">${F.tab === 'perlu' ? 'Beri masukan' : 'Lihat'}</a></td>
    </tr>`).join('') : `<tr><td colspan="6" class="text-center text-secondary py-4">${{ perlu: 'Tidak ada SP yang menunggu masukan Anda.', proses: 'Belum ada masukan yang menunggu keputusan.', riwayat: 'Belum ada SP yang selesai diputuskan.' }[F.tab]}</td></tr>`;
  }

  const NOTE = {
    perlu: ['warning', 'chat-square-text', 'Karyawan menolak SP ini. Anda diminta memberi masukan untuk diskusi internal. Keputusan akhir ada di Kepala Leap.'],
    proses: ['primary', 'send-check', 'Masukan Anda sudah terkirim. Masih bisa diperbarui sampai Kepala Leap memutuskan.']
  };
  function panelMasukan(x) {
    const m = x.m, g = group(x);
    if (g === 'final') return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Masukan Anda</h3></div><div class="card-body">
      ${m ? `<div class="border rounded-3 p-3">${rekBadge(m)} <span class="small text-secondary ms-1">${ft(m.at)}</span><div class="small mt-2" style="white-space:pre-wrap">${esc(m.alasan)}</div></div>` : '<div class="text-secondary small">Anda tidak mengirim masukan.</div>'}
      <div class="form-text mt-2">Sudah diputuskan Kepala Leap, jadi masukan tidak bisa diubah.</div></div></div>`;
    const radio = Object.keys(S.REK).map(k => `<div class="form-check"><input class="form-check-input" type="radio" name="rek" id="rek-${k}" value="${k}" ${m && m.rek === k ? 'checked' : ''}><label class="form-check-label" for="rek-${k}">${S.REK[k].t}</label></div>`).join('');
    return `<div class="card card-success card-outline mb-0"><div class="card-header"><h3 class="card-title">Masukan Anda untuk diskusi internal</h3></div><div class="card-body">
      <div class="small text-secondary mb-3">Ini masukan, bukan keputusan. Anda tidak bisa menerbitkan, membatalkan, atau merevisi SP.${m ? ` Terakhir dikirim ${ft(m.at)}.` : ''}</div>
      <div class="fw-semibold small mb-1">Rekomendasi</div><div class="mb-3">${radio}</div>
      <label class="form-label small fw-semibold" for="inAlasan">Pertimbangan Anda sebagai atasan langsung</label>
      <textarea id="inAlasan" class="form-control" rows="4" placeholder="Jelaskan kondisi kerja, riwayat karyawan, dan fakta yang relevan dengan pelanggaran dan sanggahan.">${m ? esc(m.alasan) : ''}</textarea>
      <button type="button" class="btn btn-primary mt-3" data-send><i class="bi bi-send me-1"></i>${m ? 'Perbarui masukan' : 'Kirim masukan'}</button></div></div>`;
  }
  function panelHasil(x) {
    if (x.st !== 'berlaku' && x.st !== 'batal') return '';
    const ya = x.st === 'berlaku';
    return `<div class="alert alert-${ya ? 'dark' : 'secondary'} d-flex gap-2 align-items-start"><i class="bi bi-${ya ? 'shield-exclamation' : 'slash-circle'} fs-5"></i>
      <div><b>${ya ? 'SP dikonfirmasi berlaku' : 'SP dibatalkan'}</b> oleh Kepala Leap · ${ft(x.kepAt)}.<div class="small">${ya ? `Masa berlaku ${fd(x.mulai)} s.d. ${fd(x.akhir)} tetap jalan.` : 'SP tidak lagi berlaku. Karyawan sudah diberi tahu.'} Halaman ini hanya bisa dibaca.</div></div></div>`;
  }
  function renderDetail(id) {
    const x = S.get(id), root = $('#dDetail');
    if (!x) { root.innerHTML = `<div class="alert alert-warning">SP tidak ditemukan. <a href="${H('perlu')}">Kembali ke daftar</a></div>`; return; }
    const g = group(x), bn = NOTE[g], sisa = sisaHari(x);
    const ba = x.ba ? `<div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Berita acara diskusi internal</h3></div><div class="card-body">
        <div class="small"><i class="bi bi-paperclip me-1"></i><b>${esc(x.ba.nama)}</b> · diunggah Staff HRD, ${ft(x.ba.at)}</div><div class="small mt-2" style="white-space:pre-wrap">${esc(x.ba.ringkas)}</div></div></div>` : '';
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="${H(g === 'final' ? 'riwayat' : g)}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(x.emp)}</span> ${kat(x)} ${stBadge(x)} <span class="small text-secondary">${esc(x.no)}</span></div>
      ${bn ? `<div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>` : panelHasil(x)}
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Surat peringatan</h3></div><div class="card-body">
            ${kv([['Nomor surat', esc(x.no)], ['Tingkat', kat(x)], ['Perihal', esc(x.perihal)], ['Tanggal terbit', fd(x.terbit)],
              ['Masa berlaku', `${fd(x.mulai)} s.d. ${fd(x.akhir)}<div class="small text-secondary">${sisa >= 0 ? `sisa ${sisa} hari` : `berakhir ${-sisa} hari lalu`}</div>`],
              ['Karyawan', `${esc(x.emp)}<div class="small text-secondary">${esc(x.divisi)} · ${esc(x.jabatan)}</div>`], ['Diajukan oleh', `${esc(x.pengaju)} (Kadiv)`]])}</div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div><div class="card-body"><ul class="tl">${x.hist.slice().reverse().map(([t, s]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(s)}</li>`).join('')}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Pelanggaran &amp; bukti</h3></div><div class="card-body">
            ${kv([['Alasan pelanggaran', esc(x.alasan)], ['Bukti', `<a href="${esc(x.drive)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-link-45deg"></i> Buka tautan Google Drive</a>`]])}</div></div>
          <div class="card card-danger card-outline mb-0"><div class="card-header"><h3 class="card-title">Sanggahan karyawan</h3></div><div class="card-body">
            <div class="small text-secondary mb-1">Ditulis di tab Warning Letter · ${ft(x.resp.at)}</div><div style="white-space:pre-wrap">${esc(x.resp.alasan)}</div></div></div>
          ${ba}
          ${panelMasukan(x)}
        </div>
      </div>
      <div class="small text-secondary mt-3"><i class="bi bi-info-circle me-1"></i>Status SP, berita acara, dan keputusan Kepala Leap diproses di B-10 (Staff HRD). Bagian ini hanya menampilkan dan menerima masukan Anda.</div>`;
  }
  function send() {
    const id = (location.hash.match(/detail-(PSP-\d+)/) || [])[1], x = id && S.get(id); if (!x || group(x) === 'final') return;
    const rek = $('input[name="rek"]:checked', $('#dDetail')), alasan = $('#inAlasan').value.trim();
    if (!rek) return toast('Pilih rekomendasi dulu', 'danger');
    if (alasan.length < 10) { $('#inAlasan').classList.add('is-invalid'); return toast('Tulis pertimbangan minimal 10 karakter', 'danger'); }
    const baru = !x.m;
    S.setMasukan(id, { rek: rek.value, alasan, at: nowISO() });
    notify('staff-hrd', 'chat-square-text', 'info', 'Masukan Kadiv masuk', `${x.no} · ${x.emp} · ${S.REK[rek.value].t}`, `staff-hrd/B10.html#detail-${x.id}`);
    renderDetail(id); toast(baru ? 'Masukan terkirim' : 'Masukan diperbarui', 'success');
    if (window.SpPage) window.SpPage.refreshBadges();
  }
  function route(sub) {
    const m = sub.match(/^detail-(PSP-\d+)$/), id = m && S.get(m[1]) ? m[1] : '';
    F.tab = TABS.includes(sub) ? sub : (F.tab || 'perlu');
    $$('#secDiskusi [data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (id ? 'detail' : 'daftar')));
    if (id) renderDetail(id); else renderList();
  }
  function init() {
    $('#dDetail').addEventListener('click', e => { if (e.target.closest('[data-send]')) send(); });
    $('#dDetail').addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('storage', e => { if (['leap_b10_v1', 'leap_d06_masukan_v1', 'leap_d06_div_v1'].includes(e.key) && window.SpPage) window.SpPage.route(); });
  }
  window.SpPageDiskusi = { init, route, perlu: () => S.counts().perlu };
})();

/* ===================================================================
   BAGIAN 3 - SP UNTUK KADIV HRD (dulu D-09). Data dari window.SpkStore (d9.js).
   Kadiv Lain hanya mengajukan (atas permintaan Kepala Leap). Tombol simulasi = demo saja.
   =================================================================== */
(function () {
  'use strict';
  const K = window.KadivStore, P = window.SpkStore;
  if (!K || !P) return;
  const { $, $$, esc, fd, ft, kv, toast, nowISO } = K.util;
  const ME = K.ME, T = P.TARGET;
  const H = s => '#kadivhrd/' + s;
  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(P.ST[x.st][0], P.ST[x.st][1]);
  const katBadge = k => (k ? badge(k, P.KAT[k].c) : '<span class="text-secondary">-</span>');
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const curId = () => (location.hash.match(/detail-(PSK-\d+)/) || [])[1] || '';
  const lines = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  const linkList = a => `<ul class="list-unstyled mb-0">${a.map(u => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-link-45deg"></i> ${esc(u.replace(/^https:\/\//, ''))}</a></li>`).join('')}</ul>`;
  const F = { tab: 'proses' };
  const TABS = ['proses', 'riwayat'];
  const box = (t, i, c, n, tab) => `<div class="col-6 col-xl-3"><a href="${H(tab)}" class="info-box mb-0 text-reset text-decoration-none ${F.tab === tab ? 'active-filter' : ''}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderList() {
    const c = P.counts();
    $('#kBoxes').innerHTML = box('Menunggu Kepala Leap', 'hourglass-split', 'warning', c.kepala, 'proses')
      + box('Disetujui, menunggu terbit', 'send-check', 'info', c.terbit, 'proses')
      + box('SP diterbitkan', 'shield-exclamation', 'dark', c.selesai, 'riwayat')
      + box('Tidak disetujui', 'x-circle', 'secondary', c.ditolak, 'riwayat');
    $('#kTabBadge').textContent = c.proses; $('#kTabBadge').classList.toggle('d-none', !c.proses);
    const rows = P.list().filter(x => P.group(x) === F.tab);
    $('#kListTitle').textContent = F.tab === 'proses' ? 'Pengajuan yang sedang diproses' : 'Riwayat pengajuan';
    $('#kCount').textContent = `${rows.length} pengajuan`;
    $('#kTbody').innerHTML = rows.length ? rows.map(x => `<tr>
      <td class="fw-semibold text-nowrap">${x.id}</td>
      <td class="text-nowrap">${fd(x.at)}</td>
      <td><div class="fw-semibold">${esc(T.nama)}</div><div class="small text-secondary">${esc(T.divisi)}</div></td>
      <td class="small" style="max-width:320px">${esc(x.alasan.length > 90 ? x.alasan.slice(0, 90) + '...' : x.alasan)}</td>
      <td>${stBadge(x)}${x.sp ? `<div class="small text-secondary mt-1">${esc(x.sp.no)}</div>` : ''}</td>
      <td class="text-end"><a href="${H('detail-' + x.id)}" class="btn btn-sm btn-outline-dark">Lihat detail</a></td>
    </tr>`).join('') : `<tr><td colspan="6" class="text-center text-secondary py-4">${F.tab === 'proses' ? 'Tidak ada pengajuan yang sedang diproses.' : 'Belum ada riwayat pengajuan.'}</td></tr>`;
  }

  const NOTE = {
    kepala: ['warning', 'hourglass-split', 'Pengajuan sudah terkirim. Sistem mengirim WhatsApp ke Kepala Leap. Anda hanya menunggu keputusan.'],
    terbit: ['info', 'send-check', 'Kepala Leap menyetujui. Staff HRD akan menerbitkan SP. Anda akan diberi tahu setelah terbit.'],
    selesai: ['dark', 'shield-exclamation', 'SP sudah diterbitkan dan tampil di tab Warning Letter Kadiv HRD. Halaman ini hanya bisa dibaca.'],
    ditolak: ['secondary', 'x-circle', 'Kepala Leap tidak menyetujui. Pengajuan selesai dan tidak bisa diubah. Anda boleh membuat pengajuan baru jika ada bukti tambahan.']
  };
  function panelHasil(x) {
    if (x.st === 'kepala') return `<div class="card card-secondary card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Kepala Leap</h3></div><div class="card-body text-secondary">Belum ada keputusan.</div></div>`;
    const k = x.kep;
    const keputusan = `<div class="card card-${k.hasil === 'ya' ? 'success' : 'danger'} card-outline mb-0"><div class="card-header"><h3 class="card-title">Keputusan Kepala Leap</h3></div><div class="card-body">
      ${kv([['Hasil', k.hasil === 'ya' ? badge('Disetujui', 'success') : badge('Tidak disetujui', 'secondary')], ['Tanggal', ft(k.at)], ['Catatan', esc(k.catatan || '-')]])}</div></div>`;
    if (!x.sp) return keputusan;
    const sisa = P.dayDiff(x.sp.akhir, nowISO().slice(0, 10));
    return keputusan + `<div class="card card-dark card-outline mb-0"><div class="card-header"><h3 class="card-title">SP yang diterbitkan</h3></div><div class="card-body">
      ${kv([['Nomor surat', esc(x.sp.no)], ['Tingkat', katBadge(x.sp.kat)], ['Perihal', esc(x.sp.perihal)], ['Diterbitkan', `${fd(x.sp.terbit)} oleh ${esc(x.sp.by)}`],
        ['Masa berlaku', `${fd(x.sp.mulai)} s.d. ${fd(x.sp.akhir)}<div class="small text-secondary">${sisa >= 0 ? `sisa ${sisa} hari` : `berakhir ${-sisa} hari lalu`}</div>`]])}
      <div class="form-text mt-2">Masa berlaku ${P.MASA_BULAN} bulan dihitung otomatis oleh sistem.</div></div></div>`;
  }
  function renderDetail(id) {
    const x = P.get(id), root = $('#kDetail');
    if (!x) { root.innerHTML = `<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="${H('proses')}">Kembali ke daftar</a></div>`; return; }
    const bn = NOTE[x.st], g = P.group(x);
    const baru = x.st === 'ditolak' ? `<a href="${H('baru-' + x.id)}" class="btn btn-sm btn-primary ms-auto"><i class="bi bi-plus-lg me-1"></i>Buat pengajuan baru dari ini</a>` : '';
    const demo = x.st === 'kepala' ? `<div class="card card-secondary card-outline mt-4"><div class="card-header"><h3 class="card-title">Simulasi keputusan Kepala Leap (hanya untuk demo)</h3></div><div class="card-body">
        <div class="small text-secondary mb-2">Di sistem asli keputusan dibuat Kepala Leap. Kadiv Lain tidak punya tombol ini.</div>
        <textarea id="kSimCat" class="form-control mb-2" rows="2" placeholder="Catatan Kepala Leap (wajib jika tidak disetujui)"></textarea>
        <button type="button" class="btn btn-sm btn-success me-1" data-sim="setuju">Setujui</button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-sim="tolak">Tidak disetujui</button></div></div>`
      : x.st === 'terbit' ? `<div class="card card-secondary card-outline mt-4"><div class="card-header"><h3 class="card-title">Simulasi Staff HRD menerbitkan SP (hanya untuk demo)</h3></div><div class="card-body">
        <div class="small text-secondary mb-2">Di sistem asli Staff HRD menginput nomor dan kategori di B-10. Masa berlaku dihitung sistem.</div>
        <div class="row g-2 mb-2"><div class="col-md-7"><input id="kSimNo" class="form-control form-control-sm" placeholder="Nomor surat, mis. SP1/021/HRD/XII/2026"></div>
          <div class="col-md-5"><select id="kSimKat" class="form-select form-select-sm">${Object.keys(P.KAT).map(k => `<option${k === (x.usul || 'SP1') ? ' selected' : ''}>${k}</option>`).join('')}</select></div></div>
        <button type="button" class="btn btn-sm btn-dark" data-sim="terbit">Terbitkan SP</button></div></div>` : '';
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="${H(g)}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">SP untuk ${esc(T.nama)}</span> ${stBadge(x)} <span class="small text-secondary">${x.id}</span>${baru}</div>
      <div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Data pengajuan</h3></div><div class="card-body">
            ${kv([['Pengaju', `${esc(x.pengaju)}<div class="small text-secondary">Kadiv ${esc(ME.divisi)}</div>`], ['Target SP', `${esc(T.nama)}<div class="small text-secondary">${esc(T.divisi)}</div>`],
              ['Diajukan', ft(x.at)], ['Diminta Kepala Leap', fd(x.reqTgl)], ['Usulan tingkat', x.usul ? katBadge(x.usul) : '<span class="text-secondary">Tidak mengusulkan</span>']])}
            <div class="form-text mt-2">Usulan tidak mengikat. Kategori ditetapkan Staff HRD.</div></div></div>
          <div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Riwayat</h3></div><div class="card-body"><ul class="tl">${x.hist.slice().reverse().map(([t, s]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(s)}</li>`).join('')}</ul></div></div>
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Pelanggaran &amp; bukti</h3></div><div class="card-body">
            ${kv([['Alasan pelanggaran', `<span style="white-space:pre-wrap">${esc(x.alasan)}</span>`], ['Bukti', linkList(x.bukti)]])}</div></div>
          ${panelHasil(x)}
        </div>
      </div>${demo}`;
  }

  function renderForm(src) {
    const v = src ? { reqTgl: '', usul: src.usul, alasan: src.alasan, bukti: src.bukti } : { reqTgl: '', usul: '', alasan: '', bukti: [] };
    const jalan = P.counts().proses, today = nowISO().slice(0, 10), back = src ? H('detail-' + src.id) : H('proses');
    $('#kForm').innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="${back}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${src ? `Pengajuan baru (dari ${src.id})` : 'Buat pengajuan SP untuk Kadiv HRD'}</span></div>
      <div class="alert alert-secondary d-flex gap-2"><i class="bi bi-info-circle fs-5"></i><div><b>Kasus khusus.</b> Form ini hanya dipakai jika Kepala Leap meminta Anda mengajukan SP untuk ${esc(T.nama)}. Keputusan ada di Kepala Leap, bukan Kadiv HRD. Pengajuan ini tidak terlihat oleh ${esc(T.nama)} sebelum diputuskan.</div></div>
      ${jalan ? `<div class="alert alert-warning"><i class="bi bi-exclamation-triangle me-2"></i>Masih ada ${jalan} pengajuan yang sedang diproses. Pastikan ini bukan pengajuan ganda.</div>` : ''}
      <div class="row g-4">
        <div class="col-lg-4"><div class="card card-dark card-outline h-100 mb-0"><div class="card-header"><h3 class="card-title">Target &amp; pengaju</h3></div><div class="card-body">
          ${kv([['Target SP', `${esc(T.nama)}<div class="small text-secondary">${esc(T.jabatan)} · ${esc(T.divisi)}</div>`], ['Pengaju', esc(ME.nama)], ['Divisi', esc(ME.divisi)], ['Tanggal', fd(today)]])}
          <div class="form-text mt-3">Target dikunci dan tidak bisa diganti.</div></div></div></div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          <div class="card card-warning card-outline mb-0"><div class="card-header"><h3 class="card-title">Dasar permintaan</h3></div><div class="card-body">
            <label class="form-label small fw-semibold" for="kTgl">Tanggal Kepala Leap meminta</label>
            <input id="kTgl" type="date" class="form-control mb-1" max="${today}" value="${esc(v.reqTgl)}">
            <div class="form-text mb-3">Permintaan dilakukan di luar sistem, jadi tanggal ini dicatat sebagai jejak audit.</div>
            <div class="form-check"><input class="form-check-input" type="checkbox" id="kKonfirm"><label class="form-check-label" for="kKonfirm">Saya mengajukan ini atas permintaan Kepala Leap</label></div></div></div>
          <div class="card card-danger card-outline mb-0"><div class="card-header"><h3 class="card-title">Pelanggaran &amp; bukti</h3></div><div class="card-body">
            <label class="form-label small fw-semibold" for="kAlasan">Alasan pelanggaran</label>
            <textarea id="kAlasan" class="form-control mb-3" rows="4" placeholder="Jelaskan pelanggaran: apa, kapan, dan dampaknya.">${esc(v.alasan)}</textarea>
            <label class="form-label small fw-semibold" for="kBukti">Tautan Google Drive bukti</label>
            <textarea id="kBukti" class="form-control mb-1" rows="3" placeholder="Satu tautan per baris, mis. https://drive.google.com/...">${esc(v.bukti.join('\n'))}</textarea>
            <div class="form-text mb-3">Wajib minimal satu. Hanya tautan https dari Google Drive / Docs. Pastikan akses dibuka untuk Kepala Leap.</div>
            <label class="form-label small fw-semibold" for="kUsul">Usulan tingkat SP <span class="text-secondary fw-normal">(opsional, tidak mengikat)</span></label>
            <select id="kUsul" class="form-select">${Object.keys(P.TINGKAT).map(k => `<option value="${k}"${v.usul === k ? ' selected' : ''}>${P.TINGKAT[k]}</option>`).join('')}</select></div></div>
        </div>
      </div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4">
        <span class="small text-secondary"><i class="bi bi-whatsapp me-1"></i>Setelah dikirim, Kepala Leap diberi tahu lewat WhatsApp.</span>
        <span><a href="${back}" class="btn btn-outline-secondary me-2">Batal</a>
        <button type="button" class="btn btn-primary" id="kBtnKirim"><i class="bi bi-send me-1"></i>Kirim pengajuan</button></span></div>`;
  }

  function submit() {
    const tgl = $('#kTgl').value, alasan = $('#kAlasan').value.trim(), bukti = lines($('#kBukti').value), usul = $('#kUsul').value;
    const bad = (sel, msg) => { if (sel) $(sel).classList.add('is-invalid'); return toast(msg, 'danger'); };
    if (!tgl) return bad('#kTgl', 'Isi tanggal permintaan Kepala Leap');
    if (tgl > nowISO().slice(0, 10)) return bad('#kTgl', 'Tanggal permintaan tidak boleh di masa depan');
    if (!$('#kKonfirm').checked) return toast('Centang konfirmasi permintaan Kepala Leap', 'danger');
    if (alasan.length < 20) return bad('#kAlasan', 'Tulis alasan pelanggaran minimal 20 karakter');
    if (!bukti.length) return bad('#kBukti', 'Lampirkan minimal satu tautan bukti');
    if (bukti.some(u => !/^https:\/\/(drive|docs)\.google\.com\//i.test(u))) return bad('#kBukti', 'Tautan harus https dari drive.google.com atau docs.google.com');
    const x = { id: P.nextId(), pengaju: ME.nama, at: nowISO(), reqTgl: tgl, usul, alasan, bukti, st: 'kepala', kep: null, sp: null, hist: [] };
    P.log(x, `${ME.nama} mengajukan warning letter untuk ${T.nama} dengan bukti link Drive`);
    P.log(x, 'Sistem mengirim notifikasi WhatsApp ke Kepala Leap');
    P.add(x);
    toast('Pengajuan terkirim. Kepala Leap diberi tahu lewat WhatsApp', 'success');
    location.hash = H('detail-' + x.id);
  }

  function simulate(a) {
    const id = curId(), x = P.get(id); if (!x) return;
    if (a === 'setuju' || a === 'tolak') {
      if (x.st !== 'kepala') return;
      const cat = $('#kSimCat') ? $('#kSimCat').value.trim() : '';
      if (a === 'tolak' && cat.length < 5) return toast('Isi catatan jika tidak disetujui', 'danger');
      const ya = a === 'setuju';
      x.st = ya ? 'terbit' : 'ditolak'; x.kep = { hasil: ya ? 'ya' : 'tidak', at: nowISO(), catatan: cat };
      P.log(x, ya ? 'Kepala Leap meninjau bukti dan menyetujui penerbitan SP. Staff HRD diminta menerbitkan' : `Kepala Leap tidak menyetujui penerbitan SP${cat ? ': ' + cat : ''}`);
      notify('kadiv', ya ? 'check2-circle' : 'x-circle', ya ? 'success' : 'secondary', ya ? 'Kepala Leap menyetujui SP Kadiv HRD' : 'Kepala Leap tidak menyetujui SP Kadiv HRD', `${x.id} · menunggu ${ya ? 'Staff HRD menerbitkan' : 'tindak lanjut Anda (opsional)'}`, `kadiv/D05.html#kadivhrd/detail-${x.id}`);
      if (ya) notify('staff-hrd', 'send-check', 'primary', 'Terbitkan SP untuk Kadiv HRD', `${x.id} · disetujui Kepala Leap, atas pengajuan ${x.pengaju}`, 'staff-hrd/B10.html');
      toast(ya ? 'Disetujui (simulasi)' : 'Tidak disetujui (simulasi)', ya ? 'success' : 'secondary');
    } else if (a === 'terbit') {
      if (x.st !== 'terbit') return;
      const no = $('#kSimNo').value.trim(), kat = $('#kSimKat').value;
      if (!no) { $('#kSimNo').classList.add('is-invalid'); return toast('Isi nomor surat', 'danger'); }
      if (P.all().some(o => o.sp && o.sp.no.toLowerCase() === no.toLowerCase())) return toast('Nomor surat sudah dipakai', 'danger');
      const t = nowISO().slice(0, 10);
      x.sp = { no, kat, perihal: P.KAT[kat].perihal, terbit: t, mulai: t, akhir: P.addMonths(t, P.MASA_BULAN), by: 'Staff HRD', at: nowISO() };
      x.st = 'selesai';
      P.log(x, `Staff HRD menerbitkan ${no} (${kat}). Sistem menghitung masa berlaku ${fd(x.sp.mulai)} s.d. ${fd(x.sp.akhir)} dan menyimpan histori`);
      notify('kadiv', 'shield-exclamation', 'success', 'SP untuk Kadiv HRD diterbitkan', `${no} · ${kat}`, `kadiv/D05.html#kadivhrd/detail-${x.id}`);
      toast('SP diterbitkan (simulasi)', 'success');
    }
    P.save(); renderDetail(id); window.scrollTo(0, 0);
    if (window.SpPage) window.SpPage.refreshBadges();
  }

  function route(sub) {
    const d = sub.match(/^detail-(PSK-\d+)$/), b = sub.match(/^baru-(PSK-\d+)$/);
    const id = d && P.get(d[1]) ? d[1] : '';
    const src = b && P.get(b[1]) && P.get(b[1]).st === 'ditolak' ? P.get(b[1]) : null;
    const isForm = sub === 'baru' || !!src;
    const pane = id ? 'detail' : isForm ? 'form' : 'daftar';
    if (TABS.includes(sub)) F.tab = sub; else if (id) F.tab = P.group(P.get(id)); else F.tab = F.tab || 'proses';
    $$('#secKadiv [data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== pane));
    $$('#kTabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (isForm ? 'baru' : F.tab)));
    if (pane === 'detail') renderDetail(id); else if (pane === 'form') renderForm(src); else renderList();
  }
  function init() {
    $('#kDetail').addEventListener('click', e => { const s = e.target.closest('[data-sim]'); if (s) simulate(s.dataset.sim); });
    $('#kDetail').addEventListener('input', e => e.target.classList.remove('is-invalid'));
    $('#kForm').addEventListener('click', e => { if (e.target.closest('#kBtnKirim')) submit(); });
    $('#kForm').addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('storage', e => { if (e.key === 'leap_kadiv_d09_v1' && window.SpPage) window.SpPage.route(); });
  }
  window.SpPageKadivHrd = { init, route, proses: () => P.counts().proses };
})();

/* ===================================================================
   ROUTER UTAMA + PEMILIH BAGIAN
   =================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const A = window.SpPageAjukan, D = window.SpPageDiskusi, KH = window.SpPageKadivHrd, S = window.SpStore;
  const SEC = {
    ajukan: { id: '#secAjukan', mod: A, c: '#0d6efd', ic: 'envelope-plus', t: 'Ajukan SP karyawan divisi Anda', d: 'Ajukan surat peringatan atau surat keberatan beserta bukti. Penerbitan dan keputusan ada di HR.' },
    diskusi: { id: '#secDiskusi', mod: D, c: '#e0a800', ic: 'chat-square-text', t: 'Diskusi SP yang ditolak karyawan', d: 'Beri masukan untuk diskusi internal. Keputusan akhir ada di Kepala Leap.' },
    kadivhrd: { id: '#secKadiv', mod: KH, c: '#343a40', ic: 'shield-exclamation', t: 'SP untuk Kadiv HRD (kasus khusus)', d: 'Hanya dipakai jika Kepala Leap meminta. Keputusan di Kepala Leap, penerbitan oleh Staff HRD.' }
  };

  function refreshBadges() {
    const n = D ? D.perlu() : 0, k = KH ? KH.proses() : 0;
    $('#bdgDiskusi').textContent = n; $('#bdgDiskusi').classList.toggle('d-none', !n);
    $('#bdgKadiv').textContent = k; $('#bdgKadiv').classList.toggle('d-none', !k);
    if (window.setNavBadge) window.setNavBadge('D05.html', n);   // satu menu "Warning Letter": badge = SP ditolak yang menunggu masukan
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)), i = h.indexOf('/');
    const key = i < 0 ? h : h.slice(0, i), sub = i < 0 ? '' : h.slice(i + 1);
    const sec = SEC[key] && SEC[key].mod ? key : 'ajukan';
    Object.keys(SEC).forEach(k => { $(SEC[k].id).classList.toggle('d-none', k !== sec); });
    document.querySelectorAll('[data-sectab]').forEach(a => a.classList.toggle('active', a.dataset.sectab === sec));
    const b = $('#secBanner'), s = SEC[sec];
    b.style.setProperty('--c', s.c); b.querySelector('i').className = 'bi bi-' + s.ic;
    b.querySelector('b').textContent = s.t; b.querySelector('span').textContent = s.d;
    s.mod.route(key === sec ? sub : '');
    refreshBadges();
    window.scrollTo(0, 0);
  }

  const ready = fn => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());
  ready(() => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });

    // Pemilih divisi (prototipe): satu pemilih untuk semua bagian
    const sel = $('#simDiv'), div = A.getDiv();
    sel.innerHTML = A.divisions().map(d => `<option${d === div ? ' selected' : ''}>${d}</option>`).join('');
    $('#divName').textContent = div;
    if (S) S.setDivisi(div);
    sel.addEventListener('change', () => {
      A.setDiv(sel.value); if (S) S.setDivisi(sel.value);
      $('#divName').textContent = sel.value; route();
    });

    [A, D, KH].forEach(m => { if (m) m.init(); });
    window.addEventListener('hashchange', route);
    window.SpPage = { route, refreshBadges };
    route();
  });
})();