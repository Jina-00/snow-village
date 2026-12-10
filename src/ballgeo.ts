import * as THREE from 'three';

/* lumpy hand-packed snowball (unit radius). On its own so the landing page can use it without the village. */
export const ballGeo = new THREE.SphereGeometry(1, 40, 28);
{
  const p = ballGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + 0.028 * Math.sin(v.x * 7.1) * Math.sin(v.y * 6.3 + 1) * Math.sin(v.z * 8.2 + 2) + 0.012 * Math.sin(v.x * 19 + v.z * 13);
    v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z);
  }
  ballGeo.computeVertexNormals();
  // the UV seam and poles duplicate vertices: average their normals so the ball shades as one surface
  const nrm = ballGeo.attributes.normal, sum = new Map<string, THREE.Vector3>(), key = (i: number) =>
    `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i), s = sum.get(k) ?? sum.set(k, new THREE.Vector3()).get(k)!;
    s.x += nrm.getX(i); s.y += nrm.getY(i); s.z += nrm.getZ(i);
  }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i))!; v.copy(s).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
}
