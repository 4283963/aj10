import * as THREE from "three";

interface ObjectPoolItem<T> {
  object: T;
  inUse: boolean;
  lastUsed: number;
}

class ObjectPool<T extends THREE.Object3D | THREE.BufferGeometry | THREE.Material> {
  private pool: ObjectPoolItem<T>[] = [];
  private factory: () => T;
  private reset: (obj: T) => void;
  private dispose: (obj: T) => void;
  private maxSize: number;
  private idleTimeout: number;

  constructor(
    factory: () => T,
    reset: (obj: T) => void,
    dispose: (obj: T) => void,
    maxSize = 200,
    idleTimeout = 30000
  ) {
    this.factory = factory;
    this.reset = reset;
    this.dispose = dispose;
    this.maxSize = maxSize;
    this.idleTimeout = idleTimeout;
  }

  acquire(): T {
    const available = this.pool.find((item) => !item.inUse);
    if (available) {
      available.inUse = true;
      available.lastUsed = Date.now();
      this.reset(available.object);
      return available.object;
    }

    if (this.pool.length < this.maxSize) {
      const newObj = this.factory();
      this.pool.push({
        object: newObj,
        inUse: true,
        lastUsed: Date.now(),
      });
      return newObj;
    }

    const oldest = this.pool.reduce((prev, curr) =>
      prev.lastUsed < curr.lastUsed ? prev : curr
    );
    this.dispose(oldest.object);
    const newObj = this.factory();
    oldest.object = newObj;
    oldest.inUse = true;
    oldest.lastUsed = Date.now();
    return newObj;
  }

  release(obj: T): void {
    const item = this.pool.find((i) => i.object === obj);
    if (item) {
      item.inUse = false;
      item.lastUsed = Date.now();
      this.reset(obj);
    }
  }

  cleanup(): void {
    const now = Date.now();
    const toRemove: number[] = [];

    this.pool.forEach((item, index) => {
      if (!item.inUse && now - item.lastUsed > this.idleTimeout) {
        this.dispose(item.object);
        toRemove.push(index);
      }
    });

    for (let i = toRemove.length - 1; i >= 0; i--) {
      this.pool.splice(toRemove[i], 1);
    }
  }

  clear(): void {
    this.pool.forEach((item) => this.dispose(item.object));
    this.pool = [];
  }

  get size(): number {
    return this.pool.length;
  }

  get inUseCount(): number {
    return this.pool.filter((i) => i.inUse).length;
  }
}

class TubeGeometryPool {
  private cache = new Map<string, THREE.TubeGeometry>();
  private maxCacheSize = 50;
  private lru: string[] = [];

  getKey(
    start: [number, number, number],
    end: [number, number, number],
    segments: number,
    radius: number,
    radialSegments: number
  ): string {
    return `${start.join(",")}|${end.join(",")}|${segments}|${radius}|${radialSegments}`;
  }

  acquire(
    start: [number, number, number],
    end: [number, number, number],
    segments = 20,
    radius = 0.02,
    radialSegments = 8
  ): THREE.TubeGeometry {
    const key = this.getKey(start, end, segments, radius, radialSegments);
    const cached = this.cache.get(key);

    if (cached) {
      const idx = this.lru.indexOf(key);
      if (idx > -1) this.lru.splice(idx, 1);
      this.lru.unshift(key);
      return cached;
    }

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...start),
      new THREE.Vector3(
        (start[0] + end[0]) / 2,
        0.2,
        (start[2] + end[2]) / 2
      ),
      new THREE.Vector3(...end),
    ]);

    const geometry = new THREE.TubeGeometry(
      curve,
      segments,
      radius,
      radialSegments,
      false
    );

    if (this.cache.size >= this.maxCacheSize) {
      const oldestKey = this.lru.pop();
      if (oldestKey) {
        const oldest = this.cache.get(oldestKey);
        if (oldest) {
          oldest.dispose();
          this.cache.delete(oldestKey);
        }
      }
    }

    this.cache.set(key, geometry);
    this.lru.unshift(key);
    return geometry;
  }

  clear(): void {
    this.cache.forEach((geo) => geo.dispose());
    this.cache.clear();
    this.lru = [];
  }

  get size(): number {
    return this.cache.size;
  }
}

const tubeGeometryPool = new TubeGeometryPool();

const wireMaterialPool = new ObjectPool<THREE.MeshStandardMaterial>(
  () =>
    new THREE.MeshStandardMaterial({
      color: "#6B7280",
      metalness: 0.8,
      roughness: 0.2,
    }),
  (mat) => {
    mat.color.set("#6B7280");
    mat.emissive.set("#000000");
    mat.emissiveIntensity = 0;
    mat.needsUpdate = true;
  },
  (mat) => mat.dispose(),
  100
);

const boxGeometryPool = new ObjectPool<THREE.BoxGeometry>(
  () => new THREE.BoxGeometry(0.8, 0.3, 0.5),
  () => {},
  (geo) => geo.dispose(),
  50
);

const cylinderGeometryPool = new ObjectPool<THREE.CylinderGeometry>(
  () => new THREE.CylinderGeometry(0.05, 0.05, 0.2, 16),
  () => {},
  (geo) => geo.dispose(),
  100
);

const sphereGeometryPool = new ObjectPool<THREE.SphereGeometry>(
  () => new THREE.SphereGeometry(0.18, 16, 16),
  () => {},
  (geo) => geo.dispose(),
  50
);

const planeGeometryPool = new ObjectPool<THREE.PlaneGeometry>(
  () => new THREE.PlaneGeometry(0.6, 0.1),
  () => {},
  (geo) => geo.dispose(),
  50
);

function cleanupAllPools(): void {
  tubeGeometryPool.clear();
  wireMaterialPool.clear();
  boxGeometryPool.clear();
  cylinderGeometryPool.clear();
  sphereGeometryPool.clear();
  planeGeometryPool.clear();
}

function cleanupIdlePools(): void {
  wireMaterialPool.cleanup();
  boxGeometryPool.cleanup();
  cylinderGeometryPool.cleanup();
  sphereGeometryPool.cleanup();
  planeGeometryPool.cleanup();
}

let cleanupInterval: number | null = null;
function startPeriodicCleanup(): void {
  if (cleanupInterval) return;
  cleanupInterval = window.setInterval(cleanupIdlePools, 10000);
}

function stopPeriodicCleanup(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

export {
  ObjectPool,
  TubeGeometryPool,
  tubeGeometryPool,
  wireMaterialPool,
  boxGeometryPool,
  cylinderGeometryPool,
  sphereGeometryPool,
  planeGeometryPool,
  cleanupAllPools,
  cleanupIdlePools,
  startPeriodicCleanup,
  stopPeriodicCleanup,
};
