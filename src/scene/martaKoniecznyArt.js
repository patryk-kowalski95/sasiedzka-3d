import * as THREE from 'three';

/**
 * Genuine curated paintings by Marta Konieczny (https://www.martakonieczny.art.pl/)
 * hung across Parter & Piętro on verified unobstructed gallery walls:
 *
 * 1. "POŚWIATA ZŁOTA" (olej na płótnie, 92×76 cm visual / 120×100 orig.) — Salon East wall (X=15.145, Z=2.82, Y=1.76)
 * 2. "NEUROPANNY" (olej na płótnie, 120×100 cm) — Double-height Staircase gallery wall (X=5.555, Z=1.35, Y=3.70)
 * 3. "MYKOLAS" (olej na płótnie, 100×84 cm) — Antresola / Galeria Piętra South wall (X=8.12, Z=4.045, Y=4.73)
 * 4. "SIOSTRY" (akwarela 30×40 cm w passe-partout 46×58 cm) — Sypialnia Master West wall (X=11.115, Z=5.36, Y=4.71)
 * 5. "BOTANNICA" (akwarela 30×40 cm w passe-partout 46×58 cm) — Sypialnia Master West wall (X=11.115, Z=6.02, Y=4.71)
 * 6. "SKRZYPY" (akwarela 30×40 cm w passe-partout 46×58 cm) — Gabinet West wall above sleeper chair (X=5.555, Z=7.30, Y=4.71)
 */
