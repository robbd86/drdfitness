import { StarterPlan } from "@/components/StarterPlan";
import { Plates } from "@/components/Plates";
import { TrainingOverview } from "@/components/TrainingOverview";
import { useWorkouts, useDeleteWorkout } from "@/hooks/use-workouts";
import { CreateWorkoutDialog } from "@/components/CreateWorkoutDialog";
import { DataManagement } from "@/components/DataManagement";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Trash2, ChevronRight, Dumbbell } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const { data: workouts, isLoading, isError, refetch } = useWorkouts();
  const deleteWorkout = useDeleteWorkout();
  const { toast } = useToast();

  const handleDelete = (e: React.MouseEvent, id: number, name: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!window.confirm(`Delete “${name}” from your plans?`)) return;
    deleteWorkout.mutate(id, {
      onSuccess: () => {
        toast({
          title: "Workout Deleted",
          description: `"${name}" has been removed.`,
          duration: 5000,
        });
      }
    });
  };

  return (
    <Layout>
      <div className="space-y-4">
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Today</h1>
          <p className="text-zinc-400 text-sm">{format(new Date(), "EEE, d MMM")}</p>
        </header>
        {isError && <Button onClick={() => refetch()}>Retry loading plans</Button>}
        {isLoading && <Skeleton className="h-40 rounded-2xl" />}
        {workouts && workouts.length === 0 && <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#191a1e] p-5">
          <Plates/>
          <div className="relative w-[62%]">
            <h2 className="text-2xl font-bold tracking-tight leading-tight">Build your first workout</h2>
            <p className="text-sm my-3 text-zinc-300">Add days and exercises as you go.</p>
            <CreateWorkoutDialog/>
          </div>
        </section>}
        {workouts?.length === 0 && <StarterPlan/>}
        {workouts && workouts.length > 0 && <TrainingOverview plans={workouts}>
          <section className="min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold text-lg">My plans</h2>
              <CreateWorkoutDialog />
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#17181c] divide-y divide-white/10">
              {workouts.map(w => <div key={w.id} className="flex items-center px-2">
                <Link href={`/workout/${w.id}`} className="flex flex-1 items-center gap-3 min-w-0 py-3 pl-2">
                  <Dumbbell size={18} className="text-orange-400 shrink-0"/>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold break-words">{w.name}</h3>
                    {w.description && <p className="text-sm truncate text-zinc-400">{w.description}</p>}
                  </div>
                  <ChevronRight size={16} className="text-zinc-400 shrink-0"/>
                </Link>
                <button aria-label={`Delete ${w.name}`} className="p-3 ml-1 text-zinc-500 hover:text-red-400" onClick={e=>handleDelete(e,w.id,w.name)}><Trash2 size={16}/></button>
              </div>)}
            </div>
          </section>
        </TrainingOverview>}
        <details className="text-sm text-zinc-400">
          <summary className="cursor-pointer py-3">Manage workout data</summary>
          <DataManagement />
        </details>
      </div>
    </Layout>
  );
}
