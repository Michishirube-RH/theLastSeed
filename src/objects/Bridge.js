import Phaser from 'phaser';
import { DEPTH, COLORS, ART_SCALE } from '../config.js';

/**
 * Bridge — jembatan hasil pengorbanan.
 *
 * Visual: papan kayu (kayu3) + tali (tali3) yang direntangkan, dengan garis
 * warna tunas yang dikorbankan di atasnya.
 *
 * CATATAN WARNA: tint di Phaser bersifat MULTIPLIKASI. Men-tint kayu cokelat
 * dengan hijau menghasilkan hijau gelap yang tenggelam di atas jurang hitam.
 * Karena itu papan dibiarkan warna kayu asli (tetap terang & terbaca), dan
 * identitas tunas ditandai oleh garis/rail berwarna di atas jembatan.
 *
 * Permukaan pijak tepat di `y` (sama dengan permukaan tanah),
 * supaya pemain tidak tersandung saat menyeberang.
 */
export default class Bridge extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x1  tepi kiri jurang
   * @param {number} x2  tepi kanan jurang
   * @param {number} y   permukaan pijak jembatan (= permukaan tanah)
   * @param {'A'|'B'} kind
   */
  constructor(scene, x1, x2, y, kind) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(DEPTH.bridge);

    this.x1 = x1;
    this.x2 = x2;
    // PENTING: jangan pakai `this.y` — itu properti posisi Container dan akan
    // menggeser seluruh isi container. Simpan di nama lain.
    this.bridgeY = y;
    const width = x2 - x1;

    const accent = kind === 'A' ? COLORS.tunasA : COLORS.tunasB;
    const accentDark = kind === 'A' ? COLORS.tunasALeaf : COLORS.tunasBLeaf;

    // --- Papan kayu, di-tile tepat selebar jurang ---
    const plankKey = scene.textures.exists('c_kayu3') ? 'c_kayu3' : null;
    let plankW = 68;
    if (plankKey) {
      plankW = scene.textures.get(plankKey).getSourceImage().width * ART_SCALE;
    }

    // Jumlah papan dibulatkan, lalu tiap papan direntangkan sedikit
    // supaya totalnya PERSIS selebar jurang (tidak meluber).
    const count = Math.max(1, Math.round(width / plankW));
    const eachW = width / count;

    for (let i = 0; i < count; i++) {
      const px = x1 + eachW * i;
      let plank;
      if (plankKey) {
        plank = scene.add.image(px, y + 2, plankKey).setOrigin(0, 0).setScale(ART_SCALE);
        // Sesuaikan lebar agar pas (skala X saja).
        plank.scaleX = (eachW / plank.width) * 1;
      } else {
        plank = scene.add
          .rectangle(px, y + 2, eachW - 2, 14, 0x8f563b)
          .setOrigin(0, 0);
      }
      this.add(plank);
    }

    // --- Rail berwarna di permukaan pijak (penanda tunas) ---
    // Diletakkan TEPAT di y supaya garisnya = permukaan yang diinjak,
    // sehingga kaki pemain terlihat berdiri di atasnya.
    const railY = y;
    const rail = scene.add.rectangle(x1, railY, width, 5, accent).setOrigin(0, 0.5);
    this.add(rail);

    const railHi = scene.add.rectangle(x1, railY - 2, width, 2, 0xffffff, 0.45).setOrigin(0, 0.5);
    this.add(railHi);

    // Tiang penyangga di kedua ujung.
    for (const px of [x1 + 4, x2 - 4]) {
      const post = scene.add.rectangle(px, railY, 4, 30, accentDark).setOrigin(0.5, 0);
      this.add(post);
    }

    // Tali di kedua ujung (kalau ada).
    if (scene.textures.exists('c_tali3')) {
      const left = scene.add
        .image(x1 + 14, y + 2, 'c_tali3')
        .setOrigin(0.5, 0)
        .setScale(ART_SCALE);
      const right = scene.add
        .image(x2 - 14, y + 2, 'c_tali3')
        .setOrigin(0.5, 0)
        .setScale(ART_SCALE);
      this.add(left, right);
    }

    // --- Body statis untuk dipijak ---
    // Pusat body 8px di bawah permukaan, tinggi 16px => atas body = y.
    this.zone = scene.add.zone((x1 + x2) / 2, y + 8, width, 16).setOrigin(0.5, 0.5);
    scene.physics.add.existing(this.zone, true);
    this.zone.body.updateFromGameObject();
  }

  /** Animasi muncul: elemen tumbuh dari kiri ke kanan. */
  playBuild(onDone) {
    const targets = this.list;
    targets.forEach((child) => {
      if (child.setAlpha) child.setAlpha(0);
    });
    this.scene.tweens.add({
      targets,
      alpha: 1,
      duration: 420,
      delay: this.scene.tweens.stagger(35),
      ease: 'Quad.easeOut',
      onComplete: () => onDone && onDone(),
    });
  }

  /** Hancurkan body & visual. */
  destroyBridge() {
    if (this.zone) {
      this.zone.body && this.scene.physics.world.remove(this.zone.body);
      this.zone.destroy();
      this.zone = null;
    }
    this.destroy();
  }
}
