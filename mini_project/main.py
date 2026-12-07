"""Escape Room Puzzle Simulator (CLI) - menu utama."""
from services import project_service as ps


def menu_awal(sudah_mulai):
    print("\n" + "=" * 56)
    print("|" + " " * 54 + "|")
    print("|" + "Escape Room Puzzle Simulator".center(54) + "|")
    print("|" + " " * 54 + "|")
    print("=" * 56)
    print("1. lanjut" if sudah_mulai else "1. mulai")
    print("0. keluar")
    return input("Pilih menu: ").strip()


def menu_utama():
    print("\n" + "=" * 56)
    print(f"ANDA BERADA DI : {ps.ruangan_sekarang.nama}")
    print("=" * 56)
    print("1. Lihat Sekitar Ruangan Ini")
    print("2. Buka Inventaris")
    print("3. Lihat Peta")
    print("4. Pindah ke Ruangan Lain")
    print("5. Lihat Jurnal Riwayat")
    print("6. Lihat Hint")
    print("7. Cari Jalur ke Ruangan")
    print("0. Kembali ke Menu")
    return input("Pilih menu: ").strip()


def pilih_nomor(judul, daftar, tampil, objek):
    """Tampilkan daftar bernomor, kembalikan pilihan (None kalau kembali/tidak valid)."""
    print(f"\n--- {judul} ---")
    for i, x in enumerate(daftar, 1):
        print(f"{i}. {tampil(x)}")
    print("0. Kembali")
    pilih = input(f"Pilih nomor {objek} (1-{len(daftar)} / 0): ").strip()
    if pilih == "0":
        return None
    if pilih.isdigit() and 1 <= int(pilih) <= len(daftar):
        return daftar[int(pilih) - 1]
    print(f"--> Nomor {objek} tidak valid!")
    return None


def menu_pindah():
    ps.tampilkan_peta(ps.ruangan_sekarang.nama)
    daftar = ps.daftar_tujuan()
    print("\n--- PILIH RUANGAN TUJUAN ---")
    for i, n in enumerate(daftar, 1):
        status = " [TERKUNCI]" if ps.terkunci(n) else ""
        print(f"{i}. {ps.nama_tampil(n)}{status}")
    print("9. Kembali ke Ruangan Sebelumnya")
    print("0. Kembali")
    pilih = input(f"Pilih nomor ruangan (1-{len(daftar)} / 9 / 0): ").strip()
    if pilih == "0":
        return
    if pilih == "9":
        ps.kembali_ruangan()
    elif pilih.isdigit() and 1 <= int(pilih) <= len(daftar):
        ps.pindah_ruangan(daftar[int(pilih) - 1])
    else:
        print("--> Nomor ruangan tidak valid!")


def tunggu_kembali():
    print("\n0. Kembali")
    while input("Pilih (0): ").strip() != "0":
        print("Pilihan tidak valid.")


def menu_lihat_ruangan():
    ps.tampilkan_ruangan()
    if ps.ruangan_sekarang.nama == "Ruang Tamu":
        print("\n1. Buka Pintu Keluar")
        print("2. Nanti dulu")
        pilih = input("Pilih (1-2): ").strip()
        if pilih == "1":
            return menu_keluar()
        if pilih != "2":
            print("Pilihan tidak valid.")
        return False
    items = [i for i in ps.ruangan_sekarang.daftar_item if i.bisa_diambil]
    if not items:
        tunggu_kembali()
        return False
    print("\n1. Ambil barangnya")
    print("2. Nanti dulu")
    pilih = input("Pilih (1-2): ").strip()
    if pilih == "1":
        item = items[0] if len(items) == 1 else pilih_nomor("PILIH ITEM", items, ps.label_item, "item")
        if item:
            ps.ambil_item(item)
            tunggu_kembali()
    elif pilih != "2":
        print("Pilihan tidak valid.")
    return False


def menu_jalur():
    daftar = [n for n in ps.rooms if n != ps.ruangan_sekarang.nama and n in ps.dikunjungi]
    if not daftar:
        print("--> Belum ada ruangan lain yang dikunjungi.")
        tunggu_kembali()
        return
    tujuan = pilih_nomor("CARI JALUR KE", daftar, str, "ruangan")
    if tujuan:
        ps.cari_jalur(tujuan)
        tunggu_kembali()


def menu_keluar():
    """Return True kalau pemain menang."""
    kode = input("Masukkan 6 digit kode pintu keluar (0 untuk kembali): ").strip()
    if kode == "0":
        return False
    if not (kode.isascii() and kode.isdigit() and len(kode) == 6):
        print("--> Kode harus berupa 6 digit angka!")
        return False
    if not ps.buka_pintu_keluar(kode):
        return False
    ps.riwayat.tampilkan_riwayat()
    return True


def main_game(lanjut):
    """Return True kalau pemain menang, False kalau kembali ke menu awal."""
    if not lanjut:
        print("\nAnda terbangun di sebuah kamar.")
    while True:
        pilihan = menu_utama()
        if pilihan == "1":
            if menu_lihat_ruangan():
                return True
        elif pilihan == "2":
            ps.tampilkan_inventaris()
        elif pilihan == "3":
            ps.tampilkan_peta()
        elif pilihan == "4":
            menu_pindah()
        elif pilihan == "5":
            ps.riwayat.tampilkan_riwayat()
        elif pilihan == "6":
            ps.tampilkan_hint()
        elif pilihan == "7":
            menu_jalur()
        elif pilihan == "0":
            return False
        else:
            print("Pilihan tidak valid.")


def main():
    sudah_mulai = False
    while True:
        pilihan = menu_awal(sudah_mulai)
        if pilihan == "1":
            if main_game(sudah_mulai):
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
