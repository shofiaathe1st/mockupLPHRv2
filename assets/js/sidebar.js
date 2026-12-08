/* sidebar.js - satu file untuk SEMUA role (Staff HRD, Kadiv). Menu, dropdown role, dan nama akun mengikuti role aktif.
   Role aktif disimpan di localStorage (prototype). Di versi asli: ambil dari sesi login + validasi di server. */
(function () {
  'use strict';

  // Lokasi root project, dihitung dari posisi file ini (assets/js/sidebar.js)
  const SELF = document.currentScript ? document.currentScript.src : '';
  const ROOT = new URL('../../', SELF || location.href);
  const url = p => (p === '#' ? '#' : new URL(p, ROOT).href);

  // ===== DAFTAR ROLE =====
  const ROLES = {
    staff: { label: 'Staff HRD', nama: 'Coba Akun', ini: 'CA', sub: 'Staff HRD', home: 'index.html' },
    kadiv: { label: 'Kadiv', nama: 'Jennie', ini: 'JE', sub: 'Kepala Divisi · Finance', home: 'index.html' }
  };

  // ===== MENU PER ROLE =====
  const MENUS = {
    staff: [
      { header: 'HR MANAGEMENT' },
      { href: 'index.html', icon: 'grid-1x2', label: 'Dashboard' },

      { header: 'MANAJEMEN SDM' },
      { href: 'staff-hrd/B01.html', icon: 'person-plus', label: 'Permintaan Karyawan Baru', badge: true },
      { href: 'staff-hrd/B02.html', icon: 'people', label: 'Data Pelamar' },
      { href: 'staff-hrd/B03.html', icon: 'person-vcard', label: 'Onboarding', badge: true },
      { href: 'staff-hrd/B04-B05.html', icon: 'file-earmark-text', label: 'Nomor Kontrak', badge: true },
      { href: 'staff-hrd/B06-B07.html', icon: 'person-gear', label: 'Database Karyawan' },

      { header: 'OPERASIONAL HR' },
      { href: 'staff-hrd/B08.html', icon: 'clock', label: 'Absensi Karyawan' },
      { href: 'staff-hrd/B09.html', icon: 'calendar-check', label: 'Perizinan/lembur' },

      { header: 'PENGEMBANGAN &amp; EVALUASI' },
      { href: 'staff-hrd/B10.html', icon: 'graph-up', label: 'Performance' },
      { href: 'staff-hrd/B11.html', icon: 'mortarboard', label: 'Talent' },

      { header: 'ADMINISTRASI AKHIR' },
      { href: 'staff-hrd/B12.html', icon: 'person-dash', label: 'Offboarding', badge: true },
      { href: '#', icon: 'gear', label: 'Pengaturan' }
    ],
    kadiv: [
      { header: 'HR MANAGEMENT' },
      { href: 'index.html', icon: 'grid-1x2', label: 'Dashboard' },

      { header: 'REKRUTMEN' },
      { href: 'kadiv/D01.html', icon: 'person-plus', label: 'D1 - Permintaan Karyawan Baru', badge: true },
      { href: 'kadiv/D02.html', icon: 'people', label: 'D2 - Data Pelamar', badge: true },
      { href: 'kadiv/D03.html', icon: 'person-vcard', label: 'D3 - Onboarding', badge: true },
      { header: 'PENGEMBANGAN &amp; EVALUASI' },
      { href: 'kadiv/D04.html', icon: 'graph-up', label: 'D4 - Performance Divisi', badge: true },
      { href: 'kadiv/D05.html', icon: 'mortarboard', label: 'D5 - Talent Divisi' },
      { header: 'DISIPLIN KARYAWAN' },
      { href: 'kadiv/D06.html', icon: 'chat-square-text', label: 'D6 - Diskusi SP ditolak karyawan', badge: true },
      { href: 'kadiv/D07.html', icon: 'shield-exclamation', label: 'D7 - SP berlaku' },
      { href: 'kadiv/D09.html', icon: 'person-exclamation', label: 'D9 - SP untuk Kadiv HRD' },
      { header: 'OFFBOARDING' },
      { href: 'kadiv/D08.html', icon: 'person-dash', label: 'D8 - Resign Bawahan', badge: true },

      { header: 'LAINNYA' },
      { href: '#', icon: 'gear', label: 'Pengaturan' }
    ]
  };

  // ===== ROLE AKTIF =====
  const RK = 'leap_role';
  // Role halaman: dari data-role di <body>; kalau tidak ada, dibaca dari folder (kadiv/ = kadiv, selain itu = staff)
  const pageRole = (document.body && document.body.dataset.role) || (/\/kadiv\//i.test(location.pathname) ? 'kadiv' : 'staff');
  let role = null;
  try { role = localStorage.getItem(RK); } catch (e) { /* abaikan */ }
  if (!ROLES[role]) {
  role = ROLES[pageRole] ? pageRole : 'staff';   // 'shared' bukan role asli, default ke staff
  try { localStorage.setItem(RK, role); } catch (e) { /* abaikan */ }
}

  // Penjaga: halaman milik role lain -> arahkan ke dashboard role aktif (data-role="shared" = halaman dipakai semua role)
  if (pageRole !== 'shared' && role !== pageRole) { location.replace(url(ROLES[role].home)); return; }

  window.LEAP_ROLE = role;
  window.LEAP_ROLES = ROLES;
  const R = ROLES[role];

  // ===== HEADER: tombol role, dropdown role, akun =====
  const btn = document.querySelector('.role-btn');
  if (btn) {
    btn.innerHTML = `<i class="bi bi-building"></i> ${R.label}`;
    const menu = btn.parentElement.querySelector('.dropdown-menu');
    if (menu) {
      menu.innerHTML = Object.keys(ROLES).map(k =>
        `<li><a class="dropdown-item${k === role ? ' active' : ''}" href="#" data-role="${k}">${ROLES[k].label}</a></li>`).join('');
      menu.addEventListener('click', e => {
        const a = e.target.closest('[data-role]'); if (!a) return;
        e.preventDefault();
        try { localStorage.setItem(RK, a.dataset.role); } catch (err) { /* abaikan */ }
        location.href = url(ROLES[a.dataset.role].home);   // halaman sekarang belum tentu ada di role lain
      });
    }
  }
  document.querySelectorAll('.user-avatar, .profile-avatar').forEach(el => { el.textContent = R.ini; });
  document.querySelectorAll('.user-name, .profile-name').forEach(el => { el.textContent = R.nama; });
  const sub = document.querySelector('.profile-sub'); if (sub) sub.textContent = R.sub;

  // ===== MENU SIDEBAR =====
  const ul = document.getElementById('sidebarMenu');
  if (!ul) return;

  // Normalisasi path supaya "/" = "/index.html" dan ".html" opsional
  const norm = p => {
    p = (p || '').toLowerCase();
    if (p === '' || p.endsWith('/')) p += 'index.html';
    return p.replace(/\.html$/, '');
  };
  const here = norm(location.pathname);

  // Kunci badge = nama file saja, mis. "B01.html" / "D01.html"
  const BK = 'leap_nav_badges';
  const loadB = () => { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  const saveB = o => { try { localStorage.setItem(BK, JSON.stringify(o)); } catch (e) { /* abaikan */ } };
  const B = loadB();

  ul.innerHTML = MENUS[role].map(m => {
    if (m.header) return `<li class="nav-header">${m.header}</li>`;
    const key = m.href.split('/').pop();
    const full = url(m.href);
    const active = m.href !== '#' && norm(new URL(full).pathname) === here;
    const badge = m.badge
      ? `<span class="badge rounded-pill text-bg-danger nav-badge${B[key] ? '' : ' d-none'}" data-badge="${key}">${B[key] || 0}</span>`
      : '';
    return `<li class="nav-item"><a href="${full}" class="nav-link${active ? ' active' : ''}" title="${m.label}">
         <i class="nav-icon bi bi-${m.icon}"></i><p>${m.label}</p>${badge}</a></li>`;
  }).join('');

  window.setNavBadge = function (href, n) {
    const key = String(href).split('/').pop();
    const el = ul.querySelector(`[data-badge="${key}"]`);
    if (el) { el.textContent = n; el.classList.toggle('d-none', !n); }
    const o = loadB(); o[key] = n; saveB(o);
  };
})();