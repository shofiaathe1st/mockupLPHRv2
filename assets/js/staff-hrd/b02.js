  /* =========================================================
    B-02 Data Pelamar - Staff HRD (AdminLTE 4)
    Mengikuti flowchart B-02 (lane Staff HRD):
      1. Sistem menyimpan data pelamar (isian form lamaran, tes psikologi digital, tautan berkas)
      2. Staff HRD membuka data pelamar & memeriksa berkas
      3. Staff HRD mencatat hasil screening awal
      4. Staff HRD melakukan probing awal & mencatat wawancara awal (auto-save)
      5. Staff HRD meng-assign beberapa PIC / pewawancara untuk tahap seleksi berikutnya
      6. Sistem mengirim notifikasi ke PIC yang di-assign (penilaian dikerjakan di A-12)
    Pewawancara: boleh lebih dari satu, tampil di tabel, dan bisa diganti kapan saja.
    Semua data di bawah = CONTOH. Ganti LOW / PELAMAR / PICS dengan data asli (API).
    ========================================================= */
  (function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const fd = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
    const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
    const hm = d => d.slice(11, 16);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const wa = n => 'https://wa.me/62' + n.replace(/^0/, '');
    const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const ME = 'Coba Akun'; // Staff HRD yang login (ambil dari akun)

    document.addEventListener('DOMContentLoaded', () => {
      const w = $('.sidebar-wrapper');
      if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
    });

    // ---------------- DATA CONTOH ----------------
    // Lowongan (dari B-01). probing: string biasa, atau { q, sub }
    const LOW = {
      'PSDM-0010': { posisi: 'Staff Pajak', divisi: 'Finance', pengaju: 'Miyeon', probing: ['Jenis pelaporan pajak apa yang pernah Anda tangani?', 'Bagaimana Anda memastikan pelaporan tepat waktu?', 'Software akuntansi apa yang Anda kuasai?', 'Apakah Anda bersedia lembur saat periode pelaporan?'] },
      'PSDM-0009': { posisi: 'Admin Jaringan', divisi: 'General Affair', pengaju: 'Han', probing: ['Perangkat jaringan apa yang pernah Anda kelola?', 'Bagaimana Anda menangani gangguan jaringan mendadak?', 'Apakah Anda memiliki sertifikasi jaringan?'] },
      'PSDM-0014': { posisi: 'Teknisi Komputer', divisi: 'IT', pengaju: 'Sakura', probing: ['Perangkat apa yang pernah Anda perbaiki atau rawat?', 'Bagaimana Anda menangani banyak laporan kerusakan sekaligus?', 'Apakah Anda bersedia ditempatkan di lab sekolah?'] },
      'PSDM-0008': { posisi: 'Kurir', divisi: 'General Affair', pengaju: 'Seulgi', probing: ['Berapa lama pengalaman Anda sebagai kurir?', 'Wilayah mana yang paling Anda kuasai?', { q: 'Apakah Anda bersedia untuk hal berikut?', sub: ['bekerja di akhir pekan', 'jadwal fleksibel di akhir tahun'] }] }
    };
    const DRIVE = { 'PSDM-0010': 'https://drive.google.com/drive/folders/pajak-0010', 'PSDM-0009': 'https://drive.google.com/drive/folders/jaringan-0009', 'PSDM-0008': 'https://drive.google.com/drive/folders/kurir-0008', 'PSDM-0014': 'https://drive.google.com/drive/folders/teknisi-0014' };
    const PICS = ['Karina', 'Winter', 'Giselle', 'Ningning', 'Jungwon']; // contoh daftar PIC / pewawancara
    const STAGES = ['Baru masuk', 'Berkas diperiksa', 'Probing awal', 'Sudah di-assign'];
    const SC = { 'Baru masuk': 'warning', 'Berkas diperiksa': 'info', 'Probing awal': 'secondary', 'Sudah di-assign': 'success' };
    const GROUP = { periksa: ['Baru masuk'], proses: ['Berkas diperiksa', 'Probing awal'], assign: ['Sudah di-assign'] };

    // [id, lowongan, nama, email, wa, tgl melamar, domisili, pendidikan, pengalaman, aplikasi/program digital yang dikuasai, paling cepat mulai (tanggal), harapan gaji, skor psikologi, kategori, kode form]
    const R = [
      ['PSDM-0010-0', 'PSDM-0010', 'Martin', 'martin@mail.com', '081234567801', '2026-11-09', 'Surabaya', 'S1 Akuntansi', '2 tahun sebagai staf pajak', 'PPh 21/23, e-Faktur, Accurate', '2026-12-01', 'Rp 5.500.000', 76, 'Sesuai', 'FR-00171'],
      ['PSDM-0010-1', 'PSDM-0010', 'Jiwoo', 'jiwoo@mail.com', '081234567802', '2026-11-09', 'Sidoarjo', 'D3 Perpajakan', '1 tahun sebagai tax assistant', 'PPN, e-Bupot, Excel menengah', '2026-12-15', 'Rp 4.800.000', 71, 'Sesuai', 'FR-00172'],
      ['PSDM-0010-2', 'PSDM-0010', 'Ruka', 'ruka@mail.com', '081234567803', '2026-11-10', 'Gresik', 'S1 Akuntansi', '3 tahun di KAP', 'PPh badan, rekonsiliasi fiskal, Zahir', '2026-11-30', 'Rp 6.500.000', 84, 'Sangat sesuai', 'FR-00173'],
      ['PSDM-0009-0', 'PSDM-0009', 'Carmen', 'carmen@mail.com', '081234567821', '2026-11-02', 'Surabaya', 'D3 Teknik Informatika', '2 tahun sebagai teknisi jaringan', 'Mikrotik, LAN/WAN, MTCNA', '2026-12-01', 'Rp 5.000.000', 69, 'Cukup sesuai', 'FR-00165'],
      ['PSDM-0009-1', 'PSDM-0009', 'Pharita', 'pharita@mail.com', '081234567822', '2026-11-03', 'Sidoarjo', 'S1 Sistem Informasi', '1 tahun sebagai helpdesk IT', 'Troubleshooting, Windows Server, CCTV', '2026-12-15', 'Rp 4.500.000', 74, 'Sesuai', 'FR-00166'],
      ['PSDM-0008-0', 'PSDM-0008', 'James', 'james@mail.com', '081234567811', '2026-10-24', 'Surabaya', 'SMA', '2 tahun kurir ekspedisi', 'SIM C, hafal wilayah Surabaya Timur', '2026-11-20', 'Rp 3.200.000', 72, 'Sesuai', 'FR-00160'],
      ['PSDM-0008-1', 'PSDM-0008', 'Yuha', 'yuha@mail.com', '081234567812', '2026-10-25', 'Sidoarjo', 'SMK', '1 tahun driver online', 'SIM C, navigasi, layanan pelanggan', '2026-11-20', 'Rp 3.000.000', 68, 'Cukup sesuai', 'FR-00161'],
      ['PSDM-0014-0', 'PSDM-0014', 'Nayeon', 'nayeon@mail.com', '081234567831', '2026-11-20', 'Surabaya', 'S1 Teknik Informatika', '2 tahun sebagai teknisi komputer', 'Perakitan PC, instalasi OS, troubleshooting', '2026-12-01', 'Rp 5.000.000', 73, 'Sesuai', 'FR-00188'],
      ['PSDM-0014-1', 'PSDM-0014', 'Jeongyeon', 'jeongyeon@mail.com', '081234567833', '2026-11-21', 'Sidoarjo', 'D3 Teknik Komputer', '1 tahun di toko komputer', 'Service laptop, jaringan LAN, printer', '2026-12-10', 'Rp 4.500.000', 70, 'Sesuai', 'FR-00189'],
      ['PSDM-0008-2', 'PSDM-0008', 'Asa', 'asa@mail.com', '081234567813', '2026-10-26', 'Surabaya', 'SMK', '6 bulan kurir toko online', 'SIM C, packing', '2026-11-27', 'Rp 2.900.000', 66, 'Cukup sesuai', 'FR-00162']
    ];
    const PELAMAR = R.map(([id, low, nama, email, wa, tgl, domisili, pend, peng, skill, mulai, gaji, skor, kat, kode]) =>
      ({ id, low, nama, email, wa, tgl, domisili, pend, peng, skill, mulai, gaji, skor, kat, kode }));

    // Isian form lamaran (CONTOH). Nama kolom mengikuti form asli di team.leapsurabaya.sch.id/rekruitmen.
    // Kolom yang sudah ada di data pelamar (domisili, pendidikan, pengalaman, aplikasi digital, WA, email, gaji, mulai) dipakai ulang.
    const FORM_DEF = { sehat: 'Tidak ada riwayat penyakit serius', toefl: '-', daring: 'Tidak', appDaring: '-', tiktok: '-', linkedin: '-',
      tahuLeap: 'Lembaga pendidikan dan teknologi di Surabaya', laptop: 'Ya', internet: 'WiFi rumah dan paket data', kegiatan: 'Bekerja',
      rencana3: 'Berkembang di bidang yang sama', sumber: 'Instagram LEAP', wfo: 'Bersedia' };
    const FORM = {
      'PSDM-0010-0': { lengkap: 'Martin Adi Pratama', ttl: 'Surabaya, 14 Maret 1999', jk: 'Laki-laki', alamat: 'Jl. Kertajaya Indah 12, Surabaya', nikah: 'Belum menikah', kerja: 'Staf Pajak, CV Maju Jaya', ig: 'https://instagram.com/martin.adi', tiktok: 'https://tiktok.com/@martin.adi', linkedin: 'https://linkedin.com/in/martin-adi', mobilitas: 'Motor pribadi', resign: 'Ya, setelah masa kontrak berakhir' },
      'PSDM-0010-1': { lengkap: 'Jiwoo Anggraini', ttl: 'Sidoarjo, 2 Juli 2000', jk: 'Perempuan', alamat: 'Jl. Pahlawan 45, Sidoarjo', nikah: 'Belum menikah', kerja: 'Tax Assistant, KJPP Nusantara', ig: 'https://instagram.com/jiwoo.ang', mobilitas: 'Motor pribadi', resign: 'Ya, sudah mengajukan pengunduran diri' },
      'PSDM-0010-2': { lengkap: 'Ruka Safitri', ttl: 'Gresik, 21 Januari 1997', jk: 'Perempuan', alamat: 'Jl. Veteran 8, Gresik', nikah: 'Menikah', kerja: 'Senior Tax, KAP Hartono & Rekan', ig: 'https://instagram.com/ruka.sf', linkedin: 'https://linkedin.com/in/ruka-safitri', mobilitas: 'Mobil pribadi', resign: 'Ya, menunggu pengunduran diri diproses' },
      'PSDM-0009-0': { lengkap: 'Carmen Wulandari', ttl: 'Surabaya, 9 Mei 1998', jk: 'Perempuan', alamat: 'Jl. Rungkut Madya 21, Surabaya', nikah: 'Belum menikah', kerja: 'Teknisi Jaringan, PT Data Sinergi', ig: 'https://instagram.com/carmen.wl', mobilitas: 'Motor pribadi', resign: 'Ya, kontrak berakhir Desember' },
      'PSDM-0009-1': { lengkap: 'Pharita Putri', ttl: 'Sidoarjo, 30 Agustus 2001', jk: 'Perempuan', alamat: 'Jl. Gajah Mada 17, Sidoarjo', nikah: 'Belum menikah', kerja: 'Helpdesk IT, PT Bintang Solusi', ig: 'https://instagram.com/pharita.pt', mobilitas: 'Motor pribadi', resign: 'Tidak, saat ini belum bekerja' },
      'PSDM-0008-0': { lengkap: 'James Kurniawan', ttl: 'Surabaya, 5 Februari 1996', jk: 'Laki-laki', alamat: 'Jl. Kenjeran 102, Surabaya', nikah: 'Menikah', kerja: 'Kurir, PT Ekspres Kita', ig: '-', mobilitas: 'Motor pribadi', resign: 'Tidak, saat ini belum bekerja' },
      'PSDM-0008-1': { lengkap: 'Yuha Rahmawati', ttl: 'Sidoarjo, 11 November 2002', jk: 'Perempuan', alamat: 'Jl. Raya Waru 33, Sidoarjo', nikah: 'Belum menikah', kerja: 'Driver Online, Gojek', ig: '-', mobilitas: 'Motor pribadi', resign: 'Ya, bisa berhenti kapan saja' },
      'PSDM-0014-0': { lengkap: 'Nayeon Putri Lestari', ttl: 'Surabaya, 22 September 1998', jk: 'Perempuan', alamat: 'Jl. Ketintang 14, Surabaya', nikah: 'Belum menikah', kerja: 'Teknisi Komputer, CV Digital Prima', ig: 'https://instagram.com/nayeon.pl', mobilitas: 'Motor pribadi' },
      'PSDM-0014-1': { lengkap: 'Jeongyeon Hartono', ttl: 'Sidoarjo, 3 Mei 2001', jk: 'Perempuan', alamat: 'Jl. Diponegoro 9, Sidoarjo', nikah: 'Belum menikah', kerja: 'Teknisi, Toko Komputer Maju', ig: '-', mobilitas: 'Motor pribadi' },
      'PSDM-0008-2': { lengkap: 'Asa Nugraha', ttl: 'Surabaya, 18 April 2003', jk: 'Laki-laki', alamat: 'Jl. Manyar Kertoarjo 5, Surabaya', nikah: 'Belum menikah', kerja: 'Kurir, Toko Online Sejahtera', ig: 'https://instagram.com/asa.ngr', mobilitas: 'Motor pribadi', resign: 'Ya, bisa berhenti kapan saja' }
    };

    // ---------------- STATE (localStorage, opsional) ----------------
    const KEY = 'leap_b02_state_v5';
    const blank = () => ({ berkasOk: null, note: '', noteSaved: null, ans: {}, saved: null, pics: [], hist: [] });
    const SEED = {
      'PSDM-0010-1': { berkasOk: '2026-11-10T09:30', note: 'Berkas lengkap. Pengalaman sesuai level staff.', hist: [['2026-11-10T09:30', 'Berkas diperiksa oleh Karina']] },
      'PSDM-0010-2': { berkasOk: '2026-11-10T14:00', note: 'Sangat relevan, pernah menangani banyak klien.', saved: '2026-11-12T11:18',
        ans: { 0: 'PPh 21, PPh 23, PPN, dan SPT Tahunan badan untuk sekitar 20 klien.', 1: 'Membuat kalender pelaporan dan pengingat H-5 setiap tenggat.', 2: 'Zahir, Accurate, dan Jurnal.', 3: 'Bersedia, sudah biasa lembur saat periode SPT.' },
        pics: ['Winter', 'Jungwon'],
        hist: [['2026-11-10T14:00', 'Berkas diperiksa oleh Karina'], ['2026-11-12T11:18', 'Catatan probing diperbarui oleh Karina', 'probing'], ['2026-11-12T13:00', 'Pewawancara ditambahkan: Winter, Jungwon oleh Karina']],
        },
      'PSDM-0009-0': { berkasOk: '2026-11-03T10:00', note: 'Sertifikat MTCNA terlampir.', hist: [['2026-11-03T10:00', 'Berkas diperiksa oleh Winter']] },
      'PSDM-0008-0': { berkasOk: '2026-10-25T09:00', saved: '2026-10-27T14:58',
        ans: { 0: '2 tahun di ekspedisi, rata-rata 40 paket per hari.', 1: 'Surabaya Timur dan Rungkut.', 2: 'Siap kerja akhir pekan dan jadwal fleksibel.' },
        pics: ['Giselle'],
        hist: [['2026-10-25T09:00', 'Berkas diperiksa oleh Karina'], ['2026-10-27T14:58', 'Catatan probing diperbarui oleh Karina', 'probing'], ['2026-10-28T09:00', 'Pewawancara ditambahkan: Giselle oleh Karina']],
        },
      'PSDM-0014-0': { berkasOk: '2026-11-20T15:00', hist: [['2026-11-20T15:00', 'Berkas diperiksa oleh Winter']] },
      'PSDM-0008-1': { berkasOk: '2026-10-26T09:10', hist: [['2026-10-26T09:10', 'Berkas diperiksa oleh Karina']] }
    };
    function loadState() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
      const st = {};
      PELAMAR.forEach(p => {
        const src = raw && raw[p.id] ? raw[p.id] : JSON.parse(JSON.stringify(SEED[p.id] || {}));
        const s = Object.assign(blank(), src);
        if (!Array.isArray(s.hist)) s.hist = [];
        s.pics = (Array.isArray(s.pics) ? s.pics : []).map(x => (typeof x === 'string' ? x : x && x.nama)).filter(Boolean);
        if (!s.ans || typeof s.ans !== 'object') s.ans = {};
        st[p.id] = s;
      });
      return st;
    }
    const S = loadState();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

    const byId = id => PELAMAR.find(p => p.id === id);
    const hasAns = s => Object.values(s.ans).some(v => String(v).trim());
    // Tahap diturunkan dari langkah yang sudah dicatat Staff HRD
    const stage = id => { const s = S[id]; return s.pics.length ? 'Sudah di-assign' : hasAns(s) ? 'Probing awal' : s.berkasOk ? 'Berkas diperiksa' : 'Baru masuk'; };

    // ---------------- UTIL ----------------
    function toast(msg, type = 'dark') {
      const t = document.createElement('div');
      t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.classList.add('show'), 10);
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
    }
    const indicator = (t, label) => t ? `<span class="text-secondary"><i class="bi bi-cloud-check me-1"></i>${label} · ${hm(t)}</span>` : '<span class="text-secondary">Auto-save aktif</span>';
    // Catatan yang diketik terus (auto-save) digabung jadi satu entri riwayat bila masih dalam 30 menit
    function log(id, text, kind) {
      const h = S[id].hist, last = h[h.length - 1], now = nowISO();
      if (kind && last && last[2] === kind && (new Date(now) - new Date(last[0])) < 30 * 6e4) { last[0] = now; return; }
      h.push(kind ? [now, text, kind] : [now, text]);
    }
    const histHTML = p => [[p.tgl + 'T08:00', `Mengisi form lamaran (kode ${p.kode})`]].concat(S[p.id].hist).sort((a, b) => b[0].localeCompare(a[0]))
      .map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${esc(x)}</li>`).join('');
    const picBadges = pics => pics.map(n => `<span class="badge rounded-pill text-bg-primary-subtle border border-primary-subtle text-primary-emphasis me-1">${esc(n)}</span>`).join('');

    // Atur daftar pewawancara satu pelamar (bisa lebih dari satu). Mengembalikan nama yang baru ditambahkan.
    function setPics(id, list) {
      const s = S[id], old = s.pics.slice();
      const next = [...new Set(list)];
      const added = next.filter(n => !old.includes(n)), removed = old.filter(n => !next.includes(n));
      s.pics = next;
      if (added.length) log(id, `Pewawancara ditambahkan: ${added.join(', ')} oleh ${ME}`);
      if (removed.length) log(id, `Pewawancara dihapus: ${removed.join(', ')} oleh ${ME}`);
      return added;
    }

    // ---------------- 1. DAFTAR PELAMAR ----------------
    const F = { q: '', div: '', tahap: '' };
    const P = { size: 10, page: 0 };
    const SEL = new Set();
    function inFilter(p) {
      const q = F.q.toLowerCase(), st = stage(p.id), l = LOW[p.low];
      const okTahap = !F.tahap || (F.tahap.startsWith('g:') ? GROUP[F.tahap.slice(2)].includes(st) : st === F.tahap);
      return okTahap && (!q || [p.nama, p.email, p.wa, l.posisi, l.divisi, l.pengaju, p.low, S[p.id].pics.join(' ')].join(' ').toLowerCase().includes(q)) &&
        (!F.div || l.divisi === F.div);
    }
    function updateSel() {
      const rows = viewRows();
      const all = $('#chkAll'); if (all) all.checked = rows.length > 0 && rows.every(p => SEL.has(p.id));
      const si = $('#selInfo'); if (si) si.textContent = SEL.size ? `${SEL.size} pelamar dipilih` : '';
    }
    function viewRows() {
      const rows = PELAMAR.filter(inFilter).sort((a, b) => b.tgl.localeCompare(a.tgl));
      const pages = Math.max(1, Math.ceil(rows.length / P.size));
      if (P.page >= pages) P.page = pages - 1;
      return rows.slice(P.page * P.size, (P.page + 1) * P.size);
    }
    function renderList() {
      const cnt = g => PELAMAR.filter(p => GROUP[g].includes(stage(p.id))).length;
      $('#cTotal').textContent = PELAMAR.length; $('#cPeriksa').textContent = cnt('periksa');
      $('#cProses').textContent = cnt('proses'); $('#cAssign').textContent = cnt('assign');
      $$('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === F.tahap && F.tahap !== ''));
      const total = PELAMAR.filter(inFilter).length, pages = Math.max(1, Math.ceil(total / P.size));
      const rows = viewRows();
      $('#pageInfo').textContent = total ? `Menampilkan ${P.page * P.size + 1} sampai ${P.page * P.size + rows.length} dari ${total} pelamar` : `Menampilkan 0 dari ${PELAMAR.length} pelamar`;
      $('#pgPrev').disabled = P.page <= 0; $('#pgNext').disabled = P.page >= pages - 1;
      $('#pgNow').textContent = `${P.page + 1} / ${pages}`;
      $('#tbody').innerHTML = rows.length ? rows.map(p => { const st = stage(p.id), l = LOW[p.low], s = S[p.id]; return `
        <tr>
          <td><input type="checkbox" class="form-check-input row-chk" data-id="${p.id}" ${SEL.has(p.id) ? 'checked' : ''} aria-label="Pilih ${esc(p.nama)}"></td>
          <td><span class="badge text-bg-${SC[st]} text-uppercase">${st}</span><div class="mt-1"><span class="small text-secondary">Melamar</span> ${fd(p.tgl)}</div></td>
          <td><div>${esc(l.posisi)}</div><div class="small text-secondary">${esc(l.divisi)}</div></td>
          <td><div class="fw-semibold">${esc(p.nama)}</div><div>Email : ${mailA(p.email)}</div><div>No WA : ${waA(p.wa)}</div></td>
          <td><div class="d-flex align-items-start gap-2"><div>${s.pics.length ? picBadges(s.pics) : '<span class="text-secondary">-</span>'}</div>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1 ms-auto" data-edit="${p.id}" title="Ubah pewawancara"><i class="bi bi-pencil"></i></button></div></td>
          <td><a href="B01.html#detail-${p.low}" class="text-decoration-none d-inline-block" title="Buka permintaan ${p.low}"><div>${esc(l.pengaju)}</div><div class="text-secondary" style="font-size:.62rem;line-height:1.1">${p.low}</div></a></td>
          <td class="text-end"><a href="#pelamar-${p.id}" class="btn btn-sm btn-primary text-uppercase">Detail</a></td>
        </tr>`; }).join('') : '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada pelamar yang cocok.</td></tr>';
      updateSel();
    }
    const refilter = () => { P.page = 0; renderList(); };

    // ---------------- INPUT NAMA PEWAWANCARA (ketik lalu Enter, bisa lebih dari satu) ----------------
    const CH = {}, SUG = {};
    const chipsOf = id => CH[id].map(n => `<span class="badge rounded-pill text-bg-primary chip d-inline-flex align-items-center gap-1">${esc(n)}<button type="button" class="btn-close btn-close-white" data-x="${esc(n)}" aria-label="Hapus ${esc(n)}"></button></span>`).join('');
    const chipHTML = (id, initial, sug, ph) => {
      CH[id] = initial.slice(); SUG[id] = sug;
      return `<div class="chip-box form-control d-flex flex-wrap align-items-center gap-1" id="${id}"><span class="chips">${chipsOf(id)}</span><input class="chip-in" list="${id}List" maxlength="40" placeholder="${ph}" autocomplete="off"></div><datalist id="${id}List">${sug.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
    };
    function addNames(box, raw) {
      const id = box.id;
      raw.split(',').map(v => v.trim()).filter(Boolean).forEach(v => {
        const name = SUG[id].find(n => n.toLowerCase() === v.toLowerCase()) || v;
        if (!CH[id].some(n => n.toLowerCase() === name.toLowerCase())) CH[id].push(name);
      });
      $('.chips', box).innerHTML = chipsOf(id);
    }
    const commit = id => { const box = $('#' + id); if (!box) return; const inp = $('.chip-in', box); if (inp.value.trim()) { addNames(box, inp.value); inp.value = ''; } };

    // ---------------- MODAL PEWAWANCARA (tambah / ubah / hapus) ----------------
    let MODAL = { mode: '', ids: [] };
    function picModal(mode, ids) {
      MODAL = { mode, ids };
      let m = $('#picModal');
      if (!m) {
        m = document.createElement('div'); m.id = 'picModal'; m.className = 'modal fade'; m.tabIndex = -1;
        m.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title" id="picTitle"></h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body" id="picBody"></div><div class="modal-footer"><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button><button type="button" class="btn" id="picOk"></button></div></div></div>';
        document.body.appendChild(m);
        m.addEventListener('click', e => { if (e.target.closest('#picOk')) applyModal(); });
      }
      const names = ids.map(i => esc(byId(i).nama)).join(', ');
      const ph = 'Ketik nama lalu tekan Enter';
      let title, body, okTxt, okCls;
      if (mode === 'add') {
        title = 'Tambah pewawancara'; okTxt = 'Tambahkan & kirim notifikasi'; okCls = 'btn-success';
        body = `<div class="small text-secondary mb-3">Untuk ${ids.length} pelamar: <b>${names}</b>. Pewawancara yang sudah ada tidak berubah.</div><label class="form-label small fw-semibold mb-1">Nama pewawancara</label>${chipHTML('mBox', [], PICS, ph)}<div class="form-text">Ketik nama lalu tekan Enter. Bisa lebih dari satu.</div>`;
      } else if (mode === 'edit') {
        title = `Ubah pewawancara · ${names}`; okTxt = 'Simpan perubahan'; okCls = 'btn-primary';
        body = `<div class="small text-secondary mb-3">Untuk mengganti, hapus nama lama dengan tombol x lalu ketik nama baru. Bisa lebih dari satu.</div><label class="form-label small fw-semibold mb-1">Nama pewawancara</label>${chipHTML('mBox', S[ids[0]].pics, PICS, ph)}`;
      } else {
        const cnt = {}; ids.forEach(i => S[i].pics.forEach(n => { cnt[n] = (cnt[n] || 0) + 1; }));
        const have = Object.keys(cnt);
        title = 'Hapus pewawancara'; okTxt = 'Hapus dari pelamar terpilih'; okCls = 'btn-danger';
        body = `<div class="small text-secondary mb-2">Untuk ${ids.length} pelamar: <b>${names}</b>.</div><div class="small mb-3">Pewawancara saat ini: ${have.map(n => `<b>${esc(n)}</b> (${cnt[n]})`).join(', ')}</div><label class="form-label small fw-semibold mb-1">Nama yang dihapus</label>${chipHTML('mBox', [], have, 'Ketik nama yang mau dihapus lalu Enter')}`;
      }
      $('#picTitle', m).textContent = title; $('#picBody', m).innerHTML = body;
      const ok = $('#picOk', m); ok.className = `btn ${okCls}`; ok.textContent = okTxt;
      bootstrap.Modal.getOrCreateInstance(m).show();
    }
    function applyModal() {
      const m = $('#picModal'), { mode, ids } = MODAL;
      commit('mBox');
      const chosen = CH.mBox.slice();
      if (!chosen.length && mode !== 'edit') return toast(mode === 'add' ? 'Ketik minimal satu nama pewawancara' : 'Ketik nama pewawancara yang mau dihapus', 'danger');
      if (mode === 'del') {
        const bad = chosen.filter(n => !SUG.mBox.includes(n));
        if (bad.length) return toast(`${bad.join(', ')} bukan pewawancara pelamar terpilih`, 'danger');
      }
      const notified = new Set();
      ids.forEach(id => {
        const cur = S[id].pics;
        const next = mode === 'add' ? cur.concat(chosen) : mode === 'edit' ? chosen : cur.filter(n => !chosen.includes(n));
        const added = setPics(id, next);
        added.forEach(n => notified.add(n));
        if (added.length && window.pushNotif) { const p = byId(id); window.pushNotif({ t: 'Penugasan pewawancara', d: `${added.join(', ')} ditugaskan untuk ${p.nama} · ${LOW[p.low].posisi}`, h: `B02.html#pelamar-${id}` }); }
      });
      save(); bootstrap.Modal.getOrCreateInstance(m).hide();
      if (mode !== 'edit') SEL.clear();
      if (location.hash.startsWith('#pelamar-')) renderDetail(curId); else renderList();
      toast(notified.size ? `Notifikasi penugasan dikirim ke ${[...notified].join(', ')}` : mode === 'del' ? 'Pewawancara dihapus' : 'Pewawancara disimpan', 'success');
    }

    // ---------------- 2. DETAIL PELAMAR ----------------
    const kvW = rows => kv(rows).replace('class="kv mb-0"', 'class="kv kv-wide mb-0"');
    // Pelamar mengisi link akun; tampil sebagai tautan yang langsung membuka akun di tab baru
    const waA = n => `<a href="${wa(n)}" target="_blank" rel="noopener noreferrer">${esc(n)} <i class="bi bi-whatsapp small"></i></a>`;
    const mailA = e => (e ? `<a href="mailto:${esc(e)}">${esc(e)}</a>` : '-');
    const soc = v => { v = String(v || '').trim(); if (!v || v === '-') return '-'; const u = /^https?:\/\//i.test(v) ? v : 'https://' + v; return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(v.replace(/^https?:\/\/(www\.)?/i, ''))} <i class="bi bi-box-arrow-up-right small"></i></a>`; };
    function accordion(p) {
      const drv = DRIVE[p.low], f = Object.assign({}, FORM_DEF, FORM[p.id] || {});
      const drive = drv ? `<a href="${esc(drv)}" target="_blank" rel="noopener">Link Drive</a>` : '-';
      const items = [
        ['Identitas pelamar', [
          ['Nama Lengkap / Panggilan', `${esc(f.lengkap || p.nama)} / ${esc(p.nama)}`],
          ['Tempat, Tanggal Lahir', esc(f.ttl || '-')],
          ['Jenis Kelamin', esc(f.jk || '-')],
          ['Alamat', esc(f.alamat || '-')],
          ['Domisili', esc(p.domisili)],
          ['CV, ijazah, transkrip, KTP, NPWP, KK, sertifikat (TOEFL dll)', drive],
          ['Foto diri', drive],
          ['History Kesehatan', esc(f.sehat)],
          ['Status Pernikahan', esc(f.nikah || '-')],
          ['Pengalaman Kerja', esc(p.peng)],
          ['Pendidikan Terakhir', esc(p.pend)],
          ['Pekerjaan Terakhir', esc(f.kerja || '-')],
          ['Hasil Test Toefl', esc(f.toefl)],
          ['Apakah pernah mengajar secara daring?', esc(f.daring)],
          ['Aplikasi/program digital yang telah dikuasai', esc(p.skill)],
          ['Jika pernah mengajar secara daring, sebutkan semua aplikasi / program yang pernah digunakan untuk mengajar secara daring tersebut!', esc(f.appDaring)]]],
        ['Media sosial', [
          ['No WA', `${waA(p.wa)}`],
          ['Email', mailA(p.email)],
          ['Instagram', soc(f.ig)],
          ['TikTok', soc(f.tiktok)],
          ['LinkedIn', soc(f.linkedin)]]],
        ['Informasi tambahan', [
          ['Apa yang kamu ketahui tentang LEAP?', esc(f.tahuLeap)],
          ['Apakah Anda punya laptop/komputer sendiri?', esc(f.laptop)],
          ['Akses internet yang Anda miliki saat ini', esc(f.internet)],
          ['Kegiatan Saat Ini', esc(f.kegiatan)],
          ['Rencana 3 Tahun ke Depan', esc(f.rencana3)],
          ['Mobilitas', esc(f.mobilitas || '-')],
          ['Darimana Anda mengetahui informasi tentang lowongan ini?', esc(f.sumber)]]],
        ['Ketersediaan', [
          ['Jika saat ini sudah bekerja, apakah ada rencana mengundurkan diri?', esc(f.resign || '-')],
          ['Gaji yang diharapkan', esc(p.gaji)],
          ['Bersedia untuk bekerja secara offline (WFO) di lokasi kantor LEAP (Rungkut Asri Tengah VII/51, Surabaya)', esc(f.wfo)],
          ['Jika saya diterima, paling cepat saya bisa mulai bergabung / magang di LEAP Surabaya pada tanggal', fd(p.mulai)]]]
      ];
      return `<div class="accordion accordion-flush" id="accForm">${items.map(([t, rows], i) => `
        <div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button ${i ? 'collapsed' : ''}" type="button" data-bs-toggle="collapse" data-bs-target="#acc${i}"><span class="badge text-bg-light border me-2">${i + 1}</span>${t}</button></h2>
          <div id="acc${i}" class="accordion-collapse collapse ${i ? '' : 'show'}" data-bs-parent="#accForm"><div class="accordion-body">${kvW(rows)}</div></div></div>`).join('')}</div>`;
    }
    function renderDetail(id) {
      const p = byId(id), root = $('#detailRoot');
      if (!p) { root.innerHTML = '<div class="alert alert-warning">Pelamar tidak ditemukan. <a href="#pelamar">Kembali ke daftar</a></div>'; return; }
      const s = S[id], l = LOW[p.low], st = stage(id), drv = DRIVE[p.low];
      const probing = l.probing.map((x, i) => {
        const q = typeof x === 'string' ? esc(x) : `${esc(x.q)}<ul class="small text-secondary mt-1 mb-0">${x.sub.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
        return `<div class="mb-3"><div class="fw-semibold small mb-1">${i + 1}. ${q}</div>
          <textarea class="form-control" rows="2" data-ans="${i}" placeholder="Catat jawaban pelamar...">${esc(s.ans[i] || '')}</textarea></div>`;
      }).join('');

      root.innerHTML = `
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
          <div><a href="#pelamar" class="btn btn-sm btn-outline-secondary me-2"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
            <span class="fs-5 fw-semibold">${esc(p.nama)}</span> <span class="badge rounded-pill text-bg-${SC[st]}">${st}</span>
            <span class="small text-secondary ms-1">melamar ${esc(l.posisi)} · ${p.low}</span></div>
        </div>
        <div class="row g-4">
          <div class="col-lg-4 d-flex flex-column gap-4">
            <div class="card card-primary card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Data pelamar</h3></div>
              <div class="card-body">
                <div class="d-flex align-items-center gap-3 mb-3"><span class="pel-avatar">${p.nama.slice(0, 2).toUpperCase()}</span>
                  <div><div class="fw-semibold">${esc(p.nama)}</div><div class="small text-secondary">Melamar ${fd(p.tgl)}</div></div></div>
                ${kv([['Email', mailA(p.email)], ['No WA', `${waA(p.wa)}`], ['Domisili', esc(p.domisili)], ['Pendidikan', esc(p.pend)], ['Pengalaman', esc(p.peng)], ['Posisi', esc(l.posisi)], ['Kode form', p.kode]])}
              </div></div>
            <div class="card card-info card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Riwayat</h3></div>
              <div class="card-body"><ul class="tl" id="histList">${histHTML(p)}</ul></div></div>
          </div>

          <div class="col-lg-8 d-flex flex-column gap-4">
            <div class="card card-primary card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Isian form lamaran</h3></div>
              <div class="card-body p-0">${accordion(p)}</div></div>

            <div class="card card-warning card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Tes psikologi digital &amp; berkas</h3>
                <div class="card-tools">${drv ? `<a href="${esc(drv)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary"><i class="bi bi-folder2-open me-1"></i>Buka Google Drive</a>` : ''}</div></div>
              <div class="card-body">
                <div class="row g-3 align-items-center">
                  <div class="col-sm-6"><div class="small text-secondary mb-1">Hasil tes psikologi digital</div>
                    <div class="d-flex align-items-center gap-2"><span class="fs-4 fw-bold">${p.skor}</span><span class="badge text-bg-${p.skor >= 75 ? 'success' : 'info'}">${p.kat}</span></div>
                    <div class="progress mt-2" style="height:6px"><div class="progress-bar" style="width:${p.skor}%"></div></div></div>
                  <div class="col-sm-6"><div class="small text-secondary mb-1">Pemeriksaan berkas</div>
                    ${s.berkasOk
                      ? `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Sudah diperiksa · ${ft(s.berkasOk)}</span>`
                      : `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="swBerkas"><label class="form-check-label" for="swBerkas">Tandai berkas sudah diperiksa</label></div><div class="form-text">Setelah ditandai, tidak bisa dibatalkan.</div>`}</div>
                </div></div></div>

            <div class="card card-success card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Hasil screening awal</h3>
                <div class="card-tools small d-flex align-items-center gap-2"><span id="saveNote">${indicator(s.noteSaved, 'Tersimpan otomatis')}</span><button type="button" class="btn btn-sm btn-primary" data-save="note"><i class="bi bi-save me-1"></i>Simpan</button></div></div>
              <div class="card-body">
                <label class="form-label small fw-semibold" for="inNote">Catatan hasil screening</label>
                <textarea id="inNote" class="form-control" rows="3" placeholder="Catat hasil screening awal pelamar">${esc(s.note)}</textarea>
              </div></div>

            <div class="card card-info card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Probing awal &amp; catatan wawancara awal</h3>
                <div class="card-tools small d-flex align-items-center gap-2"><span id="saveProb">${indicator(s.saved, 'Tersimpan otomatis')}</span><button type="button" class="btn btn-sm btn-primary" data-save="ans"><i class="bi bi-save me-1"></i>Simpan</button></div></div>
              <div class="card-body">
                <div class="small text-secondary mb-3">Pertanyaan diambil dari permintaan ${p.low} di B-01. Catatan tersimpan otomatis.</div>
                ${probing}
              </div></div>

          </div>
        </div>`;
    }

    // ---------------- AKSI DI HALAMAN DETAIL ----------------
    let curId = '', timer = null;
    // Simpan catatan (dipakai auto-save dan tombol Simpan). isAns = true untuk probing, false untuk screening
    function flush(isAns) {
      const s = S[curId]; if (!s) return;
      const t = nowISO(); if (isAns) s.saved = t; else s.noteSaved = t;
      log(curId, isAns ? `Catatan probing diperbarui oleh ${ME}` : `Catatan screening diperbarui oleh ${ME}`, isAns ? 'probing' : 'screening'); save();
      const hl = $('#histList'); if (hl) hl.innerHTML = histHTML(byId(curId));
      const i2 = $(isAns ? '#saveProb' : '#saveNote'); if (i2) i2.innerHTML = indicator(t, 'Tersimpan otomatis');
    }
    function bindDetail() {
      const root = $('#detailRoot');
      root.addEventListener('input', e => {
        const s = S[curId]; if (!s) return;
        const a = e.target.closest('[data-ans]'), n = e.target.closest('#inNote');
        if (!a && !n) return;
        if (a) s.ans[a.dataset.ans] = a.value; else s.note = n.value;
        const ind = $(a ? '#saveProb' : '#saveNote'); if (ind) ind.innerHTML = '<span class="text-secondary">Menyimpan...</span>';
        clearTimeout(timer);
        timer = setTimeout(() => flush(!!a), 600);
      });
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-save]'); if (!b) return;
        clearTimeout(timer); flush(b.dataset.save === 'ans'); toast(b.dataset.save === 'ans' ? 'Catatan probing disimpan' : 'Catatan screening disimpan', 'success');
      });
      root.addEventListener('change', e => {
        const sw = e.target.closest('#swBerkas'); if (!sw) return;
        const s = S[curId]; if (!sw.checked || s.berkasOk) return; // sekali diperiksa, tidak bisa dibatalkan
        s.berkasOk = nowISO(); log(curId, `Berkas diperiksa oleh ${ME}`);
        save(); renderDetail(curId); toast('Berkas ditandai sudah diperiksa', 'success');
      });
    }

    // ---------------- ROUTER (hash) ----------------
    function route() {
      const h = decodeURIComponent(location.hash.slice(1));
      const m = h.match(/^pelamar-(PSDM-\d+-\d+)$/);
      const id = m && byId(m[1]) ? m[1] : '';
      curId = id;
      $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (id ? 'detail' : 'pelamar')));
      if (id) renderDetail(id); else renderList();
      window.scrollTo(0, 0);
    }

    // ---------------- INIT ----------------
    document.addEventListener('DOMContentLoaded', () => {
      const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
      $('#fDiv').innerHTML = '<option value="">Semua divisi</option>' + [...new Set(Object.values(LOW).map(l => l.divisi))].sort().map(d => `<option>${esc(d)}</option>`).join('');
      $('#fTahap').innerHTML = '<option value="">Semua tahap</option>' + STAGES.map(t => `<option>${t}</option>`).join('');
      bind('#tSearch', 'input', e => { F.q = e.target.value.trim(); refilter(); });
      bind('#tSize', 'change', e => { P.size = +e.target.value; refilter(); });
      bind('#fDiv', 'change', e => { F.div = e.target.value; refilter(); });
      bind('#fTahap', 'change', e => { F.tahap = e.target.value; refilter(); });
      bind('#fReset', 'click', () => {
        Object.assign(F, { q: '', div: '', tahap: '', from: '', to: '' });
        ['#tSearch', '#fDiv', '#fTahap'].forEach(s => { const el = $(s); if (el) el.value = ''; });
        refilter();
      });
      bind('#btnReload', 'click', () => { SEL.clear(); renderList(); toast('Data dimuat ulang', 'secondary'); });
      bind('#btnAdd', 'click', () => { if (!SEL.size) return toast('Centang pelamar dulu', 'danger'); picModal('add', [...SEL]); });
      bind('#btnDel', 'click', () => {
        if (!SEL.size) return toast('Centang pelamar dulu', 'danger');
        if (![...SEL].some(i => S[i].pics.length)) return toast('Pelamar terpilih belum punya pewawancara', 'danger');
        picModal('del', [...SEL]);
      });
      bind('#pgPrev', 'click', () => { P.page--; renderList(); });
      bind('#pgNext', 'click', () => { P.page++; renderList(); });
      bind('#chkAll', 'change', e => { viewRows().forEach(p => { if (e.target.checked) SEL.add(p.id); else SEL.delete(p.id); }); renderList(); });
      bind('#tbody', 'change', e => {
        const c = e.target.closest('.row-chk'); if (!c) return;
        if (c.checked) SEL.add(c.dataset.id); else SEL.delete(c.dataset.id);
        updateSel();
      });
      bind('#tbody', 'click', e => { const b = e.target.closest('[data-edit]'); if (b) picModal('edit', [b.dataset.edit]); });
      $$('[data-filter]').forEach(el => el.addEventListener('click', e => {
        e.preventDefault(); F.tahap = el.dataset.filter; $('#fTahap').value = STAGES.includes(F.tahap) ? F.tahap : ''; refilter();
      }));
      // Input nama pewawancara: Enter / koma menambah, Backspace menghapus nama terakhir, klik x menghapus
      document.addEventListener('keydown', e => {
        const inp = e.target.closest ? e.target.closest('.chip-in') : null; if (!inp) return;
        const box = inp.closest('.chip-box');
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addNames(box, inp.value); inp.value = ''; }
        else if (e.key === 'Backspace' && !inp.value && CH[box.id].length) { CH[box.id].pop(); $('.chips', box).innerHTML = chipsOf(box.id); }
      });
      document.addEventListener('click', e => {
        const x = e.target.closest ? e.target.closest('[data-x]') : null;
        if (x) { const box = x.closest('.chip-box'); CH[box.id] = CH[box.id].filter(n => n !== x.dataset.x); $('.chips', box).innerHTML = chipsOf(box.id); return; }
        const bx = e.target.closest ? e.target.closest('.chip-box') : null; if (bx) $('.chip-in', bx).focus();
      });
      document.addEventListener('focusout', e => {
        const inp = e.target.closest ? e.target.closest('.chip-in') : null;
        if (inp && inp.value.trim()) { addNames(inp.closest('.chip-box'), inp.value); inp.value = ''; }
      });
      bindDetail();
      window.addEventListener('hashchange', route);
      route();
    });
  })();