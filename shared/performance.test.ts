import test from 'node:test'
import assert from 'node:assert/strict'
import { performance as summary } from './performance.ts'

const set = (weight: number, reps: number, completed = true) => ({ weight, reps, completed })
test('skips unchecked sets and keeps the reps paired with the heaviest load', () => {
  const setData = [set(20,10), set(25,4), set(25,6), set(30,3,false)]
  assert.deepEqual(summary({ setData }), {
    sets: 3, reps: 6, weight: 25, totalVolume: 450, setData: setData.slice(0,3)
  })
})
test('empty and unticked lifts have no record', () => {
  assert.equal(summary({}), null)
  assert.equal(summary({ setData: [set(10,10,false)] }), null)
})
test('bodyweight sets count without adding external load', () => {
  assert.equal(summary({setData:[set(0,8)]})?.totalVolume, 0)
})
test('old exercise checkbox works without individual ticks', () => {
  assert.equal(summary({completed:true, setData:[set(12.5,8,false)]})?.totalVolume,100)
  assert.equal(summary({completed:true, sets:2, reps:8, weight:10})?.totalVolume,160)
})
test('invalid reps and loads cannot produce a record', () => {
  assert.equal(summary({setData:[set(-1,2),set(10,0),set(10,1.5)]}),null)
})
