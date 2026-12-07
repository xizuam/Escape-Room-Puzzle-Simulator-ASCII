
from collections import deque

class QueueEvent:

    def __init__(self):
        # Membuat antrean event kosong
        self.events = deque()

    # Menambahkan event ke antrean
    def enqueue(self, event, tampil=True):
        self.events.append(event)
        if tampil:
            print(f"Event '{event}' berhasil ditambahkan!")

    # Mengambil event paling depan
    def dequeue(self, tampil=True):
        if self.is_empty():
            if tampil:
                print("Queue kosong, tidak ada event!")
            return None

        event = self.events.popleft()
        if tampil:
            print(f"Memproses event: {event}")

        return event

    # Melihat event paling depan
    def peek(self):
        if self.is_empty():
            print("Queue kosong!")
            return None

        print("Event berikutnya:", self.events[0])
        return self.events[0]

    # Memeriksa apakah queue kosong
    def is_empty(self):
        return len(self.events) == 0

    # Menghitung jumlah event
    def size(self):
        return len(self.events)

    # Menampilkan seluruh event
    def display(self, judul="EVENT QUEUE"):
        if self.is_empty():
            print("Queue masih kosong!")
        else:
            print(f"\n===== {judul} =====")

            for i, event in enumerate(self.events, 1):
                print(f"{i}. {event}")

            print("=" * (len(judul) + 12))

    # Memproses seluruh event secara berurutan
    def process_all(self):
        if self.is_empty():
            print("Tidak ada event untuk diproses!")
            return

        print("\n===== MEMPROSES EVENT =====")

        while not self.is_empty():
            event = self.dequeue()

        print("Semua event berhasil diproses!")

    # melihat event paling belakang
    def rear(self):
        if self.is_empty():
          print("Queue kosong!")
          return None

        print("Event paling belakang:", self.events[-1])
        return self.events[-1]


if __name__ == "__main__":
    # Membuat objek Queue Event sementara
    event_queue = QueueEvent()

    # Menambahkan event pemain
    event_queue.enqueue("EXPLORE ROOM 1")
    event_queue.enqueue("MOVE TO ROOM 2")
    event_queue.enqueue("PICK UP KEY")
    event_queue.enqueue("SOLVE PUZZLE")
    event_queue.enqueue("OPEN EXIT")

    # Menampilkan seluruh antrean
    event_queue.display()

    # melihat event paling depan
    event_queue.peek()

    # Melihat event paling belakang
    event_queue.rear()

    # Menghitung jumlah event
    print("\nJumlah event:", event_queue.size())

    # Memproses seluruh antrean
    event_queue.process_all()

    # Memeriksa antrean setelah diproses
    event_queue.display()
