"""Escape Room - versi REAL-TIME (WASD / panah). Khusus Windows.

Jalankan dari folder mini_project:  python realtime_game.py
Kontrol: W A S D / panah = jalan | I = inventaris | H = hint | R = riwayat | Q = keluar
Jalan ke item (*) untuk mengambil. Jalan ke celah EXIT di dasar Ruang Tamu untuk memasukkan kode.
"""
import io
import msvcrt
import sys
import time
from contextlib import redirect_stdout

import ascii_game as anim
import main as cli
from services import project_service as ps

FPS = 20
LEBAR = 77
HIJAU, KUNING, MERAH, CYAN, RESET = anim.HIJAU, anim.KUNING, anim.MERAH, anim.CYAN, anim.RESET

# Area dalam tiap ruangan: (baris_awal, baris_akhir, kolom_awal, kolom_akhir) - ikut PETA
AREA = {
    "Kamar Mandi 1": (3, 5, 1, 17),   "Kamar 2":     (3, 5, 59, 75),
    "Gudang":        (7, 9, 1, 17),   "Kamar 1":     (7, 9, 59, 75),
    "Kamar Mandi 2": (11, 13, 1, 17), "Ruang Makan": (11, 13, 59, 75),
    "Ruang Keluarga": (3, 13, 19, 57),
    "Garasi":        (15, 19, 1, 26), "Ruang Tamu":  (15, 19, 32, 50),
    "Dapur":         (15, 19, 52, 75),
}
# Celah pintu antar ruangan (baris, kolom)
PINTU = (
    {(r, 18) for r in (5, 9, 13)} | {(r, 58) for r in (5, 9, 13)}       # kamar/kamar mandi/gudang <-> R. Keluarga
    | {(14, c) for c in (40, 41, 42)}                                    # R. Keluarga <-> R. Tamu
    | {(17, c) for c in range(27, 32)} | {(17, 51)}                      # Garasi - R. Tamu - Dapur
    | {(14, c) for c in (59, 60, 61)}                                    # Dapur <-> Ruang Makan
)
KELUAR = {(20, c) for c in range(38, 43)}   # celah pintu utama (butuh kode)


def ruangan_di(r, c):
    for nama, (r0, r1, c0, c1) in AREA.items():
        if r0 <= r <= r1 and c0 <= c <= c1:
            return nama
    return None


def bisa_jalan(r, c):
    return ruangan_di(r, c) is not None or (r, c) in PINTU or (r, c) in KELUAR


def posisi_item(item):
    """Posisi tampil item: baris bawah ruangan, disebar berdasarkan urutannya."""
    nama = next(n for n, rm in ps.rooms.items() if item in rm.daftar_item)
    r0, r1, c0, c1 = AREA[nama]
    daftar = [i for i in ps.rooms[nama].daftar_item if i.bisa_diambil]
    r = r1 - 1 if r1 - r0 > 2 else r1
    c = (c0 + c1) // 2 + 4 * (daftar.index(item) - (len(daftar) - 1) / 2)
    return r, int(c)


def tangkap(fungsi, *args):
    """Jalankan fungsi game & tangkap print-nya (jadi pesan di layar)."""
    buf = io.StringIO()
    with redirect_stdout(buf):
        hasil = fungsi(*args)
    return hasil, [b.strip() for b in buf.getvalue().splitlines() if b.strip()]


