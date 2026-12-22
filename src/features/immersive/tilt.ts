/**
 * Pure tilt maths for the immersive medicine cards.
 *
 * Dragging the card tilts it in 3D (CSS `rotateX` / `rotateY` inside a
 * perspective stage — no WebGL, no three.js). This function only converts
 * a pointer displacement into clamped rotation angles so the behaviour is
 * unit-testable without a DOM.
 */

/** Maximum tilt in either direction, in degrees. */
export const MAX_TILT_DEGREES = 14;

/** Horizontal drag distance (px) that turns a drag into a card change. */
export const SWIPE_THRESHOLD_PX = 64;

export interface Tilt {
  /** Rotation around the horizontal axis, degrees. Dragging down is negative. */
  rotateX: number;
  /** Rotation around the vertical axis, degrees. Dragging right is positive. */
  rotateY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  // Avoid "-0" leaking into transform strings / assertions.
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Convert a pointer drag displacement into a clamped 3D tilt.
 *
 * A drag of half the card width reaches the maximum `rotateY`; a drag of
 * half the card height reaches the maximum `rotateX`. Anything beyond is
 * clamped, so grabbing and pulling hard never flips the card over.
 * Non-positive or non-finite dimensions yield a flat (zero) tilt.
 */
export function calculateTilt(
  dx: number,
  dy: number,
  width: number,
  height: number,
  maxDegrees: number = MAX_TILT_DEGREES,
): Tilt {
  if (
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return { rotateX: 0, rotateY: 0 };
  }
  const max = Math.abs(maxDegrees);
  const ratioX = clamp(dx / (width / 2), -1, 1);
  const ratioY = clamp(dy / (height / 2), -1, 1);
  return {
    // Dragging down tips the top of the card away from the viewer.
    rotateX: round2(-ratioY * max),
    rotateY: round2(ratioX * max),
  };
}
