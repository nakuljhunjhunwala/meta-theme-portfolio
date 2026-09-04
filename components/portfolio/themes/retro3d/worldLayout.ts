// Shared layout constants for the Retro theme's 3D "Mario's Journey" world.
// Positions are kept in the same game-pixel coordinate space as RetroPortfolio.tsx
// (worldX 0..WORLD_WIDTH) so the 3D scene and the existing game logic never drift apart.

/** Converts a game-pixel worldX coordinate into a Three.js scene unit. */
export const WORLD_SCALE = 1 / 25

/** Decorative floating question blocks (not interactive, purely visual). */
export const QUESTION_BLOCK_X = [200, 800, 1400, 2000, 2600]

/** Decorative background pipes (distinct from the education "warp pipe" timeline markers). */
export const DECOR_PIPE_X = [1000, 1800, 3200]

/** Cloud cluster positions. */
export const CLOUD_X = [150, 400, 700, 1200, 1600, 2200, 2800, 3400, 4000, 4400]

/** Near hill layer positions (closer to camera, more saturated). */
export const HILL_NEAR_X = [100, 600, 1400, 2200, 3000, 3800]

/** Far hill layer positions (further from camera, atmospheric/desaturated). */
export const HILL_FAR_X = [350, 950, 1800, 2600, 3400, 4200]

export const GROUND_Y = 0
export const CHARACTER_HEIGHT = 1.4

/** Depth (z) placement per layer — perspective + these z offsets create real parallax. */
export const LAYER_Z = {
  clouds: -22,
  hillsFar: -16,
  hillsNear: -9,
  decorPipes: -3,
  ground: 0,
  interactive: 0,
  character: 0.4,
} as const

export function worldXToScene(worldX: number): number {
  return worldX * WORLD_SCALE
}
