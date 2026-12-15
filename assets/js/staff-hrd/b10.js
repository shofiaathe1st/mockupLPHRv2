/* =========================================================
   B-10 Performance & Surat Peringatan - Staff HRD (AdminLTE 4)
   Mengikuti flowchart B-10 (lane Staff HRD) + notula:
     SP:
       1. Kadiv Lain mengajukan warning letter + bukti (link Drive). Sistem kirim notifikasi WA + LP ke Staff HRD & Kadiv HRD
       2. Staff HRD menerima notifikasi (WA + LP). Kadiv HRD meninjau bukti, diskusi internal, memutuskan penerbitan
       3. Disetujui -> Staff HRD input nomor surat + pilih kategori (SP1 / SP2 / SP3; boleh langsung SP3 untuk pelanggaran berat)
          Freelance tidak memakai SP: Surat Keberatan / Penghentian Kontrak
       4. Kadiv HRD menetapkan masa berlaku sesuai kategori (usulan notula: 6 bulan). Sistem simpan histori,
          surat tampil di tab Warning Letter karyawan
       5. Karyawan terima / tolak (alasan tertulis). Tolak -> WA + LP ke Kadiv Lain, Kadiv HRD memberi masukan di diskusi internal,
          berita acara dicatat sistem di histori SP, lalu Kepala Leap memutuskan SP berlaku atau dibatalkan
     Staff HRD hanya: menerima notifikasi, menginput nomor surat, dan memilih kategori. Langkah role lain
     (Kadiv HRD, karyawan, Kepala Leap, berita acara oleh sistem) hanya tampil sebagai status, tanpa tombol aksi.
     KPI tidak punya lane Staff HRD di flowchart, jadi tidak ada di halaman ini.
     Notifikasi dikirim lewat WA dan LP (bel notifikasi).
   Semua data di bawah = CONTOH. Ganti SEED / EMP dengan data asli (API).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const clone = o => JSON.parse(JSON.stringify(o));
  const r1 = n => Math.round(n * 10) / 10;
  const num = n => (n == null ? '-' : String(r1(n)).replace('.', ','));
  const ME = 'Coba Akun';        // Staff HRD yang login (ambil dari akun)
  const KADIV = 'Kadiv HRD';
  const KEPALA = 'Kepala Leap';
  const TODAY = '2026-12-04';    // sama dengan B08 / B09; ganti dengan tanggal sistem
  const stamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`;
  const dd = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  function addMonths(d, n) {
    const [y, m, t] = d.split('-').map(Number), x = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
    x.setUTCDate(Math.min(t, last));
    return x.toISOString().slice(0, 10);
  }

  // ---------------- DATA CONTOH [API] ----------------
  const DIV = ['Business Development', 'Finance', 'General Affair', 'Human Resource Department', 'Pendidikan'];
  const KADIV_OF = { 'Business Development': 'Joy', Finance: 'Nayeon', 'General Affair': 'Irene', 'Human Resource Department': KADIV, Pendidikan: 'Momo' };
  // s = status kerja. Freelance tidak memakai skema SP.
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
    E13: { n: 'Yeji Hartono', d: 'Pendidikan', s: 'Freelance' }
  };

  const KAT = {
    SP1: { c: 'warning', lv: 1, perihal: 'Surat Peringatan Pertama (SP1)' },
    SP2: { c: 'danger', lv: 2, perihal: 'Surat Peringatan Kedua (SP2)' },
    SP3: { c: 'dark', lv: 3, perihal: 'Surat Peringatan Ketiga (SP3)' },
    'Surat Keberatan': { c: 'info', lv: 0, perihal: 'Surat Keberatan atas Pelanggaran' },
    'Penghentian Kontrak': { c: 'secondary', lv: 0, perihal: 'Surat Penghentian Kontrak' }
  };
  const KAT_BY = { SP: ['SP1', 'SP2', 'SP3'], SKPK: ['Surat Keberatan', 'Penghentian Kontrak'] };
  const JENIS_L = { SP: 'Surat Peringatan (SP)', SKPK: 'Surat Keberatan / Penghentian Kontrak' };
  const JENIS_S = { SP: 'SP', SKPK: 'Keberatan / Penghentian' };
  const ST = {
    kadiv: ['Menunggu keputusan Kadiv HRD', 'secondary'],
    tolak_kadiv: ['Tidak disetujui Kadiv HRD', 'dark'],
    terbitkan: ['Perlu diterbitkan', 'primary'],
    masa: ['Menunggu masa berlaku (Kadiv HRD)', 'secondary'],
    resp: ['Menunggu respon karyawan', 'info'],
    diskusi: ['Ditolak karyawan, diskusi internal', 'warning'],
    kepala: ['Menunggu keputusan Kepala Leap', 'secondary'],
    berlaku: ['Berlaku', 'success'],
    batal: ['Dibatalkan', 'dark']
  };
  const WAIT = ['kadiv', 'masa', 'resp', 'diskusi', 'kepala'];
  const CH = 'WA + LP'; // saluran notifikasi

  function mkHist(r) {
    const t = r.t || {}, h = [
      [r.at, `${r.kadiv} (Kadiv) mengajukan ${r.jenis === 'SP' ? 'warning letter' : 'surat keberatan / penghentian kontrak'} dengan bukti link Drive`],
      [r.at, `Sistem mengirim notifikasi (${CH}) ke Staff HRD dan Kadiv HRD`]
    ];
    if (t.kh) h.push([t.kh, r.kh === 'ya' ? `${KADIV} meninjau bukti dan diskusi internal: penerbitan disetujui` : `${KADIV} tidak menyetujui penerbitan: ${r.khAlasan}`]);
    if (t.doc) h.push([t.doc, `Staff HRD menginput nomor ${r.no} dan memilih kategori ${r.kat}`]);
    if (t.masa) h.push([t.masa, `${KADIV} menetapkan masa berlaku ${fd(r.mulai)} s.d. ${fd(r.akhir)}. Surat tampil di tab Warning Letter karyawan`]);
    if (t.resp) h.push([t.resp, r.resp.hasil === 'diterima' ? 'Karyawan menerima surat' : `Karyawan menolak surat: ${r.resp.alasan}`]);
    if (t.ba) h.push([t.ba, `Berita acara diskusi internal tercatat di histori SP (${r.ba.nama})`]);
    if (t.kep) h.push([t.kep, r.kep === 'ya' ? `${KEPALA} memutuskan surat berlaku. Karyawan dan Kadiv diberi tahu` : `${KEPALA} membatalkan surat. Karyawan dan Kadiv diberi tahu`]);
    return h;
  }
  const R = o => {
    const r = Object.assign({ kh: '', khAlasan: '', no: '', kat: '', perihal: '', terbit: '', mulai: '', akhir: '', resp: null, ba: null, kep: '', t: {} }, o);
    r.hist = mkHist(r);
    return r;
  };
  const DRV = n => `https://drive.google.com/drive/folders/bukti-psp-${n}`;
  const SEED = [
    R({ id: 'PSP-0001', emp: 'E03', jenis: 'SP', kadiv: 'Joy', alasan: 'Tidak hadir tanpa kabar 3 hari berturut-turut (1-3 Des) dan tidak membalas pesan atasan.', drive: DRV('0001'), at: '2026-12-04T09:15', st: 'kadiv' }),
    R({ id: 'PSP-0002', emp: 'E02', jenis: 'SP', kadiv: 'Nayeon', alasan: 'Terlambat lebih dari 15 menit sebanyak 9 kali dalam 3 minggu terakhir meski sudah ditegur.', drive: DRV('0002'), at: '2026-11-30T10:20', st: 'terbitkan', kh: 'ya', t: { kh: '2026-12-02T14:00' } }),
    R({ id: 'PSP-0003', emp: 'E11', jenis: 'SP', kadiv: 'Irene', alasan: 'Paket klien hilang karena serah-terima tidak sesuai SOP.', drive: DRV('0003'), at: '2026-11-27T11:00', st: 'masa', kh: 'ya', no: 'SP1/014/HRD/XII/2026', kat: 'SP1', perihal: KAT.SP1.perihal, terbit: '2026-12-03', t: { kh: '2026-11-30T10:00', doc: '2026-12-03T09:30' } }),
    R({ id: 'PSP-0004', emp: 'E07', jenis: 'SP', kadiv: 'Momo', alasan: 'Membagikan materi ujian ke peserta sebelum jadwal yang ditentukan.', drive: DRV('0004'), at: '2026-11-20T09:00', st: 'diskusi', kh: 'ya', no: 'SP2/013/HRD/XI/2026', kat: 'SP2', perihal: KAT.SP2.perihal, terbit: '2026-11-24', mulai: '2026-11-24', akhir: '2027-05-24', resp: { hasil: 'ditolak', at: '2026-11-26T10:30', alasan: 'Materi tersebut sudah menjadi bahan latihan terbuka dan tidak ada aturan tertulis yang dilanggar.' }, t: { kh: '2026-11-22T10:00', doc: '2026-11-23T11:00', masa: '2026-11-24T09:00', resp: '2026-11-26T10:30' } }),
    R({ id: 'PSP-0005', emp: 'E13', jenis: 'SKPK', kadiv: 'Momo', alasan: 'Tidak hadir pada 2 sesi mengajar tanpa pemberitahuan.', drive: DRV('0005'), at: '2026-12-02T13:40', st: 'terbitkan', kh: 'ya', t: { kh: '2026-12-03T10:00' } }),
    R({ id: 'PSP-0006', emp: 'E02', jenis: 'SP', kadiv: 'Nayeon', alasan: 'Selisih kas kecil tidak dilaporkan dalam 2 hari kerja.', drive: DRV('0006'), at: '2026-09-08T10:00', st: 'berlaku', kh: 'ya', no: 'SP1/009/HRD/IX/2026', kat: 'SP1', perihal: KAT.SP1.perihal, terbit: '2026-09-15', mulai: '2026-09-15', akhir: '2027-03-15', resp: { hasil: 'diterima', at: '2026-09-16T08:30', alasan: '' }, t: { kh: '2026-09-12T10:00', doc: '2026-09-14T09:00', masa: '2026-09-15T09:00', resp: '2026-09-16T08:30' } }),
    R({ id: 'PSP-0007', emp: 'E07', jenis: 'SP', kadiv: 'Momo', alasan: 'Meninggalkan kelas sebelum waktu selesai tanpa izin.', drive: DRV('0007'), at: '2026-06-10T09:30', st: 'berlaku', kh: 'ya', no: 'SP1/006/HRD/VI/2026', kat: 'SP1', perihal: KAT.SP1.perihal, terbit: '2026-06-18', mulai: '2026-06-18', akhir: '2026-12-18', resp: { hasil: 'diterima', at: '2026-06-19T09:00', alasan: '' }, t: { kh: '2026-06-15T10:00', doc: '2026-06-17T09:00', masa: '2026-06-18T09:00', resp: '2026-06-19T09:00' } }),
    R({ id: 'PSP-0008', emp: 'E11', jenis: 'SP', kadiv: 'Irene', alasan: 'Kendaraan operasional dipakai di luar keperluan kantor.', drive: DRV('0008'), at: '2026-02-24T09:00', st: 'berlaku', kh: 'ya', no: 'SP1/003/HRD/III/2026', kat: 'SP1', perihal: KAT.SP1.perihal, terbit: '2026-03-02', mulai: '2026-03-02', akhir: '2026-09-02', resp: { hasil: 'diterima', at: '2026-03-03T09:00', alasan: '' }, t: { kh: '2026-02-27T10:00', doc: '2026-03-01T09:00', masa: '2026-03-02T09:00', resp: '2026-03-03T09:00' } }),
    R({ id: 'PSP-0009', emp: 'E05', jenis: 'SP', kadiv: 'Joy', alasan: 'Terlambat 3 kali dalam seminggu.', drive: DRV('0009'), at: '2026-11-09T09:00', st: 'tolak_kadiv', kh: 'tidak', khAlasan: 'Cukup teguran lisan dan pantau 2 minggu ke depan.', t: { kh: '2026-11-10T11:00' } }),
    R({ id: 'PSP-0010', emp: 'E12', jenis: 'SP', kadiv: 'Irene', alasan: 'Menolak penugasan lembur yang sudah disepakati.', drive: DRV('0010'), at: '2026-09-28T09:00', st: 'batal', kh: 'ya', no: 'SP1/011/HRD/X/2026', kat: 'SP1', perihal: KAT.SP1.perihal, terbit: '2026-10-05', mulai: '2026-10-05', akhir: '2027-04-05', resp: { hasil: 'ditolak', at: '2026-10-06T09:00', alasan: 'Penugasan lembur belum disetujui tertulis oleh saya.' }, ba: { nama: 'BA_diskusi_PSP-0010.pdf', ringkas: 'Penugasan lembur ternyata belum ada persetujuan tertulis. Kadiv HRD menyarankan SP dibatalkan.', at: '2026-10-09T15:00', by: 'Sistem' }, kep: 'tidak', t: { kh: '2026-10-02T10:00', doc: '2026-10-04T09:00', masa: '2026-10-05T09:00', resp: '2026-10-06T09:00', ba: '2026-10-09T15:00', kep: '2026-10-12T10:00' } })
  ];

  // ---------------- STATE (localStorage, opsional) ----------------
  const KEY = 'leap_b10_v1';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!S || !S.req) S = { req: clone(SEED) };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };
  const reqOf = id => S.req.find(r => r.id === id);

  const notify = (ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ id: `${ic}-${Date.now()}`, ic, c, t, d: `${d} · via ${CH}`, w: stamp(), h }); };
  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
  }

  // ---------------- TURUNAN ----------------
  const needs = r => r.st === 'terbitkan';
  const isAktif = r => r.st === 'berlaku' && !!r.akhir && r.akhir >= TODAY;
  const sisa = r => (r.akhir ? dd(TODAY, r.akhir) : null);
  function statusOf(r) {
    if (r.st === 'berlaku' && r.akhir) return r.akhir < TODAY ? ['Kadaluarsa', 'secondary'] : ['Aktif', 'success'];
    return ST[r.st];
  }
  const spAktif = emp => S.req.filter(r => r.emp === emp && r.jenis === 'SP' && isAktif(r)).sort((a, b) => KAT[b.kat].lv - KAT[a.kat].lv)[0];
  const saranOf = emp => { const a = spAktif(emp); return `SP${Math.min(3, (a ? KAT[a.kat].lv : 0) + 1)}`; };
  function nextNo(kat) {
    const mx = Math.max(0, ...S.req.map(r => { const m = /\/(\d{3})\//.exec(r.no || ''); return m ? +m[1] : 0; }));
    return `${kat === 'Surat Keberatan' ? 'SK' : kat === 'Penghentian Kontrak' ? 'PK' : kat}/${String(mx + 1).padStart(3, '0')}/HRD/${ROM[+TODAY.slice(5, 7) - 1]}/${TODAY.slice(0, 4)}`;
  }
  function badges() {
    const n = S.req.filter(needs).length;
    if (window.setNavBadge) window.setNavBadge('B10.html', n);
    const tb = $('#tabPengBadge'); if (tb) { tb.textContent = n; tb.classList.toggle('d-none', !n); }
  }
  const info = (t, i, c, n, k, on) => `<div class="col-6 col-xl-3"><a href="#" class="info-box mb-0 text-reset text-decoration-none ${on ? 'active-filter' : ''}" data-box="${k}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;
  const card = (c, t, body, tools = '') => `<div class="card card-${c} card-outline mb-0"><div class="card-header"><h3 class="card-title">${t}</h3>${tools ? `<div class="card-tools">${tools}</div>` : ''}</div><div class="card-body">${body}</div></div>`;
  const katBadge = k => (k ? `<span class="badge rounded-pill text-bg-${KAT[k].c}">${esc(k)}</span>` : '<span class="text-secondary">-</span>');
  const stBadge = r => { const [t, c] = statusOf(r); return `<span class="badge rounded-pill text-bg-${c}">${t}</span>`; };
  const optDiv = el => { $(el).innerHTML = '<option value="">Semua divisi</option>' + DIV.map(d => `<option>${esc(d)}</option>`).join(''); };

  // ---------------- TAB 1: PENGAJUAN ----------------
  const PF = { q: '', jenis: '', st: '', div: '', box: '' };
  function renderPengajuan() {
    badges();
    const all = S.req, cnt = f => all.filter(f).length;
    $('#pBoxes').innerHTML = info('Perlu diterbitkan', 'send-check', 'primary', cnt(r => r.st === 'terbitkan'), 'terbitkan', PF.box === 'terbitkan')
      + info('Diproses pihak lain', 'hourglass-split', 'secondary', cnt(r => WAIT.includes(r.st)), 'wait', PF.box === 'wait')
      + info('Semua pengajuan', 'inboxes', 'info', all.length, '', !PF.box);
    const q = PF.q.toLowerCase();
    const rows = all.filter(r => {
      const e = EMP[r.emp];
      return (!q || (e.n + ' ' + e.d + ' ' + r.id + ' ' + r.no).toLowerCase().includes(q)) && (!PF.jenis || r.jenis === PF.jenis) && (!PF.st || r.st === PF.st)
        && (!PF.div || e.d === PF.div) && (!PF.box || (PF.box === 'wait' ? WAIT.includes(r.st) : r.st === PF.box));
    }).sort((a, b) => (needs(b) ? 1 : 0) - (needs(a) ? 1 : 0) || b.at.localeCompare(a.at));
    $('#pCount').textContent = `${rows.length} dari ${all.length} pengajuan`;
    $('#pBody').innerHTML = rows.length ? rows.map(r => {
      const e = EMP[r.emp], btn = r.st === 'terbitkan' ? ['btn-primary', 'Terbitkan'] : ['btn-outline-primary', 'Detail'];
      return `<tr><td class="text-nowrap">${r.id}</td>
        <td><div class="fw-semibold">${esc(e.n)}</div><div class="small text-secondary">${esc(e.d)} · ${e.s}</div></td>
        <td><span class="badge rounded-pill text-bg-${r.jenis === 'SP' ? 'primary' : 'info'}">${JENIS_S[r.jenis]}</span>${r.kat ? `<div class="mt-1">${katBadge(r.kat)}</div>` : ''}</td>
        <td>${esc(r.kadiv)}<div class="small text-secondary">Kadiv</div></td>
        <td class="text-nowrap">${fd(r.at)}</td><td>${stBadge(r)}</td>
        <td class="text-end"><a class="btn btn-sm ${btn[0]} text-nowrap" href="#detail-${r.id}">${btn[1]}</a></td></tr>`;
    }).join('') : '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada pengajuan yang cocok.</td></tr>';
  }

  // ---------------- DETAIL ----------------
  let curId = '';

  function formTerbit(r) {
    const e = EMP[r.emp], a = spAktif(r.emp), opts = KAT_BY[r.jenis], def = r.jenis === 'SP' ? saranOf(r.emp) : 'Surat Keberatan';
    let hint;
    if (r.jenis === 'SP') {
      hint = a
        ? `Karyawan masih punya <b>${a.kat}</b> aktif sampai ${fd(a.akhir)} (${esc(a.no)}). Pelanggaran baru sebelum masa berlaku habis memicu SP lanjutan, saran: <b>${saranOf(r.emp)}</b>.`
        : 'Tidak ada SP aktif, saran: <b>SP1</b>.';
      hint += ' Untuk pelanggaran berat, boleh langsung memilih SP3.';
    } else {
      hint = e.s === 'Freelance' ? 'Karyawan berstatus <b>Freelance</b>: penanganan pelanggaran tidak memakai SP, hanya Surat Keberatan atau Penghentian Kontrak.' : 'Pilih Surat Keberatan atau Penghentian Kontrak sesuai keputusan Kadiv HRD.';
    }
    return card('primary', 'Terbitkan surat', `
      <div class="alert alert-info small py-2"><i class="bi bi-lightbulb me-1"></i>${hint}</div>
      <div class="row g-3">
        <div class="col-md-5"><label class="form-label small fw-semibold" for="fNo">Nomor surat</label><input id="fNo" class="form-control" autocomplete="off" placeholder="mis. ${nextNo(def)}"></div>
        <div class="col-md-3"><label class="form-label small fw-semibold" for="fKat">Kategori</label><select id="fKat" class="form-select">${opts.map(k => `<option${k === def ? ' selected' : ''}>${k}</option>`).join('')}</select></div>
        <div class="col-md-4"><label class="form-label small fw-semibold" for="fPerihal">Perihal</label><input id="fPerihal" class="form-control" data-auto="1" value="${esc(KAT[def].perihal)}"></div>
      </div>
      <div class="alert alert-danger d-none mt-3 mb-0" id="fErr" role="alert"></div>
      <button type="button" class="btn btn-primary mt-3" data-act="terbitkan"><i class="bi bi-send me-1"></i>Simpan &amp; teruskan</button>
      <div class="form-text mt-2">Setelah disimpan, sistem mengirim notifikasi (${CH}) ke ${KADIV} untuk menetapkan masa berlaku. Surat baru tampil di tab Warning Letter karyawan setelah masa berlaku ditetapkan. Penghentian Kontrak langsung tampil tanpa masa berlaku.</div>`);
  }

  function suratInfo(r) {
    const s = sisa(r);
    return kv([
      ['Nomor surat', esc(r.no)], ['Kategori', katBadge(r.kat)], ['Perihal', esc(r.perihal)], ['Tanggal terbit', fd(r.terbit)],
      ['Masa berlaku', r.akhir ? `${fd(r.mulai)} s.d. ${fd(r.akhir)}${r.st === 'berlaku' ? (s >= 0 ? ` <span class="small text-secondary">(sisa ${s} hari)</span>` : ` <span class="small text-secondary">(berakhir ${-s} hari lalu)</span>`) : ''}` : (r.kat === 'Penghentian Kontrak' ? 'Tidak ada masa berlaku' : 'Belum ditetapkan')],
      ['Status', stBadge(r)]
    ]);
  }

  function stage(r) {
    if (r.st === 'kadiv') return card('secondary', 'Menunggu keputusan Kadiv HRD',
      `<p class="small mb-0">Staff HRD sudah menerima notifikasi pengajuan (${CH}). ${KADIV} meninjau bukti dan berdiskusi internal. Form nomor dan kategori surat baru muncul setelah penerbitan disetujui.</p>`);
    if (r.st === 'tolak_kadiv') return card('dark', 'Tidak disetujui Kadiv HRD', `<div class="small">${KADIV} memutuskan tidak menerbitkan surat.</div><div class="mt-2">Alasan: ${esc(r.khAlasan)}</div>`);
    if (r.st === 'terbitkan') return formTerbit(r);
    if (r.st === 'masa') return card('secondary', 'Menunggu penetapan masa berlaku', suratInfo(r)
      + `<div class="small text-secondary mt-2">${KADIV} menetapkan masa berlaku sesuai kategori. Setelah itu sistem menyimpan ke histori dan surat tampil di tab Warning Letter karyawan.</div>`);
    if (r.st === 'resp') return card('info', 'Menunggu respon karyawan', suratInfo(r) + '<div class="small text-secondary mt-2">Surat sudah tampil di tab Warning Letter karyawan. Karyawan memilih terima atau menolak dengan alasan tertulis.</div>');
    if (r.st === 'diskusi') return card('warning', 'Karyawan menolak: diskusi internal', `${suratInfo(r)}
      <div class="alert alert-warning small mt-3 mb-2"><b>Sanggahan karyawan</b> · ${ft(r.resp.at)}<br>${esc(r.resp.alasan)}</div>
      <p class="small text-secondary mb-0">Sistem mengirim notifikasi (${CH}) ke ${esc(r.kadiv)} (Kadiv) untuk diminta pendapat dalam diskusi internal. ${KADIV} memberi masukan, lalu sistem mencatat berita acara di histori SP. ${KEPALA} kemudian memutuskan apakah surat berlaku.</p>`);
    if (r.st === 'kepala') return card('secondary', `Menunggu keputusan ${KEPALA}`, `${suratInfo(r)}
      <div class="alert alert-light border small mt-3 mb-0"><b><i class="bi bi-paperclip me-1"></i>${esc(r.ba.nama)}</b> · dicatat ${esc(r.ba.by)}, ${ft(r.ba.at)}<br>${esc(r.ba.ringkas)}</div>`);
    // berlaku / batal
    const resp = r.resp ? `<div class="small mt-3">Respon karyawan: <b>${r.resp.hasil === 'diterima' ? 'Diterima' : 'Ditolak'}</b> · ${ft(r.resp.at)}${r.resp.alasan ? `<br>Alasan: ${esc(r.resp.alasan)}` : ''}</div>` : '';
    const ba = r.ba ? `<div class="small mt-2"><i class="bi bi-paperclip me-1"></i>Berita acara: ${esc(r.ba.nama)}<br>${esc(r.ba.ringkas)}</div>` : '';
    const kep = r.kep ? `<div class="small mt-2">Keputusan ${KEPALA}: <b>${r.kep === 'ya' ? 'Surat berlaku' : 'Surat dibatalkan'}</b></div>` : '';
    return card(r.st === 'batal' ? 'dark' : 'success', r.st === 'batal' ? 'Surat dibatalkan' : 'Surat berlaku', suratInfo(r) + resp + ba + kep);
  }

  function renderDetail(id) {
    const r = reqOf(id), root = $('#detailRoot');
    if (!r) { root.innerHTML = '<div class="alert alert-warning">Pengajuan tidak ditemukan. <a href="#pengajuan">Kembali ke daftar</a></div>'; return; }
    const e = EMP[r.emp], a = spAktif(r.emp), prev = S.req.filter(x => x.emp === r.emp && x.no && x.id !== r.id).length;
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <a href="#pengajuan" class="btn btn-sm btn-outline-secondary me-1"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(e.n)}</span><span class="badge rounded-pill text-bg-${r.jenis === 'SP' ? 'primary' : 'info'}">${JENIS_S[r.jenis]}</span>${stBadge(r)}<span class="small text-secondary">${r.id}</span>
      </div>
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          ${card('primary', 'Data karyawan', kv([['Nama', esc(e.n)], ['Divisi', esc(e.d)], ['Status kerja', e.s], ['Kadiv', esc(KADIV_OF[e.d])],
            ['SP aktif saat ini', a ? `${katBadge(a.kat)} <span class="small text-secondary">sampai ${fd(a.akhir)}</span>` : 'Tidak ada (netral)'], ['Surat sebelumnya', `${prev} surat`]]))}
          ${card('info', 'Riwayat', `<ul class="tl">${r.hist.slice().reverse().map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('')}</ul>`)}
        </div>
        <div class="col-lg-8 d-flex flex-column gap-4">
          ${card('warning', 'Pengajuan Kadiv', kv([['Jenis pengajuan', JENIS_L[r.jenis]], ['Diajukan oleh', `${esc(r.kadiv)} (Kadiv ${esc(e.d)})`], ['Tanggal', ft(r.at)], ['Alasan pelanggaran', esc(r.alasan)],
            ['Bukti', /^https:\/\//.test(r.drive) ? `<a href="${esc(r.drive)}" target="_blank" rel="noopener"><i class="bi bi-link-45deg"></i> Buka tautan Google Drive</a>` : esc(r.drive)]]))}
          ${stage(r)}
        </div>
      </div>`;
  }

  // ---------------- AKSI ----------------
  const val = id => { const el = $(id); return el && el.value ? el.value.trim() : ''; };
  function fail(msg, sel) {
    const box = $('#fErr');
    if (box) { box.textContent = msg; box.classList.remove('d-none'); }
    if (sel && $(sel)) $(sel).classList.add('is-invalid');
    toast(msg, 'danger');
  }
  function act(a) {
    const r = reqOf(curId); if (!r || a !== 'terbitkan' || r.st !== 'terbitkan') return;
    const nm = EMP[r.emp].n, link = `B10.html#detail-${r.id}`;
    const no = val('#fNo'), kat = val('#fKat'), perihal = val('#fPerihal');
    if (!no) return fail('Nomor surat wajib diisi', '#fNo');
    if (S.req.some(x => x.id !== r.id && (x.no || '').toLowerCase() === no.toLowerCase())) return fail('Nomor surat sudah dipakai', '#fNo');
    if (!KAT_BY[r.jenis].includes(kat)) return fail('Kategori tidak sesuai jenis pengajuan');
    if (!perihal) return fail('Perihal wajib diisi', '#fPerihal');
    r.no = no; r.kat = kat; r.perihal = perihal; r.terbit = TODAY;
    r.hist.push([stamp(), `Staff HRD (${ME}) menginput nomor ${no} dan memilih kategori ${kat}`]);
    if (kat === 'Penghentian Kontrak') {
      r.mulai = TODAY; r.akhir = ''; r.st = 'resp';
      r.hist.push([stamp(), `Sistem menampilkan surat di tab Warning Letter karyawan (tanpa masa berlaku) dan mengirim notifikasi (${CH})`]);
      notify('envelope-paper', 'info', 'Surat diterbitkan', `${r.no} · ${nm} · ${kat}`, link);
      toast(`Surat diteruskan ke karyawan. Notifikasi ${CH} terkirim`, 'success');
    } else {
      r.st = 'masa';
      r.hist.push([stamp(), `Sistem mengirim notifikasi (${CH}) ke ${KADIV} untuk menetapkan masa berlaku`]);
      notify('calendar-event', 'secondary', 'Masa berlaku perlu ditetapkan', `${r.no} · ${nm} · ${kat}`, link);
      toast(`Tersimpan. Notifikasi ${CH} terkirim ke ${KADIV} untuk menetapkan masa berlaku`, 'success');
    }
    save(); badges(); route();
  }

  // ---------------- TAB 2: HISTORI & MASA BERLAKU ----------------
  const HF = { q: '', div: '', kat: '', st: '' };
  const HK = { aktif: ['Aktif', 'success'], segera: ['Aktif, segera kadaluarsa', 'warning'], kad: ['Kadaluarsa', 'secondary'], batal: ['Dibatalkan', 'dark'], proses: ['Dalam proses', 'info'] };
  function hkey(r) {
    if (r.st === 'batal') return 'batal';
    if (r.st === 'berlaku') { if (!r.akhir) return 'aktif'; if (r.akhir < TODAY) return 'kad'; return sisa(r) <= 30 ? 'segera' : 'aktif'; }
    return 'proses';
  }
  const hmatch = (k, f) => (f === 'aktif' ? k === 'aktif' || k === 'segera' : k === f);
  const open = new Set();
  function renderHistori() {
    badges();
    const all = S.req.filter(r => r.no), q = HF.q.toLowerCase();
    const c = f => all.filter(r => hmatch(hkey(r), f)).length;
    $('#hBoxes').innerHTML = info('Surat aktif', 'shield-exclamation', 'success', c('aktif'), 'aktif', HF.st === 'aktif')
      + info('Segera kadaluarsa (30 hari)', 'hourglass-bottom', 'warning', c('segera'), 'segera', HF.st === 'segera')
      + info('Kadaluarsa', 'calendar-x', 'secondary', c('kad'), 'kad', HF.st === 'kad')
      + info('Dalam proses', 'arrow-repeat', 'info', c('proses'), 'proses', HF.st === 'proses');
    const rows = all.filter(r => {
      const e = EMP[r.emp];
      return (!q || (e.n + ' ' + r.no).toLowerCase().includes(q)) && (!HF.div || e.d === HF.div) && (!HF.kat || r.kat === HF.kat) && (!HF.st || hmatch(hkey(r), HF.st));
    }).sort((a, b) => b.terbit.localeCompare(a.terbit));
    $('#hCount').textContent = `${rows.length} dari ${all.length} surat`;
    $('#hBody').innerHTML = rows.length ? rows.map(r => {
      const e = EMP[r.emp], k = HK[hkey(r)], s = sisa(r);
      const masa = r.akhir ? `${fd(r.mulai)} s.d. ${fd(r.akhir)}<div class="small text-secondary">${r.st === 'berlaku' ? (s >= 0 ? `sisa ${s} hari` : `berakhir ${-s} hari lalu`) : 'belum final'}</div>` : (r.kat === 'Penghentian Kontrak' ? '<span class="text-secondary">Tanpa masa berlaku</span>' : '<span class="text-secondary">Menunggu penetapan</span>');
      const rs = r.resp ? `<span class="badge text-bg-${r.resp.hasil === 'diterima' ? 'success' : 'danger'}">${r.resp.hasil === 'diterima' ? 'Diterima' : 'Ditolak'}</span>` : r.st === 'resp' ? '<span class="badge text-bg-secondary">Menunggu</span>' : '<span class="text-secondary">-</span>';
      return `<tr><td class="text-nowrap fw-semibold">${esc(r.no)}</td><td><div class="fw-semibold">${esc(e.n)}</div><div class="small text-secondary">${esc(e.d)}</div></td>
        <td>${katBadge(r.kat)}</td><td class="text-nowrap">${fd(r.terbit)}</td><td class="text-nowrap">${masa}</td>
        <td><span class="badge rounded-pill text-bg-${k[1]}">${k[0]}</span></td><td>${rs}</td>
        <td class="text-end"><a class="btn btn-sm btn-outline-primary" href="#detail-${r.id}">Detail</a></td></tr>`;
    }).join('') : '<tr><td colspan="8" class="text-center text-secondary py-4">Tidak ada surat yang cocok.</td></tr>';

    // status per karyawan
    const ids = Object.keys(EMP).filter(i => (!q || EMP[i].n.toLowerCase().includes(q)) && (!HF.div || EMP[i].d === HF.div));
    $('#kBody2').innerHTML = ids.map(i => {
      const e = EMP[i], a = spAktif(i), list = S.req.filter(x => x.emp === i && x.no).sort((x, y) => x.terbit.localeCompare(y.terbit));
      const saran = e.s === 'Freelance' ? 'Surat Keberatan / Penghentian Kontrak' : a && KAT[a.kat].lv === 3 ? 'SP3 aktif: pelanggaran lanjutan jadi pertimbangan PHK' : saranOf(i);
      return `<tr><td><a href="#" class="fw-semibold text-reset" data-hk="${i}">${esc(e.n)} <i class="bi bi-chevron-down small text-secondary"></i></a><div class="small text-secondary">${esc(e.d)} · ${e.s}</div></td>
        <td>${a ? `${katBadge(a.kat)} <span class="small text-secondary">sampai ${fd(a.akhir)}</span>` : '<span class="badge text-bg-light border text-secondary">Netral</span>'}</td>
        <td class="small">${esc(saran)}</td><td class="text-end">${list.length}</td></tr>
        <tr class="${open.has(i) ? '' : 'd-none'}"><td colspan="4" class="bg-body-tertiary"><div class="small fw-semibold text-secondary mb-1">Riwayat surat</div>${list.length
          ? `<table class="table table-sm mb-0 bg-transparent"><tbody>${list.map(x => `<tr><td class="text-nowrap">${fd(x.terbit)}</td><td class="text-nowrap">${esc(x.no)}</td><td>${katBadge(x.kat)}</td><td>${x.akhir ? `s.d. ${fd(x.akhir)}` : '-'}</td><td>${stBadge(x)}</td><td><a href="#detail-${x.id}">Detail</a></td></tr>`).join('')}</tbody></table>`
          : '<span class="small text-secondary">Belum ada surat.</span>'}</td></tr>`;
    }).join('') || '<tr><td colspan="4" class="text-center text-secondary py-4">Tidak ada karyawan.</td></tr>';
  }

  // ---------------- ROUTER & EVENT ----------------
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'pengajuan', m = h.match(/^detail-(PSP-\d+)$/);
    curId = m && reqOf(m[1]) ? m[1] : '';
    const key = curId ? 'detail' : ['pengajuan', 'histori'].includes(h) ? h : 'pengajuan';
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('#b10Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'detail' ? 'pengajuan' : key)));
    ({ pengajuan: renderPengajuan, histori: renderHistori, detail: () => renderDetail(curId) })[key]();
    badges(); window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    const opts = (el, first, arr) => { $(el).innerHTML = `<option value="">${first}</option>` + arr.map(x => `<option value="${x[0]}">${x[1]}</option>`).join(''); };
    optDiv('#pDiv'); optDiv('#hDiv');
    opts('#pJenis', 'Semua jenis', Object.keys(JENIS_S).map(k => [k, JENIS_L[k]]));
    opts('#pStatus', 'Semua status', Object.keys(ST).map(k => [k, ST[k][0]]));
    opts('#hKat', 'Semua kategori', Object.keys(KAT).map(k => [k, k]));
    opts('#hSt', 'Semua status', [['aktif', 'Aktif'], ['segera', 'Segera kadaluarsa'], ['kad', 'Kadaluarsa'], ['proses', 'Dalam proses'], ['batal', 'Dibatalkan']]);

    bind('#pQ', 'input', e => { PF.q = e.target.value.trim(); renderPengajuan(); });
    [['#pJenis', 'jenis'], ['#pStatus', 'st'], ['#pDiv', 'div']].forEach(([s, k]) => bind(s, 'change', e => { PF[k] = e.target.value; renderPengajuan(); }));
    bind('#pReset', 'click', () => { Object.assign(PF, { q: '', jenis: '', st: '', div: '', box: '' }); $('#pQ').value = ''; ['#pJenis', '#pStatus', '#pDiv'].forEach(s => { $(s).value = ''; }); renderPengajuan(); });
    bind('#pBoxes', 'click', e => { const b = e.target.closest('[data-box]'); if (!b) return; e.preventDefault(); PF.box = PF.box === b.dataset.box ? '' : b.dataset.box; renderPengajuan(); });

    bind('#hQ', 'input', e => { HF.q = e.target.value.trim(); renderHistori(); });
    [['#hDiv', 'div'], ['#hKat', 'kat'], ['#hSt', 'st']].forEach(([s, k]) => bind(s, 'change', e => { HF[k] = e.target.value; renderHistori(); }));
    bind('#hReset', 'click', () => { Object.assign(HF, { q: '', div: '', kat: '', st: '' }); $('#hQ').value = ''; ['#hDiv', '#hKat', '#hSt'].forEach(s => { $(s).value = ''; }); renderHistori(); });
    bind('#hBoxes', 'click', e => { const b = e.target.closest('[data-box]'); if (!b) return; e.preventDefault(); HF.st = HF.st === b.dataset.box ? '' : b.dataset.box; $('#hSt').value = HF.st; renderHistori(); });
    bind('#kBody2', 'click', e => { const a = e.target.closest('[data-hk]'); if (!a) return; e.preventDefault(); if (open.has(a.dataset.hk)) open.delete(a.dataset.hk); else open.add(a.dataset.hk); renderHistori(); });

    bind('#detailRoot', 'click', e => { const b = e.target.closest('[data-act]'); if (b && curId) act(b.dataset.act); });
    bind('#detailRoot', 'change', e => {
      if (e.target.id === 'fKat') { const p = $('#fPerihal'); if (p && p.dataset.auto === '1') p.value = KAT[e.target.value].perihal; }
    });
    bind('#detailRoot', 'input', e => {
      if (e.target.id === 'fPerihal') e.target.dataset.auto = '0';
      e.target.classList.remove('is-invalid');
    });

    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (e.key === KEY) { try { S = JSON.parse(e.newValue) || S; } catch (x) { /* abaikan */ } route(); } });
    route();
  });
})();