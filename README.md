# PacApple — Pac-Man: Apple Chase

Game arcade 2D berbasis **Python** dan **Pygame** yang merupakan modifikasi dari permainan klasik Pac-Man. Dalam **Pac-Man: Apple Chase** (*PacApple*), kamu mengendalikan Pac-Man di latar langit cerah untuk memakan seluruh apel yang tersebar sambil menghindari kejaran hantu (*ghost*).

> 🎮 **Mainkan Langsung di Browser (Live Demo):** [https://sferdafatinah.github.io/pacman-apple-chase/](https://sferdafatinah.github.io/pacman-apple-chase/)  
> *(Versi web HTML5 Canvas pada branch `gh-pages` menggunakan aset yang sama, sementara branch `main` mempertahankan kode asli Python/Pygame.)*

## Versi Web (Playable di Browser)

Agar permainan ini bisa langsung dicoba tanpa perlu menginstal Python dan Pygame di lokal, ditambahkan **versi web interaktif** menggunakan **HTML5 Canvas, CSS, dan JavaScript** yang di-deploy melalui **GitHub Pages** pada branch terpisah (`gh-pages`).

- **Mainkan langsung:** [https://sferdafatinah.github.io/pacman-apple-chase/](https://sferdafatinah.github.io/pacman-apple-chase/)
- **Tetap mempertahankan kode asli:** Branch `main` berisi file proyek asli Semester 1 (`game.py` & `asset/`) tanpa modifikasi kode, sedangkan branch `gh-pages` menampung versi web-nya menggunakan aset sprite yang sama (dengan audio dikompresi ke `.m4a` agar ringan di browser).
- **Penyesuaian untuk browser:** Dilengkapi layar mulai & *Game Over*, penyimpanan *Best Score* lokal di browser, tombol jeda (`P` / `Spasi`), tombol mute audio (`M`), dukungan tombol `WASD`, serta D-Pad dan *swipe* layar sentuh agar nyaman dimainkan di HP maupun laptop.

## Arsitektur & Alur Permainan

```mermaid
flowchart LR
    subgraph Versi["Dua Versi Proyek"]
        PY["Branch main: Python + Pygame (game.py)"]
        WEB["Branch gh-pages: HTML5 Canvas + JS (GitHub Pages)"]
    end

    subgraph Loop["Alur Game Loop (60 FPS)"]
        IN["Input Arah (Panah / WASD / D-Pad)"] --> MOVE["Gerak Pac-Man & AI Kejar Ghost"]
        MOVE --> HIT{"Tabrakan dengan Ghost?"}
        HIT -->|"Ya"| OVER["Game Over"]
        HIT -->|"Tidak"| EAT{"Makan Apel?"}
        EAT -->|"Ya"| SCORE["Skor +1"]
        EAT -->|"Tidak"| MOVE
        SCORE --> ALL{"Semua Apel Habis?"}
        ALL -->|"Ya"| LVL["Naik Level (+Kecepatan & +Apel)"] --> MOVE
        ALL -->|"Tidak"| MOVE
    end

    PY --> IN
    WEB --> IN
```

## Fitur Utama

- **Animasi Pac-Man 4 Arah**: Sprite Pac-Man berganti animasi secara berkala untuk arah atas, bawah, kiri, dan kanan.
- **Sistem Skor & Level Progresif**: Setiap apel yang dimakan menambah skor. Saat semua apel habis, game otomatis naik ke level berikutnya dengan jumlah apel lebih banyak (`10 + level × 2`) serta kecepatan Pac-Man dan hantu yang meningkat.
- **Kejaran Ghost (AI Sederhana)**: Hantu terus mengejar posisi Pac-Man; permainan berakhir (*Game Over*) jika bertabrakan dengan hantu.
- **Efek Suara**: Dilengkapi audio (`sound_effect.wav`) saat permainan dimulai.

## Kontrol Permainan

| Tombol | Aksi |
| --- | --- |
| `↑` (Up Arrow) | Gerakkan Pac-Man ke atas |
| `↓` (Down Arrow) | Gerakkan Pac-Man ke bawah |
| `←` (Left Arrow) | Gerakkan Pac-Man ke kiri |
| `→` (Right Arrow) | Gerakkan Pac-Man ke kanan |

## Struktur Proyek

```text
pacman-apple-chase/
├── asset/
│   ├── apel.png
│   ├── background.png
│   ├── ghost.png
│   ├── pacman_down_1.png
│   ├── pacman_down_2.png
│   ├── pacman_left_1.png
│   ├── pacman_left_2.png
│   ├── pacman_right_1.png
│   ├── pacman_right_2.png
│   ├── pacman_up_1.png
│   ├── pacman_up_2.png
│   └── sound_effect.wav
├── game.py
├── requirements.txt
├── .gitignore
└── README.md
```

## Cara Menjalankan

### Prasyarat
- Python 3.x

### Langkah-langkah

1. **Clone repository ini:**
   ```bash
   git clone https://github.com/sferdafatinah/pacman-apple-chase.git
   cd pacman-apple-chase
   ```

2. **Install dependensi:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Jalankan game:**
   ```bash
   python game.py
   ```

> **Catatan:** Jalankan perintah `python game.py` dari folder root proyek agar file gambar di dalam folder `asset/` dapat dimuat. Jika proyek disimpan di luar `C:\pycharm\game`, sesuaikan path `sound_effect.wav` pada baris 13 di `game.py`.

## Teknologi

- **Versi Desktop (Asli — branch `main`):** [Python](https://www.python.org/), [Pygame](https://www.pygame.org/)
- **Versi Web (Live Demo — branch `gh-pages`):** HTML5 Canvas, CSS, JavaScript, GitHub Pages

---

## Tim Pengembang

Proyek Semester 1 **Program Studi Sistem Informasi, Universitas Internasional Batam (2024)** untuk mata kuliah *Teknik Pemrograman*.

| No | NPM | Nama | Peran & Kontribusi Utama |
| :---: | :---: | :--- | :--- |
| 1 | 2431182 | **Siti Ferda Fatinah Sessu** | Pengembangan penuh seluruh kode dan logika permainan (`game.py`) menggunakan Python & Pygame (pergerakan & animasi Pac-Man 4 arah, AI pengejaran ghost, deteksi tabrakan, sistem skor & progresi level, integrasi aset & audio), serta penambahan versi web (HTML5 Canvas & JavaScript) pada branch `gh-pages` agar permainan dapat langsung dimainkan di browser melalui GitHub Pages. |
| 2 | 2431073 | **Raja Nabila Putri** | Perancangan dan penyediaan seluruh aset visual & audio permainan (sprite Pac-Man 4 arah, ghost, apel, latar belakang, serta efek suara di folder `asset/`). |
| 3 | 2431115 | **Rienda Syifa Amelia** | Anggota tim (dukungan konsep & dokumentasi proyek). |

