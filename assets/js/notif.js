/* notif.js - lonceng notifikasi di navbar (dipakai SEMUA halaman). Butuh: <li class="nav-item dropdown" id="notifMenu"></li> */
(function () {
  'use strict';
  const host = document.getElementById('notifMenu');
  if (!host) return;

  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ft = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}, ${d.slice(11, 16)}`; };

  const NOTIF = [
    { id: 'n1', ic: 'check2-circle', c: 'success', t: 'Permintaan disetujui', d: 'PSDM-0015 · Staff Penagihan dari Jennie. Siap dipersiapkan', w: '2026-11-23T10:05', h: 'B01.html#detail-PSDM-0015' },
    // ---- B-05 Onboarding & Training ----
    { id: 'b5-1', ic: 'inbox', c: 'info', t: 'Evaluasi probation masuk', d: 'Roronoa Zoro · evaluasi masuk via WA. Siap diunduh', w: '2026-11-24T09:10', h: 'B04.html#detail-KP-0012' },
    { id: 'b5-6', ic: 'calendar-event', c: 'warning', t: 'Kontrak akan berakhir', d: 'Nico Robin · berakhir 2 Des 2026. Siap diperpanjang', w: '2026-11-27T08:00', h: 'B04.html#detail-PP-0005' },
    { id: 'b5-5', ic: 'x-circle', c: 'secondary', t: 'Karyawan tidak lolos training', d: 'Franky · tidak lolos probation', w: '2026-11-26T09:05', h: 'B04.html#detail-KP-0004' }
  ].sort((a, b) => b.w.localeCompare(a.w));

  const KEY = 'leap_notif_read_v2';
  const SEED = {};
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { ...SEED }; } catch (e) { return { ...SEED }; } };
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
    document.getElementById('notifItems').innerHTML = NOTIF.map(n => `
      <a href="${n.h}" data-nid="${n.id}" class="notif-item text-reset text-decoration-none ${read[n.id] ? '' : 'unread'}">
        <span class="notif-ico text-bg-${n.c}"><i class="bi bi-${n.ic}"></i></span>
        <div class="flex-grow-1"><div class="fw-semibold">${n.t}</div><div class="small text-secondary">${n.d}</div><div class="small text-secondary">${ft(n.w)}</div></div>
      </a>`).join('');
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