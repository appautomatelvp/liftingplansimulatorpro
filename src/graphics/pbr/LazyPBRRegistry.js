// @purpose: Bộ đăng ký vật liệu PBR nạp lười (Lazy Getter) trên MATS và hàm giải phóng geometry an toàn không phá vật liệu dùng chung

/**
 * Defines a single lazy-loaded material property on `target`.
 * On first read (`target[key]`), `factory()` runs once and replaces the getter
 * with a normal writable value property (zero overhead on subsequent reads).
 */
export function defineLazyMaterial(target, key, factory) {
  if (!target || typeof key !== 'string' || typeof factory !== 'function') return target;
  Object.defineProperty(target, key, {
    configurable: true,
    enumerable: true,
    get() {
      const mat = factory();
      Object.defineProperty(target, key, {
        configurable: true,
        enumerable: true,
        writable: true,
        value: mat
      });
      return mat;
    },
    set(nextVal) {
      Object.defineProperty(target, key, {
        configurable: true,
        enumerable: true,
        writable: true,
        value: nextVal
      });
    }
  });
  return target;
}

/**
 * Defines multiple lazy material getters on `target` from a `{ key: () => Material }` map.
 */
export function defineLazyMaterials(target, factories) {
  if (!target || !factories || typeof factories !== 'object') return target;
  const keys = Object.keys(factories);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (typeof factories[key] === 'function') {
      defineLazyMaterial(target, key, factories[key]);
    }
  }
  return target;
}

/**
 * Returns true if `target[key]` has already been materialized (no longer a lazy getter).
 */
export function isMaterialInstantiated(target, key) {
  if (!target || typeof key !== 'string') return false;
  const desc = Object.getOwnPropertyDescriptor(target, key);
  if (!desc) return false;
  return typeof desc.get !== 'function';
}

/**
 * Disposes only BufferGeometries inside a cached Object3D container (e.g. evicted crane cache)
 * while preserving shared `MATS.*` materials and textures used elsewhere in the scene.
 */
export function disposeGeometriesOnly(root) {
  let count = 0;
  if (!root) return count;
  const seen = new Set();
  const visit = (node) => {
    if (!node) return;
    if (node.geometry && typeof node.geometry.dispose === 'function' && !seen.has(node.geometry)) {
      seen.add(node.geometry);
      node.geometry.dispose();
      count += 1;
    }
  };
  if (typeof root.traverse === 'function') root.traverse(visit);
  else visit(root);
  return count;
}
