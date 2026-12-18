// js/app.js
let allRooms = [];
let currentRoomIndex = 0;
let allObjects = [];
let roomObjects = [];
let visitedIds = JSON.parse(localStorage.getItem('pocket_museum_visited') || '[]');
let currentList = [];
let currentIndex = 0;

async function loadMuseum() {
  // 1. Ambil semua ruangan dari Supabase
  const { data: rooms, error: roomErr } = await supabaseClient
    .from('ruangan')
    .select('*')
    .order('id_ruangan', { ascending: true });

  if (roomErr) {
    console.error('Gagal memuat ruangan:', roomErr.message);
  }

  // 2. Ambil semua objek interaktif
  const { data: objects, error: objErr } = await supabaseClient
    .from('objek_interaktif')
    .select('*')
    .order('id_objek', { ascending: true });

  if (objErr) {
    console.error('Gagal memuat objek:', objErr.message);
    return;
  }

  allRooms = rooms || [];
  allObjects = objects || [];

  // Update statistik di Hero & Kartu Glassmorphism
  const statObjEl = document.getElementById('stat-objects');
  const heroStatusEl = document.getElementById('hero-status-text');
  if (statObjEl) statObjEl.textContent = `${allObjects.length} Koleksi`;
  if (heroStatusEl) {
    heroStatusEl.textContent =
      allRooms.length > 0
        ? `${allRooms.length} Ruangan · ${allObjects.length} Objek`
        : `${allObjects.length} Objek Aktif`;
  }

  renderRoomTabs();

  if (allRooms.length > 0) {
    selectRoom(0);
  } else {
    roomObjects = allObjects;
    renderFilters(roomObjects);
    renderHotspots(roomObjects);
    updateProgressUI();
  }
}

function renderRoomTabs() {
  const tabsEl = document.getElementById('room-tabs');
  if (!tabsEl) return;
  tabsEl.innerHTML = '';

  allRooms.forEach((room, idx) => {
    const btn = document.createElement('button');
    btn.className = 'room-tab-btn' + (idx === currentRoomIndex ? ' active' : '');
    btn.textContent = room.nama_ruangan;
    btn.addEventListener('click', () => selectRoom(idx));
    tabsEl.appendChild(btn);
  });
}

function selectRoom(idx) {
  if (allRooms.length === 0) return;
  currentRoomIndex = (idx + allRooms.length) % allRooms.length;
  const room = allRooms[currentRoomIndex];

  // Ganti gambar latar ruangan
  const roomImg = document.getElementById('room-image');
  if (roomImg && room.gambar_latar_url) {
    roomImg.src = room.gambar_latar_url;
    roomImg.alt = room.nama_ruangan;
    roomImg.onerror = () => {
      console.error('Gambar ruangan tidak ditemukan di path:', room.gambar_latar_url);
    };
  }

  // Highlight tab ruangan aktif
  document.querySelectorAll('.room-tab-btn').forEach((b, i) => {
    b.classList.toggle('active', i === currentRoomIndex);
  });

  // Filter objek khusus untuk ruangan ini
  roomObjects = allObjects.filter(o => Number(o.id_ruangan) === Number(room.id_ruangan));
  renderFilters(roomObjects);
  renderHotspots(roomObjects);
  updateProgressUI();
}

// Tombol panah kiri & kanan di atas ruangan
const prevRoomBtn = document.getElementById('prev-room-btn');
const nextRoomBtn = document.getElementById('next-room-btn');
if (prevRoomBtn) prevRoomBtn.addEventListener('click', () => selectRoom(currentRoomIndex - 1));
if (nextRoomBtn) nextRoomBtn.addEventListener('click', () => selectRoom(currentRoomIndex + 1));

function updateProgressUI() {
  const total = allObjects.length;
  const count = allObjects.filter(o => visitedIds.includes(o.id_objek)).length;
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

  const textEl = document.getElementById('visit-progress-text');
  const fillEl = document.getElementById('visit-progress-fill');
  if (textEl) textEl.textContent = `Progres Kunjungan: ${count} / ${total} objek dijelajahi (${pct}%)`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

// Tombol Reset Progres Kunjungan (aman pakai event delegation)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('#reset-progress-btn');
  if (!btn) return;

  const yakin = confirm('Yakin ingin mereset semua progres kunjungan ke 0%?');
  if (!yakin) return;

  visitedIds = [];
  localStorage.removeItem('pocket_museum_visited');
  renderHotspots(currentList);
  updateProgressUI();
});

function renderFilters(objects) {
  const filterBar = document.getElementById('filter-bar');
  if (!filterBar) return;
  const categories = ['Semua', ...new Set(objects.map(o => o.kategori))];

  filterBar.innerHTML = '';
  categories.forEach(kat => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn' + (kat === 'Semua' ? ' active' : '');
    btn.textContent = kat;
    btn.addEventListener('click', () => {
      document.querySelectorAll('#filter-bar .filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filtered = kat === 'Semua' ? roomObjects : roomObjects.filter(o => o.kategori === kat);
      renderHotspots(filtered);
    });
    filterBar.appendChild(btn);
  });
}

