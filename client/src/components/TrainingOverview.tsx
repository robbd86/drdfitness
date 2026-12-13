import { useState } from "react";
import { format, isSameDay, subDays } from "date-fns";
import { ArrowUpRight, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { useWorkout, useTodaySchedule, useWorkoutSessions } from "@/hooks/use-workouts";

const number = new Intl.NumberFormat("en-GB");

export function TrainingOverview({ plans }: { plans: { id: number; name: string }[] }) {
  const history = useWorkoutSessions();
  const schedule = useTodaySchedule();
  const [offset, setOffset] = useState(0);
  const [selected, select] = useState<number | null>(null);
  const today = new Date();
  const sessions = (history.data ?? []).filter(s => s.completedAt);
  const upcoming = schedule.data?.find(item => !item.completed &&
    plans.some(p => p.id === item.workoutId) &&
    !sessions.some(s => s.dayId === item.dayId && isSameDay(s.completedAt!, today)));
  const previous = sessions.find(s => plans.some(p => p.id === s.workoutId));
  const id = upcoming?.workoutId ?? previous?.workoutId ?? plans[0]?.id;
  const { data: plan } = useWorkout(id);
  const days = [...(plan?.days ?? [])].sort((a,b) => a.order - b.order);
  const lastIndex = days.findIndex(d => d.id === previous?.dayId);
  const day = upcoming ? days.find(d => d.id === upcoming.dayId)
    : days[(lastIndex + 1) % days.length];
  const bars = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(today, offset + 6 - i);
    const entries = sessions.filter(s => isSameDay(s.completedAt!, date));
    const volume = entries.reduce((v,s) => v + (s.totalVolume ?? 0), 0);
    return { date, entries, volume };
  });
  const peak = Math.max(1, ...bars.map(b => b.volume));
  const total = bars.reduce((v,b) => v + b.volume, 0);
  const trainingDays = bars.filter(b => b.entries.length).length;
  const active = selected ?? bars.reduce((best,b,i) => b.entries.length ? i : best, 6);
  const focus = bars[active];
  function shift(delta: number) {
    select(null);
    setOffset(offset + delta);
  }

  return <div className="grid gap-4 md:grid-cols-2">
    {plan && <section className="relative isolate overflow-hidden rounded-3xl border border-orange-400/20 bg-[#1c1512] p-5 flex flex-col justify-between gap-6">
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full -z-10" viewBox="0 0 360 250" preserveAspectRatio="xMaxYMid slice">
        <defs><linearGradient id="heat"><stop stopColor="#271912"/><stop offset="1" stopColor="#a13e0b"/></linearGradient></defs>
        {Array.from({length:22}, (_, i) => <path key={i} d={`M ${55+i*9} 280 Q ${215+i*7} 160 ${235+i*9} -30`} stroke="url(#heat)" strokeWidth="4" fill="none"/>)}
      </svg>
      <div>
        <p className="text-orange-300 uppercase tracking-[.18em] text-xs font-semibold">{upcoming ? "Scheduled today" : "Training plan"}</p>
        <h2 className="mt-3 font-display text-3xl font-bold break-words">{day?.name ?? plan.name}</h2>
        {day && <p className="text-sm mt-1 text-orange-50/80 break-words">{plan.name} · {day.exercises.length} exercises</p>}
        {!upcoming && day && <p className="text-xs mt-3 text-orange-100/80">{lastIndex < 0 ? "First day in your plan" : "Next in plan order"}</p>}
      </div>
      <Link href={`/workout/${id}${day ? "?day="+day.id : ""}`} className="flex items-center justify-between bg-orange-500 text-black font-semibold rounded-xl px-4 h-12 hover:bg-orange-400">
        Open workout <ArrowRight size={20}/>
      </Link>
    </section>}
    <section className="rounded-3xl border border-white/10 bg-[#141416] p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Training volume</h2>
        <Link href="/progress" className="text-sm text-orange-400 flex items-center gap-1 py-2">Progress <ArrowUpRight size={16}/></Link>
      </div>
      {history.isError ? <button onClick={() => history.refetch()}>Retry loading sessions</button> :
        history.isLoading ? <p>Loading sessions…</p> : <>
        <div className="flex items-center justify-between">
          <div><strong className="text-2xl tabular-nums">{number.format(total)} kg</strong>
            <p className="text-xs text-zinc-400">{format(bars[0].date,"d MMM")} – {format(bars[6].date,"d MMM")} · {trainingDays} days trained</p>
          </div>
          <div className="flex">
            <button aria-label="Previous week" className="p-3 disabled:opacity-25" disabled={!sessions.some(s => s.completedAt! < bars[0].date && !isSameDay(s.completedAt!,bars[0].date))} onClick={() => shift(7)}><ChevronLeft size={18}/></button>
            <button aria-label="Next week" className="p-3 disabled:opacity-25" disabled={!offset} onClick={() => shift(-7)}><ChevronRight size={18}/></button>
          </div>
        </div>
        <div className="grid grid-cols-7 my-3">
          {bars.map(({date,volume,entries},i) => <button key={i} aria-pressed={active===i}
            aria-label={`${format(date,"d MMMM")}, ${volume} kg`} onClick={() => select(i)}
            className="flex flex-col items-center justify-end gap-2 h-20 text-xs text-zinc-400 aria-pressed:text-orange-300">
            <span className={`w-1/2 rounded-md ${!entries.length ? "bg-zinc-700" : active===i ? "bg-orange-400" : "bg-orange-700"}`}
              style={{height:entries.length ? Math.max(7,volume/peak*54) : 3}}/>
            {format(date,"EEE")}
          </button>)}
        </div>
        <p aria-live="polite" className="text-sm border-t border-white/10 pt-3 break-words">
          {format(focus.date,"d MMM")} · {focus.entries.length ? focus.entries.map(s => s.dayName).join(", ") + " · " + number.format(focus.volume) + " kg" : "No sessions logged"}
        </p>
      </>}
    </section>
  </div>;
}
