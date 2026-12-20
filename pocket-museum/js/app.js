// js/app.js
let allRooms = [];
let currentRoomIndex = 0;
let allObjects = [];
let roomObjects = [];
let visitedIds = JSON.parse(localStorage.getItem('pocket_museum_visited') || '[]');
let hasShownComplete = localStorage.getItem('pocket_museum_completed') === 'true';
let currentList = [];
let currentIndex = 0;

// Variabel Zoom & Pan Modal
let zoomScale = 1;
let panX = 0;
let panY = 0;
let isDragging = false;
let startX = 0;
let startY = 0;

// Variabel Audio Ambient (Web Audio API - Music Box Lembut)
let audioCtx = null;
let isAudioOn = false;
let ambientTimer = null;
let audioVolume = 0.5; // Skala 0.0 - 1.0 (default 50%)

// ================= MUAT DATA MUSEUM DARI SUPABASE =================
async function loadMuseum() {
  const { data: rooms, error: roomErr } = await supabaseClient
    .from('ruangan')
    .select('*')
    .order('id_ruangan', { ascending: true });

  if (roomErr) {
    console.error('Gagal memuat ruangan:', roomErr.message);
  }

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

// ================= NAVIGASI MULTI-RUANGAN =================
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

  const roomImg = document.getElementById('room-image');
  if (roomImg && room.gambar_latar_url) {
    roomImg.src = room.gambar_latar_url;
    roomImg.alt = room.nama_ruangan;
    roomImg.onerror = () => {
      console.error('Gambar ruangan tidak ditemukan di path:', room.gambar_latar_url);
    };
  }

  document.querySelectorAll('.room-tab-btn').forEach((b, i) => {
    b.classList.toggle('active', i === currentRoomIndex);
  });

  roomObjects = allObjects.filter(o => Number(o.id_ruangan) === Number(room.id_ruangan));
  renderFilters(roomObjects);
  renderHotspots(roomObjects);
  updateProgressUI();
}

const prevRoomBtn = document.getElementById('prev-room-btn');
const nextRoomBtn = document.getElementById('next-room-btn');
if (prevRoomBtn) prevRoomBtn.addEventListener('click', () => selectRoom(currentRoomIndex - 1));
if (nextRoomBtn) nextRoomBtn.addEventListener('click', () => selectRoom(currentRoomIndex + 1));

// ================= PROGRES KUNJUNGAN & SERTIFIKAT 100% =================
function updateProgressUI() {
  const total = allObjects.length;
  const count = allObjects.filter(o => visitedIds.includes(o.id_objek)).length;
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

  const textEl = document.getElementById('visit-progress-text');
  const fillEl = document.getElementById('visit-progress-fill');
  if (textEl) textEl.textContent = `Progres Kunjungan: ${count} / ${total} objek dijelajahi (${pct}%)`;
  if (fillEl) fillEl.style.width = `${pct}%`;

  if (total > 0 && count === total && !hasShownComplete) {
    hasShownComplete = true;
    localStorage.setItem('pocket_museum_completed', 'true');
    openCompleteModal();
  }
}

function openCompleteModal() {
  const modal = document.getElementById('complete-modal');
  const dateEl = document.getElementById('cert-date');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
  if (!modal) return;
  modal.classList.remove('hidden');
  setTimeout(() => modal.classList.add('active'), 10);
}

// Tombol Reset Progres Kunjungan
document.addEventListener('click', (e) => {
  const btn = e.target.closest('#reset-progress-btn');
  if (!btn) return;

  const yakin = confirm('Yakin ingin mereset semua progres kunjungan ke 0%?');
  if (!yakin) return;

  visitedIds = [];
  hasShownComplete = false;
  localStorage.removeItem('pocket_museum_visited');
  localStorage.removeItem('pocket_museum_completed');
  renderHotspots(currentList);
  updateProgressUI();
});

// ================= FILTER & HOTSPOT =================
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

// ================= MODAL DETAIL OBJEK =================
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

  resetZoom();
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

// Keyboard shortcuts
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

// ================= FITUR ZOOM & PAN PADA MODAL DETAIL =================
function updateZoomTransform() {
  const modalImg = document.getElementById('modal-image');
  const zoomText = document.getElementById('zoom-level-text');
  const viewport = document.getElementById('zoom-viewport');
  if (!modalImg) return;

  modalImg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
  if (zoomText) zoomText.textContent = `${Math.round(zoomScale * 100)}%`;
  if (viewport) viewport.style.cursor = zoomScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in';
}

function resetZoom() {
  zoomScale = 1;
  panX = 0;
  panY = 0;
  updateZoomTransform();
}

function setZoom(newScale) {
  zoomScale = Math.min(Math.max(newScale, 1), 4);
  if (zoomScale === 1) {
    panX = 0;
    panY = 0;
  }
  updateZoomTransform();
}

