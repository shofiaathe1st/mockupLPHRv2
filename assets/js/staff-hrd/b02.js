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
    // Lowongan (dari B-01, nomor PSDM sama dengan B-01). Jumlah pelamar per lowongan tidak melebihi jumlah SDM yang diminta.
    // probing: string biasa, atau { q, sub }
    const LOW = {
      'PSDM-0015': { posisi: 'Staff Penagihan', divisi: 'Finance', pengaju: 'Jennie', probing: ['Pengalaman penagihan atau administrasi keuangan apa yang Anda miliki?', 'Bagaimana Anda menangani pihak yang terlambat membayar?', 'Bagaimana Anda menilai kemampuan Excel Anda?', 'Apakah Anda bersedia bekerja lebih lama saat akhir bulan?'] },
      'PSDM-0016': { posisi: 'Staff Admisi', divisi: 'Business Development', pengaju: 'Nayeon', probing: ['Pengalaman melayani calon pelanggan atau orang tua apa yang Anda miliki?', 'Bagaimana Anda menangani keberatan soal biaya pendidikan?', 'Seberapa baik kemampuan Excel Anda?', 'Apakah Anda bersedia bekerja saat open house di akhir pekan?'] },
      'PSDM-0017': { posisi: 'Petugas Kebersihan', divisi: 'General Affair', pengaju: 'Joy', probing: ['Apakah Anda pernah bekerja sebagai petugas kebersihan?', 'Apakah Anda bersedia masuk pukul 05.30?', 'Bagaimana Anda membagi area kerja yang luas?'] },
      'PSDM-0018': { posisi: 'Staff Kasir', divisi: 'Finance', pengaju: 'Soyeon', probing: ['Di mana pengalaman kasir Anda sebelumnya?', 'Bagaimana Anda menangani selisih kas saat tutup hari?', 'Aplikasi kasir apa yang pernah Anda gunakan?'] },
      'PSDM-0019': { posisi: 'Guru Matematika', divisi: 'Pendidikan', pengaju: 'Felix', probing: ['Berapa lama pengalaman Anda mengajar matematika?', 'Pernahkah Anda membimbing siswa olimpiade?', { q: 'Bagaimana Anda menjelaskan konsep sulit kepada siswa yang tertinggal?', sub: ['contoh metode yang dipakai', 'cara memastikan siswa paham'] }, 'Apakah Anda bersedia mengajar di akhir pekan?'] },
      'PSDM-0020': { posisi: 'Staff Rekrutmen', divisi: 'Human Resource Department', pengaju: 'Sunghoon', probing: ['Pengalaman rekrutmen apa yang Anda miliki?', 'Bagaimana Anda melakukan screening CV dalam jumlah banyak?', 'Platform job portal apa yang pernah Anda gunakan?', 'Bagaimana Anda menangani pelamar yang tidak hadir saat wawancara?'] }
    };
    // Link Google Drive per pelamar (berkas + hasil psikotes digabung di sini sampai notula & flowchart final)
    const driveOf = p => 'https://drive.google.com/drive/folders/' + p.id.toLowerCase();
    // Daftar karyawan calon PIC (nama depan / panggilan) per divisi. Ganti dengan data karyawan asli.
    const EMP = [
      { n: 'Minnie', d: 'Business Development' }, { n: 'Changbin', d: 'Business Development' }, { n: 'Heeseung', d: 'Business Development' },
      { n: 'Seungmin', d: 'Human Resource Department' }, { n: 'Sunoo', d: 'Human Resource Department' }, { n: 'Ni-ki', d: 'Human Resource Department' },
      { n: 'Han', d: 'General Affair' }, { n: 'Jay', d: 'General Affair' }, { n: 'Yuqi', d: 'General Affair' },
      { n: 'Hyunjin', d: 'Pendidikan' }, { n: 'Jake', d: 'Pendidikan' }, { n: 'Shuhua', d: 'Pendidikan' },
      { n: 'Miyeon', d: 'Finance' }, { n: 'Jungwon', d: 'Finance' }, { n: 'Lee Know', d: 'Finance' }
    ];
    const DIVS = [...new Set(EMP.map(e => e.d))].sort();
    const divOf = n => (EMP.find(e => e.n === n) || {}).d || '';
    const STAGES = ['Baru masuk', 'Berkas diperiksa', 'Siap di-assign', 'Sudah di-assign'];
    const SC = { 'Baru masuk': 'warning', 'Berkas diperiksa': 'info', 'Siap di-assign': 'secondary', 'Sudah di-assign': 'success' };
    const GROUP = { periksa: ['Baru masuk'], proses: ['Berkas diperiksa', 'Siap di-assign'], assign: ['Sudah di-assign'] };
    const REKC = { 'Direkomendasikan': 'success', 'Tidak direkomendasikan': 'danger' };

    // [id, lowongan, nama, email, wa, tgl melamar, domisili, pendidikan, pengalaman, aplikasi/program digital, paling cepat mulai, harapan gaji, kode form]
    const R = [
      ['PSDM-0015-0', 'PSDM-0015', 'Martin', 'martin@mail.com', '081234567801', '2026-11-27', 'Surabaya', 'S1 Akuntansi', '2 tahun di bagian penagihan', 'Excel, Accurate, e-Faktur', '2026-12-15', 'Rp 5.500.000', 'FR-00206'],
      ['PSDM-0016-0', 'PSDM-0016', 'Jiwoo', 'jiwoo@mail.com', '081234567802', '2026-11-28', 'Sidoarjo', 'D3 Administrasi Bisnis', '1 tahun sebagai customer service', 'Excel, Google Sheets, CRM', '2026-12-15', 'Rp 4.800.000', 'FR-00207'],
      ['PSDM-0016-1', 'PSDM-0016', 'Ruka', 'ruka@mail.com', '081234567803', '2026-11-28', 'Gresik', 'S1 Komunikasi', '2 tahun sebagai staf admisi kampus', 'Excel, Canva, CRM', '2026-12-10', 'Rp 5.500.000', 'FR-00208'],
      ['PSDM-0017-0', 'PSDM-0017', 'James', 'james@mail.com', '081234567811', '2026-11-26', 'Surabaya', 'SMA', '2 tahun petugas kebersihan gedung', 'Peralatan kebersihan, pembagian area kerja', '2026-12-01', 'Rp 3.200.000', 'FR-00209'],
      ['PSDM-0017-1', 'PSDM-0017', 'Yuha', 'yuha@mail.com', '081234567812', '2026-11-27', 'Sidoarjo', 'SMK', '1 tahun cleaning service hotel', 'Peralatan kebersihan', '2026-12-01', 'Rp 3.000.000', 'FR-00210'],
      ['PSDM-0017-2', 'PSDM-0017', 'Asa', 'asa@mail.com', '081234567813', '2026-11-28', 'Surabaya', 'SMK', '6 bulan cleaning service mal', 'Peralatan kebersihan', '2026-12-05', 'Rp 2.900.000', 'FR-00211'],
      ['PSDM-0018-0', 'PSDM-0018', 'Carmen', 'carmen@mail.com', '081234567821', '2026-11-27', 'Surabaya', 'SMK Akuntansi', '2 tahun kasir minimarket', 'Aplikasi kasir, Excel dasar', '2026-12-01', 'Rp 4.000.000', 'FR-00212'],
      ['PSDM-0019-0', 'PSDM-0019', 'Pharita', 'pharita@mail.com', '081234567822', '2026-11-28', 'Sidoarjo', 'S1 Pendidikan Matematika', '2 tahun mengajar di bimbel', 'Zoom, Google Classroom', '2026-12-15', 'Rp 4.500.000', 'FR-00213'],
      ['PSDM-0019-1', 'PSDM-0019', 'Stella', 'stella@mail.com', '081234567823', '2026-11-29', 'Surabaya', 'S1 Matematika', '1 tahun asisten dosen, pembimbing olimpiade', 'GeoGebra, Google Classroom', '2026-12-10', 'Rp 5.000.000', 'FR-00214'],
      ['PSDM-0020-0', 'PSDM-0020', 'Ema', 'ema@mail.com', '081234567831', '2026-11-29', 'Surabaya', 'S1 Psikologi', '1 tahun sebagai staf HR', 'Excel, job portal, Google Workspace', '2026-12-08', 'Rp 5.000.000', 'FR-00215']
    ];
    const PELAMAR = R.map(([id, low, nama, email, wa, tgl, domisili, pend, peng, skill, mulai, gaji, kode]) =>
      ({ id, low, nama, email, wa, tgl, domisili, pend, peng, skill, mulai, gaji, kode }));

    // Isian form lamaran (CONTOH). Nama kolom mengikuti form asli di team.leapsurabaya.sch.id/rekruitmen.
    const FORM_DEF = { sehat: 'Tidak ada riwayat penyakit serius', toefl: '-', daring: 'Tidak', appDaring: '-', tiktok: '-', linkedin: '-',
      tahuLeap: 'Lembaga pendidikan dan teknologi di Surabaya', laptop: 'Ya', internet: 'WiFi rumah dan paket data', kegiatan: 'Bekerja',
      rencana3: 'Berkembang di bidang yang sama', sumber: 'Instagram LEAP', wfo: 'Bersedia' };
    const FORM = {
      'PSDM-0015-0': { lengkap: 'Martin Adi Pratama', ttl: 'Surabaya, 14 Maret 1999', jk: 'Laki-laki', alamat: 'Jl. Kertajaya Indah 12, Surabaya', nikah: 'Belum menikah', kerja: 'Staf Penagihan, CV Maju Jaya', ig: 'https://instagram.com/martin.adi', linkedin: 'https://linkedin.com/in/martin-adi', mobilitas: 'Motor pribadi', resign: 'Ya, setelah masa kontrak berakhir' },
      'PSDM-0016-0': { lengkap: 'Jiwoo Anggraini', ttl: 'Sidoarjo, 2 Juli 2000', jk: 'Perempuan', alamat: 'Jl. Pahlawan 45, Sidoarjo', nikah: 'Belum menikah', kerja: 'Customer Service, PT Nusantara Retail', ig: 'https://instagram.com/jiwoo.ang', mobilitas: 'Motor pribadi', resign: 'Ya, sudah mengajukan pengunduran diri' },
      'PSDM-0016-1': { lengkap: 'Ruka Safitri', ttl: 'Gresik, 21 Januari 1997', jk: 'Perempuan', alamat: 'Jl. Veteran 8, Gresik', nikah: 'Menikah', kerja: 'Staf Admisi, Universitas Swasta Gresik', ig: 'https://instagram.com/ruka.sf', linkedin: 'https://linkedin.com/in/ruka-safitri', mobilitas: 'Mobil pribadi', resign: 'Ya, menunggu pengunduran diri diproses' },
      'PSDM-0017-0': { lengkap: 'James Kurniawan', ttl: 'Surabaya, 5 Februari 1996', jk: 'Laki-laki', alamat: 'Jl. Kenjeran 102, Surabaya', nikah: 'Menikah', kerja: 'Petugas Kebersihan, Gedung Perkantoran Surabaya', ig: '-', mobilitas: 'Motor pribadi', resign: 'Tidak, saat ini belum bekerja' },
      'PSDM-0017-1': { lengkap: 'Yuha Rahmawati', ttl: 'Sidoarjo, 11 November 2002', jk: 'Perempuan', alamat: 'Jl. Raya Waru 33, Sidoarjo', nikah: 'Belum menikah', kerja: 'Cleaning Service, Hotel Bintang Timur', ig: '-', mobilitas: 'Motor pribadi', resign: 'Ya, bisa berhenti kapan saja' },
      'PSDM-0017-2': { lengkap: 'Asa Nugraha', ttl: 'Surabaya, 18 April 2003', jk: 'Laki-laki', alamat: 'Jl. Manyar Kertoarjo 5, Surabaya', nikah: 'Belum menikah', kerja: 'Cleaning Service, Mal Surabaya', ig: 'https://instagram.com/asa.ngr', mobilitas: 'Motor pribadi', resign: 'Ya, bisa berhenti kapan saja' },
      'PSDM-0018-0': { lengkap: 'Carmen Wulandari', ttl: 'Surabaya, 9 Mei 1998', jk: 'Perempuan', alamat: 'Jl. Rungkut Madya 21, Surabaya', nikah: 'Belum menikah', kerja: 'Kasir, Minimarket Sejahtera', ig: 'https://instagram.com/carmen.wl', mobilitas: 'Motor pribadi', resign: 'Ya, kontrak berakhir Desember' },
      'PSDM-0019-0': { lengkap: 'Pharita Putri', ttl: 'Sidoarjo, 30 Agustus 2001', jk: 'Perempuan', alamat: 'Jl. Gajah Mada 17, Sidoarjo', nikah: 'Belum menikah', kerja: 'Guru Matematika, Bimbel Cerdas', daring: 'Ya', appDaring: 'Zoom, Google Meet', ig: 'https://instagram.com/pharita.pt', mobilitas: 'Motor pribadi', resign: 'Tidak, saat ini belum bekerja' },
      'PSDM-0019-1': { lengkap: 'Stella Maharani', ttl: 'Surabaya, 12 Oktober 2000', jk: 'Perempuan', alamat: 'Jl. Ketintang 14, Surabaya', nikah: 'Belum menikah', kerja: 'Asisten Dosen, Universitas Negeri Surabaya', ig: '-', mobilitas: 'Motor pribadi', resign: 'Tidak, saat ini belum bekerja' },
      'PSDM-0020-0': { lengkap: 'Ema Larasati', ttl: 'Surabaya, 3 Mei 2001', jk: 'Perempuan', alamat: 'Jl. Diponegoro 9, Surabaya', nikah: 'Belum menikah', kerja: 'Staf HR, PT Karya Mandiri', ig: 'https://instagram.com/ema.ls', linkedin: 'https://linkedin.com/in/ema-larasati', mobilitas: 'Motor pribadi', resign: 'Ya, bisa berhenti kapan saja' }
    };

    // ---------------- STATE (localStorage, opsional) ----------------
    const KEY = 'leap_b02_state_v6';
    // probe: null / 'ya' = dengan probing, 'tanpa' = tanpa probing. hasil = rekomendasi tiap PIC (diisi PIC di Halaman Karyawan, di sini hanya dibaca)
    const blank = () => ({ berkasOk: null, note: '', noteSaved: null, probe: null, ans: {}, saved: null, pics: [], hasil: {}, hist: [] });
    const SEED = {
      'PSDM-0016-0': { berkasOk: '2026-11-29T09:30', note: 'Berkas lengkap. Pengalaman sesuai level staff.', hist: [['2026-11-29T09:30', 'Berkas diperiksa oleh Coba Akun']] },
      'PSDM-0016-1': { berkasOk: '2026-11-29T14:00', note: 'Sangat relevan, pernah menangani banyak calon siswa.', saved: '2026-11-30T11:18',
        ans: { 0: 'Melayani orang tua calon siswa dan kunjungan kampus, sekitar 30 keluarga per bulan.', 1: 'Menjelaskan manfaat dan opsi cicilan, lalu menawarkan kunjungan kelas.', 2: 'Menguasai rumus dasar dan pivot table.', 3: 'Bersedia, sudah biasa saat open house.' },
        pics: ['Heeseung', 'Jungwon'],
        hasil: { Heeseung: { rek: 'Direkomendasikan', catatan: 'Komunikasi baik dan paham alur admisi.', at: '2026-12-02T15:00' } },
        hist: [['2026-11-29T14:00', 'Berkas diperiksa oleh Coba Akun'], ['2026-11-30T11:18', 'Catatan probing diperbarui oleh Coba Akun', 'probing'], ['2026-12-01T13:00', 'Pewawancara ditambahkan: Heeseung, Jungwon oleh Coba Akun']] },
      'PSDM-0017-0': { berkasOk: '2026-11-27T09:00', saved: '2026-11-27T14:58',
        ans: { 0: '2 tahun di gedung perkantoran.', 1: 'Bersedia.', 2: 'Dibagi per lantai dengan jadwal harian.' },
        pics: ['Jay'],
        hist: [['2026-11-27T09:00', 'Berkas diperiksa oleh Coba Akun'], ['2026-11-27T14:58', 'Catatan probing diperbarui oleh Coba Akun', 'probing'], ['2026-11-28T09:00', 'Pewawancara ditambahkan: Jay oleh Coba Akun']] },
      'PSDM-0017-1': { berkasOk: '2026-11-28T09:10', hist: [['2026-11-28T09:10', 'Berkas diperiksa oleh Coba Akun']] },
      'PSDM-0018-0': { berkasOk: '2026-11-28T10:00', probe: 'tanpa', note: 'Pengalaman kasir jelas, tidak perlu probing.', hist: [['2026-11-28T10:00', 'Berkas diperiksa oleh Coba Akun'], ['2026-11-28T10:05', 'Probing awal dilewati (tanpa probing) oleh Coba Akun']] },
      'PSDM-0019-0': { berkasOk: '2026-11-29T15:00', hist: [['2026-11-29T15:00', 'Berkas diperiksa oleh Coba Akun']] }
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
        if (!s.hasil || typeof s.hasil !== 'object') s.hasil = {};
        st[p.id] = s;
      });
      return st;
    }
    const S = loadState();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

    const byId = id => PELAMAR.find(p => p.id === id);
    const hasAns = s => Object.values(s.ans).some(v => String(v).trim());
    // Tahap diturunkan dari langkah yang sudah dicatat Staff HRD. 'Siap di-assign' = probing sudah dicatat ATAU ditandai tanpa probing.
    const stage = id => { const s = S[id]; return s.pics.length ? 'Sudah di-assign' : (hasAns(s) || (s.probe === 'tanpa' && s.berkasOk)) ? 'Siap di-assign' : s.berkasOk ? 'Berkas diperiksa' : 'Baru masuk'; };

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

    // Tabel: tampil 2 nama dulu, sisanya bisa dibuka (expand)
    const EXP = new Set();
    const picCell = (id, pics) => {
      if (!pics.length) return '<span class="text-secondary">-</span>';
      const open = EXP.has(id) || pics.length <= 2;
      return picBadges(open ? pics : pics.slice(0, 2)) + (pics.length > 2 ? `<button type="button" class="btn btn-link btn-sm p-0 align-baseline" data-exp="${id}">${open ? 'Ringkas' : `+${pics.length - 2} lainnya`}</button>` : '');
    };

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
          <td><div class="d-flex align-items-start gap-2"><div>${picCell(p.id, s.pics)}</div>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1 ms-auto" data-edit="${p.id}" title="Ubah pewawancara"><i class="bi bi-pencil"></i></button></div></td>
          <td><a href="B01.html#detail-${p.low}" class="text-decoration-none d-inline-block" title="Buka permintaan ${p.low}"><div>${esc(l.pengaju)}</div><div class="text-secondary" style="font-size:.62rem;line-height:1.1">${p.low}</div></a></td>
          <td class="text-end"><a href="#pelamar-${p.id}" class="btn btn-sm btn-primary text-uppercase">Detail</a></td>
        </tr>`; }).join('') : '<tr><td colspan="7" class="text-center text-secondary py-4">Tidak ada pelamar yang cocok.</td></tr>';
      updateSel();
    }
    const refilter = () => { P.page = 0; renderList(); };

    // ---------------- PILIH PEWAWANCARA: 2 filter berjenjang (1. Divisi, lalu 2. Nama Karyawan) ----------------
    const CH = { mBox: [] };
    let POOL = [];
    const chipsOf = () => CH.mBox.length
      ? CH.mBox.map(n => `<span class="badge rounded-pill text-bg-primary chip d-inline-flex align-items-center gap-1" title="${esc(divOf(n))}">${esc(n)}<button type="button" class="btn-close btn-close-white" data-x="${esc(n)}" aria-label="Hapus ${esc(n)}"></button></span>`).join('')
      : '<span class="text-secondary small">Belum ada nama dipilih</span>';
    const pickerHTML = (initial, pool, label) => {
      CH.mBox = initial.slice(); POOL = pool;
      return `<div class="row g-2 mb-3">
          <div class="col-6"><label class="form-label small fw-semibold mb-1" for="mDiv">1. Divisi</label><select id="mDiv" class="form-select"></select></div>
          <div class="col-6"><label class="form-label small fw-semibold mb-1" for="mNama">2. Nama karyawan</label><select id="mNama" class="form-select" disabled></select></div>
        </div>
        <label class="form-label small fw-semibold mb-1">${label}</label>
        <div class="chip-box form-control d-flex flex-wrap align-items-center gap-1" id="mBox"><span class="chips">${chipsOf()}</span></div>
        <div class="form-text">Pilih divisi, lalu pilih nama. Bisa lebih dari satu. Hapus nama dengan tombol x.</div>`;
    };
    function fillDiv() {
      const divs = [...new Set(POOL.map(e => e.d))].sort();
      $('#mDiv').innerHTML = '<option value="">Pilih divisi</option>' + divs.map(d => `<option>${esc(d)}</option>`).join('');
      fillNama();
    }
    function fillNama() {
      const d = $('#mDiv').value, sel = $('#mNama');
      const opts = d ? POOL.filter(e => e.d === d && !CH.mBox.includes(e.n)) : [];
      sel.innerHTML = `<option value="">${d ? (opts.length ? 'Pilih nama' : 'Semua nama sudah dipilih') : 'Pilih divisi dulu'}</option>` + opts.map(e => `<option>${esc(e.n)}</option>`).join('');
      sel.disabled = !d || !opts.length;
    }
    const refreshChips = () => { const c = $('#mBox .chips'); if (c) c.innerHTML = chipsOf(); };

    // ---------------- MODAL PEWAWANCARA (tambah / ubah / hapus) ----------------
    let MODAL = { mode: '', ids: [] };
    function picModal(mode, ids) {
      MODAL = { mode, ids };
      let m = $('#picModal');
      if (!m) {
        m = document.createElement('div'); m.id = 'picModal'; m.className = 'modal fade'; m.tabIndex = -1;
        m.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title" id="picTitle"></h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body" id="picBody"></div><div class="modal-footer"><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button><button type="button" class="btn" id="picOk"></button></div></div></div>';
        document.body.appendChild(m);
        m.addEventListener('click', e => {
          if (e.target.closest('#picOk')) return applyModal();
          const x = e.target.closest('[data-x]');
          if (x) { CH.mBox = CH.mBox.filter(n => n !== x.dataset.x); refreshChips(); fillNama(); }
        });
        m.addEventListener('change', e => {
          if (e.target.id === 'mDiv') fillNama();
          if (e.target.id === 'mNama' && e.target.value) { CH.mBox.push(e.target.value); refreshChips(); fillNama(); }
        });
      }
      const names = ids.map(i => esc(byId(i).nama)).join(', ');
      let title, body, okTxt, okCls, pool, initial = [], label = 'Pewawancara terpilih';
      if (mode === 'add') {
        title = 'Tambah pewawancara'; okTxt = 'Tambahkan & kirim notifikasi'; okCls = 'btn-success'; pool = EMP;
        body = `<div class="small text-secondary mb-3">Untuk ${ids.length} pelamar: <b>${names}</b>. Pewawancara yang sudah ada tidak berubah.</div>`;
      } else if (mode === 'edit') {
        title = `Ubah pewawancara · ${names}`; okTxt = 'Simpan perubahan'; okCls = 'btn-primary'; initial = S[ids[0]].pics;
        pool = EMP.concat(initial.filter(n => !EMP.some(e => e.n === n)).map(n => ({ n, d: 'Lainnya' })));
        body = '<div class="small text-secondary mb-3">Untuk mengganti, hapus nama lama lalu pilih nama baru. Bisa lebih dari satu.</div>';
      } else {
        const cnt = {}; ids.forEach(i => S[i].pics.forEach(n => { cnt[n] = (cnt[n] || 0) + 1; }));
        const have = Object.keys(cnt);
        title = 'Hapus pewawancara'; okTxt = 'Hapus dari pelamar terpilih'; okCls = 'btn-danger'; label = 'Nama yang dihapus';
        pool = have.map(n => ({ n, d: divOf(n) || 'Lainnya' }));
        body = `<div class="small text-secondary mb-2">Untuk ${ids.length} pelamar: <b>${names}</b>.</div><div class="small mb-3">Pewawancara saat ini: ${have.map(n => `<b>${esc(n)}</b> (${cnt[n]})`).join(', ')}</div>`;
      }
      $('#picTitle', m).textContent = title; $('#picBody', m).innerHTML = body + pickerHTML(initial, pool, label);
      fillDiv();
      const ok = $('#picOk', m); ok.className = `btn ${okCls}`; ok.textContent = okTxt;
      bootstrap.Modal.getOrCreateInstance(m).show();
    }
    function applyModal() {
      const m = $('#picModal'), { mode, ids } = MODAL;
      const chosen = CH.mBox.slice();
      if (!chosen.length && mode !== 'edit') return toast(mode === 'add' ? 'Pilih minimal satu pewawancara' : 'Pilih nama pewawancara yang mau dihapus', 'danger');
      const notified = new Set();
      ids.forEach(id => {
        const cur = S[id].pics;
        const next = mode === 'add' ? cur.concat(chosen) : mode === 'edit' ? chosen : cur.filter(n => !chosen.includes(n));
        const added = setPics(id, next);
        added.forEach(n => notified.add(n));
        // Notifikasi ke PIC; PIC membukanya di Halaman Karyawan (menu Wawancara Saya)
        if (added.length && window.pushNotif) { const p = byId(id); window.pushNotif({ t: 'Penugasan pewawancara', d: `${added.join(', ')} ditugaskan untuk ${p.nama} · ${LOW[p.low].posisi}`, h: `wawancara.html#pelamar-${id}` }); }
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
      const drv = driveOf(p), f = Object.assign({}, FORM_DEF, FORM[p.id] || {});
      const drive = drv ? `<a href="${esc(drv)}" target="_blank" rel="noopener">Link Drive</a>` : '-';
      const items = [
        ['Identitas pelamar', [
          ['Nama Lengkap / Panggilan', `${esc(f.lengkap || p.nama)} / ${esc(p.nama)}`],
          ['Tempat, Tanggal Lahir', esc(f.ttl || '-')],
          ['Jenis Kelamin', esc(f.jk || '-')],
          ['Alamat', esc(f.alamat || '-')],
          ['Domisili', esc(p.domisili)],
          ['CV, ijazah, transkrip, KTP, NPWP, KK, sertifikat (TOEFL dll) dan hasil psikotes', drive],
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
      const s = S[id], l = LOW[p.low], st = stage(id), drv = driveOf(p), tanpa = s.probe === 'tanpa';
      const probing = l.probing.map((x, i) => {
        const q = typeof x === 'string' ? esc(x) : `${esc(x.q)}<ul class="small text-secondary mt-1 mb-0">${x.sub.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
        return `<div class="mb-3"><div class="fw-semibold small mb-1">${i + 1}. ${q}</div>
          <textarea class="form-control" rows="2" data-ans="${i}" placeholder="Catat jawaban pelamar...">${esc(s.ans[i] || '')}</textarea></div>`;
      }).join('');
      const hasilRows = s.pics.length ? s.pics.map(n => { const h = s.hasil[n]; return `
        <div class="border rounded-3 p-3 mb-2">
          <div class="d-flex justify-content-between align-items-start gap-2"><div><b>${esc(n)}</b> <span class="small text-secondary ms-1">${esc(divOf(n))}</span></div>
            ${h ? `<span class="badge text-bg-${REKC[h.rek] || 'secondary'}">${esc(h.rek)}</span>` : '<span class="badge text-bg-secondary">Belum diisi</span>'}</div>
          ${h ? `<div class="small mt-2">${esc(h.catatan || '-')}</div><div class="small text-secondary mt-1">${ft(h.at)}</div>` : ''}
        </div>`; }).join('') : '<div class="text-secondary small">Belum ada pewawancara. Klik Ubah untuk menambahkan.</div>';
      const flow = (title, active, steps) => `<div class="col-md-6"><div class="rounded-3 p-3 h-100 border ${active ? 'border-primary bg-primary-subtle' : ''}">
          <div class="fw-semibold mb-2">${title}${active ? ' <span class="badge text-bg-primary ms-1">Dipakai</span>' : ''}</div>
          <ol class="ps-3 mb-0 small">${steps.map(x => `<li class="mb-1">${x}</li>`).join('')}</ol></div></div>`;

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
              <div class="card-header"><h3 class="card-title">Berkas &amp; psikotes</h3>
                <div class="card-tools"><a href="${esc(drv)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary"><i class="bi bi-folder2-open me-1"></i>Buka Google Drive</a></div></div>
              <div class="card-body">
                <div class="small text-secondary mb-3">CV, ijazah, KTP dan hasil psikotes ada di satu link Google Drive ini.</div>
                <div class="small text-secondary mb-1">Pemeriksaan berkas</div>
                ${s.berkasOk
                  ? `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Sudah diperiksa · ${ft(s.berkasOk)}</span>`
                  : `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="swBerkas"><label class="form-check-label" for="swBerkas">Tandai berkas sudah diperiksa</label></div><div class="form-text">Setelah ditandai, tidak bisa dibatalkan.</div>`}
              </div></div>

            <div class="card card-success card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Hasil screening awal</h3>
                <div class="card-tools small d-flex align-items-center gap-2"><span id="saveNote">${indicator(s.noteSaved, 'Tersimpan otomatis')}</span><button type="button" class="btn btn-sm btn-primary" data-save="note"><i class="bi bi-save me-1"></i>Simpan</button></div></div>
              <div class="card-body">
                <label class="form-label small fw-semibold" for="inNote">Catatan hasil screening</label>
                <textarea id="inNote" class="form-control" rows="3" placeholder="Catat hasil screening awal pelamar">${esc(s.note)}</textarea>
              </div></div>

            <div class="card card-secondary card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Alur wawancara</h3></div>
              <div class="card-body">
                <div class="row g-3">
                  ${flow('Dengan probing', !tanpa, ['Pertanyaan probing dikirim ke pelamar lewat WA bersama form lamaran (dari B-01)', 'Periksa berkas dan catat hasil screening awal', 'Catat jawaban probing awal pelamar', 'Assign pewawancara (PIC)'])}
                  ${flow('Tanpa probing', tanpa, ['Periksa berkas dan catat hasil screening awal', 'Tandai &quot;Tanpa probing&quot; di kartu probing', 'Assign pewawancara (PIC)'])}
                </div>
                <div class="small text-secondary mt-3"><i class="bi bi-info-circle me-1"></i>Catatan probing dan hasil screening awal otomatis tampil di tampilan PIC. Staff HRD tidak ikut wawancara utama di kantor. PIC mengisi rekomendasi dan catatan wawancara lewat Halaman Karyawan.</div>
              </div></div>

            <div class="card card-info card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Probing awal &amp; catatan wawancara awal</h3>
                <div class="card-tools small d-flex align-items-center gap-2">
                  <div class="btn-group btn-group-sm" role="group" aria-label="Mode probing">
                    <button type="button" class="btn ${tanpa ? 'btn-outline-primary' : 'btn-primary'}" data-probe="ya">Dengan probing</button>
                    <button type="button" class="btn ${tanpa ? 'btn-primary' : 'btn-outline-primary'}" data-probe="tanpa">Tanpa probing</button></div>
                  ${tanpa ? '' : `<span id="saveProb">${indicator(s.saved, 'Tersimpan otomatis')}</span><button type="button" class="btn btn-sm btn-primary" data-save="ans"><i class="bi bi-save me-1"></i>Simpan</button>`}</div></div>
              <div class="card-body">
                ${tanpa
                  ? '<div class="text-secondary small"><i class="bi bi-skip-forward-circle me-1"></i>Pelamar ini tanpa probing awal. Langsung lanjut ke penugasan pewawancara.</div>'
                  : `<div class="small text-secondary mb-3">Pertanyaan diambil dari permintaan <a href="B01.html#detail-${p.low}">${p.low}</a> di B-01. Catatan tersimpan otomatis.</div>${probing}`}
              </div></div>

            <div class="card card-primary card-outline mb-0">
              <div class="card-header"><h3 class="card-title">Pewawancara &amp; hasil wawancara</h3>
                <div class="card-tools"><button type="button" class="btn btn-sm btn-outline-primary" data-editpic="1"><i class="bi bi-pencil me-1"></i>Ubah</button></div></div>
              <div class="card-body">
                ${hasilRows}
                <div class="form-text mt-2">Rekomendasi dan catatan diisi oleh masing-masing pewawancara lewat Halaman Karyawan (menu Wawancara Saya). Staff HRD hanya melihat.</div>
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
        const pr = e.target.closest('[data-probe]');
        if (pr) {
          const s = S[curId]; if (!s || (s.probe || 'ya') === pr.dataset.probe) return;
          clearTimeout(timer); s.probe = pr.dataset.probe;
          log(curId, s.probe === 'tanpa' ? `Probing awal dilewati (tanpa probing) oleh ${ME}` : `Kembali ke dengan probing oleh ${ME}`);
          save(); renderDetail(curId); return;
        }
        if (e.target.closest('[data-editpic]')) { picModal('edit', [curId]); return; }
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
      bind('#tbody', 'click', e => {
        const x = e.target.closest('[data-exp]'); if (x) { if (EXP.has(x.dataset.exp)) EXP.delete(x.dataset.exp); else EXP.add(x.dataset.exp); renderList(); return; }
        const b = e.target.closest('[data-edit]'); if (b) picModal('edit', [b.dataset.edit]);
      });
      $$('[data-filter]').forEach(el => el.addEventListener('click', e => {
        e.preventDefault(); F.tahap = el.dataset.filter; $('#fTahap').value = STAGES.includes(F.tahap) ? F.tahap : ''; refilter();
      }));
      bindDetail();
      window.addEventListener('hashchange', route);
      route();
    });
  })();