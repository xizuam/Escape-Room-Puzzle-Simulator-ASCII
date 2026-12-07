# Anggota 2 - Node untuk Single Linked List


class Node:
  """Node untuk menyimpan satu baris catatan kejadian di dalam rumah kosong"""

  def __init__(self, catatan):
    self.catatan = catatan
    self.next = None
