import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Builds the set of objects that MUST NOT be traversed into when batching a scope.
 */
function buildProtectedSet(interactives, extraSkip = [], { switchesRockersOnly = false } = {}) {
  const protectedSet = new Set();
  for (const obj of extraSkip) {
    if (obj) protectedSet.add(obj);
  }
  if (interactives) {
    for (const entry of interactives.openables?.values?.() || []) {
      if (entry?.object) protectedSet.add(entry.object);
    }
    for (const entry of interactives.switches?.values?.() || []) {
      if (switchesRockersOnly) {
        // Protect ONLY the tilting rockerMesh (and its child indicator dot) so static switch frames/recesses batch cleanly!
        if (entry?.rockerMesh) protectedSet.add(entry.rockerMesh);
      } else {
        if (entry?.object) protectedSet.add(entry.object);
        if (entry?.rockerMesh) protectedSet.add(entry.rockerMesh);
      }
    }
    if (!switchesRockersOnly) {
      for (const hm of interactives.hitMeshes || []) {
        if (hm) protectedSet.add(hm);
      }
    }
  }
  return protectedSet;
}

/**
 * Checks whether a material is a simple textureless, non-emissive MeshStandardMaterial
 * eligible for vertex-color batching (collapsing 100+ solid-color props into ~10 draw calls
 * with 100% exact linear RGB color preservation).
 */
function isVertexColorEligible(mat) {
  if (!mat || mat.type !== 'MeshStandardMaterial') return false;
  if (mat.userData?.hasPbrMaps) return false;
  if (
    mat.map ||
    mat.bumpMap ||
    mat.roughnessMap ||
    mat.metalnessMap ||
    mat.normalMap ||
    mat.alphaMap ||
    mat.emissiveMap ||
    mat.envMap ||
    mat.aoMap ||
    mat.lightMap ||
    mat.transparent ||
    mat.alphaTest > 0 ||
    mat.vertexColors ||
    mat.wireframe ||
    mat.polygonOffset
  ) {
    return false;
  }
  if (mat.emissive && mat.emissive.getHex() !== 0 && (mat.emissiveIntensity ?? 1) > 0) {
    return false;
  }
  return true;
}

/**
 * Shared cache of vertex-colored MeshStandardMaterials keyed by quantized (roughness, metalness, side).
 */
const _vcMatCache = new Map();
function getVertexColorMaterial(roughBucket, metalBucket, side, flatShading) {
  const k = `${roughBucket}|${metalBucket}|${side}|${flatShading ? 1 : 0}`;
  let m = _vcMatCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: roughBucket / 100,
      metalness: metalBucket / 100,
      side,
      flatShading,
    });
    _vcMatCache.set(k, m);
  }
  return m;
}

/**
 * Returns { key, mat, bakeColor } for a material inside a batch scope.
 * When allowDedupe is true and mat is textureless non-emissive MeshStandardMaterial,
 * bakes mat.color (already in linear RGB) into vertex colors and merges by quantized PBR bucket!
 */
function resolveMaterialBucket(mat, allowDedupe) {
  if (!allowDedupe) {
    return { key: mat.uuid, mat, bakeColor: null };
  }
  if (isVertexColorEligible(mat)) {
    const roughBucket = Math.min(100, Math.max(0, Math.round((mat.roughness ?? 0.5) / 0.25) * 25));
    const metalBucket = Math.min(100, Math.max(0, Math.round((mat.metalness ?? 0) / 0.50) * 50));
    const flat = Boolean(mat.flatShading);
    const sharedMat = getVertexColorMaterial(roughBucket, metalBucket, mat.side, flat);
    return {
      key: `VC|${roughBucket}|${metalBucket}|${mat.side}|${flat ? 1 : 0}`,
      mat: sharedMat,
      bakeColor: mat.color || new THREE.Color(0xffffff),
    };
  }
  if (
    mat.type === 'MeshBasicMaterial' &&
    !mat.map &&
    !mat.alphaMap &&
    !mat.transparent &&
    !mat.vertexColors &&
    !mat.wireframe
  ) {
    const cHex = mat.color ? mat.color.getHex() : 0;
    return { key: `DB|${cHex}|${mat.side}|${mat.depthWrite ? 1 : 0}`, mat, bakeColor: null };
  }
  return { key: mat.uuid, mat, bakeColor: null };
}

/**
 * Converts a BufferAttribute into a plain non-interleaved Float32Array BufferAttribute.
 */
