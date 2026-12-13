type Lift = {
  completed?: boolean | null
  sets?: number | null
  reps?: number | null
  weight?: number | null
  setData?: unknown
}

export function performance(lift: Lift) {
  const rows = Array.isArray(lift.setData) && lift.setData.length
    ? lift.setData
    : Array.from({ length: lift.sets ?? 0 }, () => ({
        reps: lift.reps, weight: lift.weight, completed: lift.completed
      }))
  // Older clients could tick the exercise without updating its individual rows.
  const whole = lift.completed && !rows.some(row => row?.completed === true)
  const done = rows.filter(row => row && (whole || row.completed === true)
    && Number.isInteger(row.reps) && row.reps > 0
    && Number.isFinite(row.weight ?? 0) && (row.weight ?? 0) >= 0)
    .map(row => ({ reps: Number(row.reps), weight: Number(row.weight ?? 0), completed: true }))
  if (!done.length) return null
  const top = done.reduce((a,b) => b.weight > a.weight ||
    (b.weight === a.weight && b.reps > a.reps) ? b : a)
  return {
    sets: done.length, weight: top.weight, reps: top.reps, setData: done,
    totalVolume: done.reduce((total,row) => total + row.weight * row.reps, 0)
  }
}
