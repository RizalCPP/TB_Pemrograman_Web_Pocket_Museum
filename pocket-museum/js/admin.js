// js/admin.js
const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const logoutBtn = document.getElementById('logout-btn');
const loginError = document.getElementById('login-error');

const objectForm = document.getElementById('object-form');
const formTitle = document.getElementById('form-title');
const editIdInput = document.getElementById('edit-id');
const saveObjBtn = document.getElementById('save-obj-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

let objectsCache = [];

// Cek sesi login saat halaman dibuka
async function checkSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    showDashboard();
  } else {
    showLogin();
  }
}

function showLogin() {
  loginSection.classList.remove('hidden');
  dashboardSection.classList.add('hidden');
  logoutBtn.classList.add('hidden');
}

function showDashboard() {
  loginSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  loadAdminObjects();
  loadAdminGuestbook();
}

// Proses Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    loginError.textContent = 'Login gagal: ' + error.message;
    return;
  }

  showDashboard();
});

// Proses Logout
logoutBtn.addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  showLogin();
});

// ================= CRUD OBJEK PAMERAN =================
async function loadAdminObjects() {
  const { data: objects, error } = await supabaseClient
    .from('objek_interaktif')
    .select('*')
    .order('id_objek', { ascending: true });

  const list = document.getElementById('admin-objects-list');
  const countBadge = document.getElementById('admin-obj-count');

  if (error) {
    list.innerHTML = `<p style="color:#dc2626;font-size:0.85rem;">Gagal memuat data: ${escapeHtml(error.message)}</p>`;
    return;
  }

  objectsCache = objects || [];
  countBadge.textContent = `${objectsCache.length} Objek`;
  list.innerHTML = '';

  if (objectsCache.length === 0) {
    list.innerHTML = '<p style="color:#52657a;font-size:0.88rem;">Belum ada objek pameran.</p>';
    return;
  }

  objectsCache.forEach(obj => {
    const item = document.createElement('div');
    item.className = 'admin-item';
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(obj.nama_objek)}</strong>
        <small>${escapeHtml(obj.kategori)} &bull; X: ${obj.posisi_x}%, Y: ${obj.posisi_y}%</small>
      </div>
      <div class="item-actions">
        <button type="button" class="btn-sm-edit" data-id="${obj.id_objek}">Edit</button>
        <button type="button" class="btn-sm-del" data-id="${obj.id_objek}">Hapus</button>
      </div>
    `;
    list.appendChild(item);
  });

  // Event tombol Edit
  list.querySelectorAll('.btn-sm-edit').forEach(btn => {
    btn.addEventListener('click', () => startEditObject(Number(btn.dataset.id)));
  });

  // Event tombol Hapus
  list.querySelectorAll('.btn-sm-del').forEach(btn => {
    btn.addEventListener('click', () => deleteObject(Number(btn.dataset.id)));
  });
}

function startEditObject(id) {
  const obj = objectsCache.find(o => o.id_objek === id);
  if (!obj) return;

  editIdInput.value = obj.id_objek;
  document.getElementById('obj-name').value = obj.nama_objek || '';
  document.getElementById('obj-category').value = obj.kategori || '';
  document.getElementById('obj-era').value = obj.era_tahun || '';
  document.getElementById('obj-story').value = obj.kisah_kenangan || '';
  document.getElementById('obj-edu').value = obj.materi_edukasi || '';
  document.getElementById('obj-x').value = obj.posisi_x;
  document.getElementById('obj-y').value = obj.posisi_y;

  formTitle.textContent = `Edit Objek: ${obj.nama_objek}`;
  saveObjBtn.innerHTML = 'Update Objek <span class="arrow-circle">&rarr;</span>';
  cancelEditBtn.classList.remove('hidden');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetObjectForm() {
  objectForm.reset();
  editIdInput.value = '';
  formTitle.textContent = 'Tambah Objek Pameran Baru';
  saveObjBtn.innerHTML = 'Simpan Objek <span class="arrow-circle">&rarr;</span>';
  cancelEditBtn.classList.add('hidden');
}

cancelEditBtn.addEventListener('click', resetObjectForm);

// Simpan (Insert / Update) Objek
objectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    id_ruangan: 1,
    nama_objek: document.getElementById('obj-name').value.trim(),
    kategori: document.getElementById('obj-category').value.trim(),
    era_tahun: document.getElementById('obj-era').value.trim(),
    kisah_kenangan: document.getElementById('obj-story').value.trim(),
    materi_edukasi: document.getElementById('obj-edu').value.trim(),
    posisi_x: parseFloat(document.getElementById('obj-x').value),
    posisi_y: parseFloat(document.getElementById('obj-y').value)
  };

  const editId = editIdInput.value;
  let error;

  if (editId) {
    const res = await supabaseClient
      .from('objek_interaktif')
      .update(payload)
      .eq('id_objek', Number(editId));
    error = res.error;
  } else {
    const res = await supabaseClient
      .from('objek_interaktif')
      .insert([payload]);
    error = res.error;
  }

  if (error) {
    alert('Gagal menyimpan objek: ' + error.message);
    return;
  }

  resetObjectForm();
  loadAdminObjects();
});

async function deleteObject(id) {
  if (!confirm('Yakin ingin menghapus objek pameran ini?')) return;

  const { error } = await supabaseClient
    .from('objek_interaktif')
    .delete()
    .eq('id_objek', id);

  if (error) {
    alert('Gagal menghapus objek: ' + error.message);
    return;
  }

  if (Number(editIdInput.value) === id) {
    resetObjectForm();
  }
  loadAdminObjects();
}

// ================= MODERASI BUKU TAMU =================
async function loadAdminGuestbook() {
  const { data: messages, error } = await supabaseClient
    .from('buku_tamu')
    .select('*')
    .order('dibuat_pada', { ascending: false });

  const list = document.getElementById('admin-guestbook-list');
  const countBadge = document.getElementById('admin-msg-count');

  if (error) {
    list.innerHTML = `<p style="color:#dc2626;font-size:0.85rem;">Gagal memuat pesan: ${escapeHtml(error.message)}</p>`;
    return;
  }

  const msgs = messages || [];
  countBadge.textContent = `${msgs.length} Pesan`;
  list.innerHTML = '';

  if (msgs.length === 0) {
    list.innerHTML = '<p style="color:#52657a;font-size:0.88rem;">Belum ada pesan pengunjung.</p>';
    return;
  }

  msgs.forEach(msg => {
    const item = document.createElement('div');
    item.className = 'admin-item';
    const tanggal = new Date(msg.dibuat_pada).toLocaleString('id-ID');
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(msg.nama_pengunjung)}</strong>
        <p>${escapeHtml(msg.pesan)}</p>
        <small>${tanggal}</small>
      </div>
      <div class="item-actions">
        <button type="button" class="btn-sm-del" data-msg-id="${msg.id_buku_tamu ?? msg.id}">Hapus</button>
      </div>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll('.btn-sm-del').forEach(btn => {
    btn.addEventListener('click', () => deleteGuestbook(btn.dataset.msgId));
  });
}

async function deleteGuestbook(id) {
  if (!confirm('Hapus pesan pengunjung ini?')) return;

  // Coba hapus berdasarkan id_buku_tamu atau id (menyesuaikan skema tabel)
  let { error } = await supabaseClient
    .from('buku_tamu')
    .delete()
    .eq('id_buku_tamu', Number(id));

  if (error) {
    const retry = await supabaseClient
      .from('buku_tamu')
      .delete()
      .eq('id', Number(id));
    error = retry.error;
  }

  if (error) {
    alert('Gagal menghapus pesan: ' + error.message);
    return;
  }

  loadAdminGuestbook();
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// Jalankan saat halaman dibuka
checkSession();
