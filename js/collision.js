/**
 * Kolizje 2D na płaszczyźnie XZ.
 * Collider: { type: 'circle', x, z, r } lub { type: 'rect', x, z, hw, hd }
 * (rect jest wyrównany do osi; hw/hd to połowy szerokości i głębokości).
 */

export function resolveCollisions(pos, radius, colliders) {
  for (const c of colliders) {
    if (c.type === 'circle') {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const dist = Math.hypot(dx, dz);
      const min = radius + c.r;
      if (dist < min) {
        if (dist < 1e-5) {
          pos.x = c.x + min;
        } else {
          pos.x = c.x + (dx / dist) * min;
          pos.z = c.z + (dz / dist) * min;
        }
      }
    } else {
      // Najbliższy punkt prostokąta względem środka konia.
      const cx = clamp(pos.x, c.x - c.hw, c.x + c.hw);
      const cz = clamp(pos.z, c.z - c.hd, c.z + c.hd);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        if (dist < 1e-5) {
          // Środek w środku prostokąta — wypchnij najkrótszą drogą.
          const left = pos.x - (c.x - c.hw);
          const right = (c.x + c.hw) - pos.x;
          const top = pos.z - (c.z - c.hd);
          const bottom = (c.z + c.hd) - pos.z;
          const m = Math.min(left, right, top, bottom);
          if (m === left) pos.x = c.x - c.hw - radius;
          else if (m === right) pos.x = c.x + c.hw + radius;
          else if (m === top) pos.z = c.z - c.hd - radius;
          else pos.z = c.z + c.hd + radius;
        } else {
          pos.x = cx + (dx / dist) * radius;
          pos.z = cz + (dz / dist) * radius;
        }
      }
    }
  }
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
