import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost } from "@/lib/apiFetch";
import { api } from "@shared/routes";
import { Plus } from "lucide-react";

const split = [
  ["Push", "Incline dumbbell press", "Bench press", "Cable fly", "Lateral raise", "Triceps extension"],
  ["Pull", "Lat pulldown", "Chest-supported row", "Reverse cable fly", "Hammer curl"],
  ["Legs", "Back squat", "Bulgarian split squat", "Romanian deadlift", "Calf raise"],
  ["Upper", "Incline barbell press", "Flat dumbbell press", "Cable row", "Lateral raise", "Cable curl"],
  ["Lower", "Front squat", "Reverse lunge", "Cable hamstring curl", "Calf raise"],
];

export function StarterPlan() {
  const client = useQueryClient();
  const add = useMutation({
    mutationFn: () => apiPost("/api/data/import", {
      replaceExisting: false,
      workouts: [{
        name: "Five-day split",
        days: split.map(([name, ...lifts]) => ({
          name, exercises: lifts.map(name => ({
            name, sets: 3, reps: 10, weight: 0,
            setData: Array.from({length: 3}, () => ({reps: 10, weight: 0, completed: false}))
          }))
        }))
      }]
    }),
    onSuccess: () => client.invalidateQueries({queryKey: [api.workouts.list.path]})
  });
  return <section className="space-y-3 pt-1">
    <h2 className="text-lg font-bold">Start from a template</h2>
    <div className="rounded-2xl bg-[#17181c] border border-white/10 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Five-day split</h3>
        <span className="text-xs text-zinc-400">22 exercises</span>
      </div>
      <div className="grid grid-cols-7 gap-1 mt-4 text-center text-xs">
        {["Push","Pull","Legs","Rest","Upper","Lower","Rest"].map((label,i)=>
          <span key={i} className={label==="Rest"?"text-zinc-500":"text-zinc-200"}>
            <span className={`block mb-2 h-1 rounded-full ${label==="Rest"?"bg-zinc-700":"bg-orange-500"}`}/>
            {label}
          </span>)}
      </div>
      <p className="my-4 text-sm text-zinc-400">Starts with 3 sets of 10. Edit the sets and reps, then enter your weights.</p>
      <button className="flex gap-2 justify-center items-center text-sm font-semibold bg-white/5 rounded-xl border border-white/10 w-full h-11" disabled={add.isPending || add.isSuccess} onClick={()=>add.mutate()}>
        <Plus size={16}/>{add.isPending ? "Adding…" : "Add to my plans"}
      </button>
      {add.isError && <p role="alert">Couldn’t add the plan. Please refresh and try again.</p>}
    </div>
  </section>
}
