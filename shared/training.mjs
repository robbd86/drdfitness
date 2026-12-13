import {z} from 'zod'
import {performance as lift} from './performance.ts'

const name = z.string().trim().min(1).max(180)
const text = z.string().max(5000).nullable().optional()
const reps = z.number().int().min(0).max(10000)
const load = z.number().min(0).max(100000)
const fields = z.object({
  name, reps: reps.nullable(), sets:z.number().int().min(1).max(200).nullable(),
  weight:load.nullable(), notes:text, completed:z.boolean(), useCustomSets:z.boolean(),
  setData:z.array(z.object({reps,weight:load,completed:z.boolean()})).max(200).nullable()
}).partial()
const fail = message => { throw new Error(message) }
const find = (list,id) => list.find(row=>row.id===Number(id)) ?? fail('Missing record')
function reorder(list, ids) {
  if(!Array.isArray(ids)||ids.length!==list.length||new Set(ids).size!==list.length) fail('Invalid order')
  return ids.map((id,order)=>({...find(list,id),order}))
}
export function empty() {
  return {next:1,workouts:[],sessions:[],logs:[],schedule:[],library:[]}
}

export function training(state, method, path, body={}, query='') {
  const [kind,id,action,dayId,op] = path.split('/')
  const get = method==='GET', post=method==='POST', remove=method==='DELETE'
  const put = (list,values) => {
    const row={...values,id:state.next++}
    list.push(row)
    return row
  }
  const {workouts,sessions,logs,schedule,library}=state
  const days=workouts.flatMap(w=>w.days)
  const now=new Date().toISOString()
  const addPlan=w=>put(workouts,{name:name.parse(w.name),description:text.parse(w.description)??null,createdAt:now,days:[]})
  const addDay=(w,d)=>put(w.days,{workoutId:w.id,name:name.parse(d.name),order:w.days.length,exercises:[]})
  const addLift=(day,e)=>put(day.exercises,{sets:3,reps:8,weight:0,notes:null,completed:false,useCustomSets:false,setData:null,
    ...fields.parse(e),name:name.parse(e.name),dayId:day.id,order:day.exercises.length})
  if(kind==='data'){
    if(get&&id==='export') return {workouts,logs,sessions,exportedAt:now}
    if(remove&&id==='reset'){Object.assign(state,empty()); return}
    if(post&&id==='import'){
      if(body.replaceExisting===true) workouts.length=0
      for(const plan of body.workouts){
        const w=addPlan(plan)
        for(const d of plan.days){
          const day=addDay(w,d)
          for(const e of d.exercises) addLift(day,e)
        }
      }
      return {success:true}
    }
  }
  if(kind==='workouts'){
    if(!id&&get) return workouts.map(({days,...w})=>w)
    if(!id&&post) return addPlan(body)
    const w=find(workouts,id)
    if(get) return w
    if(remove){
      workouts.splice(workouts.indexOf(w),1)
      state.schedule=schedule.filter(s=>s.workoutId!==w.id)
      return
    }
    if(post&&action==='days'){
      if(!dayId) return addDay(w,body)
      if(dayId==='reorder'){w.days=reorder(w.days,body.dayIds);return {success:true}}
      const day=find(w.days,dayId)
      if(op==='complete'){
        const entries=day.exercises.flatMap(e=>{
          const result=lift(e)
          return result?[{exerciseId:e.id,exerciseName:e.name,...result}]:[]
        })
        if(!entries.length) fail('Complete a set first')
        const base={workoutId:w.id,workoutName:w.name,dayName:day.name,completedAt:now}
        const startedAt=z.string().datetime().parse(body.startedAt??now)
        const session={...base,id:state.next++,dayId:day.id,startedAt,
          durationMinutes:Math.max(0,Math.round((Date.parse(now)-Date.parse(startedAt))/60000)),
          exerciseCount:entries.length,totalVolume:entries.reduce((sum,e)=>sum+e.totalVolume,0)}
        sessions.unshift(session)
        for(const entry of entries) logs.unshift({...entry,...base,id:state.next++,sessionId:session.id})
        for(const e of day.exercises){
          e.completed=false
          e.setData=e.setData?.map(s=>({...s,completed:false}))??null
        }
        return session
      }
    }
  }
  if(kind==='days'){
    const d=find(days,id),w=find(workouts,d.workoutId)
    if(remove){
      w.days=w.days.filter(row=>row!==d)
      state.schedule=schedule.filter(s=>s.dayId!==d.id)
      return
    }
    if(post&&action==='duplicate'){
      const copy=addDay(w,{name:d.name+' (copy)'})
      for(const e of d.exercises) addLift(copy,{...e,completed:false,setData:e.setData?.map(s=>({...s,completed:false}))??null})
      return copy
    }
    if(post&&action==='exercises'){
      if(dayId==='reorder'){d.exercises=reorder(d.exercises,body.exerciseIds);return {success:true}}
      return addLift(d,body)
    }
  }
  if(kind==='exercises'){
    const e=find(days.flatMap(d=>d.exercises),id)
    if(method==='PATCH') return Object.assign(e,fields.parse(body))
    if(remove){const d=find(days,e.dayId);d.exercises=d.exercises.filter(x=>x!==e);return}
  }
  if(get&&kind==='logs') return id==='exercise'?logs.filter(l=>l.exerciseName===decodeURIComponent(action)):logs
  if(get&&kind==='sessions') return sessions
  if(kind==='exercise-library'){
    if(get) return library.filter(e=>e.name.toLowerCase().includes(query.toLowerCase()))
    if(post) return put(library,{name:name.parse(body.name),muscleGroup:name.parse(body.muscleGroup),equipment:text.parse(body.equipment)??null,isCustom:true})
  }
  if(kind==='schedule'){
    if(get) return id==='today'?schedule.filter(s=>s.scheduledDate.slice(0,10)===now.slice(0,10)):schedule
    if(remove){state.schedule=schedule.filter(s=>s.id!==Number(id));return}
    if(post){
      const w=find(workouts,body.workoutId),d=find(w.days,body.dayId)
      return put(schedule,{workoutId:w.id,dayId:d.id,scheduledDate:new Date(body.scheduledDate).toISOString(),completed:false,notes:text.parse(body.notes)??null})
    }
  }
  fail('Unknown operation')
}
