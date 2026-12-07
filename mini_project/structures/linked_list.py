# Anggota 2 - Single Linked List (Riwayat)
from models.node import Node


class RiwayatLinkedList:
  """Single Linked List untuk mencatat seluruh kronologi perjalanan pemain"""

  def __init__(self):
    self.head = None

  def tambah_riwayat(self, catatan):
    """Menambahkan catatan aktivitas baru ke bagian paling akhir (append)"""
    node_baru = Node(catatan)
    if self.head is None:
      self.head = node_baru
      return

    sekarang = self.head
    while sekarang.next is not None:
      sekarang = sekarang.next
    sekarang.next = node_baru

  def tampilkan_riwayat(self):
    """Menampilkan seluruh catatan riwayat perjalanan di rumah kosong"""
    print("\n=== JURNAL RIWAYAT DI RUMAH KOSONG ===")
    if self.head is None:
      print("Belum ada catatan aktivitas.")
      return

    sekarang = self.head
    nomor = 1
    while sekarang is not None:
      print(f"{nomor}. {sekarang.catatan}")
      sekarang = sekarang.next
      nomor += 1
    print("=====================================\n")
