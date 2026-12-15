/* =========================================================
   sidebar.js - menu samping + perpindahan role (dipakai SEMUA halaman)
   - Role ditentukan dari folder halaman: staff-hrd/ = Staff HRD, kadiv/ = Kadiv Lain.
   - Di index.html (root), role = pilihan terakhir di dropdown role (localStorage 'leap_role').
   - Klik role di dropdown: role disimpan lalu pindah ke index.html (dashboard role tsb).
   - Menyediakan window.LEAP = { role, ROLE, ROLES, url, setRole } untuk notif.js & main.js.
   Harus dimuat SEBELUM notif.js dan main.js.
   ========================================================= */
(function () {
  'use strict';

  // Lokasi root project, dihitung dari posisi file ini (assets/js/sidebar.js)
  const SELF = document.currentScript ? document.currentScript.src : '';
  const ROOT = new URL('../../', SELF || location.href);
  const url = p => (p === '#' ? '#' : new URL(p, ROOT).href);

  // ---------------- ROLE ----------------
  // folder = folder halaman modul role tsb. ready:false = belum dibuat (tampil nonaktif di dropdown).
  // nama / ini / jabatan = akun contoh per role (ganti dengan data akun yang login).
  const ROLES = {
    hrd:      { label: 'Staff HRD',  icon: 'building',  folder: 'staff-hrd', title: 'Dashboard Staff HRD', nama: 'Coba Akun', ini: 'CA', jabatan: 'Staff HRD',        sejak: 'Okt 2026' },
    kadiv:    { label: 'Kadiv Lain', icon: 'diagram-3', folder: 'kadiv',     title: 'Dashboard Kadiv',     nama: 'Momo',      ini: 'MO', jabatan: 'Kadiv Pendidikan', sejak: 'Jan 2024', divisi: 'Pendidikan' },
    karyawan: { label: 'Karyawan',   icon: 'person',    folder: 'karyawan',  ready: false }
  };
  const RK = 'leap_role';
  const ready = r => !!ROLES[r] && ROLES[r].ready !== false;
  const stored = () => { try { return localStorage.getItem(RK); } catch (e) { return null; } };
  const store = r => { try { localStorage.setItem(RK, r); } catch (e) { /* abaikan */ } };

  // Folder tempat halaman ini berada (mis. ".../kadiv/D01.html" -> "kadiv")
  const seg = location.pathname.split('/');
  const folder = (seg[seg.length - 2] || '').toLowerCase();
  let role = Object.keys(ROLES).find(k => ready(k) && ROLES[k].folder === folder);
  const inFolder = !!role;
  if (role) store(role);
  else role = ready(stored()) ? stored() : 'hrd';

  document.documentElement.dataset.role = role;
  const R = ROLES[role];

  function setRole(r) {
    if (!ready(r)) return;
    store(r);
    location.href = url('index.html');
  }

  // ---------------- HEADER: tombol role, akun, logo ----------------
  const roleBtn = document.querySelector('.app-header .role-btn');
  if (roleBtn) {
    roleBtn.innerHTML = `<i class="bi bi-${R.icon}"></i> ${R.label}`;
    const menu = roleBtn.parentElement.querySelector('.dropdown-menu');
    if (menu) {
      menu.innerHTML = Object.keys(ROLES).filter(k => k !== role).map(k => ready(k)
        ? `<li><a class="dropdown-item" href="${url('index.html')}" data-role="${k}">${ROLES[k].label}</a></li>`
        : `<li><span class="dropdown-item disabled">${ROLES[k].label} <small>(belum tersedia)</small></span></li>`).join('');
      menu.addEventListener('click', e => {
        const a = e.target.closest('[data-role]');
        if (!a) return;
        e.preventDefault();
        setRole(a.dataset.role);
      });
    }
  }
  document.querySelectorAll('.user-avatar, .profile-avatar').forEach(el => { el.textContent = R.ini; });
  document.querySelectorAll('.user-name, .profile-name').forEach(el => { el.textContent = R.nama; });
  const subs = document.querySelectorAll('.profile-sub');
  if (subs[0]) subs[0].textContent = R.jabatan;
  if (subs[1]) subs[1].textContent = 'Anggota sejak ' + R.sejak;
  // Logo selalu kembali ke dashboard (index.html di root), dari folder mana pun
  document.querySelectorAll('.sidebar-brand .brand-link').forEach(a => { a.href = url('index.html'); });
  if (!inFolder) document.title = `${R.title} - Leap Surabaya`;

  window.LEAP = { role, ROLE: R, ROLES, url, setRole };

  // ---------------- MENU PER ROLE ----------------
  const MENU = {
    hrd: [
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
      { href: 'staff-hrd/B10.html', icon: 'graph-up', label: 'Performance' },
      { href: 'staff-hrd/B11.html', icon: 'mortarboard', label: 'Talent' },

      { header: 'ADMINISTRASI AKHIR' },
      { href: 'staff-hrd/B12.html', icon: 'person-dash', label: 'Offboarding' },
      { href: '#', icon: 'gear', label: 'Pengaturan' }
    ],

    // Paket D - Kadiv divisi lain (flowchart D-01 s.d. D-09)
    kadiv: [
      { header: 'HR MANAGEMENT' },
      { href: 'index.html', icon: 'grid-1x2', label: 'Dashboard Kadiv' },

      { header: 'REKRUTMEN' },
      { href: 'kadiv/D01.html', icon: 'person-plus', label: 'Permintaan Karyawan Baru', badge: true },
      { href: 'kadiv/D02.html', icon: 'people', label: 'Seleksi Pelamar', badge: true },

      { header: 'PERSETUJUAN TIM' },
      { href: 'kadiv/D03.html', icon: 'calendar-check', label: 'Izin &amp; Lembur', badge: true },
      { href: 'kadiv/D07.html', icon: 'mortarboard', label: 'Pelatihan Bawahan', badge: true },
      { href: 'kadiv/D08.html', icon: 'person-dash', label: 'Resign Bawahan', badge: true },

      { header: 'KINERJA &amp; DISIPLIN' },
      { href: 'kadiv/D04.html', icon: 'graph-up', label: 'KPI Divisi', badge: true },
      { href: 'kadiv/D05.html', icon: 'envelope-exclamation', label: 'Ajukan Warning Letter' },
      { href: 'kadiv/D06.html', icon: 'chat-square-text', label: 'Diskusi SP Ditolak', badge: true },
      { href: 'kadiv/D09.html', icon: 'shield-exclamation', label: 'SP untuk Kadiv HRD' },

      { header: 'LAINNYA' },
      { href: '#', icon: 'gear', label: 'Pengaturan' }
    ]
  };

  const ul = document.getElementById('sidebarMenu');
  if (!ul) return;

  // Normalisasi path supaya "/" = "/index.html" dan ".html" opsional
  const norm = p => {
    p = (p || '').toLowerCase();
    if (p === '' || p.endsWith('/')) p += 'index.html';
    return p.replace(/\.html$/, '');
  };
  const here = norm(location.pathname);

  // Kunci badge = nama file saja, mis. "B01.html" / "D03.html"
  const BK = 'leap_nav_badges';
  const loadB = () => { try { return JSON.parse(localStorage.getItem(BK)) || {}; } catch (e) { return {}; } };
  const saveB = o => { try { localStorage.setItem(BK, JSON.stringify(o)); } catch (e) { /* abaikan */ } };
  const B = loadB();

  ul.innerHTML = (MENU[role] || MENU.hrd).map(m => {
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