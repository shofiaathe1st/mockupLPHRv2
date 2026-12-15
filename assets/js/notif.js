/* =========================================================
   notif.js - lonceng notifikasi di navbar (dipakai SEMUA halaman)
   Butuh: <li class="nav-item dropdown" id="notifMenu"></li>
   Isi notifikasi & status "sudah dibaca" dipisah per role (role dari sidebar.js -> window.LEAP).
   Muat SETELAH sidebar.js.
   ========================================================= */
(function () {
  'use strict';
  const host = document.getElementById('notifMenu');
  if (!host) return;

  // Link notifikasi ditulis relatif dari root project, jadi benar dari index.html maupun dari dalam folder
  const SELF = document.currentScript ? document.currentScript.src : '';
  const ROOT = new URL('../../', SELF || location.href);
  const url = p => new URL(p, ROOT).href;
  const role = (window.LEAP && window.LEAP.role) || 'hrd';

  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ft = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}, ${d.slice(11, 16)}`; };

  // ---------------- DATA CONTOH per role [API] ----------------
  const DATA = {
    hrd: [
      { id: 'n1', ic: 'check2-circle', c: 'success', t: 'Permintaan disetujui', d: 'PSDM-0015 · Staff Penagihan dari Jennie. Siap dipersiapkan', w: '2026-11-23T10:05', h: 'staff-hrd/B01.html#detail-PSDM-0015' },
      // ---- B-05 Onboarding & Training ----
      { id: 'b5-1', ic: 'inbox', c: 'info', t: 'Evaluasi probation masuk', d: 'Roronoa Zoro · evaluasi masuk via WA. Siap diunduh', w: '2026-11-24T09:10', h: 'staff-hrd/B04-B05.html#detail-KP-0012' },
      { id: 'b5-5', ic: 'x-circle', c: 'secondary', t: 'Karyawan tidak lolos training', d: 'Franky · tidak lolos probation', w: '2026-11-26T09:05', h: 'staff-hrd/B04-B05.html#detail-KP-0004' }
    ],

    // Kadiv Lain (Paket D). Kadiv Pendidikan = Momo
    kadiv: [
      { id: 'k1', ic: 'inbox', c: 'primary', t: 'Pengajuan lembur baru', d: 'Ningning · Izin Lembur 8 Des, 16:00-19:00', w: '2026-12-07T08:40', h: 'kadiv/D03.html#detail-IZN-0101' },
      { id: 'k2', ic: 'envelope-paper', c: 'info', t: 'Pengajuan izin sakit', d: 'Felix · 7 Des · surat dokter terlampir', w: '2026-12-07T07:15', h: 'kadiv/D03.html#detail-IZN-0102' },
      { id: 'k3', ic: 'envelope-paper', c: 'info', t: 'Pengajuan izin', d: 'Winter · Izin sesuai UU (duka keluarga) 7 Des', w: '2026-12-07T06:50', h: 'kadiv/D03.html#detail-IZN-0103' },
      { id: 'k4', ic: 'person-check', c: 'warning', t: 'Anda ditugaskan sebagai PIC penilai', d: 'Stella · interview manajemen Guru Matematika, 9 Des 10:00', w: '2026-12-05T09:00', h: 'kadiv/D02.html#pelamar-PSDM-0019-0' },
      { id: 'k5', ic: 'person-dash', c: 'warning', t: 'Pengajuan resign bawahan', d: 'Yeji Hartono · verifikasi tahap 1 (kelayakan delegasi)', w: '2026-12-04T13:20', h: 'kadiv/D08.html#detail-OFF-0101' },
      { id: 'k6', ic: 'mortarboard', c: 'info', t: 'Pengajuan pelatihan', d: 'Winter · Asesmen Diagnostik Kurikulum Merdeka', w: '2026-12-03T14:10', h: 'kadiv/D07.html#detail-PLT-0105' },
      { id: 'k7', ic: 'arrow-return-left', c: 'info', t: 'Permintaan SDM perlu revisi', d: 'PSDM-0013 · Tutor Sains · hasil approval budget/posisi', w: '2026-12-02T11:00', h: 'kadiv/D01.html#detail-PSDM-0013' },
      { id: 'k8', ic: 'graph-up', c: 'primary', t: 'Penilaian KPI Q4 2026 dibuka', d: 'Nilai bawahan sebelum 18 Des 2026', w: '2026-12-01T08:00', h: 'kadiv/D04.html' },
      { id: 'k9', ic: 'x-circle', c: 'danger', t: 'SP ditolak karyawan', d: 'Winter · SP2/013/HRD/XI/2026 · pendapat Anda diminta', w: '2026-11-26T10:35', h: 'kadiv/D06.html#detail-PSP-0004' }
    ]
  };
  const NOTIF = (DATA[role] || []).slice().sort((a, b) => b.w.localeCompare(a.w));

  // Kunci HRD tetap yang lama supaya status "sudah dibaca" tidak hilang
  const KEY = role === 'hrd' ? 'leap_notif_read_v2' : `leap_notif_read_${role}_v1`;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  let read = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(read)); } catch (e) { /* abaikan */ } };

  host.innerHTML = `
    <a class="nav-link position-relative" href="#" role="button" data-bs-toggle="dropdown" data-bs-auto-close="outside" id="notifToggle">
      <i class="bi bi-bell fs-5"></i><span class="badge rounded-pill text-bg-danger notif-count d-none" id="notifCount">0</span>
    </a>
    <div class="dropdown-menu dropdown-menu-end notif-panel p-0">
      <div class="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
        <b>Notifikasi</b><button type="button" class="btn btn-sm btn-link p-0 text-decoration-none" id="notifReadAll">Tandai semua dibaca</button>
      </div>
      <div class="notif-scroll" id="notifItems"></div>
    </div>`;

  function update() {
    const un = NOTIF.filter(n => !read[n.id]).length;
    const badge = document.getElementById('notifCount');
    badge.textContent = un; badge.classList.toggle('d-none', !un);
    document.getElementById('notifToggle').setAttribute('aria-label', `Notifikasi (${un} belum dibaca)`);
    document.getElementById('notifReadAll').disabled = !un;
    document.getElementById('notifItems').innerHTML = NOTIF.length ? NOTIF.map(n => `
      <a href="${url(n.h)}" data-nid="${n.id}" class="notif-item text-reset text-decoration-none ${read[n.id] ? '' : 'unread'}">
        <span class="notif-ico text-bg-${n.c}"><i class="bi bi-${n.ic}"></i></span>
        <div class="flex-grow-1"><div class="fw-semibold">${n.t}</div><div class="small text-secondary">${n.d}</div><div class="small text-secondary">${ft(n.w)}</div></div>
      </a>`).join('') : '<div class="p-3 small text-secondary text-center">Belum ada notifikasi.</div>';
  }

  host.addEventListener('click', e => {
    if (e.target.closest('#notifReadAll')) { NOTIF.forEach(n => { read[n.id] = 1; }); save(); update(); return; }
    const a = e.target.closest('[data-nid]');
    if (a) {
      read[a.dataset.nid] = 1; save(); update();
      bootstrap.Dropdown.getOrCreateInstance(document.getElementById('notifToggle')).hide();
    }
  });
  window.addEventListener('storage', e => { if (e.key === KEY) { read = load(); update(); } });

  update();
})();