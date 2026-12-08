/* assets/js/kadiv/d6.js - DATA bersama (bagian atas) + logika halaman D-06 (bagian bawah). Dashboard juga memuat file ini.
   D-06 Performance & Surat Peringatan > Diskusi internal jika SP ditolak karyawan. Role: KADIV LAIN (peran C + notifikasi I).
   Mengikuti flowchart D-06 (+ C-08 dan A-09):
     1. Karyawan menolak SP & menulis alasan di tab Warning Letter. Sistem kirim WA ke HR & Kadiv Lain, SP ditandai "ditolak"   [I]
     2. Kadiv Lain diminta pendapat dalam diskusi internal                                                                        [C]
     3. Kadiv HRD memberi masukan, Staff HRD mengunggah berita acara (B-10), Kepala Leap memutuskan                                [A]
     4. SP dikonfirmasi berlaku / SP dibatalkan, Kadiv Lain diberi tahu                                                           [I]
   Kadiv Lain TIDAK menerbitkan, membatalkan, atau merevisi SP. Hanya memberi masukan. Hanya SP karyawan divisinya sendiri yang tampil.
   Semua data = CONTOH, disimpan di localStorage. Ganti SEED + save/load dengan API.
   Field SP (nomor, kategori, perihal, masa berlaku) sama dengan B-10 supaya mudah disambungkan. */
