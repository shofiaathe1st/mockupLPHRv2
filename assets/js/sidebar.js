/* =========================================================
   sidebar.js - SATU sumber menu untuk SEMUA halaman.
   Ganti nama / ikon / link menu HANYA di array MENU ini.
   Menu aktif otomatis mengikuti halaman yang sedang dibuka.
   Penamaan file halaman: B01.html, B02.html, ... (B kapital)
   Angka notifikasi di menu: beri  badge: true  pada item menu, lalu
   dari halaman mana pun panggil  window.setNavBadge('B01.html', jumlah).
   (Contoh: b01.js memanggilnya. Ganti dengan data asli dari API.)
   ========================================================= */
(function () {
  'use strict';
  const MENU = [
    { header: 'HR MANAGEMENT' },
    { href: 'index.html', icon: 'grid-1x2', label: 'Dashboard HRD' },

    { header: 'MANAJEMEN SDM' },
    { href: 'B01.html', icon: 'person-plus', label: 'Permintaan Karyawan Baru', badge: true },
    { href: 'B02.html', icon: 'people', label: 'Data Pelamar' },
    { href: 'B03.html', icon: 'person-vcard', label: 'Onboarding', badge: true },
    { href: 'B04.html', icon: 'file-earmark-text', label: 'Nomor Kontrak', badge: true },
    { href: 'B05.html', icon: 'clipboard-check', label: 'Perpanjangan' },
    { href: 'B06.html', icon: 'person-gear', label: 'Data Karyawan' },

    { header: 'OPERASIONAL HR' },
    { href: 'B08.html', icon: 'clock', label: 'Absensi Karyawan' },
    { href: 'B09.html', icon: 'calendar-check', label: 'B-09 Perizinan' },

    { header: 'PENGEMBANGAN &amp; EVALUASI' },
    { href: 'B10.html', icon: 'graph-up', label: 'B-10 Performance' },
    { href: 'B11.html', icon: 'mortarboard', label: 'B-11 Talent' },

    { header: 'ADMINISTRASI AKHIR' },
    { href: 'B12.html', icon: 'person-dash', label: 'B-12 Offboarding' },
    { href: '#', icon: 'gear', label: 'Pengaturan' }
  ];

  const ul = document.getElementById('sidebarMenu');
  if (!ul) return;
  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  // Angka notifikasi disimpan supaya tetap tampil di halaman lain
  const BK = 'leap_nav_badges';
  const loadB = () => { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  const saveB = o => { try { localStorage.setItem(BK, JSON.stringify(o)); } catch (e) { /* abaikan */ } };
  const B = loadB();

  ul.innerHTML = MENU.map(m => m.header
    ? `<li class="nav-header">${m.header}</li>`
    : `<li class="nav-item"><a href="${m.href}" class="nav-link${m.href.toLowerCase() === here ? ' active' : ''}" title="${m.label}">
         <i class="nav-icon bi bi-${m.icon}"></i><p>${m.label}</p>${m.badge ? `<span class="badge rounded-pill text-bg-danger nav-badge${B[m.href] ? '' : ' d-none'}" data-badge="${m.href}">${B[m.href] || 0}</span>` : ''}</a></li>`
  ).join('');

  window.setNavBadge = function (href, n) {
    const el = ul.querySelector(`[data-badge="${href}"]`);
    if (el) { el.textContent = n; el.classList.toggle('d-none', !n); }
    const o = loadB(); o[href] = n; saveB(o);
  };
})();