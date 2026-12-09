# Consynstruct — Platform Kolaborasi Vendor & Monitoring Stok Konstruksi Real-Time

Aplikasi web bertema **konstruksi & manajemen material proyek** yang dirancang khusus untuk perusahaan konstruksi (kontraktor) yang berkolaborasi dengan vendor pemasok tertentu. Kedua pihak dapat memantau stok gudang dari jarak jauh secara **up to date** tanpa harus memeriksa langsung ke gudang fisik, menerima **notifikasi kekurangan stok dua pihak**, serta berkomunikasi lewat **layanan chat langsung**.

---

## 🏗️ Fitur Utama

### 1. Monitoring Stok Gudang Jarak Jauh (Up to Date)
- Pantau seluruh material konstruksi (Besi Beton, Baja WF, Semen Portland, Triplek Cor, Pipa HDPE, Kabel Proyek, dll.) lintas lokasi gudang & site proyek tanpa harus datang ke gudang.
- Indikator status stok real-time lengkap dengan **progress bar kapasitas** dan **estimasi sisa hari pemakaian**:
  - 🟢 **Stok Aman**
  - 🟡 **Hampir Habis (Menipis)** — di bawah batas *safety stock*
  - 🔴 **Kritis / Habis** — kekurangan stok mendesak
- Status **LIVE • UP TO DATE** dengan sinkronisasi otomatis berkala (3s / 5s / 15s / Manual) serta dukungan sinkronisasi lintas-tab browser (`BroadcastChannel`) dan backend server (`api.php`).

### 2. Kolaborasi Perusahaan ↔ Vendor & Perspektif Ganda
- Menu **Akses Sebagai** di header memungkinkan Anda beralih peran secara langsung antara:
  - **Perusahaan (Kontraktor)**: *PT Karya Konstruksi Nusantara*, *PT Graha Infrastruktur Mandiri*
  - **Vendor Pemasok**: *CV Baja Perkasa Utama*, *PT Semen & Beton Jaya*, *UD Kayu & Bekisting Nusantara*, *PT Mekanikal Pipa Sentosa*
  - **Mode Pengawas**: Memantau seluruh jaringan kolaborasi sekaligus.
- Kelola kemitraan proyek, SLA pengiriman darurat, dan aturan notifikasi otomatis pada tab **Kolaborasi Vendor**.

### 3. Notifikasi Kekurangan Stok Dua Pihak
- Ketika perusahaan kolaborasi mengalami penipisan atau kekurangan stok (misal akibat pemakaian proyek di lapangan), sistem **otomatis mengirimkan pemberitahuan ke kedua belah pihak** (Perusahaan dan Vendor terkait) secara bersamaan.
- Tersedia tombol **Beri Notif Kedua Pihak** untuk mengirim peringatan manual mendesak, serta fitur konfirmasi penerimaan notifikasi oleh masing-masing pihak.

### 4. Layanan Chat Langsung (Perusahaan ↔ Vendor)
- Ruang percakapan langsung per saluran kolaborasi lengkap dengan status online, ringkasan material menipis pada kolaborasi tersebut, dan tombol kirim cepat (*Tanya ETA Pengiriman*, *Minta Kirim Darurat*, *Konfirmasi Muat Armada*, *Konfirmasi Barang Tiba*).
- Dilengkapi opsi **Auto-Respon Vendor** untuk simulasi respon langsung saat diuji dari satu layar, atau dapat dimatikan untuk komunikasi dua tab/dua perangkat secara real-time.

### 5. Order Restock (PO Cepat) & Log Pergerakan
- Perusahaan dapat mengajukan order restock langsung dari baris material yang menipis, Vendor dapat memproses **Kirim Armada**, dan Perusahaan dapat melakukan **Konfirmasi Terima & Tambah Stok** yang otomatis menambah stok gudang.
- Ekspor data stok ke format **CSV** kapan saja.

---

## 🚀 Cara Menjalankan

1. **Melalui Laragon (Direkomendasikan untuk Sinkronisasi Server `api.php`)**:
   - Jalankan **Laragon** → klik **Start All**.
   - Buka browser dan akses `http://localhost/Project-Teknologi-Pemanfaatan-AI/`.
   - Data tersimpan di `data/store.json` sehingga tetap sinkron antar-tab dan antar-perangkat.
2. **Langsung via Browser (`index.html`)**:
   - Klik dua kali `index.html` untuk membuka langsung; aplikasi otomatis memakai penyimpanan lokal (`localStorage`) dan sinkronisasi antar-tab (`BroadcastChannel`).
