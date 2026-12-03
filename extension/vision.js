(() => {
  'use strict';

  const HUE_BINS = 12;

  // Fast RGB to Hue Bin Converter
  function colorHue(r, g, b) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const saturation = max === 0 ? 0 : delta / max;

    // Filter out neutral whites, greys, and dark borders
    if (saturation < 0.28 || max < 65) {
      if (max < 30) return -2; // Arena void / wall
      return -1; // Neutral / white / gray ground
    }

    let h;
    if (max === r) h = ((g - b) / delta + 6) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;

    return Math.floor((h * HUE_BINS) / 6) % HUE_BINS;
  }

  /**
   * Fast Local Radial Vision Scanner
   * Samples a 360x360 box centered on the player avatar (width/2, height/2)
   */
  function scanLocalVision(ctx, width, height, rememberedHue = -1) {
    const cx = Math.floor(width / 2);
    const cy = Math.floor(height / 2);
    const boxRadius = 180;

    const x0 = Math.max(0, cx - boxRadius);
    const y0 = Math.max(0, cy - boxRadius);
    const w = Math.min(width - x0, boxRadius * 2);
    const h = Math.min(height - y0, boxRadius * 2);

    if (w < 40 || h < 40) {
      return { reliable: false, inTerritory: false, homeHue: -1, rays: [], threats: [], trails: [] };
    }

    const img = ctx.getImageData(x0, y0, w, h);
    const data = img.data;

    const getHueAt = (x, y) => {
      const lx = Math.round(x - x0);
      const ly = Math.round(y - y0);
      if (lx < 0 || lx >= w || ly < 0 || ly >= h) return -2;
      const idx = (ly * w + lx) * 4;
      return colorHue(data[idx], data[idx + 1], data[idx + 2]);
    };

    // 1. Identify Home Hue from a ring around the avatar
    let homeHue = rememberedHue;
    if (homeHue < 0) {
      const hueCounts = new Map();
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        for (const r of [22, 32, 42]) {
          const sx = cx + Math.cos(a) * r;
          const sy = cy + Math.sin(a) * r;
          const hue = getHueAt(sx, sy);
          if (hue >= 0) {
            hueCounts.set(hue, (hueCounts.get(hue) || 0) + 1);
          }
        }
      }
      let maxCount = 0;
      for (const [hue, count] of hueCounts) {
        if (count > maxCount) {
          maxCount = count;
          homeHue = hue;
        }
      }
    }

    if (homeHue < 0) {
      return { reliable: false, inTerritory: false, homeHue: -1, rays: [], threats: [], trails: [] };
    }

    // 2. Check if avatar is currently inside owned territory
    let centerHomeVotes = 0;
    let centerTotal = 0;
    for (let dy = -6; dy <= 6; dy += 3) {
      for (let dx = -6; dx <= 6; dx += 3) {
        centerTotal++;
        if (getHueAt(cx + dx, cy + dy) === homeHue) {
          centerHomeVotes++;
        }
      }
    }
    const inTerritory = centerHomeVotes / centerTotal >= 0.32;

    // 3. Cast 16 Radial Vision Rays outward from avatar
    const numRays = 16;
    const rays = [];
    const threats = [];
    const trails = [];
    let nearestWall = null;
    let minWallDist = Infinity;

    for (let i = 0; i < numRays; i++) {
      const angle = (i * 2 * Math.PI) / numRays;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      let homeDepth = 0;
      let hitWallDist = -1;
      let leftHome = false;

      for (let dist = 14; dist <= 170; dist += 6) {
        const sx = cx + cosA * dist;
        const sy = cy + sinA * dist;
        const hue = getHueAt(sx, sy);

        // Wall detection
        if (hue === -2) {
          hitWallDist = dist;
          if (dist < minWallDist) {
            minWallDist = dist;
            nearestWall = { angle, distance: dist };
          }
          break;
        }

        // Territory depth
        if (hue === homeHue && !leftHome) {
          homeDepth = dist;
        } else if (hue !== homeHue && homeDepth > 0) {
          leftHome = true;
        }

        // Foreign saturated pixel -> Opponent or opponent trail
        if (hue >= 0 && hue !== homeHue) {
          if (dist < 85) {
            threats.push({ angle, distance: dist, hue });
          } else if (dist < 130) {
            trails.push({ angle, distance: dist, hue });
          }
        }
      }

      rays.push({
        angle,
        homeDepth,
        wallDist: hitWallDist,
      });
    }

    return {
      reliable: true,
      inTerritory,
      homeHue,
      rays,
      threats,
      trails,
      nearestWall,
    };
  }

  /**
   * Chooses the optimal outbound edge heading for a tight U-turn
   * Favoring boundaries close to walls or along perimeter
   */
  function pickExpansionHeading(vision, previousHeading = 0) {
    if (!vision.reliable || !vision.inTerritory || !vision.rays.length) return null;

    // Filter rays that exit the home patch cleanly within 18px to 85px
    const candidates = vision.rays.filter((r) => r.homeDepth >= 16 && r.homeDepth <= 90);
    if (!candidates.length) return null;

    // Sort by proximity to wall if seeking highway, otherwise smooth progression
    candidates.sort((a, b) => {
      // Bonus if ray points toward a nearby wall
      const wallBonusA = a.wallDist > 0 && a.wallDist < 120 ? 15 : 0;
      const wallBonusB = b.wallDist > 0 && b.wallDist < 120 ? 15 : 0;

      // Smooth turn preference relative to previous heading
      const turnA = Math.abs(Math.atan2(Math.sin(a.angle - previousHeading), Math.cos(a.angle - previousHeading)));
      const turnB = Math.abs(Math.atan2(Math.sin(b.angle - previousHeading), Math.cos(b.angle - previousHeading)));

      return (b.homeDepth + wallBonusB - turnB * 8) - (a.homeDepth + wallBonusA - turnA * 8);
    });

    return candidates[0];
  }

  window.PaperIOHumanVision = {
    scanLocalVision,
    pickExpansionHeading,
  };
})();