(function () {
  'use strict';
  const K = window.KadivStore;
  if (!K) return;
  const { esc, fd, ft, nowISO } = K.util;
  const ME = K.ME;

  // Pilihan rekomendasi Kadiv Lain
  const REK = {
    tetap: { t: 'Mendukung SP tetap berlaku', c: 'primary' },
    batal: { t: 'Mendukung SP dibatalkan', c: 'warning' },
    netral: { t: 'Netral / tidak ada masukan khusus', c: 'secondary' }
  };
  // st: diskusi = ditolak, diskusi internal berjalan | kepala = berita acara sudah ada, menunggu Kepala Leap | berlaku | batal
  const ST = {
    diskusi: ['Diskusi internal berjalan', 'warning'],
    kepala: ['Menunggu keputusan Kepala Leap', 'info'],
    berlaku: ['SP dikonfirmasi berlaku', 'dark'],
    batal: ['SP dibatalkan', 'secondary']
  };

  const WA = 'Sistem mengirim notifikasi WhatsApp ke Staff HRD, Kadiv HRD, dan Kadiv terkait. SP ditandai ditolak';

  // ---------------- SEED (CONTOH) ----------------
  const SEED = () => [
    { id: 'PSP-0104', emp: 'Dewi Lestari', jabatan: 'Staf Kasir', divisi: ME.divisi, kat: 'SP1', no: 'SP1/021/HRD/XI/2026',
      perihal: 'Surat Peringatan Pertama (SP1)', terbit: '2026-11-24', mulai: '2026-11-24', akhir: '2027-05-24', pengaju: ME.nama,
      alasan: 'Laporan kas harian terlambat disetor 4 kali dalam 2 minggu terakhir meski sudah ditegur lisan.',
      drive: 'https://drive.google.com/drive/folders/bukti-psp-0104',
      resp: { at: '2026-12-03T10:15', alasan: 'Laporan sudah saya kirim lewat email pada hari yang sama, tetapi tidak dianggap sebagai bukti setor. Mohon dicek ulang.' },
      st: 'diskusi', m: null, ba: null, kep: null,
      hist: [['2026-12-03T10:15', 'Karyawan menolak SP dan menulis alasan di tab Warning Letter'], ['2026-12-03T10:15', WA]] },
    { id: 'PSP-0098', emp: 'Siti Aminah', jabatan: 'Staf Pajak', divisi: ME.divisi, kat: 'SP1', no: 'SP1/019/HRD/XI/2026',
      perihal: 'Surat Peringatan Pertama (SP1)', terbit: '2026-11-17', mulai: '2026-11-17', akhir: '2027-05-17', pengaju: ME.nama,
      alasan: 'Pelaporan e-Faktur terlambat dari tenggat internal sebanyak 3 kali pada Oktober.',
      drive: 'https://drive.google.com/drive/folders/bukti-psp-0098',
      resp: { at: '2026-11-25T09:00', alasan: 'Keterlambatan terjadi karena sistem e-Faktur sedang gangguan, bukan kelalaian saya.' },
      st: 'kepala',
      m: { rek: 'batal', alasan: 'Gangguan e-Faktur memang terjadi pada tanggal tersebut. Saya mendukung SP dibatalkan dan diganti teguran lisan.', at: '2026-11-27T10:00' },
      ba: { nama: 'BA_diskusi_PSP-0098.pdf', ringkas: 'Kadiv HRD memberi masukan bahwa gangguan sistem perlu dibuktikan lewat tiket IT. Menunggu keputusan Kepala Leap.', at: '2026-11-30T15:00' }, kep: null,
      hist: [['2026-11-25T09:00', 'Karyawan menolak SP dan menulis alasan di tab Warning Letter'], ['2026-11-25T09:00', WA], ['2026-11-27T10:00', 'Anda mengirim masukan: Mendukung SP dibatalkan'], ['2026-11-30T15:00', 'Staff HRD mengunggah berita acara diskusi internal (BA_diskusi_PSP-0098.pdf)']] },
    { id: 'PSP-0089', emp: 'Andi Prasetyo', jabatan: 'Staf Akuntansi', divisi: ME.divisi, kat: 'SP2', no: 'SP2/016/HRD/X/2026',
      perihal: 'Surat Peringatan Kedua (SP2)', terbit: '2026-10-20', mulai: '2026-10-20', akhir: '2027-04-20', pengaju: ME.nama,
      alasan: 'Mengubah data jurnal tanpa persetujuan atasan setelah SP1 pada Juli.',
      drive: 'https://drive.google.com/drive/folders/bukti-psp-0089',
      resp: { at: '2026-10-22T09:30', alasan: 'Perubahan dilakukan untuk koreksi salah input dan sudah saya laporkan lisan.' },
      st: 'berlaku',
      m: { rek: 'tetap', alasan: 'Perubahan jurnal tanpa persetujuan melanggar SOP, dan ini pelanggaran berulang setelah SP1.', at: '2026-10-24T11:00' },
      ba: { nama: 'BA_diskusi_PSP-0089.pdf', ringkas: 'Diskusi internal menyimpulkan prosedur persetujuan tidak diikuti.', at: '2026-10-28T14:00' }, kep: { hasil: 'berlaku', at: '2026-10-30T10:00' },
      hist: [['2026-10-22T09:30', 'Karyawan menolak SP dan menulis alasan di tab Warning Letter'], ['2026-10-22T09:30', WA], ['2026-10-24T11:00', 'Anda mengirim masukan: Mendukung SP tetap berlaku'], ['2026-10-28T14:00', 'Staff HRD mengunggah berita acara diskusi internal (BA_diskusi_PSP-0089.pdf)'], ['2026-10-30T10:00', 'Kepala Leap memutuskan SP berlaku. Karyawan dan Anda diberi tahu']] },
    { id: 'PSP-0072', emp: 'Siti Aminah', jabatan: 'Staf Pajak', divisi: ME.divisi, kat: 'SP1', no: 'SP1/012/HRD/IX/2026',
      perihal: 'Surat Peringatan Pertama (SP1)', terbit: '2026-09-08', mulai: '2026-09-08', akhir: '2027-03-08', pengaju: ME.nama,
      alasan: 'Selisih kas kecil tidak dilaporkan dalam 2 hari kerja.',
      drive: 'https://drive.google.com/drive/folders/bukti-psp-0072',
      resp: { at: '2026-09-10T08:45', alasan: 'Selisih sudah saya catat di buku bantu dan dilaporkan ke rekan kasir pada hari yang sama.' },
      st: 'batal',
      m: { rek: 'netral', alasan: 'Saya tidak melihat langsung kejadiannya, jadi menyerahkan penilaian ke HR.', at: '2026-09-12T10:00' },
      ba: { nama: 'BA_diskusi_PSP-0072.pdf', ringkas: 'Catatan buku bantu membuktikan selisih sudah dicatat. SP dinilai tidak tepat.', at: '2026-09-16T14:00' }, kep: { hasil: 'batal', at: '2026-09-18T10:00' },
      hist: [['2026-09-10T08:45', 'Karyawan menolak SP dan menulis alasan di tab Warning Letter'], ['2026-09-10T08:45', WA], ['2026-09-12T10:00', 'Anda mengirim masukan: Netral'], ['2026-09-16T14:00', 'Staff HRD mengunggah berita acara diskusi internal (BA_diskusi_PSP-0072.pdf)'], ['2026-09-18T10:00', 'Kepala Leap membatalkan SP. Karyawan dan Anda diberi tahu']] },
    // Divisi lain: TIDAK boleh tampil untuk Kadiv Finance
    { id: 'PSP-0101', emp: 'Winter', jabatan: 'Pengajar', divisi: 'Pendidikan', kat: 'SP2', no: 'SP2/020/HRD/XI/2026',
      perihal: 'Surat Peringatan Kedua (SP2)', terbit: '2026-11-24', mulai: '2026-11-24', akhir: '2027-05-24', pengaju: 'Momo',
      alasan: 'Membagikan materi ujian sebelum jadwal.', drive: 'https://drive.google.com/drive/folders/bukti-psp-0101',
      resp: { at: '2026-11-26T10:30', alasan: 'Materi sudah menjadi bahan latihan terbuka.' }, st: 'diskusi', m: null, ba: null, kep: null,
      hist: [['2026-11-26T10:30', 'Karyawan menolak SP']] }
  ];

  // ---------------- STATE ----------------
  const KEY = 'leap_kadiv_d06_v1';
  let items = null;
  try { items = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
  if (!Array.isArray(items)) items = SEED();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* abaikan */ } };
  const mine = () => items.filter(x => x.divisi === ME.divisi);   // hanya divisi sendiri

  // Kelompok dari sudut pandang Kadiv Lain: perlu masukan | proses (masukan terkirim) | final
  const group = x => (x.st === 'berlaku' || x.st === 'batal' ? 'final' : x.m ? 'proses' : 'perlu');

  const Store = {
    REK, ST, group,
    list: () => mine().sort((a, b) => b.resp.at.localeCompare(a.resp.at)),
    get: id => mine().find(x => x.id === id),
    save,
    log(x, text) { x.hist.push([nowISO(), text]); },
    counts() {
      const l = mine(), c = g => l.filter(x => group(x) === g).length;
      return { perlu: c('perlu'), proses: c('proses'), final: c('final'),
        berlaku: l.filter(x => x.st === 'berlaku').length, batal: l.filter(x => x.st === 'batal').length, total: l.length };
    },
    // angka di menu sidebar = SP yang menunggu masukan Kadiv Lain
    syncBadge() { if (window.setNavBadge) window.setNavBadge('D06.html', Store.counts().perlu); },
    reset() { items = SEED(); save(); }
  };
  window.SpStore = Store;
})();

