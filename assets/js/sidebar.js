(function () {
  'use strict';

  // Lokasi root project, dihitung dari posisi file ini (assets/js/sidebar.js)
  const SELF = document.currentScript ? document.currentScript.src : '';
  const ROOT = new URL('../../', SELF || location.href);
  const url = p => (p === '#' ? '#' : new URL(p, ROOT).href);

  const MENU = [
    { header: 'HR MANAGEMENT' },
    { href: 'index.html', icon: 'grid-1x2', label: 'Dashboard HRD' },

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
    { href: 'staff-hrd/B10.html', icon: 'graph-up', label: 'B-10 Performance' },
    { href: 'staff-hrd/B11.html', icon: 'mortarboard', label: 'B-11 Talent' },

    { header: 'ADMINISTRASI AKHIR' },
    { href: 'staff-hrd/B12.html', icon: 'person-dash', label: 'B-12 Offboarding' },
    { href: '#', icon: 'gear', label: 'Pengaturan' }
  ];

  const ul = document.getElementById('sidebarMenu');
  if (!ul) return;

  // Normalisasi path supaya "/" = "/index.html" dan ".html" opsional
  const norm = p => {
    p = (p || '').toLowerCase();
    if (p === '' || p.endsWith('/')) p += 'index.html';
    return p.replace(/\.html$/, '');
  };
  const here = norm(location.pathname);

  // Kunci badge = nama file saja, mis. "B01.html"
  const BK = 'leap_nav_badges';
  const loadB = () => { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  const saveB = o => { try { localStorage.setItem(BK, JSON.stringify(o)); } catch (e) { /* abaikan */ } };
  const B = loadB();

  ul.innerHTML = MENU.map(m => {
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