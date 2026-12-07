"""Escape Room - versi ASCII animation.

Jalankan dari folder mini_project:  python ascii_game.py
Memakai logika game yang sudah ada (services/project_service.py, main.py).
"""
import os
import sys
import time

import main as cli
from services import project_service as ps

os.system("")  # aktifkan ANSI escape di terminal Windows

CLEAR = "\033[H\033[J"
HIJAU, KUNING, MERAH, CYAN, RESET = "\033[92m", "\033[93m", "\033[91m", "\033[96m", "\033[0m"


def bersih():
    sys.stdout.write(CLEAR)
    sys.stdout.flush()


def ketik(teks, jeda=0.02):
    """Efek mesin tik."""
    for ch in teks:
        sys.stdout.write(ch)
        sys.stdout.flush()
        time.sleep(jeda)
    print()


def pusat(nama):
    r, kiri, kanan = ps.POSISI_PETA[nama]
    return (kiri + kanan) // 2, r + 2


def render_peta(sprite=None, pesan=""):
    """Gambar denah (ruangan belum dikunjungi = ???) dengan sprite '@' di (x, y)."""
    baris = [list(b) for b in ps.PETA.split("\n")]
    for nama, (r, kiri, kanan) in ps.POSISI_PETA.items():
        if nama not in ps.dikunjungi:
            teks = "???".center(kanan - kiri - 1)
            for i, ch in enumerate(teks):
                baris[r + 1][kiri + 1 + i] = ch
    if sprite:
        x, y = sprite
        baris[y][x] = "@"
    out = []
    for b in baris:
        s = "".join(b).replace("@", f"{KUNING}@{RESET}")
        out.append(s)
    bersih()
    print("\n".join(out))
    print(f"{CYAN}Lokasi: {ps.ruangan_sekarang.nama}{RESET}   "
          f"Item: {len(ps.inventaris)}   Ruangan dikunjungi: {len(ps.dikunjungi)}/{len(ps.rooms)}")
    if pesan:
        print(pesan)


def animasi_judul():
    gambar = [
        r"  _____ ____   ____    _    ____  _____ ",
        r" | ____/ ___| / ___|  / \  |  _ \| ____|",
        r" |  _| \___ \| |     / _ \ | |_) |  _|  ",
        r" | |___ ___) | |___ / ___ \|  __/| |___ ",
        r" |_____|____/ \____/_/   \_\_|   |_____|",
        r"        R O O M   -   P U Z Z L E",
    ]
    for kedip in range(6):
        bersih()
        warna = MERAH if kedip % 2 == 0 else KUNING
        for g in gambar:
            print(warna + g + RESET)
        time.sleep(0.25)
    print()
    ketik("Anda terbangun di sebuah kamar... pintu rumah terkunci.", 0.03)
    time.sleep(0.6)


def animasi_jalan(asal, tujuan):
    x0, y0 = pusat(asal)
    x1, y1 = pusat(tujuan)
    langkah = 14
    for i in range(langkah + 1):
        x = round(x0 + (x1 - x0) * i / langkah)
        y = round(y0 + (y1 - y0) * i / langkah)
        render_peta((x, y), "Berjalan...")
        time.sleep(0.05)


def animasi_ambil(nama):
    for f in ("[ ]", "[.]", "[o]", "[O]", f"[{nama}]"):
        sys.stdout.write(f"\r{HIJAU}Mengambil {f}      {RESET}")
        sys.stdout.flush()
        time.sleep(0.15)
    print()


def animasi_pintu_terkunci():
    for f in ("|#|", "|#| *klik*", "|#|", "|#| *klik*"):
        sys.stdout.write(f"\r{MERAH}Terkunci! {f}   {RESET}")
        sys.stdout.flush()
        time.sleep(0.15)
    print()


def animasi_menang():
    for buka in range(5):  # pintu terbuka dari tengah
        bersih()
        print(HIJAU + "+----------+")
        for _ in range(4):
            print("|" + "#" * (5 - buka) + " " * (buka * 2) + "#" * (5 - buka) + "|")
        print("+----------+" + RESET)
        time.sleep(0.3)
    for k in range(8):
        bersih()
        w = HIJAU if k % 2 == 0 else KUNING
        print(w + r"""
   \  |  /     * . * . *
    \ | /    .  KAMU  .
  ---  O  ---  BERHASIL
    / | \    .  KELUAR! .
   /  |  \     * . * . *
""" + RESET)
        time.sleep(0.2)


def menu_pindah_animasi():
    ps.tampilkan_peta(ps.ruangan_sekarang.nama)
    daftar = ps.daftar_tujuan()
    print("\n--- PILIH RUANGAN TUJUAN ---")
    for i, n in enumerate(daftar, 1):
        print(f"{i}. {ps.nama_tampil(n)}{' [TERKUNCI]' if ps.terkunci(n) else ''}")
    print("9. Kembali ke Ruangan Sebelumnya\n0. Kembali")
    pilih = input(f"Pilih nomor ruangan (1-{len(daftar)} / 9 / 0): ").strip()
    asal = ps.ruangan_sekarang.nama
    if pilih == "9":
        ps.kembali_ruangan()
    elif pilih.isdigit() and 1 <= int(pilih) <= len(daftar):
        tujuan = daftar[int(pilih) - 1]
        if ps.terkunci(tujuan):
            ps.pindah_ruangan(tujuan)
            animasi_pintu_terkunci()
            time.sleep(0.5)
            return
        ps.pindah_ruangan(tujuan)
    elif pilih != "0":
        print("--> Nomor ruangan tidak valid!")
        time.sleep(0.8)
        return
    else:
        return
    if ps.ruangan_sekarang.nama != asal:
        animasi_jalan(asal, ps.ruangan_sekarang.nama)


def lihat_ruangan_animasi():
    jumlah = len(ps.inventaris)
    menang = cli.menu_lihat_ruangan()
    if len(ps.inventaris) > jumlah:
        animasi_ambil(ps.inventaris[-1].nama)
        time.sleep(0.4)
    return menang


def tampil_dan_tunggu(fungsi):
    bersih()
    fungsi()
    cli.tunggu_kembali()


def main_game():
    while True:
        render_peta((pusat(ps.ruangan_sekarang.nama)))
        pilihan = cli.menu_utama()
        if pilihan == "1":
            if lihat_ruangan_animasi():
                return True
        elif pilihan == "2":
            tampil_dan_tunggu(ps.tampilkan_inventaris)
        elif pilihan == "3":
            tampil_dan_tunggu(lambda: ps.tampilkan_peta(ps.ruangan_sekarang.nama))
        elif pilihan == "4":
            menu_pindah_animasi()
        elif pilihan == "5":
            tampil_dan_tunggu(ps.riwayat.tampilkan_riwayat)
        elif pilihan == "6":
            tampil_dan_tunggu(ps.tampilkan_hint)
        elif pilihan == "7":
            cli.menu_jalur()
        elif pilihan == "0":
            return False
        else:
            print("Pilihan tidak valid.")
            time.sleep(0.6)


def main():
    animasi_judul()
    sudah_mulai = False
    while True:
        pilihan = cli.menu_awal(sudah_mulai)
        if pilihan == "1":
            if main_game():
                animasi_menang()
                break
            sudah_mulai = True
        elif pilihan == "0":
            print("Sampai jumpa!")
            break
        else:
            print("Pilihan tidak valid.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\n\nPermainan dihentikan. Sampai jumpa!")
