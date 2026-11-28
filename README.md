<p align="center">
  <img src="./assets/logo.svg" width="96" height="96" alt="Logo MyWork" />
</p>

<h1 align="center">MyWork</h1>

<p align="center">
  Aplikasi manajemen tugas harian, kalender jadwal bulanan, analitik beban kerja mingguan, pengingat lokal interaktif, serta widget layar utama Android berbasis React Native (Expo) dan SQLite offline.
</p>

<p align="center">
  <a href="https://github.com/Riza2803/MyWork-app/releases/latest">
    <img src="https://img.shields.io/badge/Unduh_APK_Android-GitHub_Releases-282828?style=for-the-badge&logo=android&logoColor=CAD77F" alt="Unduh APK Android di GitHub Releases" />
  </a>
</p>

## Tangkapan layar aplikasi

| Ringkasan (`Overview`) | Daftar tugas (`Tasks`) | Jadwal (`Schedule`) | Pengaturan (`Settings`) |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshots/01-overview.png" width="210" alt="Layar Ringkasan MyWork" /> | <img src="./docs/screenshots/02-tasks.png" width="210" alt="Layar Daftar Tugas MyWork" /> | <img src="./docs/screenshots/03-schedule.png" width="210" alt="Layar Kalender Jadwal MyWork" /> | <img src="./docs/screenshots/04-settings.png" width="210" alt="Layar Pengaturan Pengingat MyWork" /> |

## Unduh aplikasi (Android)

