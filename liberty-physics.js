/* Shared pure geometry queries, usable in Node for tests. Coordinates: X east, Y up, Z north/south. */
(function (root, factory) {
  const v = factory();
  if (typeof module === 'object' && module.exports) module.exports = v;else root.LibertyPhysics = v;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  const CELL = 12,
    key = (x, z) => `${x},${z}`;
  function index(data) {
    const cells = new Map(),
      big = [],
      flags = new Uint8Array(data.length / 18);
    for (let i = 0, t = 0; i < data.length; i += 18, t++) {
      const ax = data[i],
        ay = data[i + 1],
        az = data[i + 2],
        bx = data[i + 6],
        by = data[i + 7],
        bz = data[i + 8],
        cx = data[i + 12],
        cy = data[i + 13],
        cz = data[i + 14];
      const ux = bx - ax,
        uy = by - ay,
        uz = bz - az,
        vx = cx - ax,
        vy = cy - ay,
        vz = cz - az,
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx,
        nn = Math.hypot(nx, ny, nz);
      if (nn < 1e-5) continue;
      flags[t] = Math.abs(ny) / nn > .55 ? 1 : 2;
      const x0 = Math.floor(Math.min(ax, bx, cx) / CELL),
        x1 = Math.floor(Math.max(ax, bx, cx) / CELL),
        z0 = Math.floor(Math.min(az, bz, cz) / CELL),
        z1 = Math.floor(Math.max(az, bz, cz) / CELL);
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 160) {
        big.push(t);
        continue;
      }
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = key(x, z);
        let a = cells.get(k);
        if (!a) cells.set(k, a = []);
        a.push(t);
      }
    }
    return {
      data,
      cells,
      big,
      flags
    };
  }
  function candidates(tile, x, z, r, visit) {
    const {
      cells,
      big
    } = tile;
    const x0 = Math.floor((x - r) / CELL),
      x1 = Math.floor((x + r) / CELL),
      z0 = Math.floor((z - r) / CELL),
      z1 = Math.floor((z + r) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) for (const t of cells.get(key(cx, cz)) || []) if (visit(t)) return true;
    for (const t of big) if (visit(t)) return true;
    return false;
  }
  function heightOn(d, i, x, z) {
    const ax = d[i],
      az = d[i + 2],
      ux = d[i + 6] - ax,
      uz = d[i + 8] - az,
      vx = d[i + 12] - ax,
      vz = d[i + 14] - az,
      den = ux * vz - uz * vx;
    if (Math.abs(den) < 1e-7) return null;
    const px = x - ax,
      pz = z - az,
      s = (px * vz - pz * vx) / den,
      t = (ux * pz - uz * px) / den;
    if (s < -.00001 || t < -.00001 || s + t > 1.00001) return null;
    return d[i + 1] + s * (d[i + 7] - d[i + 1]) + t * (d[i + 13] - d[i + 1]);
  }
  // The original map stores global atlas material IDs in each vertex.
  const ROAD = new Set([6, 16, 49, 117, 119, 358, 414, 1800, 164, 293, 336, 337, 345, 367, 435, 436, 439, 441, 508, 776, 914, 915]);
  const WALK = new Set([15, 46, 47, 51, 64, 82, 112, 113, 142, 18, 123, 136, 155, 179, 372, 375, 418, 328, 409, 687, 690, 698, 732, 771, 795, 863, 864, 1090, 1096, 1146]);
  function surface(tiles, x, z, previous, up = .52, down = 1.6) {
    let best = null;
    for (const tile of tiles) candidates(tile, x, z, 0, t => {
      if (tile.flags[t] !== 1) return false;
      const i = t * 18,
        y = heightOn(tile.data, i, x, z);
      if (y !== null && y <= previous + up && y >= previous - down && (!best || y > best.y + .015 || Math.abs(y - best.y) < .015 && ROAD.has(tile.data[i + 5]) && !ROAD.has(best.material))) best = {
        y,
        material: tile.data[i + 5]
      };
      return false;
    });
    return best;
  }
  function floor(tiles, x, z, previous, up = .52, down = 1.6) {
    return surface(tiles, x, z, previous, up, down)?.y ?? null;
  }
  function road(tiles, x, z, y, up = .45, down = .55) {
    const s = surface(tiles, x, z, y, up, down);
    return s && ROAD.has(s.material) ? s.y : null;
  }
  function sidewalk(tiles, x, z, y) {
    const s = surface(tiles, x, z, y, .45, .65);
    if (!s || !WALK.has(s.material) || ROAD.has(s.material) || wall(tiles, x, z, s.y, .29)) return null;
    // Sidewalk must have a nearby road, and must not sit high above another surface.
    if (floor(tiles, x, z, s.y - 4, 0, 20) !== null) return null;
    for (const d of [1.5, 3, 5]) for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const q = surface(tiles, x + Math.sin(a) * d, z + Math.cos(a) * d, s.y, .6, .7);
      if (q && ROAD.has(q.material) && q.material !== 1800) return s.y;
    }
    return null;
  }
  function segmentDist(x, z, ax, az, bx, bz) {
    const u = bx - ax,
      v = bz - az,
      l = u * u + v * v,
      t = l ? Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / l)) : 0;
    return (x - ax - u * t) ** 2 + (z - az - v * t) ** 2;
  }
  function wallSlice(d, i, x, z, h, r2) {
    let p0 = null,
      p1 = null;
    for (let a = 0; a < 3; a++) {
      const ia = i + a * 6,
        ib = i + (a + 1) % 3 * 6,
        ya = d[ia + 1] - h,
        yb = d[ib + 1] - h;
      if (ya === 0 && yb === 0) {
        if (segmentDist(x, z, d[ia], d[ia + 2], d[ib], d[ib + 2]) < r2) return true;
        continue;
      }
      if (ya > 0 && yb > 0 || ya < 0 && yb < 0 || Math.abs(ya - yb) < 1e-8) continue;
      const t = ya / (ya - yb),
        p = [d[ia] + (d[ib] - d[ia]) * t, d[ia + 2] + (d[ib + 2] - d[ia + 2]) * t];
      if (!p0) p0 = p;else if (Math.hypot(p[0] - p0[0], p[1] - p0[1]) > 1e-6) p1 = p;
    }
    return !!(p0 && p1 && segmentDist(x, z, p0[0], p0[1], p1[0], p1[1]) < r2);
  }
  // Only explicitly recognised standalone panel materials are removable. Never remove road or roof triangles.
  const FENCE = new Set([1195, 777, 1793, 2110, 1811, 299]);
  const WINDOW = new Set([1207, 423]);
  function wallContact(tiles, x, z, y, r = .92) {
    for (const tile of tiles) {
      let hit = null;
      candidates(tile, x, z, r, t => {
        if (tile.flags[t] !== 2) return false;
        const d = tile.data,
          i = t * 18,
          lo = Math.min(d[i + 1], d[i + 7], d[i + 13]),
          hi = Math.max(d[i + 1], d[i + 7], d[i + 13]);
        if (hi < y + .3 || lo > y + 1.4 || ![.32, .8, 1.32].some(h => wallSlice(d, i, x, z, y + h, r * r))) return false;
        const ax = d[i],
          az = d[i + 2],
          bx = d[i + 6],
          bz = d[i + 8],
          cx = d[i + 12],
          cz = d[i + 14],
          uy = d[i + 7] - d[i + 1],
          vy = d[i + 13] - d[i + 1],
          ux = bx - ax,
          uz = bz - az,
          vx = cx - ax,
          vz = cz - az,
          nx = uy * vz - uz * vy,
          nz = ux * vy - uy * vx,
          nn = Math.hypot(nx, nz) || 1;
        let px = x - ((x - ax) * nx + (z - az) * nz) / (nn * nn) * nx,
          pz = z - ((x - ax) * nx + (z - az) * nz) / (nn * nn) * nz;
        px = Math.max(Math.min(ax, bx, cx), Math.min(Math.max(ax, bx, cx), px));
        pz = Math.max(Math.min(az, bz, cz), Math.min(Math.max(az, bz, cz), pz));
        const material = d[i + 5],
          width = Math.hypot(Math.max(ax, bx, cx) - Math.min(ax, bx, cx), Math.max(az, bz, cz) - Math.min(az, bz, cz)),
          kind = width <= 5.6 && hi - lo <= 3.5 && lo >= y - .95 && lo < y + 1.5 ? FENCE.has(material) ? 'fence' : WINDOW.has(material) ? 'glass' : 'wall' : 'wall';
        hit = {
          tile,
          t,
          x: px,
          z: pz,
          y: Math.max(lo + .12, Math.min(hi - .1, y + .85)),
          nx: nx / nn,
          nz: nz / nn,
          lo,
          hi,
          kind,
          material
        };
        return true;
      });
      if (hit) return hit;
    }
    return null;
  }
  function wall(tiles, x, z, y, r = .92) {
    return !!wallContact(tiles, x, z, y, r);
  }
  function vehicleContact(tiles, x, z, y, a, direction = 1) {
    const sin = Math.sin(a),
      cos = Math.cos(a);
    for (const l of [1.48 * Math.sign(direction || 1), 0, -1.48 * Math.sign(direction || 1)]) {
      const h = wallContact(tiles, x + sin * l, z + cos * l, y, .87);
      if (h) return h;
    }
    return null;
  }
  function panelTriangles(hit) {
    if (hit.kind === 'wall') return [];
    const {
        tile,
        t,
        material
      } = hit,
      d = tile.data,
      i = t * 18;
    const ids = [t],
      seen = new Set(ids);
    let min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], d[i + j * 6 + k]);
      max[k] = Math.max(max[k], d[i + j * 6 + k]);
    }
    candidates(tile, hit.x, hit.z, 4, q => {
      if (seen.has(q) || tile.flags[q] !== 2 || d[q * 18 + 5] !== material) return false;
      const o = q * 18;
      let shared = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (Math.hypot(d[o + a * 6] - d[i + b * 6], d[o + a * 6 + 1] - d[i + b * 6 + 1], d[o + a * 6 + 2] - d[i + b * 6 + 2]) < .025) shared++;
      if (shared < 2) return false;
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) if (d[o + j * 6 + k] < min[k] - 4.2 || d[o + j * 6 + k] > max[k] + 4.2) return false;
      const xs = [...Array(3)].map((_, j) => d[o + j * 6]),
        ys = [...Array(3)].map((_, j) => d[o + j * 6 + 1]),
        zs = [...Array(3)].map((_, j) => d[o + j * 6 + 2]);
      if (Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) > 4.2 || Math.max(...ys) - Math.min(...ys) > 3.5 || Math.min(...ys) < hit.lo - .4 || Math.max(...ys) > hit.hi + .4) return false;
      seen.add(q);
      ids.push(q);
      return false;
    });
    return ids;
  }
  function disablePanel(tile, ids) {
    for (const t of ids) if (tile.flags[t] === 2) tile.flags[t] = 0;
  }
  function pose(tiles, x, z, y, a) {
    const h = floor(tiles, x, z, y);
    if (h === null) return null;
    for (const l of [-1.25, 0, 1.25]) {
      const xx = x + Math.sin(a) * l,
        zz = z + Math.cos(a) * l,
        hh = floor(tiles, xx, zz, h, .8, 1.1);
      if (hh === null || wall(tiles, xx, zz, hh, .91)) return null;
    }
    return h;
  }
  // A vehicle is supported by its wheel footprint, not just its center. Low curbs
  // can be climbed, but vertical walls without a supporting top still block it.
  function vehiclePose(tiles, x, z, y, a) {
    const sin = Math.sin(a),
      cos = Math.cos(a),
      c = floor(tiles, x, z, y, .86, .75);
    if (c === null) return null;
    let highest = c,
      n = 0;
    for (const l of [-1.22, 0, 1.22]) for (const w of [-.65, .65]) {
      const xx = x + sin * l + cos * w,
        zz = z + cos * l - sin * w,
        hh = floor(tiles, xx, zz, c, 1.05, 1.5);
      if (hh !== null) {
        highest = Math.max(highest, hh);
        n++;
      }
    }
    if (n < 2) return null;
    const h = Math.min(c + .38, highest);
    return vehicleWall(tiles, x, z, h, a) ? null : h;
  }
  function vehicleWall(tiles, x, z, y, a) {
    const sin = Math.sin(a),
      cos = Math.cos(a);
    return [-1.48, 0, 1.48].some(l => wall(tiles, x + sin * l, z + cos * l, y, .87));
  }
  // Distinguish a cliff or unsupported edge from a wall. While airborne,
  // sweep the vertical interval for the first surface, not a far-away floor.
  function vehicleStep(tiles, x, z, y, a, air = false, direction = 1) {
    if (!air) {
      const h = vehiclePose(tiles, x, z, y, a);
      if (h !== null) return {
        kind: 'ground',
        y: h
      };
    }
    const sin = Math.sin(a),
      cos = Math.cos(a);
    const checks = air ? [0, 1.48 * Math.sign(direction || 1)] : [-1.48, 0, 1.48];
    return checks.some(l => wall(tiles, x + sin * l, z + cos * l, y, .87)) ? {
      kind: 'blocked',
      y
    } : {
      kind: 'air',
      y
    };
  }
  function landing(tiles, x, z, from, to) {
    if (to > from) return null;
    return floor(tiles, x, z, from, .025, from - to + .025);
  }
  function roadRoute(tiles, x, z, y, a, distances = [-5, 0, 3, 6, 10]) {
    let h = y;
    for (const d of distances) {
      const xx = x + Math.sin(a) * d,
        zz = z + Math.cos(a) * d;
      const r = road(tiles, xx, zz, h, 1.0, 1.0);
      if (r === null || vehiclePose(tiles, xx, zz, r, a) === null) return false;
      for (const w of [-.7, .7]) if (road(tiles, xx + Math.cos(a) * w, zz - Math.sin(a) * w, r, .45, .5) === null) return false;
      h = r;
    }
    return true;
  }
  function personPose(tiles, x, z, y) {
    const h = floor(tiles, x, z, y, .42, .8);
    return h === null || wall(tiles, x, z, h, .28) ? null : h;
  }
  function carContains(car, x, z, r = .3) {
    const dx = x - car.x,
      dz = z - car.z,
      s = Math.sin(car.a),
      c = Math.cos(car.a);
    return Math.abs(dx * c - dz * s) < .89 + r && Math.abs(dx * s + dz * c) < 1.98 + r;
  }
  function carsOverlap(a, b) {
    if (Math.abs(a.y - b.y) > 1.5) return false;
    const axes = [a.a, b.a, a.a + Math.PI / 2, b.a + Math.PI / 2];
    for (const q of axes) {
      const x = Math.sin(q),
        z = Math.cos(q),
        d = Math.abs((a.x - b.x) * x + (a.z - b.z) * z);
      const extent = c => 1.94 * Math.abs(Math.cos(c.a - q)) + .89 * Math.abs(Math.sin(c.a - q));
      if (d >= extent(a) + extent(b)) return false;
    }
    return true;
  }
  // Finite segments against the same triangles that are rendered, including
  // ceilings and slopes. Skip a destroyed object on both passes.
  function trace(tiles, start, dir, limit) {
    const [x, y, z] = start;
    const [dx, dy, dz] = dir;
    let nearest = limit;
    const r = limit * .5;
    for (const tile of tiles) {
      const d = tile.data;
      const seen = new Set();
      candidates(tile, x + dx * r, z + dz * r, r, t => {
        if (!tile.flags[t] || seen.has(t)) return false;
        seen.add(t);
        const i = t * 18;
        const ux = d[i+6]-d[i], uy = d[i+7]-d[i+1], uz = d[i+8]-d[i+2];
        const vx = d[i+12]-d[i], vy = d[i+13]-d[i+1], vz = d[i+14]-d[i+2];
        const px = dy*vz-dz*vy, py = dz*vx-dx*vz, pz = dx*vy-dy*vx;
        const det = ux*px + uy*py + uz*pz;
        if (Math.abs(det) < 1e-8) return false;
        const sx = x-d[i], sy = y-d[i+1], sz = z-d[i+2];
        const u = (sx*px + sy*py + sz*pz) / det;
        if (u < -1e-6 || u > 1.000001) return false;
        const qx = sy*uz-sz*uy, qy = sz*ux-sx*uz, qz = sx*uy-sy*ux;
        const v = (dx*qx + dy*qy + dz*qz) / det;
        if (v < -1e-6 || u+v > 1.000001) return false;
        const dist = (vx*qx + vy*qy + vz*qz) / det;
        if (dist > .002 && dist < nearest) nearest = dist;
        return false;
      });
    }
    return nearest;
  }

  function boxDistance(start, dir, obj, width, height, depth) {
    const sin = Math.sin(obj.a), cos = Math.cos(obj.a);
    const x = start[0]-obj.x, z = start[2]-obj.z;
    const offset = [x*cos-z*sin, start[1]-obj.y-height/2, x*sin+z*cos];
    const axis = [dir[0]*cos-dir[2]*sin, dir[1], dir[0]*sin+dir[2]*cos];
    const radius = [width, height/2, depth];
    let near = 0, far = Infinity;
    for (let i=0; i<3; i++) {
      if (Math.abs(axis[i]) < 1e-7) {
        if (Math.abs(offset[i]) > radius[i]) return Infinity;
        continue;
      }
      const a = (-radius[i]-offset[i])/axis[i];
      const b = (radius[i]-offset[i])/axis[i];
      near = Math.max(near, Math.min(a,b));
      far = Math.min(far, Math.max(a,b));
      if (far < near) return Infinity;
    }
    return near;
  }

  function bodyBlocked(tiles, x, z, y, height) {
    for (const tile of tiles) {
      if (candidates(tile,x,z,.26,t => {
        if (!tile.flags[t]) return false;
        const d = tile.data, i = t*18;
        const bottom = y+.08, top = y+height-.01;
        if (tile.flags[t] === 1) {
          const h = heightOn(d,i,x,z);
          return h !== null && h > bottom && h < top;
        }
        const low = Math.max(bottom,Math.min(d[i+1],d[i+7],d[i+13]));
        const high = Math.min(top,Math.max(d[i+1],d[i+7],d[i+13]));
        if (high <= low) return false;
        return wallSlice(d,i,x,z,(low+high)*.5,.26**2)
          || wallSlice(d,i,x,z,low+.001,.26**2)
          || wallSlice(d,i,x,z,high-.001,.26**2);
      })) return true;
    }
    return false;
  }

  // Remove a car-width opening, including back faces and adjoining links.
  // Limit the cut to low fence meshes at the contact height.
  function fenceOpening(tiles, hit) {
    const result = [];
    for (const tile of tiles) {
      const seen = new Set();
      candidates(tile,hit.x,hit.z,3.8,t => {
        if (seen.has(t) || tile.flags[t] !== 2) return false;
        seen.add(t);
        const d = tile.data, i=t*18;
        if (d[i+5] !== hit.material) return false;
        const low = Math.min(d[i+1],d[i+7],d[i+13]);
        const high = Math.max(d[i+1],d[i+7],d[i+13]);
        if (low < hit.lo-1.6 || high > hit.hi+1.6 || high-low > 3.6) return false;
        const xs=[d[i],d[i+6],d[i+12]], zs=[d[i+2],d[i+8],d[i+14]];
        if (Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))>5.6) return false;
        for (let a=0;a<3;a++) {
          const b=(a+1)%3;
          if (segmentDist(hit.x,hit.z,xs[a],zs[a],xs[b],zs[b])<1.6**2) {
            result.push([tile.key,t]);
            break;
          }
        }
        return false;
      });
    }
    return result;
  }

  return {
    trace, boxDistance, bodyBlocked, fenceOpening,
    wallContact,
    vehicleContact,
    panelTriangles,
    disablePanel,
    index,
    floor,
    surface,
    road,
    sidewalk,
    roadRoute,
    wall,
    pose,
    vehiclePose,
    vehicleStep,
    landing,
    personPose,
    carContains,
    carsOverlap,
    heightOn
  };
});
