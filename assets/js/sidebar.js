/* =========================================================
   sidebar.js - SATU sumber menu untuk SEMUA halaman.
   Ganti nama / ikon / link menu HANYA di array MENU ini.
   Menu aktif otomatis mengikuti halaman yang sedang dibuka.
   Penamaan file halaman: B01.html, B02.html, ... (B kapital)
   Semua href pakai awalan "/" (path absolut) supaya link benar
   dari halaman manapun (index di root, B0x di folder staff-hrd).
   Angka notifikasi di menu: beri  badge: true  pada item menu, lalu
   dari halaman mana pun panggil  window.setNavBadge('B01.html', jumlah).
   (Contoh: b01.js memanggilnya. Ganti dengan data asli dari API.)
   ========================================================= */
(function () {
  'use strict';
  const MENU = [
    { header: 'HR MANAGEMENT' },
    { href: '/index.html', icon: 'grid-1x2', label: 'Dashboard HRD' },

    { header: 'MANAJEMEN SDM' },
    { href: '/staff-hrd/B01.html', icon: 'person-plus', label: 'Permintaan Karyawan Baru', badge: true },
    { href: '/staff-hrd/B02.html', icon: 'people', label: 'Data Pelamar' },
    { href: '/staff-hrd/B03.html', icon: 'person-vcard', label: 'Onboarding', badge: true },
    { href: '/staff-hrd/B04.html', icon: 'file-earmark-text', label: 'Nomor Kontrak', badge: true },
    { href: '/staff-hrd/B05.html', icon: 'clipboard-check', label: 'Perpanjangan' },
    { href: '/staff-hrd/B06.html', icon: 'person-gear', label: 'Data Karyawan' },

    { header: 'OPERASIONAL HR' },
    { href: '/staff-hrd/B08.html', icon: 'clock', label: 'Absensi Karyawan' },
    { href: '/staff-hrd/B09.html', icon: 'calendar-check', label: 'B-09 Perizinan' },

    { header: 'PENGEMBANGAN &amp; EVALUASI' },
    { href: '/staff-hrd/B10.html', icon: 'graph-up', label: 'B-10 Performance' },
    { href: '/staff-hrd/B11.html', icon: 'mortarboard', label: 'B-11 Talent' },

    { header: 'ADMINISTRASI AKHIR' },
    { href: '/staff-hrd/B12.html', icon: 'person-dash', label: 'B-12 Offboarding' },
    { href: '#', icon: 'gear', label: 'Pengaturan' }
  ];

  const ul = document.getElementById('sidebarMenu');
  if (!ul) return;

  // Normalisasi path supaya "/" = "/index.html" dan ".html" opsional
  const norm = p => {
    p = (p || '').toLowerCase();
    if (p === '' || p === '/') p = '/index.html';
    return p.replace(/\.html$/, '');
  };
  const here = norm(location.pathname);

  // Angka notifikasi disimpan supaya tetap tampil di halaman lain
  // Kunci badge = nama file saja, mis. "B01.html"
  const BK = 'leap_nav_badges';
  const loadB = () => { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  const saveB = o => { try { localStorage.setItem(BK, JSON.stringify(o)); } catch (e) { /* abaikan */ } };
  const B = loadB();

  ul.innerHTML = MENU.map(m => {
    if (m.header) return `<li class="nav-header">${m.header}</li>`;
    const key = m.href.split('/').pop();
    const active = m.href !== '#' && norm(m.href) === here;
    const badge = m.badge
      ? `<span class="badge rounded-pill text-bg-danger nav-badge${B[key] ? '' : ' d-none'}" data-badge="${key}">${B[key] || 0}</span>`
      : '';
    return `<li class="nav-item"><a href="${m.href}" class="nav-link${active ? ' active' : ''}" title="${m.label}">
         <i class="nav-icon bi bi-${m.icon}"></i><p>${m.label}</p>${badge}</a></li>`;
  }).join('');

  window.setNavBadge = function (href, n) {
    const key = String(href).split('/').pop();
    const el = ul.querySelector(`[data-badge="${key}"]`);
    if (el) { el.textContent = n; el.classList.toggle('d-none', !n); }
    const o = loadB(); o[key] = n; saveB(o);
  };
})();