class Game:
    def __init__(self):
        self.pos = [9, 67]          # mulai di Kamar 1
        self.pesan, self.pesan_sampai = "Gunakan WASD untuk berjalan.", time.time() + 5
        self.mulai = time.time()
        self.menang = False

    def info(self, teks, detik=4):
        self.pesan, self.pesan_sampai = teks, time.time() + detik

    def jalan(self, dr, dc):
        r, c = self.pos[0] + dr, self.pos[1] + dc
        if not bisa_jalan(r, c):
            return
        if (r, c) in KELUAR:
            return self.pintu_keluar(r, c)
        tujuan = ruangan_di(r, c)
        asal = ps.ruangan_sekarang.nama
        if tujuan and tujuan != asal:
            if ps.terkunci(tujuan):
                tangkap(ps.pindah_ruangan, tujuan)
                self.info(f"Pintu {tujuan} TERKUNCI! Tekan H untuk hint.")
                return
            tangkap(ps.pindah_ruangan, tujuan)
            self.info(f"Masuk ke {tujuan}.", 2)
        self.pos = [r, c]
        for item in list(ps.ruangan_sekarang.daftar_item):
            if item.bisa_diambil and posisi_item(item) == (r, c):
                _, out = tangkap(ps.ambil_item, item)
                self.info(out[0].lstrip("-> ") if out else "", 4)

    def pintu_keluar(self, r, c):
        while msvcrt.kbhit():
            msvcrt.getwch()
        sys.stdout.write("\033[?25h\n")
        anim.bersih()
        print("Pintu Utama berpanel kode 6 digit.")
        self.menang = cli.menu_keluar()
        sys.stdout.write("\033[?25l")
        if not self.menang:
            self.pos = [r - 1, c]

    def overlay(self, fungsi):
        sys.stdout.write("\033[?25h")
        anim.bersih()
        fungsi()
        print("\nTekan tombol apa saja untuk kembali...")
        msvcrt.getwch()
        anim.bersih()
        sys.stdout.write("\033[?25l")

    def gambar(self, t):
        grid = [list(b.ljust(LEBAR)) for b in ps.PETA.split("\n")]
        for r, c in PINTU:
            grid[r][c] = " "
        for nama, (r0, r1, c0, c1) in AREA.items():
            if nama not in ps.dikunjungi:
                nm = ps.POSISI_PETA[nama][0] + 1
                kiri, kanan = ps.POSISI_PETA[nama][1:]
                for i, ch in enumerate("???".center(kanan - kiri - 1)):
                    grid[nm][kiri + 1 + i] = ch
        hidup = int(t * 4) % 2 == 0
        for r, c in KELUAR:
            grid[r][c] = " "
        for i, ch in enumerate("EXIT"):
            grid[21][38 + i] = ch if int(t * 2) % 2 == 0 else " "
        for rm in ps.rooms.values():
            for item in rm.daftar_item:
                if item.bisa_diambil and rm.nama in ps.dikunjungi:
                    r, c = posisi_item(item)
                    grid[r][c] = "*" if hidup else "+"
        teks = ["".join(b) for b in grid]
        pr, pc = self.pos
        sprite = "@" if int(t * 8) % 4 else "o"
        teks[pr] = teks[pr][:pc] + KUNING + sprite + RESET + teks[pr][pc + 1:]
        detik = int(t - self.mulai)
        teks.append(f"{CYAN}Lokasi: {ps.ruangan_sekarang.nama:<15}{RESET} Item: {len(ps.inventaris)}  "
                    f"Waktu: {detik // 60:02d}:{detik % 60:02d}")
        teks.append(self.pesan if t < self.pesan_sampai else "")
        teks.append("WASD/panah=jalan  I=inventaris  H=hint  R=riwayat  Q=keluar")
        sys.stdout.write("\033[H" + "".join(l + "\033[K\n" for l in teks))
        sys.stdout.flush()

    def input(self):
        while msvcrt.kbhit():
            k = msvcrt.getwch()
            if k in ("\x00", "\xe0"):
                k = {"H": "w", "P": "s", "K": "a", "M": "d"}.get(msvcrt.getwch(), "")
            k = k.lower()
            if k in "wasd" and k:
                self.jalan(*{"w": (-1, 0), "s": (1, 0), "a": (0, -1), "d": (0, 1)}[k])
            elif k == "i":
                self.overlay(ps.tampilkan_inventaris)
            elif k == "h":
                self.overlay(ps.tampilkan_hint)
            elif k == "r":
                self.overlay(ps.riwayat.tampilkan_riwayat)
            elif k == "q":
                return False
            if self.menang:
                return True
        return True


def main():
    anim.animasi_judul()
    input("\nTekan Enter untuk mulai...")
    anim.bersih()
    sys.stdout.write("\033[?25l")
    g = Game()
    try:
        while g.input() and not g.menang:
            g.gambar(time.time())
            time.sleep(1 / FPS)
    finally:
        sys.stdout.write("\033[?25h")
    if g.menang:
        anim.animasi_menang()
        ps.riwayat.tampilkan_riwayat()
    else:
        print("\nSampai jumpa!")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        sys.stdout.write("\033[?25h")
        print("\n\nPermainan dihentikan. Sampai jumpa!")
