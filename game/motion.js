// Stateless visual samples. Never use the swept shape for collision tests.
const MotionFX = {
  smear({time, peak, duration, strength, contact, reduced, sample}) {
    if (reduced || strength <= 0 || duration <= 0 || time >= contact ||
        time < peak - duration / 2 || time >= peak + duration / 2) return []
    // Resample the pose curve, independent of the previous rendered frame.
    return Array.from({length: 13}, (_, i) => {
      const u = i / 12
      return {point: sample(Math.max(0, time - duration * strength * (1-u))), width: u}
    })
  }
}
if (typeof module !== 'undefined') module.exports = MotionFX
