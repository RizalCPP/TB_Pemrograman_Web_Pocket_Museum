# Pocket Museum

**Pocket Museum** adalah aplikasi web museum virtual 2D isometrik interaktif yang dirancang untuk menghadirkan pengalaman eksplorasi benda-benda bernilai nostalgia, sejarah, dan edukasi secara digital. Setiap objek di dalam ruangan dapat diklik untuk menampilkan kisah di baliknya beserta materi edukasi yang relevan, dengan dukungan manajemen data dinamis menggunakan **Supabase**.

---

## Fitur Utama

- **Eksplorasi Multi-Ruangan**
  Pengguna dapat berpindah antar ruangan pameran menggunakan tab nama ruangan, tombol panah kiri/kanan pada antarmuka, maupun tombol panah pada keyboard (`ArrowLeft` / `ArrowRight`).
  - *Ruang Nostalgia Teknologi* — koleksi perangkat klasik dan kenangan era analog hingga digital awal.
  - *Galeri Lukisan Legendaris* — menampilkan enam karya seni terkenal dunia (*The Starry Night*, *Mona Lisa*, *Girl with a Pearl Earring*, *The Great Wave off Kanagawa*, *The Scream*, dan *Water Lilies*).

- **Hotspot Interaktif & Modal Detail**
  Setiap ruangan dilengkapi titik interaktif berbasis koordinat persentase (`posisi_x`, `posisi_y`) sehingga tetap presisi di berbagai ukuran layar. Klik pada titik akan membuka modal berisi kategori, nama objek, era/tahun, kisah kenangan, materi edukasi, serta navigasi antar objek.

- **Filter Kategori Dinamis**
  Kategori pameran otomatis dibuat berdasarkan objek yang tersedia di ruangan aktif, memudahkan pengunjung menyaring koleksi tertentu.

- **Pelacakan Progres Kunjungan**
  Status objek yang telah dieksplorasi disimpan secara lokal di browser (`localStorage`), lengkap dengan indikator persentase kunjungan dan tombol **Reset Progres**.

- **Buku Tamu Digital**
  Pengunjung dapat meninggalkan nama dan pesan kesan yang langsung tersimpan ke database Supabase dan ditampilkan secara real-time.

- **Panel Kurator (`admin.html`)**
  Halaman khusus untuk mengelola data objek pameran dan menyesuaikan posisi koordinat hotspot di dalam ruangan.

---

## Teknologi yang Digunakan

- **Frontend:** HTML5, CSS3 (Glassmorphism, Responsive Layout), JavaScript (Vanilla ES6+)
- **Backend & Database:** Supabase (PostgreSQL, REST API)
- **Tipografi:** Google Fonts (`Cormorant Garamond` dan `Plus Jakarta Sans`)
- **Deployment:** GitHub & Vercel

---

## Struktur Direktori

```text
pocket-museum/
├── index.html          # Halaman utama pengunjung (Hero, Ruangan Virtual, Buku Tamu)
├── admin.html          # Panel Kurator untuk pengelolaan objek dan koordinat
├── css/
│   └── style.css       # Gaya tampilan, glassmorphism, modal, dan responsivitas
├── js/
│   ├── config.js       # Konfigurasi koneksi Supabase
│   └── app.js          # Logika multi-ruangan, hotspot, filter, progres, dan buku tamu
└── assets/
    └── images/
        ├── ruangan-utama.jpg    # Latar Ruang Nostalgia Teknologi
        └── ruangan-lukisan.jpg  # Latar Galeri Lukisan Legendaris