export function buildMartaKoniecznyGallery({ mats, onTextureLoad } = {}) {
  const parterGroup = new THREE.Group();
  parterGroup.name = 'MartaKoniecznyArt_Parter';
  const pietroGroup = new THREE.Group();
  pietroGroup.name = 'MartaKoniecznyArt_Pietro';

  const loader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;

  const matPassCream = new THREE.MeshStandardMaterial({
    color: 0xf3eee4,
    roughness: 0.90,
    metalness: 0.0,
  });
  const matCanvasSide = new THREE.MeshStandardMaterial({
    color: 0xe6dfd2,
    roughness: 0.88,
    metalness: 0.0,
  });
  const matShadowGap = new THREE.MeshStandardMaterial({
    color: 0x1e1d1b,
    roughness: 0.85,
    metalness: 0.02,
  });

  function createArtFrontMaterial(textureUrl, fallbackHex, roughness = 0.62) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness,
      metalness: 0.02,
    });
    // Protect texture-mapped painting face from staticBatcher vertex-color merging!
    mat.userData.hasPbrMaps = true;

    if (loader) {
      loader.load(
        textureUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          tex.needsUpdate = true;
          mat.map = tex;
          mat.needsUpdate = true;
          if (onTextureLoad) onTextureLoad();
        },
        undefined,
        () => {
          mat.color.setHex(fallbackHex);
          mat.needsUpdate = true;
        }
      );
    } else {
      mat.color.setHex(fallbackHex);
    }
    return mat;
  }

  function addBox(parent, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /**
   * Local coordinates: back rests flush on z = 0, front artwork faces +Z.
   */
  function buildArtwork({
    parent,
    name,
    url,
    fallbackHex,
    style, // 'oil-float' | 'watercolor-mat'
    w,
    h,
    x,
    y,
    z,
    rotY,
    frameMat,
  }) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    parent.add(g);

    if (style === 'oil-float') {
      // Contemporary oak shadow-gap float frame around stretched oil canvas
      const fw = 0.015;
      const fd = 0.034;
      const gap = 0.006;
      const cw = w - (fw + gap) * 2;
      const ch = h - (fw + gap) * 2;

      // Dark shadow-gap recessed backing
      addBox(g, w - fw * 2, h - fw * 2, 0.010, matShadowGap, 0, 0, 0.005);
      // 4 perimeter oak float frame rails
      addBox(g, w, fw, fd, frameMat, 0, h * 0.5 - fw * 0.5, fd * 0.5);
      addBox(g, w, fw, fd, frameMat, 0, -h * 0.5 + fw * 0.5, fd * 0.5);
      addBox(g, fw, h - fw * 2, fd, frameMat, -w * 0.5 + fw * 0.5, 0, fd * 0.5);
      addBox(g, fw, h - fw * 2, fd, frameMat, w * 0.5 - fw * 0.5, 0, fd * 0.5);

      // Stretched oil canvas slightly proud inside shadow reveal
      const artMat = createArtFrontMaterial(url, fallbackHex, 0.56);
      const canvasMesh = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.022), [
        matCanvasSide, matCanvasSide, matCanvasSide, matCanvasSide, artMat, matCanvasSide,
      ]);
      canvasMesh.position.set(0, 0, 0.021);
      canvasMesh.castShadow = false;
      canvasMesh.receiveShadow = true;
      g.add(canvasMesh);
    } else {
      // Watercolor in archival warm-cream passe-partout + slim natural oak gallery frame
      const fw = 0.018;
      const fd = 0.026;
      const matBorderX = 0.064;
      const matBorderY = 0.072;
      const artW = Math.max(0.14, w - (fw + matBorderX) * 2);
      const artH = Math.max(0.18, h - (fw + matBorderY) * 2);

      // 4 perimeter oak frame rails
      addBox(g, w, fw, fd, frameMat, 0, h * 0.5 - fw * 0.5, fd * 0.5);
      addBox(g, w, fw, fd, frameMat, 0, -h * 0.5 + fw * 0.5, fd * 0.5);
      addBox(g, fw, h - fw * 2, fd, frameMat, -w * 0.5 + fw * 0.5, 0, fd * 0.5);
      addBox(g, fw, h - fw * 2, fd, frameMat, w * 0.5 - fw * 0.5, 0, fd * 0.5);

      // Cream archival passe-partout backing plate
      addBox(g, w - fw * 2, h - fw * 2, 0.008, matPassCream, 0, 0, 0.012);

      // Crisp watercolor paper print centered inside passe-partout
      const artMat = createArtFrontMaterial(url, fallbackHex, 0.84);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat);
      plane.position.set(0, 0, 0.0172);
      plane.castShadow = false;
      plane.receiveShadow = true;
      g.add(plane);
    }
  }

  const oakFrame = mats?.naturalOak || new THREE.MeshStandardMaterial({ color: 0xb9986d, roughness: 0.58 });
  const smokedOakFrame = mats?.mediumSmokedOak || oakFrame;

  // 1. PARTER — HOL 2×2 GALLERY FRAMES ABOVE SMOKED-OAK SIDEBOARD (Z=5.3055 facing -Z into Hol!)
  //    Replaces generic sepia prints & keeps Salon East olive disc sconces 100% unobstructed!
  const holFrames = [
    { name: 'Art_PoswiataZlota_Hol1', url: './textures/art/poswiata-zlota.jpg', hex: 0xa7a688, x: 8.44, y: 2.13, w: 0.43, h: 0.36, rough: 0.58 },
    { name: 'Art_Mykolas_Hol2',       url: './textures/art/mykolas.jpg',        hex: 0xc58c42, x: 9.12, y: 2.13, w: 0.43, h: 0.36, rough: 0.58 },
    { name: 'Art_Skrzypy_Hol3',       url: './textures/art/skrzypy.jpg',        hex: 0xc29e68, x: 8.44, y: 1.45, w: 0.34, h: 0.43, rough: 0.82 },
    { name: 'Art_Botannica_Hol4',     url: './textures/art/botannica.jpg',      hex: 0xd5c8b6, x: 9.12, y: 1.45, w: 0.34, h: 0.43, rough: 0.82 },
  ];
  for (const hf of holFrames) {
    const artMat = createArtFrontMaterial(hf.url, hf.hex, hf.rough);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(hf.w, hf.h), artMat);
    plane.name = hf.name;
    plane.position.set(hf.x, hf.y, 5.3055);
    plane.rotation.y = Math.PI; // Faces North (-Z) cleanly 1.5 mm in front of 5.307 cream passe-partout!
    plane.castShadow = false;
    plane.receiveShadow = true;
    parterGroup.add(plane);
  }

  // 2. PIĘTRO / KLATKA SCHODOWA (Double-Height Void West Wall): "NEUROPANNY" (olej na płótnie, 120×100 cm, visible from Dining Room & Stairs!)
  buildArtwork({
    parent: pietroGroup,
    name: 'Art_Neuropanny_Schody',
    url: './textures/art/neuropanny.jpg',
    fallbackHex: 0xc28a3d,
    style: 'oil-float',
    w: 1.20,
    h: 1.00,
    x: 5.555,
    y: 3.70,
    z: 1.35,
    rotY: Math.PI / 2,
    frameMat: smokedOakFrame,
  });

  // 3. PIĘTRO — ANTRESOLA / GALERIA SOUTH WALL (between Gabinet X=7.25 & Pralnia X=8.98): "MYKOLAS" (olej na płótnie, 100×84 cm!)
  buildArtwork({
    parent: pietroGroup,
    name: 'Art_Mykolas_Antresola',
    url: './textures/art/mykolas.jpg',
    fallbackHex: 0xc58c42,
    style: 'oil-float',
    w: 1.00,
    h: 0.84,
    x: 8.09,
    y: 4.73,
    z: 4.045,
    rotY: Math.PI,
    frameMat: oakFrame,
  });

  // 4 & 5. PIĘTRO — SYPIALNIA MASTER WEST LINEN WALL: Watercolor Diptych "SIOSTRY" & "BOTANNICA" (30×40 cm in 46×58 cm oak/passe-partout frames!)
  buildArtwork({
    parent: pietroGroup,
    name: 'Art_Siostry_SypialniaMaster',
    url: './textures/art/siostry.jpg',
    fallbackHex: 0x9aa8b8,
    style: 'watercolor-mat',
    w: 0.46,
    h: 0.58,
    x: 11.115,
    y: 4.71,
    z: 5.36,
    rotY: Math.PI / 2,
    frameMat: oakFrame,
  });
  buildArtwork({
    parent: pietroGroup,
    name: 'Art_Botannica_SypialniaMaster',
    url: './textures/art/botannica.jpg',
    fallbackHex: 0xd5c8b6,
    style: 'watercolor-mat',
    w: 0.46,
    h: 0.58,
    x: 11.115,
    y: 4.71,
    z: 6.02,
    rotY: Math.PI / 2,
    frameMat: oakFrame,
  });

  // 6. PIĘTRO — GABINET WEST WALL ABOVE SLEEPER ARMCHAIR: Watercolor "SKRZYPY" (30×40 cm in 46×58 cm oak/passe-partout frame!)
  buildArtwork({
    parent: pietroGroup,
    name: 'Art_Skrzypy_Gabinet',
    url: './textures/art/skrzypy.jpg',
    fallbackHex: 0xc29e68,
    style: 'watercolor-mat',
    w: 0.46,
    h: 0.58,
    x: 5.555,
    y: 4.71,
    z: 7.30,
    rotY: Math.PI / 2,
    frameMat: oakFrame,
  });

  return { parterGroup, pietroGroup };
}
