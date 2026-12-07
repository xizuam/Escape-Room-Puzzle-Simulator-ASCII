"""Model Item dan Ruangan."""


class Item:
    def __init__(self, nama, deskripsi, bisa_diambil=True, syarat=None):
        self.nama = nama
        self.deskripsi = deskripsi
        self.bisa_diambil = bisa_diambil
        self.syarat = syarat  # nama item yang dibutuhkan untuk mengambil item ini

    def __str__(self):
        return f"{self.nama} - {self.deskripsi}"


class Ruangan:
    def __init__(self, nama, deskripsi):
        self.nama = nama
        self.deskripsi = deskripsi
        self.daftar_item = []   # ARRAY LIST: item di ruangan
        self.pintu = {}         # DICTIONARY: {nama ruangan tujuan: Ruangan}

    def tambah_item(self, item):
        self.daftar_item.append(item)

    def hapus_item(self, item):
        self.daftar_item.remove(item)

    def hubungkan(self, ruangan_lain):
        """Hubungkan dua ruangan dua arah."""
        self.pintu[ruangan_lain.nama] = ruangan_lain
        ruangan_lain.pintu[self.nama] = self
