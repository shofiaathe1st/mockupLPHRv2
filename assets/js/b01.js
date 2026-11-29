/* =========================================================
   B-01 Permintaan Karyawan Baru - Staff HRD (AdminLTE 4)
   Semua data di bawah = CONTOH. Ganti DATA dengan data asli (API).
   Staff HRD hanya melihat permintaan yang SUDAH disetujui Kadiv HRD
   (permintaan yang belum disetujui tampil di role Kadiv HRD).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BLNF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  // Format lengkap: hari, tanggal, bulan, tahun (+ jam kalau ada). Contoh: Sabtu, 21 November 2026, 09:00
  const fdl = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${HARI[new Date(+y, m - 1, +t).getDay()]}, ${+t} ${BLNF[m - 1]} ${y}` + (d.length > 10 ? `, ${d.slice(11, 16)}` : ''); };
  const ft = d => (d.length > 10 ? `${fd(d)}, ${d.slice(11, 16)}` : fd(d));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wa = n => 'https://wa.me/62' + n.replace(/^0/, '');
  const kv = rows => `<dl class="kv mb-0">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

  // Scrollbar sidebar (sama seperti main.js)
  document.addEventListener('DOMContentLoaded', () => {
    const w = $('.sidebar-wrapper');
    if (w && window.OverlayScrollbarsGlobal) window.OverlayScrollbarsGlobal.OverlayScrollbars(w, { scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true } });
  });

  // ---------------- DATA CONTOH ----------------
  const SC = { 'Menunggu Approval': 'warning', Disetujui: 'success', Revisi: 'info', Ditolak: 'danger' };
  const PC = { Baru: 'primary', Diproses: 'info', Diterima: 'success' };
  const P = (nama, email, wa, tgl, status, domisili, pend, peng) => ({ nama, email, wa, tgl, status, domisili, pend, peng });
  // probing: string biasa, atau { q: 'pertanyaan', sub: ['poin', ...] }
  const DATA = [
    { id: 'PSDM-0020', tgl: '2026-11-25', nama: 'Sunghoon', wa: '081234560020', jenis: 'Karyawan', jabatan: 'Staff HRD', divisi: 'Human Resource Department', posisi: 'Staff Rekrutmen', jumlah: 1, tipe: 'Full Time', alasan: 'Volume rekrutmen meningkat menjelang tahun ajaran baru.', status: 'Disetujui', ap: '2026-11-26', form: 'FR-00204', pdf: { nama: 'Soal_Tes_Staff_Rekrutmen.pdf', at: '2026-11-25T15:10' },
      syarat: ['Pendidikan minimal S1 Psikologi atau Manajemen SDM', 'Pengalaman rekrutmen atau administrasi HR minimal 1 tahun', 'Mampu melakukan wawancara dan screening berkas', 'Menguasai Microsoft Office dan Google Workspace', 'Komunikatif dan teliti'],
      probing: ['Pengalaman rekrutmen apa yang Anda miliki?', 'Bagaimana Anda melakukan screening CV dalam jumlah banyak?', 'Platform job portal apa yang pernah Anda gunakan?', 'Bagaimana Anda menangani pelamar yang tidak hadir saat wawancara?'] },
    { id: 'PSDM-0019', tgl: '2026-11-24', nama: 'Felix', wa: '081234560019', jenis: 'Karyawan', jabatan: 'Staff Pendidikan', divisi: 'Pendidikan', posisi: 'Guru Matematika', jumlah: 2, tipe: 'Part Time', alasan: 'Penambahan kelas persiapan olimpiade matematika.', status: 'Disetujui', ap: '2026-11-25', form: 'FR-00203', pdf: { nama: 'Soal_Tes_Guru_Matematika.pdf', at: '2026-11-24T10:20' },
      syarat: ['Pendidikan minimal S1 Matematika atau Pendidikan Matematika', 'Pengalaman mengajar minimal 1 tahun', 'Memahami materi olimpiade tingkat SMP dan SMA', 'Sabar dan mampu menjelaskan materi dengan runtut', 'Wilayah kerja Surabaya dan Sidoarjo'],
      probing: ['Berapa lama pengalaman Anda mengajar matematika?', 'Pernahkah Anda membimbing siswa olimpiade?', 'Bagaimana Anda menjelaskan konsep sulit kepada siswa yang tertinggal?', 'Apakah Anda bersedia mengajar di akhir pekan?'] },
    { id: 'PSDM-0018', tgl: '2026-11-24', nama: 'Soyeon', wa: '081234560018', jenis: 'Karyawan', jabatan: 'Staff Finance', divisi: 'Finance', posisi: 'Staff Kasir', jumlah: 1, tipe: 'Full Time', alasan: 'Pengganti kasir yang cuti panjang.', status: 'Disetujui', ap: '2026-11-25', form: 'FR-00202', pdf: { nama: 'Soal_Tes_Staff_Kasir.pdf', at: '2026-11-24T09:05' },
      syarat: ['Pendidikan minimal SMA/SMK, diutamakan jurusan Akuntansi', 'Pengalaman sebagai kasir minimal 1 tahun', 'Teliti dalam menghitung dan mencatat transaksi', 'Jujur dan bertanggung jawab atas uang tunai', 'Menguasai aplikasi kasir atau Excel dasar'],
      probing: ['Di mana pengalaman kasir Anda sebelumnya?', 'Bagaimana Anda menangani selisih kas saat tutup hari?', 'Aplikasi kasir apa yang pernah Anda gunakan?'] },
    { id: 'PSDM-0017', tgl: '2026-11-23', nama: 'Joy', wa: '081234560017', jenis: 'Kadiv Lain', jabatan: 'Kepala Divisi', divisi: 'General Affair', posisi: 'Petugas Kebersihan', jumlah: 3, tipe: 'Freelance', alasan: 'Perawatan gedung baru kampus.', status: 'Disetujui', ap: '2026-11-24', form: 'FR-00201', pdf: { nama: 'Soal_Tes_Petugas_Kebersihan.pdf', at: '2026-11-23T13:40' },
      syarat: ['Pendidikan minimal SD/SMP', 'Sehat jasmani dan rajin', 'Bersedia bekerja pagi hari sebelum jam sekolah', 'Memiliki pengalaman kebersihan gedung menjadi nilai tambah', 'Domisili Surabaya'],
      probing: ['Apakah Anda pernah bekerja sebagai petugas kebersihan?', 'Apakah Anda bersedia masuk pukul 05.30?', 'Bagaimana Anda membagi area kerja yang luas?'] },
    { id: 'PSDM-0016', tgl: '2026-11-23', nama: 'Nayeon', wa: '081234560016', jenis: 'Kadiv Lain', jabatan: 'Kepala Divisi', divisi: 'Business Development', posisi: 'Staff Admisi', jumlah: 2, tipe: 'Full Time', alasan: 'Target penerimaan siswa baru gelombang kedua.', status: 'Disetujui', ap: '2026-11-24', form: 'FR-00200', pdf: { nama: 'Soal_Tes_Staff_Admisi.pdf', at: '2026-11-23T11:15' },
      syarat: ['Pendidikan minimal D3 semua jurusan, diutamakan Komunikasi', 'Pengalaman customer service atau admisi minimal 1 tahun', 'Komunikatif dan ramah dalam melayani orang tua calon siswa', 'Menguasai Microsoft Excel dan Google Sheets', 'Bersedia bekerja pada akhir pekan saat open house'],
      probing: ['Pengalaman melayani calon pelanggan atau orang tua apa yang Anda miliki?', 'Bagaimana Anda menangani keberatan soal biaya pendidikan?', 'Seberapa baik kemampuan Excel Anda?', 'Apakah Anda bersedia bekerja saat open house di akhir pekan?'] },
    { id: 'PSDM-0015', tgl: '2026-11-22', nama: 'Jennie', wa: '088989660340', jenis: 'Kadiv Lain', jabatan: 'Kepala Divisi', divisi: 'Finance', posisi: 'Staff Penagihan', jumlah: 1, tipe: 'Full Time', alasan: 'Penagihan administrasi siswa meningkat di akhir semester.', status: 'Disetujui', ap: '2026-11-23', form: 'FR-00191', pdf: { nama: 'Soal_Tes_Staff_Penagihan.pdf', at: '2026-11-22T14:30' },
      syarat: ['Pendidikan minimal D3 Akuntansi atau Keuangan', 'Pengalaman di bidang penagihan atau administrasi keuangan minimal 1 tahun', 'Menguasai Microsoft Excel', 'Komunikatif dan sopan dalam berkomunikasi dengan orang tua siswa', 'Teliti dan dapat bekerja dengan tenggat waktu'],
      probing: ['Pengalaman penagihan atau administrasi keuangan apa yang Anda miliki?', 'Bagaimana Anda menangani pihak yang terlambat membayar?', 'Bagaimana Anda menilai kemampuan Excel Anda?', 'Apakah Anda bersedia bekerja lebih lama saat akhir bulan?'] }
  ];
  // Permintaan lama dari pengaju (histori). Yang sudah ada di DATA ikut otomatis.
  const HIST_EXTRA = [];

  // ---------------- STATE (localStorage, opsional) ----------------
  // Satu tautan form = satu pelamar. Dibuat Staff HRD SETELAH ada pelamar, jadi nama & no WA pelamar sudah diketahui.
  //   link = { code, at, pelamar: { nama, wa }, drive, copied, sent: { at, by } | null, used: { by, at } | null }
  //   drive  = link Google Drive berkas pelamar tersebut (wajib, diisi Staff HRD saat membuat tautan)
  //   copied = waktu tautan disalin / WhatsApp dibuka
  //   sent   = dicatat Staff HRD lewat tombol (sistem belum bisa mendeteksi WhatsApp)
  //   used   = diisi SISTEM saat pelamar mengirim form (tautan tidak bisa dipakai lagi)
  const KEY = 'leap_b01_state_v5';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  S = S || {}; S.links = S.links || {}; S.pdfDl = S.pdfDl || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } };

  const byId = id => DATA.find(d => d.id === id);
  const approved = () => DATA.filter(d => d.status === 'Disetujui');
  const histOf = d => DATA.map(x => ({ id: x.id, tgl: x.tgl, nama: x.nama, posisi: x.posisi, jumlah: x.jumlah, status: x.status }))
    .concat(HIST_EXTRA).filter(h => h.nama === d.nama).sort((a, b) => b.tgl.localeCompare(a.tgl));
  const ME = 'Coba Akun'; // nama Staff HRD yang sedang login (ambil dari akun)
  const codeNum = c => +c.replace(/\D/g, '');
  const mkCode = n => 'FR-' + String(n).padStart(5, '0');
  const linksOf = d => S.links[d.id] || (S.links[d.id] = []);
  // Hanya dua tahap: Perlu disiapkan dan Sudah dikirim.
  // Sudah dikirim = jumlah tautan pelamar sudah mencukupi kebutuhan SDM (minimal sebanyak jumlah diminta) DAN semuanya sudah dikirim.
  // Pelamar boleh lebih banyak dari kebutuhan; menambah tautan baru yang belum dikirim mengembalikan status ke Perlu disiapkan.
  const stage = id => { const d = byId(id), L = linksOf(d); return L.length >= d.jumlah && L.every(l => l.sent) ? { t: 'Sudah dikirim', c: 'success' } : { t: 'Perlu disiapkan', c: 'warning' }; };
  // Kode tidak pernah dipakai ulang: nomor terakhir yang pernah dibuat disimpan di S.seq
  const nextCode = () => { const n = Math.max(S.seq || 0, ...DATA.map(d => codeNum(d.form)), ...approved().flatMap(d => linksOf(d).map(l => codeNum(l.code)))) + 1; S.seq = n; return mkCode(n); };
  const urlOf = l => 'https://leap.id/lamaran/' + l.code;
  const pdfName = d => (d.pdf || {}).nama || 'Soal_Tes_Skill.pdf'; // PDF soal tes dikirim oleh pengaju
  const normWa = v => { let n = v.replace(/[\s\-().]/g, ''); if (n.startsWith('+62')) n = '0' + n.slice(3); else if (n.startsWith('62')) n = '0' + n.slice(2); return /^0\d{8,13}$/.test(n) ? n : null; };
  const okDrive = v => /^https:\/\/(drive|docs)\.google\.com\/\S+$/i.test(v);
  // Pesan WhatsApp ke PELAMAR (Staff HRD mengirim manual; PDF soal tes dilampirkan sendiri di WhatsApp)
  const waMsg = (d, l) => `Halo, ${l.pelamar.nama}.\n\nLowongan ${d.posisi} dengan ID ${d.id} sudah aktif ya.\n\nForm lamaran:\n${urlOf(l)}\n\nTerima kasih.`;
  const waLink = (d, l) => wa(l.pelamar.wa) + '?text=' + encodeURIComponent(waMsg(d, l));
  const markCopied = l => { if (!l.copied) { l.copied = nowISO(); save(); } };
  let cur = 'PSDM-0015'; // permintaan terpilih untuk Persiapan & Kirim

  // ---------------- UTIL ----------------
  function toast(msg, type = 'dark') {
    const t = document.createElement('div');
    t.className = `toast-lite text-bg-${type}`; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2400);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove();
    }
    toast('Tautan disalin', 'success');
  }

  // ---------------- 1. DAFTAR PERMINTAAN ----------------
  const F = { q: '', status: '', jenis: '', from: '', to: '' };
  function filtered() {
    const q = F.q.toLowerCase();
    return DATA.filter(d =>
      (!q || [d.id, d.nama, d.divisi, d.posisi].join(' ').toLowerCase().includes(q)) &&
      (!F.status || stage(d.id).t === F.status) &&
      (!F.jenis || d.jenis === F.jenis) && (!F.from || d.tgl >= F.from) && (!F.to || d.tgl <= F.to));
  }
  // Progres tautan pelamar: berapa tautan sudah dibuat dari kebutuhan SDM, dan sisanya
  function progCell(d) {
    const L = linksOf(d), n = L.length, sisa = Math.max(d.jumlah - n, 0), belum = L.filter(l => !l.sent).length, pct = Math.min(n / d.jumlah, 1) * 100;
    return `<td style="min-width:140px"><div class="small"><b>${n}</b> dari ${d.jumlah} tautan</div>
      <div class="progress mt-1" role="progressbar" aria-label="Tautan pelamar ${esc(d.id)}" aria-valuenow="${Math.min(n, d.jumlah)}" aria-valuemin="0" aria-valuemax="${d.jumlah}" style="height:6px"><div class="progress-bar ${sisa ? 'bg-warning' : 'bg-success'}" style="width:${pct}%"></div></div>
      <div class="small mt-1 ${sisa ? 'text-warning-emphasis fw-semibold' : 'text-secondary'}">${sisa ? `Sisa ${sisa}` : belum ? `${belum} belum dikirim` : 'Terpenuhi'}</div></td>`;
  }
  function renderPengajuan() {
    const c = t => DATA.filter(d => stage(d.id).t === t).length;
    const put = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    put('#cTotal', DATA.length); put('#cNeed', c('Perlu disiapkan')); put('#cSent', c('Sudah dikirim'));
    const nb = $('#cNeedBadge'); if (nb) { nb.textContent = c('Perlu disiapkan'); nb.classList.toggle('d-none', !c('Perlu disiapkan')); }
    $$('[data-filter]').forEach(el => el.classList.toggle('active-filter', el.dataset.filter === F.status && F.status !== ''));
    const rows = filtered();
    $('#countInfo').textContent = `${rows.length} dari ${DATA.length} permintaan`;
    $('#tbody').innerHTML = rows.length ? rows.map(d => { const s = stage(d.id); return `
      <tr>
        <td class="fw-semibold">${d.id}</td><td>${fd(d.tgl)}</td>
        <td>${esc(d.nama)}<div class="small text-secondary">${d.jenis}</div></td>
        <td>${esc(d.divisi)}</td><td>${esc(d.posisi)}</td><td class="text-center">${d.jumlah}</td>
        ${progCell(d)}
        <td><span class="badge rounded-pill text-bg-${s.c}">${s.t}</span></td>
        <td class="text-end"><a href="#detail-${d.id}" class="btn btn-sm btn-outline-primary">Lihat detail</a></td>
      </tr>`; }).join('') : '<tr><td colspan="9" class="text-center text-secondary py-4">Tidak ada permintaan yang cocok dengan filter.</td></tr>';
  }

  // ---------------- 2. DETAIL PERMINTAAN ----------------
  function renderDetail(id) {
    const d = byId(id), root = $('#detailRoot');
    if (!d) { root.innerHTML = '<div class="alert alert-warning">Permintaan tidak ditemukan. <a href="#pengajuan">Kembali ke daftar</a></div>'; return; }
    const LL = linksOf(d), st = stage(id), dl = S.pdfDl[id];
    const hist = [[d.tgl, `Permintaan dibuat oleh ${esc(d.nama)}`], [d.ap, 'Disetujui oleh Kadiv HRD'], [d.ap, 'Sistem memberi tahu pengaju via WhatsApp: lowongan sudah aktif']];
    LL.filter(l => l.sent).forEach(l => hist.push([l.sent.at, `Form & soal tes dikirim ke ${esc(l.pelamar.nama)} via WhatsApp oleh ${esc(l.sent.by)}`]));
    hist.sort((a, b) => a[0].localeCompare(b[0]));

    let pel = '';
    if (d.pelamar && LL.some(l => l.used)) {
      pel = `<div class="card card-info card-outline mt-4">
        <div class="card-header"><h3 class="card-title">Pelamar (${d.pelamar.length})</h3><div class="card-tools small text-secondary">${LL.filter(l => l.used).length} tautan form sudah dipakai</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>Status</th><th>Detail</th><th>Pendidikan</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${d.pelamar.map((p, i) => `<tr>
            <td><span class="badge text-bg-${PC[p.status]}">${p.status}</span><div class="small text-secondary">${fd(p.tgl)}</div></td>
            <td><b>${esc(p.nama)}</b><div class="small">${esc(p.email)}</div><div class="small">No WA: ${p.wa} (<a href="${wa(p.wa)}" target="_blank" rel="noopener">Link WA</a>)</div></td>
            <td>${esc(p.pend)}</td>
            <td class="text-end"><button type="button" class="btn btn-sm btn-primary" data-pel="${i}">Detail</button></td></tr>`).join('')}</tbody>
        </table></div></div></div>`;
    }

    const prepCard = `<div class="col-12"><div class="card card-success card-outline mb-0">
          <div class="card-header"><h3 class="card-title">Persiapan &amp; pengiriman</h3><div class="card-tools"><span class="badge text-bg-${st.c}">${st.t}</span></div></div>
          <div class="card-body">
            <div class="d-flex gap-2 pb-3 mb-3 border-bottom"><i class="bi ${LL.length >= d.jumlah ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} mt-1"></i><div><div class="fw-semibold">Tautan pelamar dibuat</div><div class="small text-secondary">${LL.length} tautan · kebutuhan ${d.jumlah} orang</div></div></div>
            <div class="d-flex gap-2 ${LL.length ? 'pb-3 mb-3 border-bottom' : ''}"><i class="bi ${dl ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} mt-1"></i><div><div class="fw-semibold">PDF soal tes diunduh</div><div class="small text-secondary">${dl ? fdl(dl) : 'Belum diunduh'}</div></div></div>
            ${LL.length ? `<div class="table-responsive"><table class="table table-sm align-middle mb-0">
              <thead class="table-light"><tr><th>Pelamar</th><th>Tautan form disalin</th><th>Link Google Drive</th><th>WhatsApp dikirim</th></tr></thead>
              <tbody>${LL.map(l => `<tr>
                <td><b>${esc(l.pelamar.nama)}</b><div class="small text-secondary">${esc(l.pelamar.wa)}</div></td>
                <td>${l.copied ? `${l.code}<div class="small text-secondary">${fdl(l.copied)}</div>` : `${l.code}<div class="small text-secondary">Belum disalin</div>`}</td>
                <td>${l.drive ? `<a href="${esc(l.drive)}" target="_blank" rel="noopener">Buka folder</a><div class="small text-secondary">${fdl(l.at)}</div>` : '<span class="text-secondary">-</span>'}</td>
                <td>${l.sent ? `${fdl(l.sent.at)}<div class="small text-secondary">oleh ${esc(l.sent.by)}</div>` : '<span class="text-secondary">Belum dikirim</span>'}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="text-secondary small">Belum ada tautan pelamar. Buat di Persiapan Rekrutmen setelah ada pelamar.</div>'}
          </div></div></div>
        `;
    const probing = (d.probing || []).map(x => typeof x === 'string'
      ? `<li class="mb-1">${esc(x)}</li>`
      : `<li class="mb-1">${esc(x.q)}<ul class="mt-1">${x.sub.map(s => `<li>${esc(s)}</li>`).join('')}</ul></li>`).join('');
    const h = histOf(d);
    const histCard = `<div class="card card-info card-outline mt-4">
        <div class="card-header"><h3 class="card-title">Histori permintaan ${esc(d.nama)}</h3><div class="card-tools small text-secondary">${h.length} permintaan</div></div>
        <div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">
          <thead class="table-light"><tr><th>ID Pengajuan</th><th>Tanggal</th><th>Posisi</th><th class="text-center">Jumlah SDM</th><th>Status</th><th class="text-end">Aksi</th></tr></thead>
          <tbody>${h.length ? h.map(x => `<tr><td class="fw-semibold">${x.id}</td><td>${fd(x.tgl)}</td><td>${esc(x.posisi)}</td><td class="text-center">${x.jumlah}</td>
            <td><span class="badge rounded-pill text-bg-${SC[x.status]}">${x.status}</span></td>
            <td class="text-end">${byId(x.id) && x.id !== d.id ? `<a href="#detail-${x.id}" class="btn btn-sm btn-outline-primary">Lihat detail</a>` : '<span class="text-secondary">-</span>'}</td></tr>`).join('')
            : '<tr><td colspan="6" class="text-center text-secondary py-4">Belum ada permintaan dari pengaju ini.</td></tr>'}</tbody>
        </table></div></div></div>`;

    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div><a href="#pengajuan" class="btn btn-sm btn-outline-secondary me-2"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
          <span class="fs-5 fw-semibold">${esc(d.posisi)}</span> <span class="badge rounded-pill text-bg-${SC[d.status]}">${d.status}</span> <span class="small text-secondary ms-1">${d.id}</span></div>
        ${st.t === 'Perlu disiapkan' ? `<a href="#persiapan-${d.id}" class="btn btn-primary"><i class="bi bi-folder-check me-1"></i>Persiapkan Dokumen</a>` : ''}
      </div>
      <div class="row g-4">
        <div class="col-lg-4"><div class="card card-primary card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Informasi pengaju</h3></div>
          <div class="card-body">${kv([['Diajukan oleh', esc(d.nama)], ['Jabatan', esc(d.jabatan)], ['Divisi', esc(d.divisi)], ['Jenis pengaju', d.jenis]])}
            <hr>${kv([['Diajukan tanggal', fd(d.tgl)], ['Posisi', esc(d.posisi)], ['Jumlah diminta', d.jumlah + ' orang']])}</div></div></div>
        <div class="col-lg-4"><div class="card card-warning card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Kebutuhan &amp; approval</h3></div>
          <div class="card-body">${kv([['Jenis karyawan', d.tipe], ['Alasan permintaan', esc(d.alasan)]])}
            <hr>${kv([['Status', `<span class="badge text-bg-${SC[d.status]}">${d.status}</span>`], ['Keputusan', `Disetujui Kadiv HRD · ${fd(d.ap)}`]])}</div></div></div>
        <div class="col-lg-4"><div class="card card-info card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Riwayat</h3></div>
          <div class="card-body"><ul class="tl">${hist.slice().reverse().map(([t, x]) => `<li><div class="small text-secondary">${ft(t)}</div>${x}</li>`).join('')}</ul></div></div></div>
        ${prepCard}<div class="col-lg-6"><div class="card card-success card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Syarat pelamar</h3></div>
          <div class="card-body"><ol class="ps-3 mb-0">${(d.syarat || []).map(s => `<li class="mb-1">${esc(s)}</li>`).join('')}</ol></div></div></div>
        <div class="col-lg-6"><div class="card card-primary card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Pertanyaan untuk probing</h3></div>
          <div class="card-body"><ol class="ps-3 mb-0">${probing}</ol></div></div></div>
      </div>${pel}${histCard}`;
  }
  function openPelamar(id, i) {
    const d = byId(id), p = d.pelamar[i];
    let m = $('#pelModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'pelModal'; m.className = 'modal fade'; m.tabIndex = -1;
      m.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title">Identitas Pelamar</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div><div class="modal-body"></div><div class="modal-footer"><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button></div></div></div>';
      document.body.appendChild(m);
    }
    const ini = p.nama.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const lk = linksOf(d).find(l => l.used && l.used.by === p.nama) || {}, drv = lk.drive;
    $('.modal-body', m).innerHTML = `
      <div class="d-flex align-items-center gap-3 mb-3"><span class="pel-avatar">${ini}</span>
        <div><div class="fw-semibold fs-5">${esc(p.nama)}</div><span class="badge text-bg-${PC[p.status]}">${p.status}</span></div></div>
      ${kv([['Email', esc(p.email)], ['No WA', `${p.wa} (<a href="${wa(p.wa)}" target="_blank" rel="noopener">Link WA</a>)`], ['Domisili', esc(p.domisili)], ['Pendidikan', esc(p.pend)], ['Pengalaman', esc(p.peng)],
        ['Tanggal melamar', fd(p.tgl)], ['Posisi dilamar', esc(d.posisi)], ['Kode form', lk.code || '-'], ['Berkas', drv ? `<a href="${esc(drv)}" target="_blank" rel="noopener">Buka Google Drive</a>` : '-']])}`;
    bootstrap.Modal.getOrCreateInstance(m).show();
  }

  // ---------------- 3. PERSIAPAN REKRUTMEN (tautan form per pelamar) ----------------
  function renderPersiapan() {
    const list = approved(), sel = $('#selPengajuan'), root = $('#persiapanRoot');
    if (!list.length) { sel.innerHTML = ''; root.innerHTML = '<div class="alert alert-secondary">Belum ada permintaan yang disetujui.</div>'; return; }
    if (!list.some(d => d.id === cur)) cur = list[0].id;
    sel.innerHTML = list.map(d => `<option value="${d.id}" ${d.id === cur ? 'selected' : ''}>${d.id} · ${esc(d.posisi)} · ${esc(d.nama)}</option>`).join('');
    const d = byId(cur), L = linksOf(d), pdf = pdfName(d), dl = S.pdfDl[d.id], used = L.filter(l => l.used).length, withDrive = L.filter(l => l.drive).length;
    const chk = [
      [L.length >= d.jumlah, 'Tautan form untuk pelamar', L.length ? `${L.length} tautan dibuat (kebutuhan ${d.jumlah} orang) · ${used} sudah diisi pelamar` : `Belum ada. Kebutuhan ${d.jumlah} orang, buat setelah ada pelamar`],
      [!!dl, 'PDF soal tes skill', dl ? 'Sudah diunduh' : 'Dari pengaju, belum diunduh'],
      [L.length > 0 && withDrive === L.length, 'Link Google Drive berkas pelamar', L.length ? `${withDrive} dari ${L.length} tautan terisi` : 'Diisi saat membuat tautan']];
    root.innerHTML = `
      <div class="row g-4">
        <div class="col-lg-5"><div class="card card-primary card-outline h-100 mb-0">
          <div class="card-header"><h3 class="card-title">Informasi permintaan</h3><div class="card-tools"><span class="badge text-bg-success">Disetujui</span></div></div>
          <div class="card-body">${kv([['ID', d.id], ['Posisi', esc(d.posisi)], ['Pengaju', `${esc(d.nama)} <span class="text-secondary">(${d.jenis})</span>`], ['Divisi', esc(d.divisi)], ['Jumlah kebutuhan', d.jumlah + ' orang'], ['Tanggal pengajuan', fd(d.tgl)]])}
            <hr><div class="fw-semibold small mb-2">Kelengkapan</div>
            <ul class="chk">${chk.map(([ok, l, n]) => `<li><i class="bi ${ok ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'} me-2"></i>${l}<div class="small text-secondary ms-4">${n}</div></li>`).join('')}</ul></div></div></div>
        <div class="col-lg-7 d-flex flex-column gap-4">
          <div class="card card-success card-outline mb-0">
            <div class="card-header"><h3 class="card-title">Tautan form untuk pelamar</h3><div class="card-tools small text-secondary">${L.length} tautan · kebutuhan ${d.jumlah} orang · ${used} sudah diisi</div></div>
            <div class="card-body">
              <div class="row g-2">
                <div class="col-md-6"><label class="form-label small fw-semibold" for="inName">Nama pelamar</label><input id="inName" class="form-control" maxlength="60" placeholder="Nama pelamar"></div>
                <div class="col-md-6"><label class="form-label small fw-semibold" for="inWa">No WhatsApp pelamar</label><input id="inWa" class="form-control" inputmode="tel" maxlength="20" placeholder="08xxxxxxxxxx"></div>
                <div class="col-12"><label class="form-label small fw-semibold" for="inDrive">Link Google Drive berkas pelamar</label><input id="inDrive" class="form-control" placeholder="https://drive.google.com/..."></div>
              </div>
              <div class="form-text">Link Drive dilampirkan ke dalam form, jadi pelamar hanya menerima satu tautan. Satu tautan hanya untuk satu pelamar dan tidak bisa dipakai lagi setelah form dikirim. Jumlah tautan boleh lebih banyak dari kebutuhan, yaitu satu per pelamar.</div>
              <button type="button" class="btn btn-primary mt-3" id="btnNewLink"><i class="bi bi-plus-lg me-1"></i>Buat tautan</button>
              <div class="mt-3">${L.length ? L.slice().reverse().map(l => `
                <div class="border rounded-3 p-3 mb-2">
                  <div class="d-flex justify-content-between align-items-start gap-2">
                    <div><b>${esc(l.pelamar.nama)}</b> <span class="small text-secondary ms-1">${esc(l.pelamar.wa)}</span></div>
                    ${l.used || l.sent ? '' : `<button type="button" class="btn btn-sm btn-outline-danger" data-del="${l.code}" title="Hapus tautan"><i class="bi bi-trash"></i></button>`}
                  </div>
                  <div class="input-group input-group-sm my-2"><input class="form-control" readonly value="${urlOf(l)}" aria-label="Tautan form ${esc(l.pelamar.nama)}">${l.used ? '' : `<button type="button" class="btn btn-outline-primary" data-copy="${l.code}"><i class="bi bi-clipboard me-1"></i>Salin</button>`}</div>
                  <div class="small text-secondary">Kode ${l.code} · Dibuat ${fdl(l.at)}</div>
                  <div class="small">${l.used ? `<b>Form sudah diisi</b> · ${fdl(l.used.at)}` : l.sent ? `Sudah dikirim · ${fdl(l.sent.at)}` : '<span class="text-secondary">Belum dikirim</span>'}${l.drive ? ` · <a href="${esc(l.drive)}" target="_blank" rel="noopener">Buka Drive</a>` : ''}</div>
                </div>`).join('')
                : '<div class="text-center text-secondary py-3">Belum ada tautan. Isi data pelamar di atas lalu klik Buat tautan.</div>'}</div>
            </div></div>
          <div class="card card-warning card-outline mb-0">
            <div class="card-header"><h3 class="card-title">Soal tes skill</h3></div>
            <div class="card-body">
              <div class="small text-secondary mb-3">Dikirim oleh pengaju (${esc(d.nama)}) · ${fdl((d.pdf || {}).at || d.tgl)}</div>
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div><i class="bi bi-file-earmark-pdf text-danger fs-4 me-2 align-middle"></i><b class="align-middle">${esc(pdf)}</b>
                  <div class="small ms-4 ps-2">${dl ? `<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Sudah diunduh · ${fdl(dl)}</span>` : '<span class="text-secondary"><i class="bi bi-circle me-1"></i>Belum diunduh</span>'}</div></div>
                ${dl ? '' : '<button type="button" class="btn btn-outline-primary" id="btnPdf"><i class="bi bi-download me-1"></i>Unduh PDF</button>'}
              </div>
              <div class="form-text mt-2">${dl ? 'Lampirkan file yang sudah diunduh secara manual di WhatsApp saat mengirim tautan ke pelamar.' : 'Unduh lalu lampirkan manual di WhatsApp saat mengirim tautan ke pelamar.'}</div>
            </div></div>
        </div>
      </div>
      <div class="d-flex justify-content-between align-items-center mt-4">
        <a href="#detail-${d.id}" class="btn btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Lihat detail permintaan</a>
        <a href="#distribusi-${d.id}" class="btn btn-primary ${L.length ? '' : 'disabled'}">Kirim ke Pelamar <i class="bi bi-arrow-right ms-1"></i></a>
      </div>`;
    $$('[data-copy]', root).forEach(b => { b.onclick = () => { const l = L.find(x => x.code === b.dataset.copy); if (!l) return; markCopied(l); copy(urlOf(l)); renderPersiapan(); }; });
    $$('[data-del]', root).forEach(b => {
      b.onclick = () => {
        const i = L.findIndex(l => l.code === b.dataset.del); if (i < 0) return;
        if (!confirm(`Hapus tautan ${L[i].code} untuk ${L[i].pelamar.nama}?`)) return;
        L.splice(i, 1); save(); renderPersiapan(); toast('Tautan dihapus', 'secondary');
      };
    });
    const bp = $('#btnPdf');
    if (bp) bp.onclick = () => { S.pdfDl[d.id] = nowISO(); save(); toast('Contoh tampilan: file PDF belum terhubung ke sistem', 'secondary'); renderPersiapan(); };
    $('#btnNewLink').onclick = () => {
      const f = { name: $('#inName'), wa: $('#inWa'), drive: $('#inDrive') };
      Object.values(f).forEach(el => el.classList.remove('is-invalid'));
      const nama = f.name.value.trim(), no = normWa(f.wa.value.trim()), drv = f.drive.value.trim();
      if (nama.length < 2) { f.name.classList.add('is-invalid'); return toast('Isi nama pelamar', 'danger'); }
      if (!no) { f.wa.classList.add('is-invalid'); return toast('No WhatsApp tidak valid (contoh 081234567890)', 'danger'); }
      if (!okDrive(drv)) { f.drive.classList.add('is-invalid'); return toast('Isi link Google Drive berkas pelamar (https://drive.google.com/...)', 'danger'); }
      if (L.some(l => l.pelamar.wa === no && !l.used)) { f.wa.classList.add('is-invalid'); return toast('Nomor ini sudah punya tautan yang belum dipakai', 'danger'); }
      L.push({ code: nextCode(), at: nowISO(), pelamar: { nama, wa: no }, drive: drv, copied: null, sent: null, used: null });
      save(); renderPersiapan(); toast(`Tautan dibuat untuk ${nama}`, 'success');
    };
  }

  // ---------------- 4. KIRIM KE PELAMAR ----------------
  function renderDistribusi() {
    const list = approved();
    $('#distList').innerHTML = list.map(d => { const s = stage(d.id); return `
      <a href="#distribusi-${d.id}" class="list-group-item list-group-item-action ${d.id === cur ? 'active' : ''}">
        <div class="d-flex justify-content-between gap-2"><b>${esc(d.posisi)}</b><span class="badge text-bg-${s.c} flex-shrink-0 align-self-start text-nowrap">${s.t}</span></div>
        <small>${d.id} · ${esc(d.nama)}</small></a>`; }).join('') || '<div class="list-group-item text-secondary">Belum ada permintaan disetujui.</div>';

    const box = $('#distDetail');
    if (!list.length) { box.innerHTML = ''; } else {
      if (!list.some(d => d.id === cur)) cur = list[0].id;
      const d = byId(cur), s = stage(cur), L = linksOf(d), dl = S.pdfDl[d.id];
      const row = (ok, l, t) => `<li class="d-flex justify-content-between align-items-center py-2 border-bottom"><span><i class="bi ${ok ? 'bi-check-circle-fill text-success' : 'bi-exclamation-circle-fill text-warning'} me-2"></i>${l}</span><span>${t}</span></li>`;
      box.innerHTML = `
        <div class="card card-success card-outline mb-0">
          <div class="card-header"><h3 class="card-title">Kirim ke pelamar</h3><div class="card-tools"><span class="badge text-bg-${s.c}">${s.t}</span></div></div>
          <div class="card-body">
            <div class="fs-5 fw-semibold">${esc(d.posisi)}</div><div class="text-secondary small mb-3">Pengaju: ${esc(d.nama)} · ${esc(d.divisi)} · ${d.jumlah} orang</div>
            <ul class="list-unstyled mb-3">
              ${row(true, 'Pemberitahuan lowongan aktif ke pengaju', '<span class="text-success">Otomatis oleh sistem</span>')}
              ${row(L.length >= d.jumlah, 'Tautan form pelamar', L.length ? `<span class="${L.length >= d.jumlah ? 'text-success' : ''}">${L.length} tautan · kebutuhan ${d.jumlah} orang</span>` : `<a href="#persiapan-${d.id}">Buat tautan</a>`)}
              ${row(!!dl, 'PDF soal tes (lampirkan manual)', dl ? '<span class="text-success">Sudah diunduh</span>' : `<a href="#persiapan-${d.id}">Belum diunduh</a>`)}
            </ul>
            <div class="table-responsive"><table class="table table-sm align-middle mb-0">
              <thead class="table-light"><tr><th>Pelamar</th><th>Status kirim</th><th class="text-end">Aksi</th></tr></thead>
              <tbody>${L.length ? L.map(l => `<tr>
                <td><b>${esc(l.pelamar.nama)}</b><div class="small text-secondary">${esc(l.pelamar.wa)} · ${l.code}</div></td>
                <td>${l.used ? '<span class="badge text-bg-secondary">Form sudah diisi</span>' : l.sent ? `<span class="badge text-bg-success">Sudah dikirim</span><div class="small text-secondary">${fdl(l.sent.at)} · ${esc(l.sent.by)}</div>` : '<span class="badge text-bg-warning">Belum dikirim</span>'}</td>
                <td class="text-end text-nowrap">${l.used ? '' : `<a class="btn btn-sm btn-success" data-wa="${l.code}" target="_blank" rel="noopener" href="${waLink(d, l)}"><i class="bi bi-whatsapp me-1"></i>${l.sent ? 'Kirim ulang' : 'Kirim'}</a>${l.sent ? '' : ` <button type="button" class="btn btn-sm btn-outline-primary" data-mark="${l.code}"><i class="bi bi-check2 me-1"></i>Tandai sudah dikirim</button>`}`}</td></tr>`).join('')
                : `<tr><td colspan="3" class="text-center text-secondary py-3">Belum ada tautan pelamar. <a href="#persiapan-${d.id}">Buat tautan</a> dulu.</td></tr>`}</tbody>
            </table></div>
            <div class="form-text mt-2">WhatsApp terbuka ke nomor pelamar dengan pesan sudah terisi. Lampirkan PDF soal tes secara manual, lalu tekan kirim. Sistem belum bisa mendeteksi pengiriman, jadi status dicatat lewat tombol "Tandai sudah dikirim".</div>
          </div>
        </div>`;
      $$('[data-wa]', box).forEach(a => a.addEventListener('click', () => { const l = L.find(x => x.code === a.dataset.wa); if (l && !l.copied) { markCopied(l); setTimeout(renderDistribusi, 0); } }));
      $$('[data-mark]', box).forEach(b => {
        b.onclick = () => {
          const l = L.find(x => x.code === b.dataset.mark); if (!l) return;
          markCopied(l); l.sent = { at: nowISO(), by: ME }; save(); renderDistribusi(); updateNavBadge(); toast(`Pengiriman ke ${l.pelamar.nama} dicatat`, 'success');
        };
      });
    }
    const hist = list.flatMap(d => linksOf(d).filter(l => l.sent).map(l => ({ d, l }))).sort((a, b) => b.l.sent.at.localeCompare(a.l.sent.at));
    $('#distHistory').innerHTML = hist.length ? hist.map(({ d, l }) => `<tr><td>${fdl(l.sent.at)}</td><td>${esc(d.posisi)} <span class="small text-secondary">${d.id}</span></td><td>${esc(d.nama)}</td><td>${esc(l.pelamar.nama)}</td><td>${esc(l.sent.by)}</td><td><span class="badge text-bg-success">Sudah dikirim</span></td></tr>`).join('')
      : '<tr><td colspan="6" class="text-center text-secondary py-3">Belum ada pengiriman.</td></tr>';
  }

  // angka di menu sidebar = jumlah permintaan yang masih perlu disiapkan (sidebar.js: setNavBadge)
  function updateNavBadge() { if (window.setNavBadge) window.setNavBadge('B01.html', DATA.filter(x => x.status === 'Disetujui' && stage(x.id).t === 'Perlu disiapkan').length); }

  // ---------------- ROUTER (hash) ----------------
  const PANES = ['pengajuan', 'detail', 'persiapan', 'distribusi'];
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'pengajuan';
    const m = h.match(/^(detail|persiapan|distribusi)-(PSDM-\d+)$/);
    let key = m ? m[1] : h, id = m ? m[2] : '';
    if (!PANES.includes(key) || (key === 'detail' && !byId(id))) key = 'pengajuan';
    if (id && byId(id)) cur = id;
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== key));
    $$('#b01Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === (key === 'detail' ? 'pengajuan' : key)));
    if (key === 'pengajuan') renderPengajuan();
    if (key === 'detail') renderDetail(id);
    if (key === 'persiapan') renderPersiapan();
    if (key === 'distribusi') renderDistribusi();
    updateNavBadge();
    window.scrollTo(0, 0);
  }

  // ---------------- INIT ----------------
  document.addEventListener('DOMContentLoaded', () => {
    const bind = (s, ev, fn) => { const el = $(s); if (el) el.addEventListener(ev, fn); };
    bind('#fSearch', 'input', e => { F.q = e.target.value.trim(); renderPengajuan(); });
    bind('#fStatus', 'change', e => { F.status = e.target.value; renderPengajuan(); });
    bind('#fJenis', 'change', e => { F.jenis = e.target.value; renderPengajuan(); });
    bind('#fFrom', 'change', e => { F.from = e.target.value; renderPengajuan(); });
    bind('#fTo', 'change', e => { F.to = e.target.value; renderPengajuan(); });
    bind('#fReset', 'click', () => {
      Object.assign(F, { q: '', status: '', jenis: '', from: '', to: '' });
      ['#fSearch', '#fStatus', '#fJenis', '#fFrom', '#fTo'].forEach(s => { const el = $(s); if (el) el.value = ''; });
      renderPengajuan();
    });
    $$('[data-filter]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault(); F.status = el.dataset.filter; const sel = $('#fStatus'); if (sel) sel.value = F.status; renderPengajuan();
    }));
    bind('#selPengajuan', 'change', e => { location.hash = '#persiapan-' + e.target.value; });
    bind('#detailRoot', 'click', e => {
      const b = e.target.closest('[data-pel]');
      if (b) openPelamar(location.hash.slice(1).replace('detail-', ''), +b.dataset.pel);
    });
    window.addEventListener('hashchange', route);
    route();
  });
})();