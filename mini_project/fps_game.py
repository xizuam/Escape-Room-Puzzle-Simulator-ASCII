"""Escape Room - versi FIRST PERSON (ASCII raycasting, real-time). Khusus Windows.

Jalankan dari folder mini_project:  python fps_game.py
Kontrol:
  W / S  (panah atas/bawah)   = maju / mundur
  A / D  (panah kiri/kanan)   = belok kiri / kanan
  Q / Z                       = geser kiri / kanan
  E = interaksi (ambil item, periksa pintu, masukkan kode pintu keluar)
  M = minimap   I = inventaris   H = hint   R = riwayat   P = peta   X = keluar
Logika game (Graph, Stack, Queue, Linked List, inventaris) memakai services/project_service.py.
"""
import io
import math
import msvcrt
import os
import sys
import time
from contextlib import redirect_stdout

import ascii_game as anim
import main as cli
from services import project_service as ps

FPS = 30
FOV = 0.66                       # lebar bidang kamera (~66 derajat)
LANGKAH, PUTAR = 0.22, 0.12

# ---------- Peta dunia (grid 40 x 21, mengikuti denah rumah) ----------
MAP_W, MAP_H = 40, 21
RUANG = {  # nama: (x0, y0, x1, y1) inklusif
    "Kamar Mandi 1": (1, 1, 8, 3),   "Kamar 2": (31, 1, 38, 3),
    "Gudang":        (1, 5, 8, 7),   "Kamar 1": (31, 5, 38, 7),
    "Kamar Mandi 2": (1, 9, 8, 11),  "Ruang Makan": (31, 9, 38, 11),
    "Ruang Keluarga": (10, 1, 29, 11),
    "Garasi": (1, 13, 13, 19), "Ruang Tamu": (15, 13, 24, 19), "Dapur": (26, 13, 38, 19),
}
# Pintu antar ruangan: (x, y) -> nama ruangan yang menguncinya (None = selalu terbuka)
PINTU = {
    (9, 2): None, (9, 6): "Gudang", (9, 10): None,
    (30, 2): None, (30, 6): None, (30, 10): None,
    (20, 12): None, (14, 16): "Garasi", (25, 16): None, (34, 12): None,
}
EXIT = (20, 20)                  # Pintu Utama (panel kode 6 digit)
POS_ITEM = {                     # posisi item di dunia
    "Kunci": (36.5, 2.0), "Obeng": (35.5, 17.5), "Linggis": (2.5, 6.0),
    "Petunjuk Brankas": (2.5, 14.5), "Nota 1": (2.5, 2.0), "Nota 2": (2.5, 10.0),
}

GRID = [["#"] * MAP_W for _ in range(MAP_H)]
for (x0, y0, x1, y1) in RUANG.values():
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            GRID[y][x] = "."
for (x, y), kunci in PINTU.items():
    GRID[y][x] = "D" if kunci else "."
GRID[EXIT[1]][EXIT[0]] = "X"

# ---------- Warna ANSI ----------
C = {"w": "\033[97m", "g": "\033[37m", "d": "\033[90m", "r": "\033[91m", "G": "\033[92m",
     "y": "\033[93m", "c": "\033[96m", "b": "\033[94m", "0": "\033[0m"}
SHADE = "@#%*+=-:."


def ruangan_di(x, y):
    for nama, (x0, y0, x1, y1) in RUANG.items():
        if x0 <= x <= x1 and y0 <= y <= y1:
            return nama
    return None


def tangkap(fungsi, *args):
    """Jalankan fungsi game & tangkap print-nya (agar tidak merusak layar)."""
    buf = io.StringIO()
    with redirect_stdout(buf):
        hasil = fungsi(*args)
    return hasil, [b.strip() for b in buf.getvalue().splitlines() if b.strip()]