function renderHotspots(objects) {
  currentList = objects;
  const layer = document.getElementById('hotspots-layer');
  if (!layer) return;
  layer.innerHTML = '';

  objects.forEach((obj, idx) => {
    const dot = document.createElement('button');
    const isVisited = visitedIds.includes(obj.id_objek);
    dot.className = 'hotspot' + (isVisited ? ' visited' : '');
    dot.style.left = `${obj.posisi_x}%`;
    dot.style.top = `${obj.posisi_y}%`;
    dot.setAttribute('data-label', obj.nama_objek);
    dot.addEventListener('click', () => openModalByIndex(idx));
    layer.appendChild(dot);
  });

  updateProgressUI();
}

function openModalByIndex(idx) {
  if (currentList.length === 0) return;
  currentIndex = (idx + currentList.length) % currentList.length;
  const obj = currentList[currentIndex];

  if (!visitedIds.includes(obj.id_objek)) {
    visitedIds.push(obj.id_objek);
    localStorage.setItem('pocket_museum_visited', JSON.stringify(visitedIds));
    renderHotspots(currentList);
  }

  const counterEl = document.getElementById('modal-counter');
  if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${currentList.length}`;
  openModal(obj);
}

// Buka & Tutup Modal dengan Animasi Halus + Gambar Objek
function openModal(obj) {
  const modal = document.getElementById('object-modal');
  const imgWrapper = document.getElementById('modal-image-wrapper');
  const modalImg = document.getElementById('modal-image');

  document.getElementById('modal-category').textContent = obj.kategori;
  document.getElementById('modal-title').textContent = obj.nama_objek;
  document.getElementById('modal-era').textContent = obj.era_tahun ? `Era: ${obj.era_tahun}` : '';
  document.getElementById('modal-story').textContent = obj.kisah_kenangan || '-';
  document.getElementById('modal-edu').textContent = obj.materi_edukasi;

  if (obj.gambar_detail_url) {
    modalImg.src = obj.gambar_detail_url;
    modalImg.alt = obj.nama_objek;
    imgWrapper.classList.remove('hidden');
  } else {
    modalImg.src = '';
    imgWrapper.classList.add('hidden');
  }

  modal.classList.remove('hidden');
  setTimeout(() => {
    modal.classList.add('active');
  }, 10);
}

function closeModal() {
  const modal = document.getElementById('object-modal');
  if (!modal) return;
  modal.classList.remove('active');
  setTimeout(() => {
    modal.classList.add('hidden');
  }, 350);
}

const prevObjBtn = document.getElementById('prev-object-btn');
const nextObjBtn = document.getElementById('next-object-btn');
const closeBtn = document.getElementById('close-modal');
const modalEl = document.getElementById('object-modal');

if (prevObjBtn) prevObjBtn.addEventListener('click', () => openModalByIndex(currentIndex - 1));
if (nextObjBtn) nextObjBtn.addEventListener('click', () => openModalByIndex(currentIndex + 1));
if (closeBtn) closeBtn.addEventListener('click', closeModal);
if (modalEl) {
  modalEl.addEventListener('click', (e) => {
    if (e.target.id === 'object-modal') closeModal();
  });
}

// Keyboard shortcuts: Escape tutup modal, panah kiri/kanan pindah objek atau ruangan
document.addEventListener('keydown', (e) => {
  const modal = document.getElementById('object-modal');
  const isModalOpen = modal && modal.classList.contains('active');

  if (e.key === 'Escape' && isModalOpen) {
    closeModal();
    return;
  }

  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

  if (isModalOpen) {
    if (e.key === 'ArrowLeft') openModalByIndex(currentIndex - 1);
    if (e.key === 'ArrowRight') openModalByIndex(currentIndex + 1);
  } else {
    if (e.key === 'ArrowLeft') selectRoom(currentRoomIndex - 1);
    if (e.key === 'ArrowRight') selectRoom(currentRoomIndex + 1);
  }
});

// Buku Tamu Digital
async function loadGuestbook() {
  const { data: messages } = await supabaseClient
    .from('buku_tamu')
    .select('*')
    .order('dibuat_pada', { ascending: false });

  const list = document.getElementById('guestbook-list');
  const statMsg = document.getElementById('stat-messages');
  if (statMsg) statMsg.textContent = (messages || []).length;
  if (!list) return;

  list.innerHTML = '';

  if (!messages || messages.length === 0) {
    list.innerHTML = '<p style="color:#52657a;font-size:0.9rem;">Belum ada pesan. Jadilah pengunjung pertama!</p>';
    return;
  }

  messages.forEach(msg => {
    const card = document.createElement('div');
    card.className = 'guest-card';
    const tanggal = new Date(msg.dibuat_pada).toLocaleString('id-ID');
    card.innerHTML = `
      <strong>${escapeHtml(msg.nama_pengunjung)}</strong>
      <p>${escapeHtml(msg.pesan)}</p>
      <small>${tanggal}</small>
    `;
    list.appendChild(card);
  });
}

const guestbookForm = document.getElementById('guestbook-form');
if (guestbookForm) {
  guestbookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nama = document.getElementById('visitor-name').value.trim();
    const pesan = document.getElementById('visitor-message').value.trim();
    if (!nama || !pesan) return;

    const { error } = await supabaseClient
      .from('buku_tamu')
      .insert([{ nama_pengunjung: nama, pesan }]);

    if (error) {
      alert('Gagal mengirim pesan: ' + error.message);
      return;
    }

    guestbookForm.reset();
    loadGuestbook();
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// Jalankan saat halaman dibuka
loadMuseum();
loadGuestbook();
