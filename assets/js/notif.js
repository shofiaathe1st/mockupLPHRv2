/* notif.js - lonceng notifikasi di navbar (dipakai SEMUA halaman, SEMUA role).
   Butuh: <li class="nav-item dropdown" id="notifMenu"></li> dan sidebar.js dimuat lebih dulu (window.LEAP).
   Data dipisah per role: NOTIF_BY_ROLE. Status "sudah dibaca" juga dipisah per role.
   Link h = path dari root project (mis. 'staff-hrd/B01.html#detail-X'), jadi benar dari halaman mana pun.
   window.pushNotif(n, role?) menambah notifikasi baru ke role tertentu (default: role aktif).
   Role boleh juga ditaruh di dalam objek (n.role). Nama 'staff' dianggap sama dengan 'staff-hrd'. */
(function () {
  'use strict';
  const host = document.getElementById('notifMenu');
  if (!host) return;

  // Catatan: sidebar.js menyimpan role aktif sebagai window.LEAP_ROLE ('staff' / 'kadiv') dan tidak membuat window.LEAP.
  // Supaya tetap benar, role dan pembuat URL dihitung di sini (role 'staff' = data 'staff-hrd').
  const SELF = document.currentScript ? document.currentScript.src : '';
  const ROOT = new URL('../../', SELF || location.href);
  const L = window.LEAP || {
    role: window.LEAP_ROLE === 'staff' ? 'staff-hrd' : (window.LEAP_ROLE || 'staff-hrd'),
    url: p => (p === '#' ? '#' : new URL(p, ROOT).href)
  };
  const ROLE = L.role;

  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ft = d => { const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}, ${d.slice(11, 16)}`; };
  const nowISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const normRole = r => (r === 'staff' ? 'staff-hrd' : r);

  const NOTIF_BY_ROLE = {
    'staff-hrd': [
      { id: 'n1', ic: 'check2-circle', c: 'success', t: 'Permintaan disetujui', d: 'PSDM-0015 · Staff Penagihan dari Jennie. Siap dipersiapkan', w: '2026-11-23T10:05', h: 'staff-hrd/B01.html#detail-PSDM-0015' },
      // ---- B-05 Onboarding & Training ----
      { id: 'b5-1', ic: 'inbox', c: 'info', t: 'Evaluasi probation masuk', d: 'Roronoa Zoro · evaluasi masuk via WA. Siap diunduh', w: '2026-11-24T09:10', h: 'staff-hrd/B04-B05.html#detail-KP-0012' },
      { id: 'b5-5', ic: 'x-circle', c: 'secondary', t: 'Karyawan tidak lolos training', d: 'Franky · tidak lolos probation', w: '2026-11-26T09:05', h: 'staff-hrd/B04-B05.html#detail-KP-0004' }
    ],
    'kadiv': [
      { id: 'k1', ic: 'person-check', c: 'primary', t: 'Ditugaskan jadi PIC penilai', d: 'Martin · Staff Pajak. Isi catatan Interview Awal', w: '2026-11-24T10:00', h: 'kadiv/D02.html#detail-PSDM-0010-0' },
      { id: 'k2', ic: 'inbox', c: 'info', t: 'Hasil seleksi siap ditinjau', d: 'Jiwoo · Staff Pajak. Beri masukan ke Kadiv HRD', w: '2026-11-25T09:30', h: 'kadiv/D02.html#detail-PSDM-0010-1' },
      { id: 'k3', ic: 'check2-circle', c: 'success', t: 'Keputusan akhir: Diterima', d: 'Dewi Anggraeni · Staff Kasir', w: '2026-11-30T14:00', h: 'kadiv/D02.html#detail-PSDM-0018-0' },
      { id: 'k4', ic: 'x-circle', c: 'secondary', t: 'Keputusan akhir: Ditolak', d: 'Bima Saputra · Staff Kasir', w: '2026-11-30T14:05', h: 'kadiv/D02.html#detail-PSDM-0018-1' },
      // ---- D-04 Performance Divisi ----
      { id: 'k5', ic: 'clipboard-check', c: 'info', t: 'Siti Aminah selesai self-assessment', d: 'KPI Q4 2026 · siap Anda nilai', w: '2026-12-05T09:00', h: 'kadiv/D04.html#detail-E02' },
      { id: 'k6', ic: 'alarm', c: 'warning', t: 'Tenggat penilaian KPI 3 hari lagi', d: 'KPI Q4 2026 · 19 Des 2026', w: '2026-12-16T08:00', h: 'kadiv/D04.html#pantau' },
      { id: 'k7', ic: 'graph-up', c: 'success', t: 'Hasil KPI periode siap dipantau', d: 'KPI Q3 2026 · Finance', w: '2026-10-05T10:00', h: 'kadiv/D04.html#riwayat' },
      // ---- D-06 Diskusi SP ditolak karyawan (Kadiv Lain: C + I) ----
      { id: 'k8', ic: 'chat-square-text', c: 'warning', t: 'SP ditolak karyawan, diminta masukan', d: 'Dewi Lestari · SP1/021/HRD/XI/2026. Beri masukan untuk diskusi internal', w: '2026-12-03T10:20', h: 'kadiv/D06.html#detail-PSP-0104' },
      { id: 'k9', ic: 'shield-exclamation', c: 'success', t: 'Keputusan final: SP berlaku', d: 'Andi Prasetyo · SP2/016/HRD/X/2026', w: '2026-10-30T10:00', h: 'kadiv/D06.html#detail-PSP-0089' },
      { id: 'k10', ic: 'x-circle', c: 'secondary', t: 'Keputusan final: SP dibatalkan', d: 'Siti Aminah · SP1/012/HRD/IX/2026', w: '2026-09-18T10:00', h: 'kadiv/D06.html#detail-PSP-0072' },
      // ---- D-08 Resign bawahan (Kadiv Lain: A verifikasi tahap 1 + C penunjukan pengganti) ----
      { id: 'k11', ic: 'person-dash', c: 'warning', t: 'Resign baru, verifikasi delegasi', d: 'Hana Wijaya · Staf Penagihan. Periksa kelayakan delegasi pekerjaan', w: '2026-12-05T09:05', h: 'kadiv/D08.html#detail-OFF-0009' },
      { id: 'k12', ic: 'person-dash', c: 'warning', t: 'Resign baru, verifikasi delegasi', d: 'Reza Mahendra · Staf Verifikasi. Rencana last day kurang dari notice', w: '2026-12-06T09:05', h: 'kadiv/D08.html#detail-OFF-0010' },
      { id: 'k13', ic: 'check2-circle', c: 'success', t: 'Resign lanjut ke HR (B-12)', d: 'Dewi Lestari · Staf Kasir. Delegasi yang Anda setujui diproses HR', w: '2026-12-02T10:20', h: 'kadiv/D08.html#detail-OFF-0001' },
      // ---- D-09 SP untuk Kadiv HRD (Kadiv Lain: R, hanya pengaju) ----
      { id: 'k14', ic: 'check2-circle', c: 'success', t: 'Kepala Leap menyetujui SP Kadiv HRD', d: 'PSK-0002 · menunggu Staff HRD menerbitkan', w: '2026-11-26T14:00', h: 'kadiv/D09.html#detail-PSK-0002' },
      { id: 'k15', ic: 'shield-exclamation', c: 'success', t: 'SP untuk Kadiv HRD diterbitkan', d: 'SP1/010/HRD/X/2026 · SP1', w: '2026-10-14T09:30', h: 'kadiv/D09.html#detail-PSK-0001' },
      { id: 'k16', ic: 'x-circle', c: 'secondary', t: 'Kepala Leap tidak menyetujui SP Kadiv HRD', d: 'PSK-0004 · pengajuan selesai', w: '2026-09-04T10:00', h: 'kadiv/D09.html#detail-PSK-0004' }
    ],
    'karyawan': []
  };

  const KEY = ROLE === 'staff-hrd' ? 'leap_notif_read_v2' : 'leap_notif_read_v2_' + ROLE;
  const XKEY = 'leap_notif_extra_';   // + role: notifikasi tambahan dari pushNotif
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } };

  const all = () => (NOTIF_BY_ROLE[ROLE] || []).concat(jget(XKEY + ROLE, [])).sort((a, b) => b.w.localeCompare(a.w));
  let NOTIF = all();
  let read = jget(KEY, {});
  const save = () => jset(KEY, read);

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
      <a href="${L.url(n.h)}" data-nid="${n.id}" class="notif-item text-reset text-decoration-none ${read[n.id] ? '' : 'unread'}">
        <span class="notif-ico text-bg-${n.c}"><i class="bi bi-${n.ic}"></i></span>
        <div class="flex-grow-1"><div class="fw-semibold">${n.t}</div><div class="small text-secondary">${n.d}</div><div class="small text-secondary">${ft(n.w)}</div></div>
      </a>`).join('') : '<div class="text-center text-secondary small py-4">Belum ada notifikasi.</div>';
  }

  host.addEventListener('click', e => {
    if (e.target.closest('#notifReadAll')) { NOTIF.forEach(n => { read[n.id] = 1; }); save(); update(); return; }
    const a = e.target.closest('[data-nid]');
    if (a) {
      read[a.dataset.nid] = 1; save(); update();
      bootstrap.Dropdown.getOrCreateInstance(document.getElementById('notifToggle')).hide();
    }
  });
  window.addEventListener('storage', e => {
    if (e.key === KEY) read = jget(KEY, {});
    if (e.key === XKEY + ROLE) NOTIF = all();
    if (e.key === KEY || e.key === XKEY + ROLE) update();
  });

  // Dipanggil halaman lain, mis. B-02 saat menugaskan pewawancara:
  //   pushNotif({ t: 'Ditugaskan jadi PIC penilai', d: 'Martin · Staff Pajak', h: 'kadiv/D02.html#detail-PSDM-0010-0', ic: 'person-check', c: 'primary' }, 'kadiv')
  window.pushNotif = function (n, role) {
    const r = normRole(role || n.role || ROLE);
    const item = Object.assign({ ic: 'bell', c: 'primary', w: nowISO() }, n, { id: n.id || ('x' + Date.now() + Math.random().toString(36).slice(2, 6)) });
    delete item.role;
    const list = jget(XKEY + r, []); list.push(item); jset(XKEY + r, list);
    if (r === ROLE) { NOTIF = all(); update(); }
  };

  update();
})();