function toPlainFloat32(attr, itemSize) {
  if (!attr.isInterleavedBufferAttribute && attr.array instanceof Float32Array && attr.itemSize === itemSize) {
    return attr;
  }
  const count = attr.count;
  const arr = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) {
    arr[i * itemSize] = attr.getX(i);
    if (itemSize > 1) arr[i * itemSize + 1] = attr.getY(i);
    if (itemSize > 2) arr[i * itemSize + 2] = attr.getZ(i);
    if (itemSize > 3) arr[i * itemSize + 3] = attr.getW(i);
  }
  return new THREE.BufferAttribute(arr, itemSize);
}

/**
 * Normalizes a non-indexed BufferGeometry (or a sub-range [start, count] of one)
 * into a clean clone with uniform attributes (position, normal, uv[, color]) transformed by relMatrix.
 */
function buildNormalizedSlice(nonIndexedGeo, start, count, relMatrix, includeColor, bakeColor = null) {
  const posSrc = nonIndexedGeo.attributes.position;
  if (!posSrc || count <= 0) return null;

  const end = Math.min(start + count, posSrc.count);
  const actualCount = end - start;
  if (actualCount <= 0) return null;

  const sliceAttr = (attr, itemSize) => {
    const plain = toPlainFloat32(attr, itemSize);
    if (start === 0 && actualCount === plain.count) {
      return new THREE.BufferAttribute(new Float32Array(plain.array), itemSize);
    }
    return new THREE.BufferAttribute(
      new Float32Array(plain.array.subarray(start * itemSize, end * itemSize)),
      itemSize
    );
  };

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', sliceAttr(posSrc, 3));
  if (nonIndexedGeo.attributes.normal) {
    g.setAttribute('normal', sliceAttr(nonIndexedGeo.attributes.normal, 3));
  }
  if (nonIndexedGeo.attributes.uv) {
    g.setAttribute('uv', sliceAttr(nonIndexedGeo.attributes.uv, 2));
  } else {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(actualCount * 2), 2));
  }
  if (bakeColor) {
    const colArr = new Float32Array(actualCount * 3);
    const cr = bakeColor.r;
    const cg = bakeColor.g;
    const cb = bakeColor.b;
    for (let i = 0; i < actualCount; i++) {
      const o = i * 3;
      colArr[o] = cr;
      colArr[o + 1] = cg;
      colArr[o + 2] = cb;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  } else if (includeColor && nonIndexedGeo.attributes.color) {
    const cs = nonIndexedGeo.attributes.color.itemSize;
    g.setAttribute('color', sliceAttr(nonIndexedGeo.attributes.color, cs));
  }

  g.applyMatrix4(relMatrix);
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  return g;
}

/**
 * Merges static meshes inside a single visibility scope (e.g. parterRoot, a cutaway wall,
 * sockets group, exteriorGroup, plotEnv.group, or an individual interactive openable group).
 * Handles both single-material meshes and multi-material boxes (splitting by geometry group!).
 */
