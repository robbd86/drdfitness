type Lift = {
  completed?: boolean | null
  sets?: number | null
  reps?: number | null
  weight?: number | null
  setData?: unknown
}

import { performance as summarize } from './lift.mjs'

export function performance(lift: Lift) {
  return summarize(lift)
}
