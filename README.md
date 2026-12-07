# Escape Room Puzzle Simulator (ASCII)

Game escape room berbasis terminal (Python) untuk mini project Struktur Data.
Kamu terbangun di sebuah rumah yang terkunci. Kumpulkan item, buka pintu-pintu yang terkunci,
temukan dua nota, lalu masukkan kode 6 digit di Pintu Utama untuk keluar.

## Mode Permainan

| File | Mode | Keterangan |
|------|------|------------|
| `fps_game.py` | **First person 3D (ASCII raycasting)** | Real-time, jalan bebas seperti game FPS klasik |
| `realtime_game.py` | Top-down real-time | Gerak `@` di denah dengan WASD |
| `ascii_game.py` | Menu + animasi ASCII | Versi menu dengan animasi berjalan/ambil item |
| `main.py` | CLI klasik | Versi menu teks asli |

## Cara Menjalankan

Butuh Python 3.8+. Mode real-time (`fps_game.py`, `realtime_game.py`) khusus **Windows**
(memakai `msvcrt`). Disarankan memakai Windows Terminal dengan ukuran jendela minimal 100 x 35.

```bash
cd mini_project
python fps_game.py
```

### Kontrol First Person

| Tombol | Aksi |
|--------|------|
| `W` / `S` (panah atas/bawah) | Maju / mundur |
| `A` / `D` (panah kiri/kanan) | Belok kiri / kanan |
| `Q` / `Z` | Geser kiri / kanan |
| `E` | Interaksi: ambil item, periksa pintu, masukkan kode |
| `M` | Tampilkan/sembunyikan minimap |
| `I` / `H` / `R` / `P` | Inventaris / Hint / Riwayat / Peta |
| `X` | Keluar |

Tampilan: dinding diarsir sesuai jarak (`@#%*+=-:.`), pintu terkunci berwarna merah,
Pintu Utama hijau dengan tulisan `EXIT`, dan item tampil sebagai objek kuning berkilau.

## Struktur Data yang Dipakai

- **Graph** (`structures/graph.py`): denah rumah, syarat akses ruangan, BFS untuk cari jalur
- **Stack** (`structures/stack.py`): jejak navigasi untuk kembali ke ruangan sebelumnya
- **Queue** (`structures/queue.py`): antrean hint
- **Linked List** (`structures/linked_list.py`): jurnal riwayat aksi
- **Dictionary & Array List**: data ruangan dan inventaris (`services/project_service.py`)
