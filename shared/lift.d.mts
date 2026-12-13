export function performance(lift: unknown): null | {
  sets:number
  weight:number
  reps:number
  totalVolume:number
  setData:{weight:number,reps:number,completed:boolean}[]
}
