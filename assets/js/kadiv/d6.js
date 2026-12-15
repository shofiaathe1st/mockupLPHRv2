/* assets/js/kadiv/d6.js - D-06 Diskusi internal jika SP ditolak karyawan. Role: KADIV LAIN (peran C + notifikasi I).
   DATA SP DIBACA DARI STORE B-10 (localStorage 'leap_b10_v1'), jadi sama persis dengan halaman Staff HRD.
   Yang disimpan D06 sendiri hanya MASUKAN Kadiv Lain ('leap_d06_masukan_v1'). D06 tidak mengubah data SP.
   Jika B-10 belum pernah dibuka/disimpan, dipakai FALLBACK = salinan PERSIS dua baris seed b10.js yang ditolak karyawan (PSP-0004, PSP-0010).
   Tidak ada data SP baru di sini. Prototipe: pemilih divisi (akun demo Jennie = Finance tidak punya SP ditolak di B-10).
   Alur (D-06 + C-08 + B-10): karyawan menolak SP -> WA ke Kadiv & HR [I] -> Kadiv Lain dimintai pendapat [C] ->
     Kadiv HRD memberi masukan, Staff HRD unggah berita acara (B-10) -> Kepala Leap memutuskan [A] -> SP berlaku / dibatalkan [I].
   Kadiv Lain TIDAK menerbitkan, membatalkan, atau merevisi SP. Hanya SP karyawan divisinya sendiri yang tampil.
   Mengganti status SP (unggah berita acara, keputusan Kepala Leap) dilakukan di B-10, bukan di sini. */