/* ================= D-06 (halaman Diskusi SP Ditolak) ================= */
(function () {
  'use strict';
  const K = window.KadivStore, S = window.SpStore;
  if (!K || !S) return;
  const { $, $$, esc, fd, ft, kv, toast, nowISO } = K.util;
  if (!$('#d06Tabs')) return;   // file ini juga dimuat dashboard (hanya butuh data)
  const ME = K.ME;
  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(S.ST[x.st][0], S.ST[x.st][1]);
  const kat = x => badge(x.kat, x.kat === 'SP1' ? 'warning' : x.kat === 'SP2' ? 'danger' : 'dark');
  const rekBadge = m => badge(S.REK[m.rek].t, S.REK[m.rek].c);
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const sisaHari = x => Math.round((Date.parse(x.akhir + 'T00:00:00Z') - Date.parse(nowISO().slice(0, 10) + 'T00:00:00Z')) / 864e5);

  // ---------------- 1. DAFTAR ----------------
  const F = { tab: 'perlu' };
  const TABS = ['perlu', 'proses', 'riwayat'];
  const box = (t, i, c, n, tab) => `<div class="col-6 col-xl-3"><a href="#${tab}" class="info-box mb-0 text-reset text-decoration-none ${F.tab === tab ? 'active-filter' : ''}">
    <span class="info-box-icon text-bg-${c} shadow-sm"><i class="bi bi-${i}"></i></span><div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${n}</span></div></a></div>`;

  function renderList() {
    const c = S.counts(), all = S.list();
    $('#boxes').innerHTML = box('Menunggu masukan saya', 'chat-square-text', 'warning', c.perlu, 'perlu')
      + box('Sudah saya beri masukan', 'send-check', 'primary', c.proses, 'proses')
      + box('Selesai: SP berlaku', 'shield-exclamation', 'dark', c.berlaku, 'riwayat')
      + box('Selesai: SP dibatalkan', 'slash-circle', 'secondary', c.batal, 'riwayat');
    $('#tabPerluBadge').textContent = c.perlu; $('#tabPerluBadge').classList.toggle('d-none', !c.perlu);
    $$('#d06Tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.tabkey === F.tab));
    const rows = all.filter(x => (F.tab === 'riwayat' ? group(x) === 'final' : group(x) === F.tab));
    const title = { perlu: 'SP ditolak, menunggu masukan Anda', proses: 'Masukan terkirim, menunggu keputusan', riwayat: 'Riwayat SP yang sudah diputuskan' }[F.tab];
    $('#listTitle').textContent = title;
    $('#countInfo').textContent = `${rows.length} SP`;
    $('#tbody').innerHTML = rows.length ? rows.map(x => `<tr>
      <td><div class="fw-semibold">${esc(x.no)}</div><div class="small text-secondary">${x.id}</div></td>
      <td><div class="fw-semibold">${esc(x.emp)}</div><div class="small text-secondary">${esc(x.jabatan)}</div></td>
      <td>${kat(x)}</td>
      <td class="text-nowrap">${fd(x.resp.at)}</td>
      <td>${stBadge(x)}${x.m ? `<div class="small text-secondary mt-1">Masukan Anda: ${esc(S.REK[x.m.rek].t)}</div>` : ''}</td>
      <td class="text-end"><a href="#detail-${x.id}" class="btn btn-sm ${F.tab === 'perlu' ? 'btn-primary' : 'btn-outline-primary'}">${F.tab === 'perlu' ? 'Beri masukan' : 'Lihat'}</a></td>
    </tr>`).join('') : `<tr><td colspan="6" class="text-center text-secondary py-4">${{ perlu: 'Tidak ada SP yang menunggu masukan Anda.', proses: 'Belum ada masukan yang menunggu keputusan.', riwayat: 'Belum ada SP yang selesai diputuskan.' }[F.tab]}</td></tr>`;
    S.syncBadge();
  }
  const group = S.group;

  // ---------------- 2. DETAIL ----------------
  const BANNER = {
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
    if (x.st === 'berlaku' || x.st === 'batal') {
      const ya = x.st === 'berlaku';
      return `<div class="alert alert-${ya ? 'dark' : 'secondary'} d-flex gap-2 align-items-start"><i class="bi bi-${ya ? 'shield-exclamation' : 'slash-circle'} fs-5"></i>
        <div><b>${ya ? 'SP dikonfirmasi berlaku' : 'SP dibatalkan'}</b> oleh Kepala Leap · ${ft(x.kep.at)}.<div class="small">${ya ? `Masa berlaku ${fd(x.mulai)} s.d. ${fd(x.akhir)} tetap jalan.` : 'SP tidak lagi berlaku. Karyawan sudah diberi tahu.'} Halaman ini hanya bisa dibaca.</div></div></div>`;
    }
    return '';
  }
  function renderDetail(id) {
    const x = S.get(id), root = $('#detailRoot');
    if (!x) { root.innerHTML = '<div class="alert alert-warning">SP tidak ditemukan. <a href="#perlu">Kembali ke daftar</a></div>'; return; }
    const g = group(x), bn = BANNER[g];
    const sisa = sisaHari(x);
    const demo = x.st === 'diskusi' ? `<div class="card card-secondary card-outline mt-4"><div class="card-header"><h3 class="card-title">Simulasi (hanya untuk demo)</h3></div><div class="card-body">
        <div class="small text-secondary mb-2">Di sistem asli Staff HRD mengunggah berita acara di B-10. Tombol ini hanya mencoba tampilan tahap berikutnya.</div>
        <button type="button" class="btn btn-sm btn-outline-primary" data-sim="ba">Staff HRD unggah berita acara</button></div></div>`
      : x.st === 'kepala' ? `<div class="card card-secondary card-outline mt-4"><div class="card-header"><h3 class="card-title">Simulasi keputusan Kepala Leap (hanya untuk demo)</h3></div><div class="card-body">
        <div class="small text-secondary mb-2">Di sistem asli keputusan dibuat Kepala Leap. Kadiv Lain tidak punya tombol ini.</div>
        <button type="button" class="btn btn-sm btn-dark me-1" data-sim="berlaku">SP berlaku</button>
        <button type="button" class="btn btn-sm btn-outline-secondary" data-sim="batal">SP dibatalkan</button></div></div>` : '';
    const ba = x.ba ? `<div class="card card-info card-outline mb-0"><div class="card-header"><h3 class="card-title">Berita acara diskusi internal</h3></div><div class="card-body">
        <div class="small"><i class="bi bi-paperclip me-1"></i><b>${esc(x.ba.nama)}</b> · diunggah Staff HRD, ${ft(x.ba.at)}</div><div class="small mt-2" style="white-space:pre-wrap">${esc(x.ba.ringkas)}</div></div></div>` : '';
    root.innerHTML = `
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <a href="#${g === 'final' ? 'riwayat' : g}" class="btn btn-sm btn-outline-secondary"><i class="bi bi-arrow-left me-1"></i>Kembali</a>
        <span class="fs-5 fw-semibold">${esc(x.emp)}</span> ${kat(x)} ${stBadge(x)} <span class="small text-secondary">${esc(x.no)}</span></div>
      ${bn ? `<div class="alert alert-${bn[0]} d-flex align-items-center gap-2"><i class="bi bi-${bn[1]} fs-5"></i><div>${bn[2]}</div></div>` : panelHasil(x)}
      <div class="row g-4">
        <div class="col-lg-4 d-flex flex-column gap-4">
          <div class="card card-primary card-outline mb-0"><div class="card-header"><h3 class="card-title">Surat peringatan</h3></div><div class="card-body">
            ${kv([['Nomor surat', esc(x.no)], ['Tingkat', kat(x)], ['Perihal', esc(x.perihal)], ['Tanggal terbit', fd(x.terbit)],
              ['Masa berlaku', `${fd(x.mulai)} s.d. ${fd(x.akhir)}<div class="small text-secondary">${sisa >= 0 ? `sisa ${sisa} hari` : `berakhir ${-sisa} hari lalu`}</div>`],
              ['Karyawan', `${esc(x.emp)}<div class="small text-secondary">${esc(x.jabatan)} · ${esc(x.divisi)}</div>`], ['Diajukan oleh', `${esc(x.pengaju)} (Kadiv)`]])}</div></div>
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
      </div>${demo}`;
  }

  function send() {
    const id = location.hash.slice(1).replace('detail-', ''), x = S.get(id); if (!x || group(x) === 'final') return;
    const rek = $('input[name="rek"]:checked', $('#detailRoot')), alasan = $('#inAlasan').value.trim();
    if (!rek) return toast('Pilih rekomendasi dulu', 'danger');
    if (alasan.length < 10) { $('#inAlasan').classList.add('is-invalid'); return toast('Tulis pertimbangan minimal 10 karakter', 'danger'); }
    const baru = !x.m;
    x.m = { rek: rek.value, alasan, at: nowISO() };
    S.log(x, `Anda ${baru ? 'mengirim' : 'memperbarui'} masukan: ${S.REK[rek.value].t}`);
    S.save(); S.syncBadge();
    notify('staff-hrd', 'chat-square-text', 'info', 'Masukan Kadiv masuk', `${x.no} · ${x.emp} · ${S.REK[rek.value].t}`, `staff-hrd/B10.html#detail-${x.id}`);
    renderDetail(id); toast(baru ? 'Masukan terkirim' : 'Masukan diperbarui', 'success');
  }

  function simulate(s) {
    const id = location.hash.slice(1).replace('detail-', ''), x = S.get(id); if (!x) return;
    if (s === 'ba') {
      x.ba = { nama: `BA_diskusi_${x.id}.pdf`, ringkas: 'Kadiv HRD memberi masukan dalam diskusi internal. Menunggu keputusan Kepala Leap.', at: nowISO() };
      x.st = 'kepala'; S.log(x, `Staff HRD mengunggah berita acara diskusi internal (${x.ba.nama})`);
      toast('Berita acara diunggah (simulasi)', 'secondary');
    } else {
      x.st = s; x.kep = { hasil: s, at: nowISO() };
      S.log(x, s === 'berlaku' ? 'Kepala Leap memutuskan SP berlaku. Karyawan dan Anda diberi tahu' : 'Kepala Leap membatalkan SP. Karyawan dan Anda diberi tahu');
      notify('kadiv', s === 'berlaku' ? 'shield-exclamation' : 'x-circle', s === 'berlaku' ? 'success' : 'secondary',
        s === 'berlaku' ? 'Keputusan final: SP berlaku' : 'Keputusan final: SP dibatalkan', `${x.emp} · ${x.kat} (${x.no})`, `kadiv/D06.html#detail-${x.id}`);
      toast(s === 'berlaku' ? 'SP dikonfirmasi berlaku' : 'SP dibatalkan', 'success');
    }
    S.save(); S.syncBadge(); renderDetail(id);
  }

  // ---------------- ROUTER (hash) ----------------
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^detail-(PSP-\d+)$/);
    const id = m && S.get(m[1]) ? m[1] : '';
    F.tab = TABS.includes(h) ? h : (F.tab || 'perlu');
    $$('[data-pane]').forEach(p => p.classList.toggle('d-none', p.dataset.pane !== (id ? 'detail' : 'daftar')));
    if (id) renderDetail(id); else renderList();
    window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = $('#detailRoot');
    root.addEventListener('click', e => {
      if (e.target.closest('[data-send]')) return send();
      const s = e.target.closest('[data-sim]'); if (s) simulate(s.dataset.sim);
    });
    root.addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('hashchange', route);
    route();
  });
})();