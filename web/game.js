/* ============================================================================
 * ESCAPE ROOM PUZZLE SIMULATOR — FIRST-PERSON ASCII 3D (HALDANE-4 INSPIRED)
 * Port web dari mini_project (Graph, Stack, Queue, Linked List) + Canvas ASCII
 * Raycaster + Pointer Lock Mouse Camera + Flashlight + Procedural Web Audio.
 * ============================================================================ */
(() => {
  "use strict";

  // ===================== 1. STRUKTUR DATA (STRUKTUR DATA) =====================

  class Node {
    constructor(data) {
      this.data = data;
      this.next = null;
    }
  }

  class RiwayatLinkedList {
    constructor() {
      this.head = null;
      this.tail = null;
      this.length = 0;
    }
    tambah(teks) {
      const n = new Node(teks);
      if (!this.head) {
        this.head = this.tail = n;
      } else {
        this.tail.next = n;
        this.tail = n;
      }
      this.length++;
    }
    keArray() {
      const res = [];
      let cur = this.head;
      while (cur) {
        res.push(cur.data);
        cur = cur.next;
      }
      return res;
    }
  }

  class NavigasiStack {
    constructor() {
      this.items = [];
    }
    push(ruangan) {
      this.items.push(ruangan);
    }
    pop() {
      return this.items.length ? this.items.pop() : null;
    }
    peek() {
      return this.items.length ? this.items[this.items.length - 1] : null;
    }
  }

  class QueueEvent {
    constructor() {
      this.items = [];
    }
    enqueue(val) {
      this.items.push(val);
    }
    dequeue() {
      return this.items.length ? this.items.shift() : null;
    }
    clear() {
      this.items.length = 0;
    }
    toArray() {
      return [...this.items];
    }
  }

  class Graph {
    constructor() {
      this.adj = {};
      this.requirements = {
        Gudang: ["Kunci"],
        Garasi: ["Linggis"],
        Keluar: ["Nota 1", "Nota 2"],
      };
      this.exitPassword = "321123";
    }
    addVertex(room) {
      if (!this.adj[room]) this.adj[room] = [];
    }
    connect(a, b) {
      this.addVertex(a);
      this.addVertex(b);
      this.adj[a].push(b);
      this.adj[b].push(a);
    }
    isLocked(room, invNames) {
      const req = this.requirements[room] || [];
      return !req.every((item) => invNames.includes(item));
    }
    canEnter(dest, invNames, password = null) {
      const req = this.requirements[dest] || [];
      for (const item of req) {
        if (!invNames.includes(item)) return { ok: false, reason: `Akses ditolak! Kamu membutuhkan ${item}.` };
      }
      if (dest === "Keluar" && password !== this.exitPassword) {
        return { ok: false, reason: "Password salah! Pintu keluar masih terkunci." };
      }
      return { ok: true };
    }
    bfs(start, dest, invNames, allowedSet) {
      if (start === dest) return [start];
      const queue = [[start]];
      const visited = new Set([start]);
      while (queue.length) {
        const path = queue.shift();
        const cur = path[path.length - 1];
        for (const nb of this.adj[cur] || []) {
          if (visited.has(nb)) continue;
          if (allowedSet && !allowedSet.has(nb)) continue;
          if (!this.canEnter(nb, invNames).ok) continue;
          const nextPath = [...path, nb];
          if (nb === dest) return nextPath;
          visited.add(nb);
          queue.push(nextPath);
        }
      }
      return null;
    }
  }

  // ===================== 2. DATA DUNIA & MAP 3D =====================

  const MAP_W = 40;
  const MAP_H = 21;

  const RUANG_BOUNDS = {
    "Kamar Mandi 1": [1, 1, 8, 3],
    "Kamar 2": [31, 1, 38, 3],
    Gudang: [1, 5, 8, 7],
    "Kamar 1": [31, 5, 38, 7],
    "Kamar Mandi 2": [1, 9, 8, 11],
    "Ruang Makan": [31, 9, 38, 11],
    "Ruang Keluarga": [10, 1, 29, 11],
    Garasi: [1, 13, 13, 19],
    "Ruang Tamu": [15, 13, 24, 19],
    Dapur: [26, 13, 38, 19],
  };

  const ROOM_DESC = {
    "Kamar 1": "Kasur tanpa seprai dan foto keluarga yang wajahnya tergores.",
    "Kamar 2": "Jendela dipaku papan dari luar. Ada lemari pakaian tua di sudut.",
    "Kamar Mandi 1": "Kamar mandi dengan lemari kecil di sudut.",
    "Kamar Mandi 2": "Kamar mandi dengan lemari yang dikunci rapat dengan sekrup.",
    "Ruang Keluarga": "Televisi tabung tua menyala statis lalu mati sendiri.",
    "Ruang Makan": "Meja makan panjang penuh piring berdebu dan lilin meleleh.",
    Dapur: "Dapur berantakan, ada laci meja yang berdebu.",
    Gudang: "Gudang penuh kardus usang, ada lemari perkakas di dekat dinding.",
    Garasi: "Garasi gelap berbau oli, ada brankas besi tua di sudut.",
    "Ruang Tamu": "Pintu Utama rumah terkunci dengan panel kode 6 digit.",
  };

  const HUBUNGAN = [
    ["Ruang Tamu", "Garasi"],
    ["Ruang Tamu", "Dapur"],
    ["Ruang Tamu", "Ruang Keluarga"],
    ["Dapur", "Ruang Makan"],
    ["Ruang Makan", "Ruang Keluarga"],
    ["Ruang Keluarga", "Kamar 1"],
    ["Ruang Keluarga", "Kamar 2"],
    ["Ruang Keluarga", "Kamar Mandi 1"],
    ["Ruang Keluarga", "Kamar Mandi 2"],
    ["Ruang Keluarga", "Gudang"],
  ];

  // Pintu antar ruangan: "x,y" -> nama ruangan pengunci (null = terbuka)
  const PINTU = {
    "9,2": null,
    "9,6": "Gudang",
    "9,10": null,
    "30,2": null,
    "30,6": null,
    "30,10": null,
    "20,12": null,
    "14,16": "Garasi",
    "25,16": null,
    "34,12": null,
  };

  const EXIT_TILE = { x: 20, y: 20 };

  const INITIAL_ITEMS = [
    {
      nama: "Obeng",
      ruangan: "Dapur",
      deskripsi: "Obeng pipih dari laci meja Dapur.",
      syarat: null,
      bisaDiambil: true,
      x: 35.5,
      y: 17.5,
      art: ["  ||  ", "  ||  ", " [==] ", "  ||  "],
    },
    {
      nama: "Kunci",
      ruangan: "Kamar 2",
      deskripsi: "Kunci besi tua dari lemari (tampaknya untuk pintu Gudang).",
      syarat: null,
      bisaDiambil: true,
      x: 36.5,
      y: 2.0,
      art: [" (OO) ", "  ||  ", "  |== ", "  |=  "],
    },
    {
      nama: "Linggis",
      ruangan: "Gudang",
      deskripsi: "Linggis besi kokoh dari lemari perkakas.",
      syarat: null,
      bisaDiambil: true,
      x: 2.5,
      y: 6.0,
      art: ["  /-- ", " /    ", " |    ", " |_/  "],
    },
    {
      nama: "Petunjuk Brankas",
      ruangan: "Garasi",
      deskripsi: "Kertas dari brankas: 'cari 2 nota di ruangan kembar'.",
      syarat: "Linggis",
      bisaDiambil: true,
      x: 2.5,
      y: 14.5,
      art: ["+----+", "| == |", "| == |", "+----+"],
    },
    {
      nama: "Nota 1",
      ruangan: "Kamar Mandi 1",
      deskripsi: "Nota lusuh bertuliskan angka '123'.",
      syarat: "Petunjuk Brankas",
      bisaDiambil: true,
      x: 2.5,
      y: 2.0,
      art: ["+----+", "|123 |", "| .. |", "+----+"],
    },
    {
      nama: "Nota 2",
      ruangan: "Kamar Mandi 2",
      deskripsi: "Nota bertuliskan angka '321' dari lemari berkunci sekrup.",
      syarat: "Obeng",
      bisaDiambil: true,
      x: 2.5,
      y: 10.0,
      art: ["+----+", "|321 |", "| .. |", "+----+"],
    },
    {
      nama: "Sofa",
      ruangan: "Ruang Keluarga",
      deskripsi: "Sofa robek, terlalu berat.",
      syarat: null,
      bisaDiambil: false,
      x: 19.5,
      y: 5.5,
      art: [" ____ ", "|====|", "|____|", " |  | "],
    },
    {
      nama: "TV Tabung",
      ruangan: "Ruang Keluarga",
      deskripsi: "Televisi tabung tua menyala statis redup.",
      syarat: null,
      bisaDiambil: false,
      x: 19.5,
      y: 2.2,
      isTV: true,
      art: ["+----+", "|####|", "|####|", "+----+"],
    },
  ];

  const HINT_TERKUNCI = {
    Gudang: "Pintu Gudang terkunci! Kamu butuh Kunci — periksa kamar lain yang belum dijelajahi.",
    Garasi: "Pintu Garasi terkunci! Kamu butuh Linggis dari Gudang (buka Gudang dengan Kunci).",
  };

  const HINT_AMBIL = {
    Kunci: "Kunci ditemukan! Gunakan untuk membuka pintu Gudang dari Ruang Keluarga.",
    Obeng: "Obeng ditemukan! Gunakan untuk membuka lemari berkunci sekrup di kamar mandi.",
    Linggis: "Linggis ditemukan! Gunakan untuk membuka brankas di Garasi (akses lewat Ruang Tamu).",
    "Petunjuk Brankas": "Petunjuk Brankas terbaca! Periksa dua kamar mandi untuk menemukan 2 nota.",
    "Nota 1": "Nota 1 didapat! Pastikan kamu juga memiliki Nota 2 untuk menyusun kode 6 digit.",
    "Nota 2": "Nota 2 didapat! Pastikan kamu juga memiliki Nota 1 untuk menyusun kode 6 digit.",
  };

  // Bangun grid dasar
  const GRID = Array.from({ length: MAP_H }, () => Array(MAP_W).fill("#"));
  for (const [x0, y0, x1, y1] of Object.values(RUANG_BOUNDS)) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        GRID[y][x] = ".";
      }
    }
  }
  for (const [key, kunci] of Object.entries(PINTU)) {
    const [x, y] = key.split(",").map(Number);
    GRID[y][x] = kunci ? "D" : ".";
  }
  GRID[EXIT_TILE.y][EXIT_TILE.x] = "X";

  function ruanganDi(x, y) {
    for (const [nama, [x0, y0, x1, y1]] of Object.entries(RUANG_BOUNDS)) {
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return nama;
    }
    return null;
  }

  // ===================== 3. PROCEDURAL WEB AUDIO =====================

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.droneGain = null;
      this.stepAccum = 0;
    }
    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Atmospheric dark ambient drone (HALDANE-4 style low hum)
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      this.droneGain = this.ctx.createGain();

      osc1.type = "sawtooth";
      osc1.frequency.value = 46;
      osc2.type = "sine";
      osc2.frequency.value = 46.7;

      filter.type = "lowpass";
      filter.frequency.value = 115;

      this.droneGain.gain.value = this.muted ? 0 : 0.055;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(this.droneGain);
      this.droneGain.connect(this.ctx.destination);
      osc1.start();
      osc2.start();
    }
    toggleMute() {
      this.muted = !this.muted;
      if (this.droneGain && this.ctx) {
        this.droneGain.gain.setTargetAtTime(this.muted ? 0 : 0.055, this.ctx.currentTime, 0.1);
      }
      return !this.muted;
    }
    tone(freq, dur = 0.08, type = "sine", vol = 0.08, slideTo = null) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    footstep() {
      this.tone(85 + Math.random() * 25, 0.055, "triangle", 0.045, 38);
    }
    click() {
      this.tone(620, 0.03, "square", 0.04, 240);
    }
    pickup() {
      this.tone(520, 0.1, "sine", 0.08);
      setTimeout(() => this.tone(780, 0.16, "sine", 0.08), 85);
    }
    locked() {
      this.tone(130, 0.12, "sawtooth", 0.07, 90);
      setTimeout(() => this.tone(110, 0.14, "sawtooth", 0.07, 75), 120);
    }
    keypad(digit) {
      const f = 440 + (parseInt(digit, 10) || 0) * 42;
      this.tone(f, 0.06, "square", 0.04);
    }
    win() {
      [440, 554, 659, 880].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.28, "triangle", 0.09), i * 130);
      });
    }
  }

  // ===================== 4. ENGINE GAME & ASCII RENDERER =====================

  // HALDANE-4 dense ASCII luminance ramp (dark -> bright)
  const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const RAMP_LEN = RAMP.length;

  class EscapeRoomFPS {
    constructor() {
      this.canvas = document.getElementById("screen");
      this.ctx = this.canvas.getContext("2d", { alpha: false });
      this.sound = new SoundEngine();

      // DOM elements
      this.elHudTop = document.getElementById("hud-top");
      this.elHudBottom = document.getElementById("hud-bottom");
      this.elCrosshair = document.getElementById("crosshair");
      this.elPrompt = document.getElementById("interact-prompt");
      this.elRoom = document.getElementById("hud-room");
      this.elLight = document.getElementById("hud-light");
      this.elItems = document.getElementById("hud-items");
      this.elTimer = document.getElementById("hud-timer");
      this.elAudio = document.getElementById("hud-audio");
      this.elMsg = document.getElementById("hud-message");

      this.elTitle = document.getElementById("title-screen");
      this.elIntro = document.getElementById("intro-screen");
      this.elIntroLogo = document.getElementById("intro-logo");
      this.elIntroText = document.getElementById("intro-text");
      this.elBtnStart = document.getElementById("btn-start");
      this.elBtnNewGame = document.getElementById("btn-new-game");
      this.elBtnIntroContinue = document.getElementById("btn-intro-continue");
      this.elBtnIntroSkip = document.getElementById("btn-intro-skip");
      this.elPause = document.getElementById("pause-screen");
      this.elInfo = document.getElementById("info-modal");
      this.elInfoTitle = document.getElementById("info-title");
      this.elInfoBody = document.getElementById("info-body");
      this.elKeypad = document.getElementById("keypad-modal");
      this.elKeypadDisplay = document.getElementById("keypad-display");
      this.elKeypadStatus = document.getElementById("keypad-status");
      this.elWin = document.getElementById("win-screen");
      this.elWinStats = document.getElementById("win-stats");
      this.elWinJournal = document.getElementById("win-journal");

      this.sensitivity = 1.0;
      this.keys = new Set();
      this.activeModal = "title"; // 'title' | 'intro' | 'pause' | 'info' | 'keypad' | 'win' | null
      this.hasStarted = false;
      this.introTimers = [];
      this.keypadCode = "";

      // Canvas grid metrics
      this.cellW = 8;
      this.cellH = 14;
      this.cols = 140;
      this.rows = 50;

      this.resetGame();
      this.bindEvents();
      this.resize();
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    resetGame() {
      // Data structures
      this.graph = new Graph();
      for (const [a, b] of HUBUNGAN) this.graph.connect(a, b);
      this.graph.connect("Ruang Tamu", "Keluar");

      this.riwayat = new RiwayatLinkedList();
      this.navigasi = new NavigasiStack();
      this.hintQueue = new QueueEvent();

      this.worldItems = INITIAL_ITEMS.map((it) => ({ ...it, taken: false }));
      this.inventaris = [];
      this.ruanganSekarang = "Kamar 1";
      this.dikunjungi = new Set(["Kamar 1"]);
      this.petunjukPintuTampil = false;

      // Player camera (yaw in radians, pitch in -1..1)
      this.x = 35.5;
      this.y = 6.5;
      this.yaw = Math.PI; // menghadap barat (menuju pintu Kamar 1)
      this.pitch = 0;
      this.bobPhase = 0;
      this.bobAmp = 0;

      this.flashlight = true;
      this.minimap = true;
      this.elapsedSec = 0;
      this.hasStarted = false;
      this.won = false;
      this.updateTitleButtons();

      this.msgText = "";
      this.msgUntil = 0;

      this.riwayat.tambah("Terjebak dan memulai eksplorasi awal di Kamar 1.");
      this.perbaruiHint();
      this.showMessage("Anda terbangun di Kamar 1. Gunakan MOUSE untuk melihat dan WASD untuk berjalan.", 7);
      this.updateHUD();
    }

    invNames() {
      return this.inventaris.map((i) => i.nama);
    }

    showMessage(text, seconds = 4.5) {
      this.msgText = text;
      this.msgUntil = performance.now() + seconds * 1000;
      this.elMsg.textContent = text;
    }

    // ---------- HINT QUEUE (identik dengan project_service.py) ----------
    _hintProgres(invSet) {
      if (this.dikunjungi.size === 1) {
        return "Kamu baru di Kamar 1. Keluar lewat pintu untuk mulai menjelajahi rumah.";
      }
      if (invSet.has("Nota 1") && invSet.has("Nota 2")) {
        if (this.ruanganSekarang === "Ruang Tamu") {
          return "Nota 1 & Nota 2 lengkap! Dekati Pintu Utama hijau dan tekan E untuk masukkan kode.";
        }
        return "Nota 1 & Nota 2 lengkap! Pergi ke Ruang Tamu untuk membuka Pintu Utama.";
      }
      if (!invSet.has("Kunci") && !this.dikunjungi.has("Gudang")) {
        return "Jelajahi ruangan-ruangan lain untuk menemukan Kunci.";
      }
      if (!invSet.has("Linggis")) {
        return "Kamu sudah punya Kunci — buka pintu Gudang (merah) dari Ruang Keluarga untuk mengambil Linggis.";
      }
      if (!invSet.has("Petunjuk Brankas")) {
        return "Kamu punya Linggis — masuk ke Garasi lewat Ruang Tamu untuk membuka brankas.";
      }
      if (!invSet.has("Obeng") && !invSet.has("Nota 2")) {
        return "Cari Obeng di area Dapur untuk membuka lemari berkunci sekrup.";
      }
      if (!invSet.has("Nota 2")) {
        return "Gunakan Obeng di Kamar Mandi 2 untuk mengambil Nota 2.";
      }
      return "Periksa Kamar Mandi 1 untuk mengambil Nota 1.";
    }

    perbaruiHint(aksi = null, target = null) {
      this.hintQueue.clear();
      const invSet = new Set(this.invNames());
      const daftar = [];

      if (aksi === "terkunci" && HINT_TERKUNCI[target]) {
        daftar.push(HINT_TERKUNCI[target]);
      } else if (aksi === "butuh_syarat" && target) {
        daftar.push(`Kamu butuh ${target.syarat} untuk mengambil ${target.nama}. Cari di ruangan lain dulu.`);
      } else if (aksi === "ambil" && HINT_AMBIL[target]) {
        daftar.push(HINT_AMBIL[target]);
      } else if (aksi === "nota_kurang") {
        daftar.push("Pintu keluar butuh Nota 1 dan Nota 2. Tekan I untuk cek inventaris.");
      } else if (aksi === "kode_salah") {
        daftar.push("Kode pintu keluar salah! Cek Inventaris (I) untuk angka Nota 1 & 2, dan Riwayat (R) untuk urutannya.");
      }

      const inRoom = this.worldItems.filter((i) => !i.taken && i.bisaDiambil && i.ruangan === this.ruanganSekarang);
      const siap = inRoom.filter((i) => !i.syarat || invSet.has(i.syarat));
      const terhalang = inRoom.filter((i) => i.syarat && !invSet.has(i.syarat));
      if (siap.length) {
        daftar.push(`Di ${this.ruanganSekarang} ada item yang bisa diambil (${siap[0].nama}). Dekati lalu tekan E.`);
      } else if (terhalang.length && aksi !== "butuh_syarat") {
        daftar.push(`Item ${terhalang[0].nama} di ruangan ini butuh ${terhalang[0].syarat}. Cari di ruangan lain dulu.`);
      }

      daftar.push(this._hintProgres(invSet));
      for (const h of [...new Set(daftar)]) {
        this.hintQueue.enqueue(h);
      }
    }

    // ---------- COLLISION & ROOM TRANSITION ----------
    isSolid(gx, gy) {
      if (gx < 0 || gx >= MAP_W || gy < 0 || gy >= MAP_H) return true;
      const t = GRID[gy][gx];
      if (t === "D") {
        const lockRoom = PINTU[`${gx},${gy}`];
        return lockRoom ? this.graph.isLocked(lockRoom, this.invNames()) : false;
      }
      return t === "#" || t === "X";
    }

    checkRoomChange() {
      const nama = ruanganDi(Math.floor(this.x), Math.floor(this.y));
      if (nama && nama !== this.ruanganSekarang) {
        this.navigasi.push(this.ruanganSekarang);
        this.ruanganSekarang = nama;
        this.dikunjungi.add(nama);
        this.riwayat.tambah(`Berpindah ke ${nama}.`);
        this.perbaruiHint("pindah", nama);

        if (nama === "Ruang Tamu" && !this.petunjukPintuTampil) {
          this.petunjukPintuTampil = true;
          this.riwayat.tambah("Menemukan petunjuk panel Ruang Tamu: gabungkan angka Nota 2 lalu Nota 1.");
          this.showMessage(
            "[Ruang Tamu] Tertulis di panel: 'Gabungkan angka Nota 2 lalu Nota 1 untuk membuka pintu keluar.'",
            10
          );
        } else {
          this.showMessage(`[${nama}] ${ROOM_DESC[nama]}`, 5.5);
        }
        this.updateHUD();
      }
    }

    // ---------- TARGETING & INTERACTION ----------
    getLookTarget() {
      const dx = Math.cos(this.yaw);
      const dy = Math.sin(this.yaw);

      // 1. Cek item di depan pandangan
      let bestItem = null;
      let bestDist = 2.3;
      for (const it of this.worldItems) {
        if (it.taken) continue;
        const vx = it.x - this.x;
        const vy = it.y - this.y;
        const dist = Math.hypot(vx, vy);
        if (dist < bestDist && dist > 0.1) {
          const dot = (vx * dx + vy * dy) / dist;
          if (dot > 0.82) {
            bestDist = dist;
            bestItem = it;
          }
        }
      }
      if (bestItem) return { type: "item", obj: bestItem };

      // 2. Cek pintu terkunci atau pintu keluar di depan
      for (const d of [0.55, 1.0, 1.45, 1.85]) {
        const cx = Math.floor(this.x + dx * d);
        const cy = Math.floor(this.y + dy * d);
        if (cx === EXIT_TILE.x && cy === EXIT_TILE.y) {
          return { type: "exit", obj: null };
        }
        if (cy >= 0 && cy < MAP_H && cx >= 0 && cx < MAP_W) {
          if (GRID[cy][cx] === "D") {
            const lockRoom = PINTU[`${cx},${cy}`];
            if (lockRoom && this.graph.isLocked(lockRoom, this.invNames())) {
              return { type: "door", obj: lockRoom };
            }
          }
          if (this.isSolid(cx, cy)) break;
        }
      }
      return null;
    }

    interact() {
      const target = this.getLookTarget();
      if (!target) {
        this.showMessage("Tidak ada objek yang bisa diinteraksi di depanmu.", 2);
        return;
      }

      if (target.type === "item") {
        const it = target.obj;
        if (!it.bisaDiambil) {
          this.showMessage(`${it.nama}: ${it.deskripsi}`, 3.5);
          return;
        }
        if (it.syarat && !this.invNames().includes(it.syarat)) {
          this.sound.locked();
          this.showMessage(`Belum bisa diambil! Kamu butuh ${it.syarat} untuk mengambil ${it.nama}.`, 5);
          this.perbaruiHint("butuh_syarat", it);
          return;
        }
        it.taken = true;
        this.inventaris.push(it);
        this.sound.pickup();
        this.riwayat.tambah(`Mengambil ${it.nama} di ${this.ruanganSekarang}.`);
        this.perbaruiHint("ambil", it.nama);
        this.showMessage(`Kamu mengambil ${it.nama}! — ${it.deskripsi}`, 6);
        this.updateHUD();
      } else if (target.type === "door") {
        this.sound.locked();
        this.riwayat.tambah(`Mencoba masuk ke ${target.obj}, tetapi pintu masih terkunci.`);
        this.perbaruiHint("terkunci", target.obj);
        this.showMessage(HINT_TERKUNCI[target.obj] || `Pintu ${target.obj} terkunci!`, 6);
      } else if (target.type === "exit") {
        this.openKeypad();
      }
    }

    // ---------- MODALS & UI ----------
    updateTitleButtons() {
      if (this.hasStarted && !this.won) {
        this.elBtnStart.textContent = "[ LANJUTKAN GAME ]";
        this.elBtnNewGame.classList.remove("hidden");
      } else {
        this.elBtnStart.textContent = "[ KLIK UNTUK MULAI ]";
        this.elBtnNewGame.classList.add("hidden");
      }
    }

    clearIntroTimers() {
      for (const id of this.introTimers) clearTimeout(id);
      this.introTimers = [];
    }

    playIntro() {
      this.sound.init();
      this.clearIntroTimers();
      this.setModal("intro");
      this.elIntroText.innerHTML = `<span class="intro-cursor"></span>`;
      this.elBtnIntroContinue.classList.add("hidden");
      this.elBtnIntroSkip.classList.remove("hidden");

      // Fase 1: Logo ASCII berkedip merah & kuning (seperti animasi_judul di fps_game.py)
      for (let i = 0; i < 6; i++) {
        this.introTimers.push(
          setTimeout(() => {
            this.elIntroLogo.classList.toggle("blink-red", i % 2 === 0);
            this.elIntroLogo.classList.toggle("blink-gold", i % 2 === 1);
            this.sound.tone(i % 2 === 0 ? 180 : 220, 0.04, "square", 0.025);
          }, i * 230)
        );
      }

      // Fase 2: Efek mesin tik
      const fullText =
        "Anda terbangun di sebuah kamar...\n" +
        "Pintu rumah terkunci rapat dari luar.\n" +
        "Nyalakan senter, cari petunjuk, dan temukan jalan keluar.";
      const startDelay = 6 * 230 + 180;
      let shown = "";

      for (let idx = 0; idx < fullText.length; idx++) {
        this.introTimers.push(
          setTimeout(() => {
            shown += fullText[idx];
            this.elIntroText.innerHTML = `${shown}<span class="intro-cursor"></span>`;
            if (fullText[idx] !== " " && fullText[idx] !== "\n" && idx % 2 === 0) {
              this.sound.tone(520 + Math.random() * 140, 0.018, "square", 0.015);
            }
            if (idx === fullText.length - 1) {
              this.elBtnIntroContinue.classList.remove("hidden");
              this.elBtnIntroSkip.classList.add("hidden");
            }
          }, startDelay + idx * 32)
        );
      }
    }

    finishIntroAndStart() {
      this.clearIntroTimers();
      this.hasStarted = true;
      this.yaw = Math.PI;
      this.pitch = 0;
      this.updateTitleButtons();
      this.lockAndPlay();
    }

    setModal(name) {
      this.activeModal = name;
      this.elTitle.classList.toggle("hidden", name !== "title");
      this.elIntro.classList.toggle("hidden", name !== "intro");
      this.elPause.classList.toggle("hidden", name !== "pause");
      this.elInfo.classList.toggle("hidden", name !== "info");
      this.elKeypad.classList.toggle("hidden", name !== "keypad");
      this.elWin.classList.toggle("hidden", name !== "win");

      const inGame = name === null;
      this.elHudTop.classList.toggle("hidden", !inGame);
      this.elHudBottom.classList.toggle("hidden", !inGame);
      this.elCrosshair.classList.toggle("hidden", !inGame);
      if (!inGame) {
        this.elPrompt.classList.add("hidden");
        if (document.pointerLockElement === this.canvas) {
          document.exitPointerLock();
        }
      }
    }

    lockAndPlay() {
      this.sound.init();
      this.setModal(null);
      try {
        this.canvas.requestPointerLock();
      } catch (_) {}
    }

    openInfo(kind) {
      this.setModal("info");
      if (kind === "inventory") {
        this.elInfoTitle.textContent = `// INVENTARIS (${this.inventaris.length}/6)`;
        if (!this.inventaris.length) {
          this.elInfoBody.innerHTML = `<p class="sub-hint">Inventaris masih kosong. Jelajahi ruangan dan tekan E pada objek emas yang berkilau.</p>`;
        } else {
          this.elInfoBody.innerHTML =
            `<ul class="info-list">` +
            this.inventaris
              .map((it) => `<li class="info-item"><b>${it.nama}</b><br/><span>${it.deskripsi}</span></li>`)
              .join("") +
            `</ul>`;
        }
      } else if (kind === "hint") {
        this.elInfoTitle.textContent = "// ANTREAN HINT (QUEUE)";
        const hints = this.hintQueue.toArray();
        this.elInfoBody.innerHTML =
          `<ul class="info-list">` +
          hints.map((h, i) => `<li class="info-item"><b>#${i + 1}</b> ${h}</li>`).join("") +
          `</ul>`;
      } else if (kind === "riwayat") {
        this.elInfoTitle.textContent = `// JURNAL RIWAYAT (LINKED LIST — ${this.riwayat.length} entri)`;
        const logs = this.riwayat.keArray();
        this.elInfoBody.innerHTML =
          `<ul class="info-list">` +
          logs.map((l, i) => `<li class="info-item"><b>${i + 1}.</b> ${l}</li>`).join("") +
          `</ul>`;
      } else if (kind === "bfs") {
        this.elInfoTitle.textContent = "// CARI JALUR TERPENDEK (GRAPH BFS)";
        const targets = [...this.dikunjungi].filter((r) => r !== this.ruanganSekarang);
        if (!targets.length) {
          this.elInfoBody.innerHTML = `<p class="sub-hint">Belum ada ruangan lain yang dikunjungi.</p>`;
          return;
        }
        this.elInfoBody.innerHTML =
          `<p style="margin-bottom:10px">Dari <b>${this.ruanganSekarang}</b> ke:</p>` +
          `<div>${targets.map((r) => `<button class="bfs-btn" data-dest="${r}">${r}</button>`).join("")}</div>` +
          `<div id="bfs-out"></div>`;
        this.elInfoBody.querySelectorAll(".bfs-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const dest = btn.dataset.dest;
            const path = this.graph.bfs(this.ruanganSekarang, dest, this.invNames(), this.dikunjungi);
            const out = document.getElementById("bfs-out");
            if (path) {
              out.className = "bfs-result";
              out.textContent = `Jalur BFS (${path.length - 1} langkah): ${path.join(" -> ")}`;
            } else {
              out.className = "bfs-result";
              out.style.borderColor = "#ff595e";
              out.style.color = "#ff595e";
              out.textContent = "Jalur tidak ditemukan.";
            }
          });
        });
      }
    }

    openKeypad() {
      this.keypadCode = "";
      this.elKeypadDisplay.textContent = "------";
      this.elKeypadStatus.textContent = "Masukkan 6 digit kode pintu keluar (bisa ketik angka di keyboard).";
      this.elKeypadStatus.style.color = "";
      this.setModal("keypad");
    }

    pressKeypad(key) {
      if (key === "CLR") {
        this.keypadCode = "";
        this.sound.click();
      } else if (key === "OK") {
        this.submitKeypad();
        return;
      } else if (/^\d$/.test(key) && this.keypadCode.length < 6) {
        this.keypadCode += key;
        this.sound.keypad(key);
      }
      this.elKeypadDisplay.textContent = this.keypadCode.padEnd(6, "-");
    }

    submitKeypad() {
      if (this.keypadCode.length !== 6) {
        this.sound.locked();
        this.elKeypadStatus.textContent = "Kode harus 6 digit angka!";
        this.elKeypadStatus.style.color = "#ff595e";
        return;
      }
      const inv = this.invNames();
      const res = this.graph.canEnter("Keluar", inv, this.keypadCode);
      if (res.ok) {
        this.won = true;
        this.sound.win();
        this.riwayat.tambah("Berhasil membuka Pintu Utama Ruang Tamu dan melarikan diri!");
        this.showVictory();
      } else {
        this.sound.locked();
        this.elKeypadStatus.textContent = res.reason;
        this.elKeypadStatus.style.color = "#ff595e";
        if (!inv.includes("Nota 1") || !inv.includes("Nota 2")) {
          this.riwayat.tambah("Memeriksa Pintu Utama Ruang Tamu, tetapi syarat nota belum lengkap.");
          this.perbaruiHint("nota_kurang");
        } else {
          this.riwayat.tambah("Gagal membuka Pintu Utama Ruang Tamu (kode salah).");
          this.perbaruiHint("kode_salah");
        }
        this.keypadCode = "";
        this.elKeypadDisplay.textContent = "------";
      }
    }

    showVictory() {
      const m = String(Math.floor(this.elapsedSec / 60)).padStart(2, "0");
      const s = String(Math.floor(this.elapsedSec % 60)).padStart(2, "0");
      this.elWinStats.textContent = `Waktu: ${m}:${s}  |  Ruangan dikunjungi: ${this.dikunjungi.size}/10  |  Item: ${this.inventaris.length}/6`;
      const logs = this.riwayat.keArray();
      this.elWinJournal.innerHTML =
        `<div style="color:#6ce5ff;margin-bottom:6px">// JURNAL PERJALANAN (${logs.length} langkah)</div>` +
        logs.map((l, i) => `<div>${i + 1}. ${l}</div>`).join("");
      this.setModal("win");
    }

    updateHUD() {
      this.elRoom.textContent = this.ruanganSekarang;
      this.elLight.textContent = this.flashlight ? "ON [SPACE]" : "OFF [SPACE]";
      this.elLight.classList.toggle("off", !this.flashlight);
      this.elItems.textContent = `${this.inventaris.length}/6`;
      this.elAudio.textContent = this.sound.muted ? "OFF [V]" : "ON [V]";
      this.elAudio.classList.toggle("off", this.sound.muted);
    }

    // ---------- INPUT EVENTS ----------
    bindEvents() {
      window.addEventListener("resize", () => this.resize());

      // Sensitivity sliders
      const syncSens = (val) => {
        this.sensitivity = parseFloat(val);
        document.getElementById("sens-slider").value = val;
        document.getElementById("pause-sens").value = val;
        document.getElementById("sens-val").textContent = `${this.sensitivity.toFixed(1)}x`;
        document.getElementById("pause-sens-val").textContent = `${this.sensitivity.toFixed(1)}x`;
      };
      document.getElementById("sens-slider").addEventListener("input", (e) => syncSens(e.target.value));
      document.getElementById("pause-sens").addEventListener("input", (e) => syncSens(e.target.value));

      // Buttons
      this.elBtnStart.addEventListener("click", () => {
        if (this.hasStarted && !this.won) {
          this.lockAndPlay();
        } else {
          this.playIntro();
        }
      });
      this.elBtnNewGame.addEventListener("click", () => {
        this.resetGame();
        this.playIntro();
      });
      this.elBtnIntroContinue.addEventListener("click", () => this.finishIntroAndStart());
      this.elBtnIntroSkip.addEventListener("click", () => this.finishIntroAndStart());
      document.getElementById("btn-resume").addEventListener("click", () => this.lockAndPlay());
      document.getElementById("btn-restart").addEventListener("click", () => {
        this.resetGame();
        this.playIntro();
      });
      document.getElementById("btn-to-menu").addEventListener("click", () => {
        this.updateTitleButtons();
        this.setModal("title");
      });
      document.getElementById("btn-play-again").addEventListener("click", () => {
        this.resetGame();
        this.playIntro();
      });
      document.getElementById("btn-close-info").addEventListener("click", () => this.lockAndPlay());
      document.getElementById("btn-keypad-cancel").addEventListener("click", () => this.lockAndPlay());

      document.querySelectorAll(".kp-btn").forEach((btn) => {
        btn.addEventListener("click", () => this.pressKeypad(btn.dataset.key));
      });

      // Click canvas to re-lock pointer
      this.canvas.addEventListener("click", () => {
        if (this.activeModal === null && document.pointerLockElement !== this.canvas) {
          try {
            this.canvas.requestPointerLock();
          } catch (_) {}
        }
      });

      // Pointer lock change -> pause if user pressed ESC
      document.addEventListener("pointerlockchange", () => {
        if (document.pointerLockElement !== this.canvas && this.activeModal === null && !this.won) {
          this.keys.clear();
          this.setModal("pause");
        }
      });

      // Mouse look (Pointer Lock + drag fallback)
      this.dragging = false;
      this.canvas.addEventListener("mousedown", () => {
        if (this.activeModal === null) this.dragging = true;
      });
      window.addEventListener("mouseup", () => {
        this.dragging = false;
      });
      document.addEventListener("mousemove", (e) => {
        if (this.activeModal !== null) return;
        const locked = document.pointerLockElement === this.canvas;
        if (!locked && !this.dragging) return;
        const speed = 0.0024 * this.sensitivity;
        this.yaw += e.movementX * speed;
        this.pitch = Math.max(-0.55, Math.min(0.55, this.pitch - e.movementY * speed * 0.75));
      });

      // Keyboard
      window.addEventListener("keydown", (e) => {
        const code = e.code;

        if (this.activeModal === "keypad") {
          if (e.key >= "0" && e.key <= "9") this.pressKeypad(e.key);
          else if (e.key === "Backspace") {
            this.keypadCode = this.keypadCode.slice(0, -1);
            this.elKeypadDisplay.textContent = this.keypadCode.padEnd(6, "-");
          } else if (e.key === "Enter") this.submitKeypad();
          else if (e.key === "Escape") this.lockAndPlay();
          return;
        }

        if (this.activeModal === "intro") {
          if (code === "Enter" || code === "Space" || code === "Escape") {
            e.preventDefault();
            this.finishIntroAndStart();
          }
          return;
        }

        if (this.activeModal === "info") {
          if (["Escape", "KeyI", "KeyH", "KeyR", "KeyB"].includes(code)) {
            this.lockAndPlay();
          }
          return;
        }

        if (this.activeModal !== null) return;

        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
          e.preventDefault();
        }
        this.keys.add(code);

        if (code === "KeyE") this.interact();
        else if (code === "Space" || code === "KeyF") {
          this.flashlight = !this.flashlight;
          this.sound.click();
          this.updateHUD();
        } else if (code === "KeyM") {
          this.minimap = !this.minimap;
        } else if (code === "KeyV") {
          this.sound.toggleMute();
          this.updateHUD();
        } else if (code === "KeyI") this.openInfo("inventory");
        else if (code === "KeyH") this.openInfo("hint");
        else if (code === "KeyR") this.openInfo("riwayat");
        else if (code === "KeyB") this.openInfo("bfs");
      });

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Dense HALDANE-4 style character grid
      this.cellH = w < 900 ? 12 : 13;
      this.cellW = Math.round(this.cellH * 0.6);
      this.cols = Math.max(70, Math.floor(w / this.cellW));
      this.rows = Math.max(30, Math.floor(h / this.cellH));

      this.ctx.font = `${this.cellH - 1}px 'Cascadia Mono', 'JetBrains Mono', 'Consolas', monospace`;
      this.ctx.textBaseline = "top";
    }

    // ---------- UPDATE LOOP ----------
    update(dt, now) {
      if (this.activeModal === "title" || this.activeModal === "intro") {
        // Live slow camera pan behind title/intro screen
        this.yaw = Math.PI + Math.sin(now * 0.00035) * 0.45;
        return;
      }
      if (this.activeModal !== null) return;

      this.elapsedSec += dt;
      const m = String(Math.floor(this.elapsedSec / 60)).padStart(2, "0");
      const s = String(Math.floor(this.elapsedSec % 60)).padStart(2, "0");
      this.elTimer.textContent = `${m}:${s}`;

      if (this.msgText && now > this.msgUntil) {
        this.msgText = "";
        this.elMsg.textContent = "";
      }

      // Keyboard fallback camera rotation
      const rotSpeed = 2.1 * dt;
      if (this.keys.has("ArrowLeft")) this.yaw -= rotSpeed;
      if (this.keys.has("ArrowRight")) this.yaw += rotSpeed;
      if (this.keys.has("ArrowUp")) this.pitch = Math.min(0.55, this.pitch + 1.1 * dt);
      if (this.keys.has("ArrowDown")) this.pitch = Math.max(-0.55, this.pitch - 1.1 * dt);

      // Movement (WASD = forward/back + strafe)
      const dx = Math.cos(this.yaw);
      const dy = Math.sin(this.yaw);
      let mx = 0;
      let my = 0;
      if (this.keys.has("KeyW")) { mx += dx; my += dy; }
      if (this.keys.has("KeyS")) { mx -= dx; my -= dy; }
      if (this.keys.has("KeyD")) { mx -= dy; my += dx; }
      if (this.keys.has("KeyA")) { mx += dy; my -= dx; }

      const len = Math.hypot(mx, my);
      if (len > 0.001) {
        const moveSpeed = 3.4 * dt;
        mx = (mx / len) * moveSpeed;
        my = (my / len) * moveSpeed;

        const margin = 0.22;
        const nx = this.x + mx;
        const ny = this.y + my;
        if (!this.isSolid(Math.floor(nx + Math.sign(mx) * margin), Math.floor(this.y))) {
          this.x = nx;
        }
        if (!this.isSolid(Math.floor(this.x), Math.floor(ny + Math.sign(my) * margin))) {
          this.y = ny;
        }
        this.checkRoomChange();

        // Head-bob & footsteps
        this.bobPhase += dt * 9.5;
        this.bobAmp = Math.min(1, this.bobAmp + dt * 6);
        this.sound.stepAccum += dt;
        if (this.sound.stepAccum > 0.44) {
          this.sound.stepAccum = 0;
          this.sound.footstep();
        }
      } else {
        this.bobAmp = Math.max(0, this.bobAmp - dt * 6);
      }

      // Update center interaction prompt
      const target = this.getLookTarget();
      if (target) {
        this.elPrompt.classList.remove("hidden");
        if (target.type === "item") {
          this.elPrompt.textContent = target.obj.bisaDiambil
            ? `[E] Ambil ${target.obj.nama}`
            : `[E] Periksa ${target.obj.nama}`;
        } else if (target.type === "door") {
          this.elPrompt.textContent = `[E] Periksa Pintu ${target.obj} [TERKUNCI]`;
        } else if (target.type === "exit") {
          this.elPrompt.textContent = `[E] Masukkan Kode Pintu Utama`;
        }
      } else {
        this.elPrompt.classList.add("hidden");
      }
    }

    // ---------- RAYCASTING + HALDANE-4 ASCII SHADER ----------
    castRay(rdx, rdy) {
      let mx = Math.floor(this.x);
      let my = Math.floor(this.y);
      const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx);
      const ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy);

      let sx, sy, sdx, sdy;
      if (rdx < 0) {
        sx = -1;
        sdx = (this.x - mx) * ddx;
      } else {
        sx = 1;
        sdx = (mx + 1 - this.x) * ddx;
      }
      if (rdy < 0) {
        sy = -1;
        sdy = (this.y - my) * ddy;
      } else {
        sy = 1;
        sdy = (my + 1 - this.y) * ddy;
      }

      let side = 0;
      for (let i = 0; i < 64; i++) {
        if (sdx < sdy) {
          sdx += ddx;
          mx += sx;
          side = 0;
        } else {
          sdy += ddy;
          my += sy;
          side = 1;
        }
        if (this.isSolid(mx, my)) break;
      }
      const dist = Math.max(0.06, side === 0 ? sdx - ddx : sdy - ddy);
      const wallX = (side === 0 ? this.y + dist * rdy : this.x + dist * rdx) % 1;
      const wx = wallX < 0 ? wallX + 1 : wallX;
      const tile = mx >= 0 && mx < MAP_W && my >= 0 && my < MAP_H ? GRID[my][mx] : "#";
      return { dist, side, tile, wx };
    }

    // Lighting model: flashlight spotlight cone + distance fog + subtle flicker
    calcLight(nx, ny, dist, flicker) {
      const radial = Math.hypot(nx * 1.35, ny * 1.15);
      const ambient = 0.085 / (1 + dist * 0.25);
      if (!this.flashlight) return ambient;
      const cone = Math.max(0, 1 - radial * 1.12);
      const spot = Math.pow(cone, 1.8) * (1.28 / (1 + dist * dist * 0.055)) * flicker;
      return Math.min(1, ambient + spot);
    }

    render(now) {
      const t = now * 0.001;
      const W = this.cols;
      const H = this.rows;
      const ctx = this.ctx;

      // Clear background
      ctx.fillStyle = "#04080b";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      const dx = Math.cos(this.yaw);
      const dy = Math.sin(this.yaw);
      const fov = 0.68;
      const px = -dy * fov;
      const py = dx * fov;

      const bobY = Math.sin(this.bobPhase) * 0.018 * this.bobAmp;
      const horizon = Math.floor(H * (0.5 + this.pitch * 0.45 + bobY));
      const flicker = 0.96 + 0.04 * Math.sin(t * 23.0) * Math.sin(t * 7.3);

      // Character & color buffers
      const chars = new Array(W * H).fill(" ");
      const lumBuf = new Float32Array(W * H);
      const tintBuf = new Uint8Array(W * H); // 0=cold cyan/grey, 1=red door, 2=green exit, 3=gold item, 4=tv static
      const zbuf = new Float32Array(W);

      // 1. Floor & Ceiling (procedural grid/grain shading with flashlight)
      for (let y = 0; y < H; y++) {
        const dyRow = y - horizon;
        if (dyRow === 0) continue;
        const isFloor = dyRow > 0;
        const rowDist = (0.5 * H) / Math.abs(dyRow);
        if (rowDist > 16) continue;

        const ny = (y / H) * 2 - 1;
        const stepX = (rowDist * 2 * px) / W;
        const stepY = (rowDist * 2 * py) / W;
        let fx = this.x + rowDist * (dx - px);
        let fy = this.y + rowDist * (dy - py);

        for (let x = 0; x < W; x++) {
          const nx = (x / W) * 2 - 1;
          const light = this.calcLight(nx, ny, rowDist, flicker);
          if (light > 0.03) {
            const tilePat = ((Math.floor(fx * 2) + Math.floor(fy * 2)) & 1) ? 0.85 : 1.0;
            const seam = Math.abs((fx % 1) - 0.5) > 0.46 || Math.abs((fy % 1) - 0.5) > 0.46 ? 0.65 : 1.0;
            const val = light * (isFloor ? 0.78 : 0.48) * tilePat * seam;
            const idx = Math.min(RAMP_LEN - 1, Math.floor(val * (RAMP_LEN - 1)));
            if (idx > 0) {
              const p = y * W + x;
              chars[p] = RAMP[idx];
              lumBuf[p] = val;
            }
          }
          fx += stepX;
          fy += stepY;
        }
      }

      // 2. Walls, Locked Doors, Exit Door
      for (let x = 0; x < W; x++) {
        const camX = (2 * x) / W - 1;
        const { dist, side, tile, wx } = this.castRay(dx + px * camX, dy + py * camX);
        zbuf[x] = dist;

        const wallH = Math.floor(H / dist);
        const top = Math.max(0, horizon - Math.floor(wallH / 2));
        const bot = Math.min(H - 1, horizon + Math.floor(wallH / 2));
        const nx = (x / W) * 2 - 1;
        const sideShade = side === 1 ? 0.78 : 1.0;

        for (let y = top; y <= bot; y++) {
          const p = y * W + x;
          const wy = (y - (horizon - wallH / 2)) / Math.max(1, wallH);
          const ny = (y / H) * 2 - 1;
          let light = this.calcLight(nx, ny, dist, flicker) * sideShade;

          if (tile === "D") {
            // Locked door: metallic bars + glowing crimson lock LED
            const frame = wx < 0.08 || wx > 0.92 || wy < 0.06 || wy > 0.94;
            const led = wx > 0.72 && wx < 0.84 && wy > 0.46 && wy < 0.54;
            const pulse = 0.55 + 0.45 * Math.sin(t * 4.5);
            light = Math.max(light, led ? 0.95 * pulse : 0.16 / (1 + dist * 0.2));
            chars[p] = led ? "@" : frame ? "|" : (Math.floor(wy * 8) % 2 === 0 ? "=" : "#");
            lumBuf[p] = Math.min(1, light);
            tintBuf[p] = 1;
          } else if (tile === "X") {
            // Exit door: green glowing panel + EXIT sign
            const frame = wx < 0.08 || wx > 0.92 || wy < 0.06 || wy > 0.94;
            const pulse = 0.65 + 0.35 * Math.sin(t * 3.0);
            light = Math.max(light, 0.28 * pulse / (1 + dist * 0.15));
            let ch = frame ? "|" : ((Math.floor(wy * 10) % 2 === 0) ? "#" : "=");
            if (wy > 0.14 && wy < 0.24 && wx > 0.2 && wx < 0.8 && Math.floor(t * 2) % 2 === 0) {
              const label = "EXIT";
              ch = label[Math.min(3, Math.floor(((wx - 0.2) / 0.6) * 4))];
              light = 1.0;
            }
            chars[p] = ch;
            lumBuf[p] = Math.min(1, light);
            tintBuf[p] = 2;
          } else {
            // Architectural wall panel & subtle grain texture
            const edge = wx < 0.025 || wx > 0.975;
            const trim = wy < 0.06 || wy > 0.94;
            const panel = ((Math.floor(wx * 4) + Math.floor(wy * 4)) & 1) ? 0.92 : 1.0;
            const grain = 0.92 + 0.08 * Math.sin(wx * 31 + wy * 17);
            const val = Math.min(1, light * panel * grain * (trim ? 0.72 : 1.0));
            const idx = Math.min(RAMP_LEN - 1, Math.floor(val * (RAMP_LEN - 1)));
            chars[p] = edge && dist < 6 && val > 0.12 ? "|" : RAMP[idx];
            lumBuf[p] = val;
            tintBuf[p] = 0;
          }
        }
      }

      // 3. 3D Billboard Sprites (Items & Props)
      const invDet = 1.0 / (px * dy - dx * py);
      const sprites = [];
      for (const it of this.worldItems) {
        if (it.taken) continue;
        const sx = it.x - this.x;
        const sy = it.y - this.y;
        const tx = invDet * (dy * sx - dx * sy);
        const ty = invDet * (-py * sx + px * sy);
        if (ty > 0.22) sprites.push({ ty, tx, it });
      }
      sprites.sort((a, b) => b.ty - a.ty);

      for (const { ty, tx, it } of sprites) {
        const sxc = Math.floor((W / 2) * (1 + tx / ty));
        const floorY = horizon + Math.floor(H / (2 * ty));
        const scale = it.bisaDiambil ? 0.42 : 0.62;
        const sprH = Math.max(4, Math.floor((H / ty) * scale));
        const sprW = Math.max(4, Math.floor(sprH * 1.4));
        const hover = it.bisaDiambil ? Math.floor(Math.sin(t * 3.5 + it.x) * (sprH * 0.08)) : 0;
        const topY = floorY - sprH - hover;

        const artH = it.art.length;
        const artW = it.art[0].length;
        const glow = 0.65 + 0.35 * Math.sin(t * 4.5 + it.y);

        for (let sx = -Math.floor(sprW / 2); sx <= Math.floor(sprW / 2); sx++) {
          const cx = sxc + sx;
          if (cx < 0 || cx >= W || ty >= zbuf[cx]) continue;
          const u = (sx + sprW / 2) / Math.max(1, sprW);
          const ax = Math.min(artW - 1, Math.floor(u * artW));

          for (let sy = 0; sy < sprH; sy++) {
            const cy = topY + sy;
            if (cy < 0 || cy >= H) continue;
            const v = sy / Math.max(1, sprH);
            const ay = Math.min(artH - 1, Math.floor(v * artH));
            let c = it.art[ay][ax];
            if (c === " ") continue;

            const p = cy * W + cx;
            if (it.isTV) {
              // Flickering CRT TV static in Ruang Keluarga!
              const staticChars = "#%*+=:. ";
              c = ay === 1 || ay === 2 ? staticChars[Math.floor(Math.random() * staticChars.length)] : c;
              chars[p] = c;
              lumBuf[p] = Math.min(1, 0.45 + 0.5 * Math.random());
              tintBuf[p] = 4;
            } else {
              chars[p] = c;
              const baseLum = it.bisaDiambil ? Math.max(0.45 * glow, this.calcLight(0, 0, ty, flicker)) : this.calcLight(0, 0, ty, flicker);
              lumBuf[p] = Math.min(1, baseLum);
              tintBuf[p] = it.bisaDiambil ? 3 : 0;
            }
          }
        }

        // Floating item name label when close
        if (it.bisaDiambil && ty < 4.5 && sxc >= 0 && sxc < W && ty < zbuf[sxc]) {
          const ly = Math.max(1, topY - 1);
          const label = `[${it.nama}]`;
          const startX = sxc - Math.floor(label.length / 2);
          for (let i = 0; i < label.length; i++) {
            const cx = startX + i;
            if (cx >= 0 && cx < W) {
              const p = ly * W + cx;
              chars[p] = label[i];
              lumBuf[p] = 1.0;
              tintBuf[p] = 3;
            }
          }
        }
      }

      // 4. Minimap (top-right, fog-of-war)
      if (this.minimap && W >= MAP_W + 4 && H >= MAP_H + 6) {
        const ox = W - MAP_W - 2;
        const oy = 3;
        const inv = this.invNames();
        for (let my = 0; my < MAP_H; my++) {
          for (let mx = 0; mx < MAP_W; mx++) {
            let visible = false;
            for (let a = -1; a <= 1 && !visible; a++) {
              for (let b = -1; b <= 1 && !visible; b++) {
                if (this.dikunjungi.has(ruanganDi(mx + a, my + b))) visible = true;
              }
            }
            const p = (oy + my) * W + (ox + mx);
            if (!visible) {
              chars[p] = " ";
              lumBuf[p] = 0;
              continue;
            }
            const tTile = GRID[my][mx];
            if (tTile === "#") {
              chars[p] = "#";
              lumBuf[p] = 0.45;
              tintBuf[p] = 0;
            } else if (tTile === "D") {
              const lockRoom = PINTU[`${mx},${my}`];
              const locked = lockRoom && this.graph.isLocked(lockRoom, inv);
              chars[p] = locked ? "D" : ".";
              lumBuf[p] = locked ? 0.95 : 0.25;
              tintBuf[p] = locked ? 1 : 0;
            } else if (tTile === "X") {
              chars[p] = "X";
              lumBuf[p] = 1.0;
              tintBuf[p] = 2;
            } else {
              chars[p] = ".";
              lumBuf[p] = 0.2;
              tintBuf[p] = 0;
            }
          }
        }
        // Items on minimap
        for (const it of this.worldItems) {
          if (!it.taken && it.bisaDiambil && this.dikunjungi.has(it.ruangan)) {
            const p = (oy + Math.floor(it.y)) * W + (ox + Math.floor(it.x));
            chars[p] = "*";
            lumBuf[p] = 1.0;
            tintBuf[p] = 3;
          }
        }
        // Player arrow on minimap
        const arrows = [">", "v", "<", "^"];
        const dirIdx = ((Math.round(this.yaw / (Math.PI / 2)) % 4) + 4) % 4;
        const pp = (oy + Math.floor(this.y)) * W + (ox + Math.floor(this.x));
        chars[pp] = arrows[dirIdx];
        lumBuf[pp] = 1.0;
        tintBuf[pp] = 4;
      }

      // 5. Draw ASCII buffer to canvas (quantized color buckets for high FPS)
      const cw = this.cellW;
      const ch = this.cellH;
      let lastColor = "";

      for (let y = 0; y < H; y++) {
        const pyRow = y * ch;
        const rowOff = y * W;
        for (let x = 0; x < W; x++) {
          const p = rowOff + x;
          const c = chars[p];
          if (c === " ") continue;
          const lum = lumBuf[p];
          if (lum < 0.02) continue;

          const q = Math.min(10, Math.floor(lum * 10));
          const tint = tintBuf[p];
          let color;
          if (tint === 0) {
            // Cold HALDANE-4 ice-cyan / phosphor grey
            const r = Math.floor(22 + q * 16);
            const g = Math.floor(38 + q * 20);
            const b = Math.floor(46 + q * 21);
            color = `rgb(${r},${g},${b})`;
          } else if (tint === 1) {
            color = `rgb(${Math.floor(80 + q * 17)},${Math.floor(15 + q * 5)},${Math.floor(20 + q * 5)})`;
          } else if (tint === 2) {
            color = `rgb(${Math.floor(20 + q * 6)},${Math.floor(95 + q * 16)},${Math.floor(55 + q * 10)})`;
          } else if (tint === 3) {
            color = `rgb(${Math.floor(110 + q * 14)},${Math.floor(85 + q * 12)},${Math.floor(20 + q * 6)})`;
          } else {
            color = `rgb(${Math.floor(85 + q * 17)},${Math.floor(185 + q * 7)},255)`;
          }

          if (color !== lastColor) {
            ctx.fillStyle = color;
            lastColor = color;
          }
          ctx.fillText(c, x * cw, pyRow);
        }
      }
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt, now);
      this.render(now);
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.__game = new EscapeRoomFPS();
  });
})();