(function () {
  'use strict';
  const K = window.KadivStore;
  if (!K) return;
  const { fd, nowISO } = K.util;
  const ME = K.ME;

  const REK = {
    tetap: { t: 'Mendukung SP tetap berlaku', c: 'primary' },
    batal: { t: 'Mendukung SP dibatalkan', c: 'warning' },
    netral: { t: 'Netral / tidak ada masukan khusus', c: 'secondary' }
  };
  const ST = {
    diskusi: ['Diskusi internal berjalan', 'warning'],
    kepala: ['Menunggu keputusan Kepala Leap', 'info'],
    berlaku: ['SP dikonfirmasi berlaku', 'dark'],
    batal: ['SP dibatalkan', 'secondary']
  };

  // Salinan EMP dari b10.js: [nama, divisi, status kerja]. Ubah keduanya bersamaan.
  const EMP = {
    E01: ['Andi Prasetyo', 'Business Development', 'Full Time'], E02: ['Siti Aminah', 'Finance', 'Full Time'],
    E03: ['Budi Santoso', 'Business Development', 'Full Time'], E04: ['Dewi Lestari', 'Finance', 'Part Time'],
    E05: ['Rizky Pratama', 'Business Development', 'Full Time'], E06: ['Karina', 'Human Resource Department', 'Full Time'],
    E07: ['Winter', 'Pendidikan', 'Full Time'], E08: ['Giselle', 'General Affair', 'Full Time'],
    E09: ['Ningning', 'Pendidikan', 'Full Time'], E10: ['Jungwon', 'Pendidikan', 'Magang'],
    E11: ['James Kurniawan', 'General Affair', 'Full Time'], E12: ['Pharita Putri', 'General Affair', 'Full Time'],
    E13: ['Yeji Hartono', 'Pendidikan', 'Freelance']
  };

  // ---------------- FALLBACK (salinan persis seed b10.js: PSP-0004 dan PSP-0010) ----------------
  const DRV = n => `https://drive.google.com/drive/folders/bukti-psp-${n}`;
  const mk = (r, t) => {
    const h = [[r.at, `${r.kadiv} (Kadiv) mengajukan warning letter dengan bukti link Drive`], [r.at, 'Sistem mengirim WA ke Staff HRD dan Kadiv HRD'],
      [t.kh, 'Kadiv HRD meninjau bukti dan diskusi internal: penerbitan disetujui'], [t.doc, `Staff HRD menginput nomor ${r.no} dan memilih kategori ${r.kat}`],
      [t.masa, `Kadiv HRD menetapkan masa berlaku ${fd(r.mulai)} s.d. ${fd(r.akhir)}. Surat tampil di tab Warning Letter karyawan`],
      [t.resp, `Karyawan menolak surat: ${r.resp.alasan}`]];
    if (t.ba) h.push([t.ba, `Berita acara diskusi internal diunggah (${r.ba.nama})`]);
    if (t.kep) h.push([t.kep, r.kep === 'ya' ? 'Kepala Leap memutuskan surat berlaku. Karyawan dan Kadiv diberi tahu' : 'Kepala Leap membatalkan surat. Karyawan dan Kadiv diberi tahu']);
    return h;
  };
  const FALLBACK = () => [
    [{ id: 'PSP-0004', emp: 'E07', jenis: 'SP', kadiv: 'Momo', alasan: 'Membagikan materi ujian ke peserta sebelum jadwal yang ditentukan.', drive: DRV('0004'), at: '2026-11-20T09:00', st: 'diskusi',
      no: 'SP2/013/HRD/XI/2026', kat: 'SP2', perihal: 'Surat Peringatan Kedua (SP2)', terbit: '2026-11-24', mulai: '2026-11-24', akhir: '2027-05-24',
      resp: { hasil: 'ditolak', at: '2026-11-26T10:30', alasan: 'Materi tersebut sudah menjadi bahan latihan terbuka dan tidak ada aturan tertulis yang dilanggar.' }, ba: null, kep: '' },
      { kh: '2026-11-22T10:00', doc: '2026-11-23T11:00', masa: '2026-11-24T09:00', resp: '2026-11-26T10:30' }],
    [{ id: 'PSP-0010', emp: 'E12', jenis: 'SP', kadiv: 'Irene', alasan: 'Menolak penugasan lembur yang sudah disepakati.', drive: DRV('0010'), at: '2026-09-28T09:00', st: 'batal',
      no: 'SP1/011/HRD/X/2026', kat: 'SP1', perihal: 'Surat Peringatan Pertama (SP1)', terbit: '2026-10-05', mulai: '2026-10-05', akhir: '2027-04-05',
      resp: { hasil: 'ditolak', at: '2026-10-06T09:00', alasan: 'Penugasan lembur belum disetujui tertulis oleh saya.' },
      ba: { nama: 'BA_diskusi_PSP-0010.pdf', ringkas: 'Penugasan lembur ternyata belum ada persetujuan tertulis. Kadiv HRD menyarankan SP dibatalkan.', at: '2026-10-09T15:00', by: 'Coba Akun' }, kep: 'tidak' },
      { kh: '2026-10-02T10:00', doc: '2026-10-04T09:00', masa: '2026-10-05T09:00', resp: '2026-10-06T09:00', ba: '2026-10-09T15:00', kep: '2026-10-12T10:00' }]
  ].map(([r, t]) => Object.assign(r, { hist: mk(r, t) }));

  const readReq = () => {
    try { const s = JSON.parse(localStorage.getItem('leap_b10_v1')); if (s && Array.isArray(s.req)) return s.req; } catch (e) { /* abaikan */ }
    return FALLBACK();
  };

  // ---------------- MASUKAN KADIV LAIN (satu-satunya data milik D06) ----------------
  const MK = 'leap_d06_masukan_v1';
  const SEED_M = {   // contoh masukan Kadiv Lain untuk SP yang sudah final (PSP-0004 sengaja kosong = perlu masukan)
    'PSP-0010': { rek: 'batal', alasan: 'Penugasan lembur memang belum ada persetujuan tertulis. Saya mendukung SP dibatalkan.', at: '2026-10-08T10:00' }
  };
  const readM = () => { try { const m = JSON.parse(localStorage.getItem(MK)); if (m && typeof m === 'object') return m; } catch (e) { /* abaikan */ } return SEED_M; };
  const writeM = m => { try { localStorage.setItem(MK, JSON.stringify(m)); } catch (e) { /* abaikan */ } };

  // ---------------- TURUNAN ----------------
  const view = r => {
    const e = EMP[r.emp] || ['(tidak dikenal)', '', ''], m = readM()[r.id] || null, hist = r.hist.slice();
    if (m) hist.push([m.at, `Anda mengirim masukan: ${REK[m.rek].t}`]);
    hist.sort((a, b) => a[0].localeCompare(b[0]));
    const fin = r.st === 'berlaku' || r.st === 'batal';
    return Object.assign({}, r, { emp: e[0], divisi: e[1], jabatan: e[2], pengaju: r.kadiv, m, hist, kepAt: fin ? r.hist[r.hist.length - 1][0] : '' });
  };
  // SP yang ditolak karyawan (dari store B-10), dibatasi ke satu divisi
  const DIV_ALL = ['Business Development', 'Finance', 'General Affair', 'Pendidikan'];
  const DK = 'leap_d06_div_v1';
  const rejected = () => readReq().filter(r => r.jenis === 'SP' && r.resp && r.resp.hasil === 'ditolak' && ST[r.st]).map(view);
  // Prototipe: divisi yang dilihat. Default = divisi akun (Finance) kalau punya data, kalau tidak divisi pertama yang punya SP ditolak.
  const divisi = () => {
    let d = null; try { d = localStorage.getItem(DK); } catch (e) { /* abaikan */ }
    if (d && DIV_ALL.includes(d)) return d;
    const has = rejected().map(x => x.divisi);
    return has.includes(ME.divisi) ? ME.divisi : (has[0] || ME.divisi);
  };
  const mine = () => rejected().filter(x => x.divisi === divisi());
  const group = x => (x.st === 'berlaku' || x.st === 'batal' ? 'final' : x.m ? 'proses' : 'perlu');

  const Store = {
    REK, ST, group, DIV_ALL, divisi,
    setDivisi(d) { try { localStorage.setItem(DK, d); } catch (e) { /* abaikan */ } },
    list: () => mine().sort((a, b) => b.resp.at.localeCompare(a.resp.at)),
    get: id => mine().find(x => x.id === id),
    setMasukan(id, m) { const all = readM(); all[id] = m; writeM(all); },
    counts() {
      const l = mine(), c = g => l.filter(x => group(x) === g).length;
      return { perlu: c('perlu'), proses: c('proses'), final: c('final'),
        berlaku: l.filter(x => x.st === 'berlaku').length, batal: l.filter(x => x.st === 'batal').length, total: l.length };
    },
    syncBadge() { if (window.setNavBadge) window.setNavBadge('D06.html', Store.counts().perlu); },
    reset() { try { localStorage.removeItem(MK); } catch (e) { /* abaikan */ } }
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
  const badge = (t, c) => `<span class="badge rounded-pill text-bg-${c}">${esc(t)}</span>`;
  const stBadge = x => badge(S.ST[x.st][0], S.ST[x.st][1]);
  const kat = x => badge(x.kat, x.kat === 'SP1' ? 'warning' : x.kat === 'SP2' ? 'danger' : 'dark');
  const rekBadge = m => badge(S.REK[m.rek].t, S.REK[m.rek].c);
  const notify = (role, ic, c, t, d, h) => { if (window.pushNotif) window.pushNotif({ ic, c, t, d, h }, role); };
  const sisaHari = x => Math.round((Date.parse(x.akhir + 'T00:00:00Z') - Date.parse(nowISO().slice(0, 10) + 'T00:00:00Z')) / 864e5);
  const group = S.group;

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
    $('#listTitle').textContent = { perlu: 'SP ditolak, menunggu masukan Anda', proses: 'Masukan terkirim, menunggu keputusan', riwayat: 'Riwayat SP yang sudah diputuskan' }[F.tab];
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
    if (x.st !== 'berlaku' && x.st !== 'batal') return '';
    const ya = x.st === 'berlaku';
    return `<div class="alert alert-${ya ? 'dark' : 'secondary'} d-flex gap-2 align-items-start"><i class="bi bi-${ya ? 'shield-exclamation' : 'slash-circle'} fs-5"></i>
      <div><b>${ya ? 'SP dikonfirmasi berlaku' : 'SP dibatalkan'}</b> oleh Kepala Leap · ${ft(x.kepAt)}.<div class="small">${ya ? `Masa berlaku ${fd(x.mulai)} s.d. ${fd(x.akhir)} tetap jalan.` : 'SP tidak lagi berlaku. Karyawan sudah diberi tahu.'} Halaman ini hanya bisa dibaca.</div></div></div>`;
  }
  function renderDetail(id) {
    const x = S.get(id), root = $('#detailRoot');
    if (!x) { root.innerHTML = '<div class="alert alert-warning">SP tidak ditemukan. <a href="#perlu">Kembali ke daftar</a></div>'; return; }
    const g = group(x), bn = BANNER[g], sisa = sisaHari(x);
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
      <div class="small text-secondary mt-3"><i class="bi bi-info-circle me-1"></i>Status SP, berita acara, dan keputusan Kepala Leap diproses di B-10 (Staff HRD). Halaman ini hanya menampilkan dan menerima masukan Anda.</div>`;
  }

  function send() {
    const id = location.hash.slice(1).replace('detail-', ''), x = S.get(id); if (!x || group(x) === 'final') return;
    const rek = $('input[name="rek"]:checked', $('#detailRoot')), alasan = $('#inAlasan').value.trim();
    if (!rek) return toast('Pilih rekomendasi dulu', 'danger');
    if (alasan.length < 10) { $('#inAlasan').classList.add('is-invalid'); return toast('Tulis pertimbangan minimal 10 karakter', 'danger'); }
    const baru = !x.m;
    S.setMasukan(id, { rek: rek.value, alasan, at: nowISO() });
    S.syncBadge();
    notify('staff-hrd', 'chat-square-text', 'info', 'Masukan Kadiv masuk', `${x.no} · ${x.emp} · ${S.REK[rek.value].t}`, `staff-hrd/B10.html#detail-${x.id}`);
    renderDetail(id); toast(baru ? 'Masukan terkirim' : 'Masukan diperbarui', 'success');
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
    $('#boxes').insertAdjacentHTML('beforebegin', '<div class="d-flex flex-wrap align-items-center gap-2 mb-3 small text-secondary"><i class="bi bi-wrench-adjustable"></i>Prototipe: lihat sebagai Kadiv divisi <select id="demoDiv" class="form-select form-select-sm w-auto"></select><span>(di sistem asli otomatis mengikuti akun yang login)</span></div>');
    const sel = $('#demoDiv');
    sel.innerHTML = S.DIV_ALL.map(d => `<option>${esc(d)}</option>`).join('');
    sel.value = S.divisi();
    sel.addEventListener('change', () => { S.setDivisi(sel.value); location.hash = '#perlu'; route(); });
    const root = $('#detailRoot');
    root.addEventListener('click', e => { if (e.target.closest('[data-send]')) send(); });
    root.addEventListener('input', e => e.target.classList.remove('is-invalid'));
    window.addEventListener('hashchange', route);
    window.addEventListener('storage', e => { if (['leap_b10_v1', 'leap_d06_masukan_v1', 'leap_d06_div_v1'].includes(e.key)) route(); });
    route();
  });
})();