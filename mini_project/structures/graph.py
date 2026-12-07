
from collections import deque


class Graph:

    def __init__(self):
        # Menyimpan semua ruangan
        self.graph = {}

        # Menyimpan syarat akses ruangan
        self.requirements = {
            "Gudang": ["Kunci"],
            "Garasi": ["Linggis"],
            "Keluar": ["Nota 1", "Nota 2"]
        }

        # Password pintu keluar
        self.exit_password = "321123"

    # Menambahkan ruangan (Vertex)
    def add_vertex(self, room):
        if room not in self.graph:
            self.graph[room] = []

    # Menghubungkan dua ruangan (dua arah)
    def connect(self, room_a, room_b):
        self.add_vertex(room_a)
        self.add_vertex(room_b)
        self.graph[room_a].append(room_b)
        self.graph[room_b].append(room_a)

    # Memeriksa syarat masuk ruangan
    def can_enter(self, destination, inventory=None, password=None, verbose=True):

        if inventory is None:
            inventory = []

        # Memeriksa item yang dibutuhkan
        required_items = self.requirements.get(destination, [])

        for item in required_items:
            if item not in inventory:
                if verbose:
                    print(f"Akses ditolak! Kamu membutuhkan {item}.")
                return False

        # Memeriksa password pintu keluar
        if destination == "Keluar":

            if password != self.exit_password:
                if verbose:
                    print("Password salah! Pintu keluar masih terkunci.")
                return False

        return True

    # Mengecek apakah ruangan masih terkunci (syarat item belum terpenuhi)
    def is_locked(self, room, inventory=None):
        inventory = inventory or []
        required = self.requirements.get(room, [])
        return not all(item in inventory for item in required)

    # Menampilkan ruangan yang tersedia
    def display(self, current_room, inventory=None):

        if current_room not in self.graph:
            print("Ruangan tidak ditemukan!")
            return

        if inventory is None:
            inventory = []

        print("\n===== DAFTAR RUANGAN =====")
        print("Posisi sekarang:", current_room)

        for i, room in enumerate(self.graph[current_room], 1):

            if self.is_locked(room, inventory):
                status = "Terkunci"
            else:
                status = "Bisa dimasuki"

            print(f"{i}. {room} - {status}")

        print("==========================")

    # Berpindah ruangan secara langsung
    def move(self, current_room, destination, inventory=None, password=None):

        if current_room not in self.graph:
            print("Ruangan asal tidak ditemukan!")
            return current_room

        if destination not in self.graph[current_room]:
            print("Ruangan tujuan tidak ditemukan!")
            return current_room

        # Memeriksa akses ruangan tujuan
        if not self.can_enter(destination, inventory, password):
            return current_room

        print(f"\nBerhasil berpindah!")
        print(f"Dari: {current_room}")
        print(f"Ke: {destination}")

        return destination

    # Mencari jalur menggunakan BFS
    def bfs(self, start, destination, inventory=None, password=None, allowed=None):

        if start not in self.graph:
            print("Ruangan awal tidak ditemukan!")
            return None

        if destination not in self.graph:
            print("Ruangan tujuan tidak ditemukan!")
            return None

        if start == destination:
            return [start]

        queue = deque([[start]])
        visited = {start}

        while queue:

            path = queue.popleft()
            current = path[-1]

            for neighbor in self.graph[current]:

                if neighbor not in visited:

                    if allowed is not None and neighbor not in allowed:
                        continue

                    # Memeriksa syarat akses
                    if not self.can_enter(
                        neighbor,
                        inventory,
                        password,
                        verbose=False
                    ):
                        continue

                    new_path = path + [neighbor]

                    if neighbor == destination:

                        print("\n===== JALUR DITEMUKAN =====")
                        print(" -> ".join(new_path))
                        print("===========================")

                        return new_path

                    visited.add(neighbor)
                    queue.append(new_path)

        print("\nJalur tidak ditemukan!")
        return None


# ===================================
# MEMBUAT GRAPH ESCAPE ROOM
# ===================================

def buat_graph_escape_room(hubungan):
    """Bangun graph dari daftar pasangan ruangan (denah rumah)."""

    rumah = Graph()

    for ruangan_a, ruangan_b in hubungan:
        rumah.connect(ruangan_a, ruangan_b)

    # Pintu keluar berada di Ruang Tamu
    rumah.connect("Ruang Tamu", "Keluar")

    return rumah


# ===================================
# PENGUJIAN GRAPH DAN BFS
# ===================================

if __name__ == "__main__":

    # Jalankan dari folder utama: python -m structures.graph
    from services.project_service import hubungan

    rumah = buat_graph_escape_room(hubungan)

    posisi = "Kamar 1"

    # Inventaris sementara
    inventory = []

    print("POSISI AWAL:", posisi)

    # Menampilkan daftar ruangan
    rumah.display(posisi, inventory)

    # Pindah dulu ke Ruang Keluarga (Gudang tidak langsung terhubung ke Kamar 1)
    posisi = rumah.move(posisi, "Ruang Keluarga", inventory)

    # Mencoba masuk Gudang tanpa kunci
    posisi = rumah.move(
        posisi,
        "Gudang",
        inventory
    )

    # Mengambil kunci
    inventory.append("Kunci")
    print("\nKunci berhasil ditemukan!")

    # Mencoba masuk Gudang kembali
    posisi = rumah.move(
        posisi,
        "Gudang",
        inventory
    )

    # Menguji pencarian jalur menuju Garasi
    print("\nMencari jalur menuju Garasi:")

    rumah.bfs(
        posisi,
        "Garasi",
        inventory
    )

    # Mengambil item dan nota untuk simulasi keluar
    inventory.extend([
        "Linggis",
        "Nota 1",
        "Nota 2"
    ])

    # Mencari jalur menuju pintu keluar
    print("\nMencari jalur menuju Keluar:")

    rumah.bfs(
        posisi,
        "Keluar",
        inventory,
        password="321123"
    )
