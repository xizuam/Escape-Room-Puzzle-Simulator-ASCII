# Anggota 2 - Stack (Navigasi Kembali)


class NavigasiStack:
  """Stack (LIFO) untuk menyimpan jejak ruangan agar pemain bisa kembali"""

  def __init__(self):
    self.tumpukan_ruangan = []

  def push_ruangan(self, nama_ruangan):
    """Menyimpan ruangan saat ini ke Stack sebelum berpindah ke ruangan lain"""
    self.tumpukan_ruangan.append(nama_ruangan)

  def pop_ruangan(self):
    """Mengambil dan menghapus ruangan terakhir untuk kembali ke ruangan sebelumnya"""
    if self.is_empty():
      return None
    return self.tumpukan_ruangan.pop()

  def lihat_ruangan_sebelumnya(self):
    """Melihat ruangan terakhir tanpa menghapusnya dari Stack (peek)"""
    if self.is_empty():
      return None
    return self.tumpukan_ruangan[-1]

  def is_empty(self):
    """Mengecek apakah tumpukan jejak ruangan masih kosong"""
    return len(self.tumpukan_ruangan) == 0