export function batchStaticScope(scopeRoot, {
  interactives = null,
  skipObjects = [],
  replacedGeos = null,
  dedupeMaterials = true,
  allowInteractiveChildren = false,
  switchesRockersOnly = false,
  unifyReceiveShadow = true,
  unifyCastShadow = false,
  tagInteractive = null,
  createdMeshes = null,
  removedMeshes = null,
} = {}) {
  if (!scopeRoot) return { removed: 0, created: 0, skippedNegDet: 0 };

  scopeRoot.updateMatrixWorld(true);
  const protectedSet = allowInteractiveChildren
    ? new Set(skipObjects.filter(Boolean))
    : buildProtectedSet(interactives, skipObjects, { switchesRockersOnly });
  const invScopeWorld = new THREE.Matrix4().copy(scopeRoot.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  // Map<bucketKey, { mat, castShadow, receiveShadow, renderOrder, ignoreRaycast, hasColor, entries: [] }>
  // entry = { mesh, groupStart, groupCount } (groupCount = -1 means whole geometry)
  const buckets = new Map();
  const multiMatMeshes = new Map(); // mesh -> sliceCount
  let skippedNegDet = 0;

  const pushEntry = (mat, mesh, groupStart, groupCount) => {
    const colorAttr = mesh.geometry.attributes?.color;
    const hasColor = Boolean(colorAttr);
    const ignoreRaycast = Boolean(mesh.userData?.ignoreRaycast);
    const resolved = resolveMaterialBucket(mat, dedupeMaterials && !hasColor);
    const colorSize = resolved.bakeColor ? 3 : (hasColor ? colorAttr.itemSize : 0);
    const castKey = unifyCastShadow ? 0 : (mesh.castShadow ? 1 : 0);
    const recvKey = unifyReceiveShadow ? 1 : (mesh.receiveShadow ? 1 : 0);
    const key = `${resolved.key}|${castKey}|${recvKey}|${mesh.renderOrder}|${ignoreRaycast ? 1 : 0}|${colorSize}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        mat: resolved.mat,
        castShadow: mesh.castShadow,
        receiveShadow: unifyReceiveShadow ? true : mesh.receiveShadow,
        renderOrder: mesh.renderOrder,
        ignoreRaycast,
        hasColor: hasColor || Boolean(resolved.bakeColor),
        entries: [],
      };
      buckets.set(key, bucket);
    } else {
      if (mesh.castShadow) bucket.castShadow = true;
      if (mesh.receiveShadow) bucket.receiveShadow = true;
    }
    bucket.entries.push({ mesh, groupStart, groupCount, bakeColor: resolved.bakeColor });
  };

  const visit = (node) => {
    if (!node) return;
    if (node !== scopeRoot && protectedSet.has(node)) return;
    if (node !== scopeRoot && !node.visible) return;
    if (node.userData?.noBatch) return;
    if (!allowInteractiveChildren && !switchesRockersOnly && node.userData?.interactive) return;
    if (switchesRockersOnly && node.userData?.interactive && node.userData.interactive.kind !== 'switch') return;

    if (node.isMesh) {
      const baseOk =
        !node.isInstancedMesh &&
        !node.isSkinnedMesh &&
        node.geometry &&
        node.material &&
        !node.morphTargetInfluences &&
        node.children.length === 0;

      if (baseOk) {
        relMatrix.copy(invScopeWorld).multiply(node.matrixWorld);
        if (relMatrix.determinant() < 0) {
          skippedNegDet++;
        } else if (Array.isArray(node.material)) {
          // Multi-material mesh (e.g. 6-face exterior wall BoxGeometry): split cleanly by group!
          const allMatsOk =
            node.geometry.groups &&
            node.geometry.groups.length > 0 &&
            node.material.every((m) => m && !m.transparent && !m.aoMap && !m.lightMap);
          if (allMatsOk) {
            const validGroups = node.geometry.groups.filter((gr) => gr.count > 0 && node.material[gr.materialIndex]);
            if (validGroups.length > 0) {
              multiMatMeshes.set(node, validGroups.length);
              for (const gr of validGroups) {
                pushEntry(node.material[gr.materialIndex], node, gr.start, gr.count);
              }
            }
          }
        } else {
          const mat = node.material;
          if (!mat.aoMap && !mat.lightMap) {
            // Transparent meshes are ALWAYS keyed strictly by mat.uuid (never vertex-color deduped!)
            pushEntry(mat, node, 0, -1);
          }
        }
      }

      if (node.children.length > 0) {
        for (const ch of [...node.children]) visit(ch);
      }
      return;
    }

    for (const ch of [...node.children]) {
      visit(ch);
    }
  };

  visit(scopeRoot);

  // Track which meshes are eligible for merging (multi-material meshes must have ALL slices merged or none!)
  const mergedSliceCounts = new Map();
  for (const bucket of buckets.values()) {
    // Allow single-slice merge if it belongs to a multi-material mesh (eliminates 6-call array draw overhead!)
    const hasMulti = bucket.entries.some((e) => multiMatMeshes.has(e.mesh));
    if (bucket.entries.length < 2 && !hasMulti) continue;
    for (const e of bucket.entries) {
      if (multiMatMeshes.has(e.mesh)) {
        mergedSliceCounts.set(e.mesh, (mergedSliceCounts.get(e.mesh) || 0) + 1);
      }
    }
  }
  const fullySplitMulti = new Set();
  for (const [m, total] of multiMatMeshes) {
    if (mergedSliceCounts.get(m) === total) fullySplitMulti.add(m);
  }

  let removed = 0;
  let created = 0;
  let bucketIdx = 0;
  const nonIndexedCache = new Map();
  const meshesToRemove = new Set();

  for (const bucket of buckets.values()) {
    const activeEntries = bucket.entries.filter((e) => !multiMatMeshes.has(e.mesh) || fullySplitMulti.has(e.mesh));
    const hasMulti = activeEntries.some((e) => fullySplitMulti.has(e.mesh));
    if (activeEntries.length < 2 && !hasMulti) continue;

    const prepared = [];
    const includedEntries = [];
    for (const e of activeEntries) {
      let niGeo = nonIndexedCache.get(e.mesh.geometry);
      if (!niGeo) {
        niGeo = e.mesh.geometry.index ? e.mesh.geometry.toNonIndexed() : e.mesh.geometry;
        nonIndexedCache.set(e.mesh.geometry, niGeo);
      }
      relMatrix.copy(invScopeWorld).multiply(e.mesh.matrixWorld);
      const totalVerts = niGeo.attributes.position?.count || 0;
      const start = e.groupCount < 0 ? 0 : e.groupStart;
      const count = e.groupCount < 0 ? totalVerts : e.groupCount;
      const slice = buildNormalizedSlice(niGeo, start, count, relMatrix, bucket.hasColor, e.bakeColor);
      if (slice) {
        prepared.push(slice);
        includedEntries.push(e);
      }
    }

    if (prepared.length === 0 || (prepared.length < 2 && !hasMulti)) {
      for (const g of prepared) g.dispose();
      continue;
    }

    const mergedGeo = prepared.length === 1 ? prepared[0] : mergeGeometries(prepared, false);
    if (prepared.length > 1) {
      for (const g of prepared) g.dispose();
    }
    if (!mergedGeo) continue;

    mergedGeo.computeBoundingBox();
    mergedGeo.computeBoundingSphere();

    const mergedMesh = new THREE.Mesh(mergedGeo, bucket.mat);
    mergedMesh.name = `batched_${scopeRoot.name || 'scope'}_${bucketIdx++}`;
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.renderOrder = bucket.renderOrder;
    mergedMesh.frustumCulled = true;
    if (bucket.ignoreRaycast) {
      mergedMesh.userData.ignoreRaycast = true;
    }
    if (tagInteractive) {
      mergedMesh.userData.interactive = tagInteractive;
    }

    scopeRoot.add(mergedMesh);
    if (createdMeshes) createdMeshes.push(mergedMesh);
    created++;

    for (const e of includedEntries) {
      meshesToRemove.add(e.mesh);
    }
  }

  // Dispose any temporary nonIndexed conversions we created
  for (const [origGeo, niGeo] of nonIndexedCache) {
    if (niGeo !== origGeo) niGeo.dispose();
  }

  for (const orig of meshesToRemove) {
    if (switchesRockersOnly && orig.userData?.interactive?.kind === 'switch') {
      // Keep switch frame / switchHitBack in scene & hitMeshes as zero-draw-call invisible raycast proxy
      // so 100% of the 80×80 mm wall switch area stays clickable after static frame batching!
      orig.visible = false;
      orig.userData.switchHitProxy = true;
      removed++;
      continue;
    }
    if (replacedGeos && orig.geometry) replacedGeos.add(orig.geometry);
    orig.parent?.remove(orig);
    if (removedMeshes) removedMeshes.add(orig);
    removed++;
  }

  return { removed, created, skippedNegDet };
}

/**
 * Safely disposes any geometries from `replacedGeos` that are no longer referenced
 * by any remaining mesh anywhere in `sceneRoot`.
 */
export function disposeUnreferencedGeometries(sceneRoot, replacedGeos) {
  if (!replacedGeos || replacedGeos.size === 0) return 0;
  const stillUsed = new Set();
  sceneRoot.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      stillUsed.add(obj.geometry);
    }
  });
  let disposed = 0;
  for (const geo of replacedGeos) {
    if (!stillUsed.has(geo)) {
      geo.dispose();
      disposed++;
    }
  }
  return disposed;
}

/**
 * Batches all independent visibility scopes of the house scene in one pass,
 * plus internal rigid-body batching of each interactive openable (keeping pivots,
 * animations, and click/hover raycasting 100% intact) and safe per-circuit-uuid
 * lighting fixture batching (keeping every circuit's dynamic emissiveMat & switches intact!).
 */
export function batchStaticHouseScene({
  scene,
  parterRoot,
  pietroRoot,
  shell,
  lighting,
  sockets,
  interactives,
  extraProtectedScopes = [],
}) {
  scene.updateMatrixWorld(true);
  const replacedGeos = new Set();
  const cutawayGroups = (shell.cutawayWalls || []).map((w) => w.group).filter(Boolean);
  const protectedSubScopes = (extraProtectedScopes || []).filter(Boolean);

  let removed = 0;
  let created = 0;
  let skippedNegDet = 0;

  // 1) Independent static house visibility scopes
  const scopes = [
    ...cutawayGroups.map((g) => ({ root: g, skip: [], dedupe: true })),
    ...protectedSubScopes.map((g) => ({ root: g, skip: [], dedupe: true })),
    { root: sockets?.parterGroup, skip: [], dedupe: true },
    { root: sockets?.pietroGroup, skip: [], dedupe: true },
    {
      root: parterRoot,
      skip: [...cutawayGroups, ...protectedSubScopes, lighting?.parterGroup, sockets?.parterGroup],
      dedupe: true,
    },
    {
      root: pietroRoot,
      skip: [...cutawayGroups, ...protectedSubScopes, lighting?.pietroGroup, sockets?.pietroGroup],
      dedupe: true,
    },
    // Lighting fixtures & static switch frames/recesses: batch strictly by mat.uuid (dedupe: false!)
    // so every circuit's emissiveMat stays 100% independent, while tilting switch rockers + indicator dots stay intact!
    { root: lighting?.parterGroup, skip: [], dedupe: false, switchesRockersOnly: true },
    { root: lighting?.pietroGroup, skip: [], dedupe: false, switchesRockersOnly: true },
    { root: shell.ceilingParterGroup, skip: [], dedupe: true },
    { root: shell.ceilingPietroGroup, skip: [], dedupe: true },
    { root: shell.roofGroup, skip: [], dedupe: true },
    { root: shell.exteriorGroup, skip: [shell.fallbackLawn], dedupe: true },
  ];

  const removedHits = new Set();
  const addedHits = [];

  for (const s of scopes) {
    if (!s.root) continue;
    const res = batchStaticScope(s.root, {
      interactives,
      skipObjects: s.skip,
      replacedGeos,
      dedupeMaterials: s.dedupe,
      switchesRockersOnly: Boolean(s.switchesRockersOnly),
      removedMeshes: s.switchesRockersOnly ? removedHits : null,
    });
    removed += res.removed;
    created += res.created;
    skippedNegDet += res.skippedNegDet;
  }

  // 2) Internal rigid-body batching inside each interactive openable (e.g. door/drawer with 8-15 child meshes -> 1-2 meshes)
  if (interactives?.openables) {
    const allOpenableRoots = Array.from(interactives.openables.values()).map((e) => e.object).filter(Boolean);

    for (const entry of interactives.openables.values()) {
      // Skip articulated/custom openables (e.g. 3-section unfolding Fakro attic ladder with nested sub-pivots!)
      if (!entry?.object || entry.object.isMesh || entry.type === 'custom' || entry.object.userData?.noInternalBatch) continue;
      const otherRoots = allOpenableRoots.filter((r) => r !== entry.object);
      const res = batchStaticScope(entry.object, {
        skipObjects: otherRoots,
        replacedGeos,
        dedupeMaterials: true,
        allowInteractiveChildren: true,
        unifyCastShadow: true,
        tagInteractive: { kind: 'openable', id: entry.id, label: entry.label },
        createdMeshes: addedHits,
        removedMeshes: removedHits,
      });
      removed += res.removed;
      created += res.created;
      skippedNegDet += res.skippedNegDet;
    }
  }

  if (interactives?.hitMeshes && (removedHits.size > 0 || addedHits.length > 0)) {
    interactives.hitMeshes = interactives.hitMeshes
      .filter((m) => !removedHits.has(m))
      .concat(addedHits);
  }

  const disposedGeos = disposeUnreferencedGeometries(scene, replacedGeos);

  // 3) Closed-state proxy batch for interior openables per floor (collapses closed doors/drawers
  //    while excluding cutaway walls and toggleable variant subtrees like pe es <-> IKEA closets!).
  const excludedProxyRoots = new Set([...cutawayGroups, ...protectedSubScopes]);
  const isInsideExcludedProxy = (obj) => {
    let p = obj;
    while (p) {
      if (excludedProxyRoots.has(p)) return true;
      p = p.parent;
    }
    return false;
  };
  const isDescendantOf = (obj, ancestor) => {
    let p = obj;
    while (p) {
      if (p === ancestor) return true;
      p = p.parent;
    }
    return false;
  };

  const floorClosedProxies = [];
  if (interactives?.openables) {
    for (const [floorName, floorRoot] of [['parter', parterRoot], ['pietro', pietroRoot]]) {
      if (!floorRoot) continue;
      const entries = [];
      for (const entry of interactives.openables.values()) {
        if (!entry?.object || isInsideExcludedProxy(entry.object)) continue;
        if (isDescendantOf(entry.object, floorRoot)) entries.push(entry);
      }
      if (entries.length < 2) continue;

      floorRoot.updateMatrixWorld(true);
      const invFloor = new THREE.Matrix4().copy(floorRoot.matrixWorld).invert();
      const relMat = new THREE.Matrix4();
      const proxyGroup = new THREE.Group();
      proxyGroup.name = `closed_openables_proxy_${floorName}`;

      // Group all meshes across all closed openables on this floor by material bucket
      const proxyBuckets = new Map();
      for (const entry of entries) {
        entry.object.traverse((m) => {
          if (!m.isMesh || !m.geometry || !m.material || Array.isArray(m.material)) return;
          if (m.material.aoMap || m.material.lightMap) return;
          relMat.copy(invFloor).multiply(m.matrixWorld);
          if (relMat.determinant() < 0) return;

          const colorAttr = m.geometry.attributes?.color;
          const hasColor = Boolean(colorAttr);
          const resolved = resolveMaterialBucket(m.material, !hasColor);
          const colorSize = resolved.bakeColor ? 3 : (hasColor ? colorAttr.itemSize : 0);
          const key = `${resolved.key}|${m.castShadow ? 1 : 0}|${m.renderOrder}|${colorSize}`;

          let b = proxyBuckets.get(key);
          if (!b) {
            b = {
              mat: resolved.mat,
              castShadow: m.castShadow,
              renderOrder: m.renderOrder,
              hasColor: hasColor || Boolean(resolved.bakeColor),
              items: [],
            };
            proxyBuckets.set(key, b);
          }
          b.items.push({ mesh: m, bakeColor: resolved.bakeColor });
        });
      }

      let pIdx = 0;
      const niCache = new Map();
      for (const b of proxyBuckets.values()) {
        const geos = [];
        for (const it of b.items) {
          let ni = niCache.get(it.mesh.geometry);
          if (!ni) {
            ni = it.mesh.geometry.index ? it.mesh.geometry.toNonIndexed() : it.mesh.geometry;
            niCache.set(it.mesh.geometry, ni);
          }
          relMat.copy(invFloor).multiply(it.mesh.matrixWorld);
          const vCount = ni.attributes.position?.count || 0;
          const sl = buildNormalizedSlice(ni, 0, vCount, relMat, b.hasColor, it.bakeColor);
          if (sl) geos.push(sl);
        }
        if (geos.length === 0) continue;
        const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
        if (geos.length > 1) for (const g of geos) g.dispose();
        if (!merged) continue;
        merged.computeBoundingBox();
        merged.computeBoundingSphere();
        const pm = new THREE.Mesh(merged, b.mat);
        pm.name = `closed_proxy_${floorName}_${pIdx++}`;
        pm.castShadow = b.castShadow;
        pm.receiveShadow = true;
        pm.renderOrder = b.renderOrder;
        pm.userData.isClosedOpenableBatch = true;
        proxyGroup.add(pm);
      }
      for (const [orig, ni] of niCache) if (ni !== orig) ni.dispose();

      if (proxyGroup.children.length > 0) {
        floorRoot.add(proxyGroup);
        floorClosedProxies.push({ floorName, proxyGroup, entries, isBatched: null });
      }
    }
  }

  function syncClosedOpenables() {
    let changed = false;
    for (const fp of floorClosedProxies) {
      let allClosed = true;
      for (const e of fp.entries) {
        if (e.current !== 0 || e.target !== 0) {
          allClosed = false;
          break;
        }
      }
      if (fp.isBatched === allClosed) continue;
      fp.isBatched = allClosed;
      fp.proxyGroup.visible = allClosed;
      for (const e of fp.entries) {
        e.object.visible = !allClosed;
        e.object.userData.closedBatched = allClosed;
      }
      changed = true;
    }
    return changed;
  }

  // Activate closed proxies immediately (all openables start closed at boot)
  syncClosedOpenables();

  return { removed, created, skippedNegDet, disposedGeos, syncClosedOpenables };
}
