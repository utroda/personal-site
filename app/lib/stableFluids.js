// Stable fluids (Jos Stam, 1999) on a small rectangular grid.
// Framework-free and DOM-free: create a sim, step it, read the dye fields.

// How setBoundaries treats the wall cells for each kind of field.
const SCALAR = 0      // copy the neighbour (dye, pressure)
const VELOCITY_X = 1  // mirror at the left and right walls
const VELOCITY_Y = 2  // mirror at the top and bottom walls

export function createFluid({
  width = 128,
  height = 40,
  iterations = 16,
  velocityDecay = 0.999,
  dyes: dyeDecay = { walker: 0.994, pointer: 0.988 }, // dye name -> fade per step
} = {}) {
  const rowSize = width + 2               // one border cell on each side
  const cellCount = rowSize * (height + 2)
  const createField = () => new Float32Array(cellCount)

  const velocityX = createField(), velocityY = createField()
  const prevVelocityX = createField(), prevVelocityY = createField()
  const pressure = createField(), divergence = createField()
  const dyeNames = Object.keys(dyeDecay)
  const dyes = Object.fromEntries(dyeNames.map((name) => [name, createField()]))
  const prevDye = createField()

  const index = (x, y) => x + rowSize * y

  function setBoundaries(mode, field) {
    for (let x = 1; x <= width; x++) {
      const flip = mode === VELOCITY_Y ? -1 : 1
      field[index(x, 0)] = flip * field[index(x, 1)]
      field[index(x, height + 1)] = flip * field[index(x, height)]
    }
    for (let y = 1; y <= height; y++) {
      const flip = mode === VELOCITY_X ? -1 : 1
      field[index(0, y)] = flip * field[index(1, y)]
      field[index(width + 1, y)] = flip * field[index(width, y)]
    }
  }

  // Semi-Lagrangian advection: trace each cell backwards and sample.
  function advect(mode, target, source, dt) {
    for (let y = 1; y <= height; y++) {
      for (let x = 1; x <= width; x++) {
        const cell = index(x, y)
        const fromX = Math.max(0.5, Math.min(width + 0.5, x - dt * prevVelocityX[cell]))
        const fromY = Math.max(0.5, Math.min(height + 0.5, y - dt * prevVelocityY[cell]))
        const left = Math.floor(fromX), top = Math.floor(fromY)
        const right = fromX - left, bottom = fromY - top
        target[cell] =
          (1 - right) * ((1 - bottom) * source[index(left, top)] + bottom * source[index(left, top + 1)]) +
          right * ((1 - bottom) * source[index(left + 1, top)] + bottom * source[index(left + 1, top + 1)])
      }
    }
    setBoundaries(mode, target)
  }

  // Make the velocity field divergence-free (incompressible).
  function project() {
    for (let y = 1; y <= height; y++) {
      for (let x = 1; x <= width; x++) {
        const cell = index(x, y)
        divergence[cell] = -0.5 * (
          velocityX[cell + 1] - velocityX[cell - 1] +
          velocityY[cell + rowSize] - velocityY[cell - rowSize]
        )
        pressure[cell] = 0
      }
    }
    setBoundaries(SCALAR, divergence)
    setBoundaries(SCALAR, pressure)
    for (let n = 0; n < iterations; n++) {
      for (let y = 1; y <= height; y++) {
        for (let x = 1; x <= width; x++) {
          const cell = index(x, y)
          const neighbours = pressure[cell - 1] + pressure[cell + 1] + pressure[cell - rowSize] + pressure[cell + rowSize]
          pressure[cell] = (divergence[cell] + neighbours) / 4
        }
      }
      setBoundaries(SCALAR, pressure)
    }
    for (let y = 1; y <= height; y++) {
      for (let x = 1; x <= width; x++) {
        const cell = index(x, y)
        velocityX[cell] -= 0.5 * (pressure[cell + 1] - pressure[cell - 1])
        velocityY[cell] -= 0.5 * (pressure[cell + rowSize] - pressure[cell - rowSize])
      }
    }
    setBoundaries(VELOCITY_X, velocityX)
    setBoundaries(VELOCITY_Y, velocityY)
  }

  // Add a soft blob of force and dye at grid position (x, y), 1-based.
  function splat(x, y, forceX, forceY, dyeName, amount = 0.5, radius = 3) {
    const dye = dyes[dyeName]
    const spread = (radius * radius) / 2.25
    for (let offsetY = -radius; offsetY <= radius; offsetY++) {
      for (let offsetX = -radius; offsetX <= radius; offsetX++) {
        const cellX = Math.round(x) + offsetX, cellY = Math.round(y) + offsetY
        if (cellX < 1 || cellY < 1 || cellX > width || cellY > height) continue
        const weight = Math.exp(-(offsetX * offsetX + offsetY * offsetY) / spread)
        const cell = index(cellX, cellY)
        velocityX[cell] += forceX * weight
        velocityY[cell] += forceY * weight
        dye[cell] = Math.min(1.4, dye[cell] + amount * weight)
      }
    }
  }

  function step(dt = 1 / 60) {
    project()
    prevVelocityX.set(velocityX); prevVelocityY.set(velocityY)
    advect(VELOCITY_X, velocityX, prevVelocityX, dt)
    advect(VELOCITY_Y, velocityY, prevVelocityY, dt)
    project()
    prevVelocityX.set(velocityX); prevVelocityY.set(velocityY)
    for (const name of dyeNames) {
      prevDye.set(dyes[name])
      advect(SCALAR, dyes[name], prevDye, dt)
      for (let cell = 0; cell < cellCount; cell++) dyes[name][cell] *= dyeDecay[name]
    }
    for (let cell = 0; cell < cellCount; cell++) {
      velocityX[cell] *= velocityDecay
      velocityY[cell] *= velocityDecay
    }
  }

  // Dye value at interior cell (x, y), 0-based, clamped to 0..1.
  const sample = (dyeName, x, y) => Math.min(1, dyes[dyeName][index(x + 1, y + 1)])

  return { width, height, step, splat, sample }
}