Berkas instalasi `.apk` siap pasang untuk perangkat Android tersedia langsung melalui halaman [GitHub Releases](https://github.com/Riza2803/MyWork-app/releases/latest):

1. Buka halaman [Releases terbaru MyWork](https://github.com/Riza2803/MyWork-app/releases/latest).
2. Unduh berkas `.apk` pada bagian **Assets**.
3. Buka berkas tersebut di ponsel Android Anda untuk memasang aplikasi beserta widget layar utama (`4x2` dan `2x2`).

## Fitur utama

- Penyimpanan lokal penuh (`expo-sqlite` dengan mode `WAL` dan `foreign_keys = ON`): seluruh profil, tugas, jadwal, dan progres tersimpan langsung di perangkat tanpa memerlukan koneksi internet maupun akun cloud.
- Penyambutan pengguna baru yang ringkas: saat aplikasi dibuka pertama kali setelah layar muat awal, dialog pengisian nama panggilan langsung tampil dan memperbarui inisial di seluruh layar serta widget.
- Manajemen tugas berlekuk (`NotchedTaskCard`): kartu tugas dengan kurva cekung di tengah bawah (`react-native-svg`), tiga tema warna kontras terukur WCAG AA (`Charcoal #282828`, `Matcha Lime #CAD77F`, dan `Lavender #A29CCC`), tambah tugas cepat, filter status beserta hitungan langsung dari SQLite, dan pembaruan progres bertahap.
- Kartu progres tim (`TeamProgressCard`): menghitung rata-rata progres tugas aktif hari ini secara otomatis dari SQLite di atas jalur kapsul berarsir diagonal `45deg`.
- Kalender jadwal melingkar (`CircularCalendar`): grid bulanan 7 kolom dengan indikator warna prioritas serta penanda titik non-warna bagi aksesibilitas buta warna.
- Analitik beban kerja mingguan (`WeeklyStackedChart`): pil metrik 4 status (`In progress`, `In review`, `Urgent`, `Completed`) dan grafik batang bertumpuk 7 hari dengan tekstur arsir pembeda tiap seri.
- Pengingat tugas interaktif (`expo-notifications`): notifikasi lokal terjadwal dengan dua tombol aksi cepat langsung dari panel notifikasi (`Tandai Selesai` dan `Tunda 10 Menit`).
- Dua varian widget layar utama Android (`react-native-android-widget`):
  - `MyWork Tugas Hari Ini (4x2)`: menampilkan sapaan pengguna, jumlah tugas aktif, tombol tambah cepat, dan hingga 3 daftar tugas terdekat beserta tombol centang selesai instan.
  - `MyWork Ringkas (2x2)`: menampilkan pil jumlah tugas aktif, sapaan pengguna, tombol tambah tugas `44x44dp`, dan kartu fokus tugas terdekat hari ini.
- Tata letak adaptif lintas ukuran layar: bilah navigasi kapsul mengambang pada ponsel (`< 640px`), rel navigasi kiri ringkas 2 kolom pada tablet (`640px` sampai `1023px`), dan ruang kerja 3 kolom dengan panel inspektur kanan pada desktop (`>= 1024px`).

## Teknologi yang digunakan

- Kerangka utama: React Native `0.88`, Expo SDK `58`, React `19` (murni JavaScript `.js` / `.jsx`)
- Basis data lokal: `expo-sqlite` (`mywork.db`, migrasi terkelola hingga `SCHEMA_VERSION = 3`)
- Grafik vektor & ikon: `react-native-svg`, `@expo/vector-icons` (Feather)
- Animasi & interaksi: `gsap`, `motion`, `lenis` (khusus penghalus gulir Web), dan `Animated` native dengan dukungan `prefers-reduced-motion`
- Sistem native Android: `expo-notifications`, `expo-haptics`, `react-native-android-widget`
- Tipografi: Google Fonts `Outfit` (`400`, `500`, `600`, `700`) dengan angka `tabular-nums`

## Struktur direktori

```text
MyWork-app/
├── App.js                         # Orkestrasi layar muat, navigasi responsif, deep link, dan listener notifikasi
├── index.js                       # Titik masuk aplikasi dan pendaftaran widgetTaskHandler Android
├── app.json                       # Konfigurasi Expo, izin Android, ikon Opsi C, dan definisi widget 4x2 & 2x2
├── eas.json                       # Profil kompilasi APK Android untuk EAS Build
├── assets/                        # Master SVG logo Opsi C, paket ikon PNG, dan pratinjau widget
├── docs/screenshots/              # Tangkapan layar nyata aplikasi di perangkat Android
├── scripts/verify-db.mjs          # Pengujian otomatis integritas skema dan repositori SQLite
└── src/
    ├── components/                # Komponen UI modular (NotchedTaskCard, CircularCalendar, WeeklyStackedChart, dll.)
    ├── db/                        # Koneksi SQLite, migrasi user_version, profileRepo, dan taskRepo
    ├── motion/                    # Utilitas transisi GSAP, Motion, dan Lenis lintas platform
    ├── screens/                   # Layar utama (OverviewScreen, TasksScreen, ScheduleScreen, SettingsScreen)
    ├── services/                  # Layanan penjadwalan notifikasi dan sinkronisasi widget layar utama
    ├── theme/                     # Token warna, tipografi, radius fungsional, dan hook breakpoint responsif
    └── widgets/                   # Komponen MyWorkWidget (4x2), MyWorkWidget2x2 (2x2), dan task handler
```

## Cara menjalankan secara lokal

1. Klon repositori dan pasang dependensi:
   ```bash
   git clone https://github.com/Riza2803/MyWork-app.git
   cd MyWork-app
   npm install
   ```
2. Jalankan verifikasi skema dan kueri SQLite:
   ```bash
   npm run test:db
   ```
3. Jalankan server pengembangan Expo:
   ```bash
   npm run start
   ```
   Untuk membuka versi Web secara langsung:
   ```bash
   npm run web
   ```

## Kompilasi APK Android (EAS Build)

Karena fitur widget layar utama Android (`react-native-android-widget`) memerlukan kode native terkompilasi di luar Expo Go, gunakan profil `preview` pada `eas.json` untuk menghasilkan berkas `.apk` siap pasang:

```bash
eas login
npm run build:apk
```

Untuk pengguna yang hanya ingin memasang aplikasi tanpa melakukan kompilasi sendiri, silakan unduh paket `.apk` yang sudah jadi melalui halaman [GitHub Releases](https://github.com/Riza2803/MyWork-app/releases).

