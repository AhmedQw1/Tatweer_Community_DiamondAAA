const UAE_OFFSET_MS = 4 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Day number in UAE time. The security rules compute the same number from the server clock. */
export const uaeDay = (ms = Date.now()) => Math.floor((ms + UAE_OFFSET_MS) / DAY_MS)