document.addEventListener('click', (e) => {
  if (e.target.id === 'zoom-in-btn') setZoom(zoomScale + 0.5);
  if (e.target.id === 'zoom-out-btn') setZoom(zoomScale - 0.5);
  if (e.target.id === 'zoom-reset-btn') resetZoom();
});

document.addEventListener('dblclick', (e) => {
  if (e.target.closest('#zoom-viewport')) {
    setZoom(zoomScale > 1 ? 1 : 2);
  }
});

document.addEventListener('wheel', (e) => {
  const viewport = e.target.closest('#zoom-viewport');
  if (!viewport) return;
  e.preventDefault();
  setZoom(zoomScale + (e.deltaY < 0 ? 0.25 : -0.25));
}, { passive: false });

document.addEventListener('mousedown', (e) => {
  const viewport = e.target.closest('#zoom-viewport');
  if (!viewport || zoomScale <= 1) return;
  isDragging = true;
  startX = e.clientX - panX;
  startY = e.clientY - panY;
  updateZoomTransform();
});

document.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  panX = e.clientX - startX;
  panY = e.clientY - startY;
  updateZoomTransform();
});

document.addEventListener('mouseup', () => {
  if (!isDragging) return;
  isDragging = false;
  updateZoomTransform();
});

document.addEventListener('touchstart', (e) => {
  const viewport = e.target.closest('#zoom-viewport');
  if (!viewport || zoomScale <= 1 || e.touches.length !== 1) return;
  isDragging = true;
  startX = e.touches[0].clientX - panX;
  startY = e.touches[0].clientY - panY;
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (!isDragging || e.touches.length !== 1) return;
  e.preventDefault();
  panX = e.touches[0].clientX - startX;
  panY = e.touches[0].clientY - startY;
  updateZoomTransform();
}, { passive: false });

document.addEventListener('touchend', () => {
  isDragging = false;
});

// ================= SUARA / MUSIK LATAR TENANG + SLIDER VOLUME =================
function initAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSoftNote(freq, duration = 2.6, baseVolume = 0.036) {
  if (!isAudioOn || !audioCtx || audioVolume <= 0) return;

  const finalVolume = Math.max(baseVolume * audioVolume, 0.0001);
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(finalVolume, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

function startAmbientMusic() {
  initAudioContext();
  stopAmbientMusic();

  // Deret nada pentatonik tenang (C4, D4, E4, G4, A4, C5)
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  let step = 0;

  playSoftNote(scale[0]);

  ambientTimer = setInterval(() => {
    if (!isAudioOn) return;
    const note = scale[Math.floor(Math.random() * scale.length)];
    playSoftNote(note, 2.8, 0.036);

    if (step % 4 === 0) {
      playSoftNote(196.0, 3.2, 0.02);
    }
    step++;
  }, 2200);
}

function stopAmbientMusic() {
  if (ambientTimer) {
    clearInterval(ambientTimer);
    ambientTimer = null;
  }
}

function playSoftClick() {
  if (!isAudioOn || audioVolume <= 0) return;
  initAudioContext();
  const finalVolume = Math.max(0.08 * audioVolume, 0.0001);

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(780, audioCtx.currentTime + 0.08);
  gain.gain.setValueAtTime(finalVolume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.12);
}

document.addEventListener('click', (e) => {
  const toggleBtn = e.target.closest('#audio-toggle-btn');
  if (toggleBtn) {
    isAudioOn = !isAudioOn;
    toggleBtn.classList.toggle('active', isAudioOn);
    toggleBtn.setAttribute('aria-pressed', String(isAudioOn));
    toggleBtn.querySelector('.audio-icon').textContent = isAudioOn ? '🔊' : '🔇';
    toggleBtn.querySelector('.audio-label').textContent = isAudioOn ? 'Suara: On' : 'Suara: Off';

    if (isAudioOn) {
      startAmbientMusic();
      playSoftClick();
    } else {
      stopAmbientMusic();
    }
    return;
  }

  if (e.target.closest('.hotspot') || e.target.closest('.room-tab-btn')) {
    playSoftClick();
  }
});

// Event listener untuk slider volume
document.addEventListener('input', (e) => {
  if (e.target.id === 'audio-volume-slider') {
    audioVolume = Number(e.target.value) / 100;
  }
});

// ================= INTERAKSI SERTIFIKAT PENJELAJAH =================
document.addEventListener('input', (e) => {
  if (e.target.id === 'cert-visitor-name') {
    const preview = document.getElementById('cert-preview-name');
    if (preview) {
      preview.textContent = e.target.value.trim() || 'Penjelajah Pocket Museum';
    }
  }
});

document.addEventListener('click', (e) => {
  const modal = document.getElementById('complete-modal');
  if (e.target.id === 'print-cert-btn') {
    window.print();
    return;
  }
  if (modal && (e.target.id === 'close-complete-btn' || e.target.id === 'complete-modal')) {
    modal.classList.remove('active');
    setTimeout(() => modal.classList.add('hidden'), 250);
  }
});

// ================= BUKU TAMU DIGITAL =================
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
