(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- TANGGAL (WIB) ----------------
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
  const today = () => dayISO.format(new Date());
  const fd = d => { if (!d) return '-'; const [y, m, t] = d.slice(0, 10).split('-'); return `${+t} ${BLN[m - 1]} ${y}`; };
  const rel = n => new Date(Date.parse(today() + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

  // ---------------- DATA ----------------
  const KEY = 'leap_pengumuman_v1';
  const KATEGORI = ['Umum', 'Penting', 'Kebijakan', 'Libur', 'Acara'];
  const KAT_COLOR = { Umum: 'secondary', Penting: 'danger', Kebijakan: 'primary', Libur: 'success', Acara: 'info' };
  const TARGET = ['Semua karyawan', 'Pendidikan', 'Finance', 'IT', 'Marketing', 'Operasional'];

  function seed() {
    const t = today();
    return [
      { id: 'PNG-0003', judul: 'Jadwal libur akhir tahun 2026', kat: 'Libur', target: 'Semua karyawan', mulai: rel(-1), akhir: rel(14), pin: true, status: 'Terbit',
        isi: 'Kantor libur pada 25 Desember 2026 dan 1 Januari 2027. Cuti bersama mengikuti keputusan pemerintah. Pastikan pekerjaan yang tenggatnya jatuh di tanggal tersebut sudah diselesaikan lebih awal.', oleh: 'Coba Akun', diubah: t },
      { id: 'PNG-0002', judul: 'Pengisian KPI Q4 2026 dibuka', kat: 'Penting', target: 'Semua karyawan', mulai: rel(-17), akhir: rel(0), pin: false, status: 'Terbit',
        isi: 'Self-assessment KPI Q4 2026 sudah bisa diisi. Penilaian oleh Kepala Divisi ditutup pada 18 Desember 2026. Hubungi HRD jika ada kendala.', oleh: 'Coba Akun', diubah: rel(-17) },
      { id: 'PNG-0001', judul: 'Gathering tahunan Leap Surabaya', kat: 'Acara', target: 'Semua karyawan', mulai: rel(7), akhir: rel(21), pin: false, status: 'Draft',
        isi: 'Detail lokasi dan susunan acara masih difinalkan. Pengumuman akan diterbitkan setelah konfirmasi dari manajemen.', oleh: 'Coba Akun', diubah: rel(-2) }
    ];
  }
  function load() {                                         // [API] GET /pengumuman
    try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) return v; } catch (e) { /* abaikan */ }
    const s = seed(); save(s); return s;
  }
  function save(list) {                                     // [API] POST / PUT / DELETE
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* abaikan */ }
  }

  // Status tampil: Draft | Kedaluwarsa | Terjadwal | Terbit
  function effStatus(p) {
    if (p.status === 'Draft') return 'Draft';
    const t = today();
    if (p.akhir && p.akhir < t) return 'Kedaluwarsa';
    if (p.mulai > t) return 'Terjadwal';
    return 'Terbit';
  }
  const ST_COLOR = { Terbit: 'success', Terjadwal: 'info', Draft: 'secondary', Kedaluwarsa: 'dark' };

  // Untuk dibaca halaman role lain (karyawan / kadiv): pengumuman yang sedang tayang
  window.LEAP_PENGUMUMAN = {
    aktif: (untuk) => load().filter(p => effStatus(p) === 'Terbit' && (!untuk || p.target === 'Semua karyawan' || p.target === untuk))
      .sort((a, b) => (b.pin - a.pin) || b.mulai.localeCompare(a.mulai))
  };

  // ---------------- AKSES: HANYA STAFF HRD ----------------
  if (!window.LEAP || window.LEAP.role !== 'hrd') {
    $('pgApp').classList.add('d-none');
    $('pgGuard').classList.remove('d-none');
    return;
  }
  const ME = (window.LEAP.ROLE && window.LEAP.ROLE.nama) || 'Staff HRD';

  // ---------------- STATE ----------------
  let list = load();
  const f = { q: '', kat: '', st: '' };
  let delId = null;

  const modal = new bootstrap.Modal($('pgModal'));
  const delModal = new bootstrap.Modal($('pgDelModal'));

  // ---------------- OPSI SELECT ----------------
  $('fKat').innerHTML = KATEGORI.map(k => `<option>${k}</option>`).join('');
  $('fTarget').innerHTML = TARGET.map(k => `<option>${k}</option>`).join('');
  $('pgFKat').innerHTML = '<option value="">Semua kategori</option>' + KATEGORI.map(k => `<option>${k}</option>`).join('');

  // ---------------- RENDER ----------------
  function flash(msg, type) {
    $('pgFlash').innerHTML = `<div class="alert alert-${type || 'success'} alert-dismissible fade show" role="alert">${msg}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Tutup"></button></div>`;
  }

  function renderStats() {
    const c = { total: list.length, Terbit: 0, Draft: 0, Kedaluwarsa: 0 };
    list.forEach(p => { const s = effStatus(p); if (s === 'Terbit' || s === 'Terjadwal') c.Terbit++; else c[s]++; });
    const box = (color, icon, v, t) => `<div class="col-6 col-lg-3"><div class="info-box mb-0">
      <span class="info-box-icon text-bg-${color} shadow-sm"><i class="bi bi-${icon}"></i></span>
      <div class="info-box-content"><span class="info-box-text">${t}</span><span class="info-box-number">${v}</span></div></div></div>`;
    $('pgStats').innerHTML = box('primary', 'megaphone', c.total, 'Total pengumuman') + box('success', 'broadcast', c.Terbit, 'Terbit / terjadwal')
      + box('secondary', 'pencil-square', c.Draft, 'Draft') + box('dark', 'clock-history', c.Kedaluwarsa, 'Kedaluwarsa');
  }

  function filtered() {
    const q = f.q.trim().toLowerCase();
    return list.filter(p => (!q || (p.judul + ' ' + p.isi).toLowerCase().includes(q))
      && (!f.kat || p.kat === f.kat) && (!f.st || effStatus(p) === f.st || (f.st === 'Terbit' && effStatus(p) === 'Terjadwal')))
      .sort((a, b) => (b.pin - a.pin) || b.mulai.localeCompare(a.mulai) || b.id.localeCompare(a.id));
  }

  function renderRows() {
    const rows = filtered();
    $('pgRows').innerHTML = rows.length ? rows.map(p => {
      const st = effStatus(p);
      return `<tr>
        <td style="min-width:260px;max-width:420px">
          <div class="fw-semibold">${p.pin ? '<i class="bi bi-pin-angle-fill text-danger me-1" title="Disematkan"></i>' : ''}${esc(p.judul)}</div>
          <div class="small text-secondary text-truncate">${esc(p.isi)}</div>
          <div class="small text-secondary">${esc(p.id)} &middot; oleh ${esc(p.oleh)}</div>
        </td>
        <td><span class="badge rounded-pill text-bg-${KAT_COLOR[p.kat] || 'secondary'}">${esc(p.kat)}</span></td>
        <td class="small">${esc(p.target)}</td>
        <td class="small text-nowrap">${fd(p.mulai)}<div class="text-secondary">${p.akhir ? 's.d. ' + fd(p.akhir) : 'Tanpa batas akhir'}</div></td>
        <td><span class="badge rounded-pill text-bg-${ST_COLOR[st]}">${st}</span></td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm btn-outline-primary" data-act="edit" data-id="${esc(p.id)}"><i class="bi bi-pencil-square me-1"></i>Ubah</button>
          <button type="button" class="btn btn-sm btn-outline-danger" data-act="del" data-id="${esc(p.id)}" aria-label="Hapus ${esc(p.judul)}"><i class="bi bi-trash"></i></button>
        </td></tr>`;
    }).join('') : `<tr><td colspan="6" class="text-center text-secondary py-4"><i class="bi bi-megaphone me-1"></i>${list.length ? 'Tidak ada pengumuman yang cocok dengan filter.' : 'Belum ada pengumuman. Klik "Buat pengumuman" untuk memulai.'}</td></tr>`;
    $('pgNote').textContent = `Menampilkan ${rows.length} dari ${list.length} pengumuman. Pengumuman Draft tidak tampil ke karyawan; yang disematkan selalu di atas.`;
  }
  const renderAll = () => { renderStats(); renderRows(); };

  // ---------------- FORM ----------------
  const form = $('pgForm');
  function nextId() {
    const max = list.reduce((m, p) => Math.max(m, +String(p.id).replace(/\D/g, '') || 0), 0);
    return 'PNG-' + String(max + 1).padStart(4, '0');
  }
  function openForm(p) {
    form.classList.remove('was-validated');
    $('fAkhir').setCustomValidity('');
    $('pgModalTitle').textContent = p ? 'Ubah pengumuman' : 'Buat pengumuman';
    $('fId').value = p ? p.id : '';
    $('fJudul').value = p ? p.judul : '';
    $('fKat').value = p ? p.kat : 'Umum';
    $('fTarget').value = p ? p.target : 'Semua karyawan';
    $('fMulai').value = p ? p.mulai : today();
    $('fAkhir').value = p ? (p.akhir || '') : '';
    $('fIsi').value = p ? p.isi : '';
    $('fStatus').value = p ? p.status : 'Terbit';
    $('fPin').checked = p ? !!p.pin : false;
    $('fCount').textContent = $('fIsi').value.length;
    modal.show();
    setTimeout(() => $('fJudul').focus(), 300);
  }

  function checkDates() {
    const a = $('fAkhir');
    a.setCustomValidity(a.value && $('fMulai').value && a.value < $('fMulai').value ? 'x' : '');
  }
  $('fMulai').addEventListener('change', checkDates);
  $('fAkhir').addEventListener('change', checkDates);
  $('fIsi').addEventListener('input', () => { $('fCount').textContent = $('fIsi').value.length; });

  form.addEventListener('submit', e => {
    e.preventDefault();
    checkDates();
    $('fJudul').value = $('fJudul').value.trim();
    $('fIsi').value = $('fIsi').value.trim();
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }

    const id = $('fId').value;
    const data = {
      judul: $('fJudul').value, kat: $('fKat').value, target: $('fTarget').value,
      mulai: $('fMulai').value, akhir: $('fAkhir').value || '', isi: $('fIsi').value,
      status: $('fStatus').value, pin: $('fPin').checked, diubah: today()
    };
    if (id) {                                                // UPDATE  [API] PUT /pengumuman/:id
      list = list.map(p => (p.id === id ? { ...p, ...data } : p));
      flash(`Pengumuman <b>${esc(data.judul)}</b> berhasil diperbarui.`);
    } else {                                                 // CREATE  [API] POST /pengumuman
      list.push({ id: nextId(), oleh: ME, ...data });
      flash(`Pengumuman <b>${esc(data.judul)}</b> berhasil dibuat${data.status === 'Draft' ? ' sebagai draft' : ''}.`);
    }
    save(list);
    modal.hide();
    renderAll();
  });

  // ---------------- EVENT ----------------
  $('pgAdd').addEventListener('click', () => openForm(null));
  $('pgRows').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const p = list.find(x => x.id === b.dataset.id);
    if (!p) return;
    if (b.dataset.act === 'edit') openForm(p);
    else { delId = p.id; $('pgDelName').textContent = `${p.id} · ${p.judul}`; delModal.show(); }
  });
  $('pgDelOk').addEventListener('click', () => {            // DELETE  [API] DELETE /pengumuman/:id
    const p = list.find(x => x.id === delId);
    list = list.filter(x => x.id !== delId);
    save(list);
    delModal.hide();
    renderAll();
    if (p) flash(`Pengumuman <b>${esc(p.judul)}</b> telah dihapus.`, 'secondary');
    delId = null;
  });
  $('pgSearch').addEventListener('input', e => { f.q = e.target.value; renderRows(); });
  $('pgFKat').addEventListener('change', e => { f.kat = e.target.value; renderRows(); });
  $('pgFStatus').addEventListener('change', e => { f.st = e.target.value; renderRows(); });
  window.addEventListener('storage', e => { if (e.key === KEY) { list = load(); renderAll(); } });

  renderAll();
})();