// Same fixed inputs as tests/horde.cjs. Only tick() is timed.
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

function session(folder) {
  const game = require(path.resolve(folder, 'horde.js')).createHorde(71)
  const initial = game.state()
  return build => {
    game.key('r', true)
    assert.deepEqual(game.state(), initial, 'restart retained combat state')
    for (const key of ['Enter', 'f', 'j']) game.key(key, true)
    const times = []
    let peak = 0
    for (let i = 0; i < 5500 && game.data.phase !== 'won'; i++) {
      game.move(Math.cos(i / 85), Math.sin(i / 85))
      if (game.data.phase === 'upgrade') game.choose(build)
      const t = game.data.time
      const start = performance.now()
      game.tick(1 / 60)
      times.push((performance.now() - start) * 1000)
      const s = game.data
      if (!(s.time > t && Number.isFinite(s.x + s.z + s.hp + s.time)))
        throw Error('invalid state or stalled simulation at tick ' + i)
      peak = Math.max(peak, s.units.length)
      if (i % 60 === 0)
        assert(s.units.every(u => Number.isFinite(u.x + u.z + u.hp)), 'invalid enemy state')
    }
    const end = game.state()
    assert.equal(end.phase, 'won')
    assert.equal(end.score, end.auto + end.manual + end.blade)
    assert(peak <= 284 && end.swings > 0 && end.slashes > 0)
    times.sort((a,b) => a-b)
    return {build, ticks:times.length, peak, end,
      p95_us:times[Math.ceil(times.length * .95)-1],
      total_ms:times.reduce((a,b) => a+b, 0)/1000}
  }
}

const [base, head, output] = process.argv.slice(2)
const run = {base:session(base), head:session(head)}
for (const side of ['base','head']) run[side](0)
const pairs = []
for (let i=0; i<6; i++) {
  const pair = {}
  for (const side of i%2 ? ['head','base'] : ['base','head']) {
    try { pair[side] = run[side](Math.floor(i/2)%2) }
    catch (err) { throw Error(side+' round '+i+': '+err.message, {cause:err}) }
  }
  pairs.push(pair)
}
fs.writeFileSync(output, JSON.stringify(pairs, null, 2))