class Game:
    def __init__(self):
        self.x, self.y = 35.5, 6.5           # Kamar 1
        self.dx, self.dy = -1.0, 0.0         # menghadap barat
        self.px, self.py = 0.0, FOV
        self.mulai = time.time()
        self.menang = False
        self.minimap = True
        self.ukuran = None
        self.segarkan_kunci()
        self.info("Anda terbangun di Kamar 1. Cari cara keluar dari rumah ini...", 6)

    # ----- util -----
    def info(self, teks, detik=4):
        self.pesan, self.pesan_sampai = teks, time.time() + detik

    def segarkan_kunci(self):
        self.terkunci = {r for r in ("Gudang", "Garasi") if ps.terkunci(r)}

    def padat(self, x, y):
        if not (0 <= x < MAP_W and 0 <= y < MAP_H):
            return True
        t = GRID[y][x]
        if t == "D":
            return PINTU[(x, y)] in self.terkunci
        return t in "#X"

    def item_aktif(self):
        hasil = []
        for nama_r, r in ps.rooms.items():
            for it in r.daftar_item:
                if it.bisa_diambil and it.nama in POS_ITEM:
                    hasil.append((it, nama_r, *POS_ITEM[it.nama]))
        return hasil

    # ----- gerak -----
    def gerak(self, mx, my):
        m = 0.2
        nx, ny = self.x + mx, self.y + my
        if not self.padat(int(nx + math.copysign(m, mx)), int(self.y)):
            self.x = nx
        if not self.padat(int(self.x), int(ny + math.copysign(m, my))):
            self.y = ny
        self.cek_ruangan()

    def putar(self, a):
        c, s = math.cos(a), math.sin(a)
        self.dx, self.dy = self.dx * c - self.dy * s, self.dx * s + self.dy * c
        self.px, self.py = self.px * c - self.py * s, self.px * s + self.py * c

    def cek_ruangan(self):
        nama = ruangan_di(int(self.x), int(self.y))
        if nama and nama != ps.ruangan_sekarang.nama:
            tangkap(ps.pindah_ruangan, nama)
            if ps.ruangan_sekarang.nama == nama:
                _, out = tangkap(ps.tampilkan_ruangan)
                desk = next((l.split(":", 1)[1].strip() for l in out if l.startswith("Deskripsi")), "")
                petunjuk = next((l.split(":", 1)[1].strip() for l in out if l.startswith("Petunjuk")), "")
                if petunjuk:
                    self.info(f"[{nama}] {petunjuk}", 12)
                else:
                    self.info(f"[{nama}] {desk}", 6)

    # ----- interaksi -----
    def target(self):
        """Apa yang ada di depan pemain: ('item', obj) / ('pintu', ruang) / ('exit', None)."""
        for it, _, ix, iy in self.item_aktif():
            vx, vy = ix - self.x, iy - self.y
            jarak = math.hypot(vx, vy)
            if jarak < 2.2 and (vx * self.dx + vy * self.dy) / max(jarak, 1e-6) > 0.75:
                return "item", it
        for d in (0.6, 1.0, 1.4):
            cx, cy = int(self.x + self.dx * d), int(self.y + self.dy * d)
            if (cx, cy) == EXIT:
                return "exit", None
            if GRID[cy][cx] == "D" and PINTU[(cx, cy)] in self.terkunci:
                return "pintu", PINTU[(cx, cy)]
            if self.padat(cx, cy):
                break
        return None, None

    def interaksi(self):
        jenis, obj = self.target()
        if jenis == "item":
            _, out = tangkap(ps.ambil_item, obj)
            self.segarkan_kunci()
            self.info(out[0].lstrip("-> ") if out else "", 4)
        elif jenis == "pintu":
            tangkap(ps.pindah_ruangan, obj)
            self.info(ps.HINT_TERKUNCI.get(obj, f"Pintu {obj} terkunci!"), 6)
        elif jenis == "exit":
            self.pintu_keluar()
        else:
            self.info("Tidak ada apa-apa di sini.", 2)

    def pintu_keluar(self):
        self.layar_teks(lambda: print("Pintu Utama berpanel kode 6 digit."), tunggu=False)
        self.menang = cli.menu_keluar()
        if not self.menang:
            print("\nTekan tombol apa saja untuk kembali...")
            msvcrt.getwch()
        self.kembali_ke_game()

    def layar_teks(self, fungsi, tunggu=True):
        while msvcrt.kbhit():
            msvcrt.getwch()
        sys.stdout.write("\033[0m\033[?25h")
        anim.bersih()
        fungsi()
        if tunggu:
            print("\nTekan tombol apa saja untuk kembali...")
            msvcrt.getwch()
            self.kembali_ke_game()

    def kembali_ke_game(self):
        anim.bersih()
        sys.stdout.write("\033[?25l")
        self.ukuran = None

    # ----- raycasting -----
    def cast(self, rdx, rdy):
        mx, my = int(self.x), int(self.y)
        ddx = abs(1 / rdx) if rdx else 1e30
        ddy = abs(1 / rdy) if rdy else 1e30
        if rdx < 0:
            sx, sdx = -1, (self.x - mx) * ddx
        else:
            sx, sdx = 1, (mx + 1 - self.x) * ddx
        if rdy < 0:
            sy, sdy = -1, (self.y - my) * ddy
        else:
            sy, sdy = 1, (my + 1 - self.y) * ddy
        side = 0
        for _ in range(80):
            if sdx < sdy:
                sdx += ddx; mx += sx; side = 0
            else:
                sdy += ddy; my += sy; side = 1
            if self.padat(mx, my):
                break
        dist = (sdx - ddx) if side == 0 else (sdy - ddy)
        wx = (self.y + dist * rdy) if side == 0 else (self.x + dist * rdx)
        return max(dist, 0.05), side, GRID[my][mx] if 0 <= mx < MAP_W and 0 <= my < MAP_H else "#", wx - math.floor(wx)

    def render(self, t):
        cols, rows = os.get_terminal_size()
        W, H = max(40, cols - 1), max(12, rows - 5)
        if (W, H) != self.ukuran:
            self.ukuran = (W, H)
            sys.stdout.write("\033[2J")
        self.segarkan_kunci()
        ch = [[" "] * W for _ in range(H)]
        cl = [["d"] * W for _ in range(H)]
        zbuf = [0.0] * W
        hor = H // 2

        # langit-langit & lantai
        for y in range(H):
            if y > hor:
                jarak = H / max(2 * y - H, 1)
                c = "_" if jarak < 1.2 else "," if jarak < 2 else "." if jarak < 4 else "-" if jarak < 7 else " "
                for x in range(W):
                    ch[y][x] = c

        # dinding
        for x in range(W):
            cam = 2 * x / W - 1
            dist, side, tile, wx = self.cast(self.dx + self.px * cam, self.dy + self.py * cam)
            zbuf[x] = dist
            tinggi = int(H / dist)
            top, bot = max(0, hor - tinggi // 2), min(H - 1, hor + tinggi // 2)
            idx = min(len(SHADE) - 1, int(dist / 1.5) + side)
            for y in range(top, bot + 1):
                if tile == "D":                      # pintu terkunci (merah)
                    tepi = wx < 0.1 or wx > 0.9
                    c, w = ("|" if tepi else "o" if (0.72 < wx < 0.82 and y == hor) else "="), "r"
                elif tile == "X":                    # pintu keluar (hijau)
                    tepi = wx < 0.1 or wx > 0.9
                    c, w = ("|" if tepi else "#" if (y - top) % 3 else "="), "G"
                else:
                    c = "|" if (wx < 0.03 or wx > 0.97) and dist < 5 else SHADE[idx]
                    w = "w" if idx < 2 else "g" if idx < 5 else "d"
                ch[y][x], cl[y][x] = c, w
            if tile == "X" and top + 1 < H and 0.15 < wx < 0.85:
                label = "EXIT"
                i = int((wx - 0.15) / 0.7 * len(label))
                if int(t * 2) % 2 == 0:
                    ch[min(bot, top + 1)][x] = label[min(i, 3)]

        # sprite item (dirender dari terjauh)
        inv = 1 / (self.px * self.dy - self.dx * self.py)
        sprite = []
        for it, _, ix, iy in self.item_aktif():
            sx, sy = ix - self.x, iy - self.y
            tx = inv * (self.dy * sx - self.dx * sy)
            ty = inv * (-self.py * sx + self.px * sy)
            if ty > 0.2:
                sprite.append((ty, tx, it))
        for ty, tx, it in sorted(sprite, key=lambda s: s[0], reverse=True):
            sxc = int(W / 2 * (1 + tx / ty))
            lantai = min(H - 1, hor + int(H / ty) // 2)
            h = max(1, int(H / ty * 0.35))
            w = max(1, h * 2)
            glow = "*" if int(t * 4) % 2 == 0 else "o"
            for x in range(sxc - w // 2, sxc + w // 2 + 1):
                if 0 <= x < W and ty < zbuf[x]:
                    for y in range(max(0, lantai - h), lantai + 1):
                        tepi = x in (sxc - w // 2, sxc + w // 2) or y == lantai - h
                        ch[y][x] = ("[" if x == sxc - w // 2 else "]" if x == sxc + w // 2 else "-") if tepi and h > 2 else glow
                        cl[y][x] = "y"
            if ty < 5 and 0 <= sxc < W and ty < zbuf[sxc]:
                y = max(0, lantai - h - 1)
                for i, c in enumerate(it.nama):
                    xx = sxc - len(it.nama) // 2 + i
                    if 0 <= xx < W:
                        ch[y][xx], cl[y][xx] = c, "y"

        # crosshair
        ch[hor][W // 2], cl[hor][W // 2] = "+", "c"

        if self.minimap:
            self.gambar_minimap(ch, cl, W, H)

        # gabungkan dengan warna (run-length)
        out = ["\033[H"]
        for y in range(H):
            warna = None
            baris = []
            for x in range(W):
                if cl[y][x] != warna:
                    warna = cl[y][x]
                    baris.append(C[warna])
                baris.append(ch[y][x])
            out.append("".join(baris) + C["0"] + "\n")

        detik = int(t - self.mulai)
        items = ", ".join(i.nama for i in ps.inventaris) or "-"
        jenis, obj = self.target()
        aksi = {"item": lambda: f"[E] Ambil {obj.nama}", "pintu": lambda: f"[E] Periksa pintu {obj} (TERKUNCI)",
                "exit": lambda: "[E] Masukkan kode pintu keluar"}.get(jenis, lambda: "")()
        hud = [
            f"{C['c']}Lokasi: {ps.ruangan_sekarang.nama:<15}{C['0']} Waktu {detik // 60:02d}:{detik % 60:02d}  "
            f"Inventaris: {C['y']}{items}{C['0']}",
            f"{C['G']}{aksi}{C['0']}",
            self.pesan if t < self.pesan_sampai else "",
            f"{C['d']}WS=maju/mundur AD=belok QZ=geser E=aksi M=minimap I=inventaris H=hint R=riwayat P=peta X=keluar{C['0']}",
        ]
        out += [h + "\033[K\n" for h in hud]
        sys.stdout.write("".join(out))
        sys.stdout.flush()

    def gambar_minimap(self, ch, cl, W, H):
        ox = W - MAP_W - 1
        if ox < 0 or H < MAP_H:
            return
        terlihat = lambda x, y: any(ruangan_di(x + a, y + b) in ps.dikunjungi
                                    for a in (-1, 0, 1) for b in (-1, 0, 1))
        for y in range(MAP_H):
            for x in range(MAP_W):
                c, w = " ", "d"
                if terlihat(x, y):
                    t = GRID[y][x]
                    if t == "#":
                        c, w = "#", "b"
                    elif t == "D":
                        c, w = ("D", "r") if PINTU[(x, y)] in self.terkunci else (".", "d")
                    elif t == "X":
                        c, w = "X", "G"
                    else:
                        c = "."
                ch[y][ox + x], cl[y][ox + x] = c, w
        for it, nama_r, ix, iy in self.item_aktif():
            if nama_r in ps.dikunjungi:
                ch[int(iy)][ox + int(ix)], cl[int(iy)][ox + int(ix)] = "*", "y"
        sudut = math.atan2(self.dy, self.dx)
        panah = ">v<^"[int(round(sudut / (math.pi / 2))) % 4]
        ch[int(self.y)][ox + int(self.x)], cl[int(self.y)][ox + int(self.x)] = panah, "c"

    # ----- input -----
    def input(self):
        while msvcrt.kbhit():
            k = msvcrt.getwch()
            if k in ("\x00", "\xe0"):
                k = {"H": "w", "P": "s", "K": "a", "M": "d"}.get(msvcrt.getwch(), "")
            k = k.lower()
            if k == "w":
                self.gerak(self.dx * LANGKAH, self.dy * LANGKAH)
            elif k == "s":
                self.gerak(-self.dx * LANGKAH, -self.dy * LANGKAH)
            elif k == "a":
                self.putar(-PUTAR)
            elif k == "d":
                self.putar(PUTAR)
            elif k == "q":
                self.gerak(self.dy * LANGKAH, -self.dx * LANGKAH)
            elif k == "z":
                self.gerak(-self.dy * LANGKAH, self.dx * LANGKAH)
            elif k == "e":
                self.interaksi()
            elif k == "m":
                self.minimap = not self.minimap
                self.ukuran = None
            elif k == "i":
                self.layar_teks(ps.tampilkan_inventaris)
            elif k == "h":
                self.layar_teks(ps.tampilkan_hint)
            elif k == "r":
                self.layar_teks(ps.riwayat.tampilkan_riwayat)
            elif k == "p":
                self.layar_teks(lambda: ps.tampilkan_peta(ps.ruangan_sekarang.nama))
            elif k == "x":
                return False
            if self.menang:
                return False
        return True


def main():
    anim.animasi_judul()
    print("\nTips: perbesar jendela terminal (min. 100 x 35) untuk tampilan terbaik.")
    input("Tekan Enter untuk mulai...")
    anim.bersih()
    sys.stdout.write("\033[?25l")
    g = Game()
    try:
        while g.input():
            awal = time.time()
            g.render(awal)
            time.sleep(max(0, 1 / FPS - (time.time() - awal)))
    finally:
        sys.stdout.write("\033[0m\033[?25h")
    if g.menang:
        anim.animasi_menang()
        ps.riwayat.tampilkan_riwayat()
    else:
        anim.bersih()
        print("Sampai jumpa!")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        sys.stdout.write("\033[0m\033[?25h")
        print("\n\nPermainan dihentikan. Sampai jumpa!")
