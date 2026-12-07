# Escape Room Puzzle Simulator (ASCII)

Game escape room berbasis **First-Person 3D ASCII** untuk mini project Struktur Data.
Kamu terbangun di sebuah rumah gelap yang terkunci. Gunakan senter, kumpulkan item, buka pintu yang terkunci, temukan dua nota, lalu masukkan kode 6 digit di Pintu Utama untuk keluar.

## Main Langsung di Browser (GitHub Pages)

**[Mainkan Escape Room ASCII 3D di sini](https://xizuam.github.io/Escape-Room-Puzzle-Simulator-ASCII/)**

Fitur versi Web (`index.html`, `web/game.js`, `web/style.css`):
- **First-Person 3D ASCII Raycasting** (gaya gelap & padat terinspirasi HALDANE-4) dengan efek CRT scanline
- **Kamera Mouse (Pointer Lock)** — gerakkan mouse bebas (kanan/kiri/atas/bawah) + sensitivitas bisa diatur
- **Senter dinamis (`SPACE` / `F`)** dengan pencahayaan cone, kabut jarak, dan efek flicker
- **Procedural Web Audio** — suara ambient gelap, langkah kaki, klik senter, dan bunyi keypad (bisa dimute dengan `V`)
- **Minimap Fog-of-War (`M`)** & panel struktur data langsung di browser (`I` Inventaris, `H` Hint Queue, `R` Riwayat Linked List, `B` Cari Jalur BFS)

### Kontrol Versi Web

| Tombol | Aksi |
|--------|------|
| `W` `A` `S` `D` | Jalan maju/mundur & geser kiri/kanan |
| `Mouse` (atau tombol panah) | Arahkan kamera (yaw & pitch) |
| `E` | Interaksi: ambil item, periksa pintu, buka keypad keluar |
| `Space` / `F` | Senter ON / OFF |
| `M` | Tampilkan / sembunyikan minimap |
| `I` / `H` / `R` / `B` | Inventaris / Hint Queue / Riwayat Linked List / Jalur BFS |
| `V` | Mute / unmute audio |
| `ESC` | Pause |

---

## Mode Terminal (Python)

| File | Mode | Keterangan |
|------|------|------------|
| `mini_project/fps_game.py` | First person 3D (ASCII raycasting) | Real-time di terminal Windows |
| `mini_project/realtime_game.py` | Top-down real-time | Gerak `@` di denah dengan WASD |
| `mini_project/ascii_game.py` | Menu + animasi ASCII | Versi menu dengan animasi berjalan/ambil item |
| `mini_project/main.py` | CLI klasik | Versi menu teks asli |

```bash
cd mini_project
python fps_game.py
```

## Struktur Data yang Dipakai

- **Graph + BFS** (`structures/graph.py` & `web/game.js`): denah rumah, syarat akses ruangan, pencarian jalur terpendek
- **Stack** (`structures/stack.py` & `web/game.js`): jejak navigasi ruangan
- **Queue** (`structures/queue.py` & `web/game.js`): antrean hint dinamis
- **Linked List** (`structures/linked_list.py` & `web/game.js`): jurnal riwayat aksi
- **Dictionary & Array List**: data ruangan dan inventaris (`services/project_service.py`)
