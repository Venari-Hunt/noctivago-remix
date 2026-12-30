import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

// Vite's "?raw" imports give a file as text; plain node needs to be told.
registerHooks({
  load: (url, context, next) => (url.endsWith('?raw') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context))
})
const { PreviewSource } = await import('../src/audio/PreviewSource.js')

test('the loop crossfade lasts as long as the tail it covers at any Speed', () => {
  for (const [rate, seconds] of [[1, 0.4], [2, 0.2], [0.5, 0.8]]) {
    const ends = []
    const voice = () => ({ audioEl: { playbackRate: rate, play: async () => {} }, crossfadeGain: { gain: { cancelScheduledValues() {}, setValueAtTime() {}, setValueCurveAtTime(c, at, d) { ends.push(at + d) }, linearRampToValueAtTime(v, at) { ends.push(at) } } } })
    const voices = [voice(), voice()]
    const self = { voices, activeIndex: 0, _inactiveVoice: () => voices[1], engine: { context: { currentTime: 10 } }, _regionStart: () => 0 }
    PreviewSource.prototype._startCrossfade.call(self, 0.4)
    assert.ok(Math.abs(Math.max(...ends) - 10 - seconds) < 1e-9, `at ${rate}x it ends after ${Math.max(...ends) - 10} s`)
  }
})
