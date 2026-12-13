import { TrainingOverview } from "@/components/TrainingOverview";
import { useWorkouts, useDeleteWorkout } from "@/hooks/use-workouts";
import { CreateWorkoutDialog } from "@/components/CreateWorkoutDialog";
import { DataManagement } from "@/components/DataManagement";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Trash2, ChevronRight, Calendar, Dumbbell } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  const { data: workouts, isLoading, isError, refetch } = useWorkouts();
  const deleteWorkout = useDeleteWorkout();
  const { toast } = useToast();

  const handleDelete = (e: React.MouseEvent, id: number, name: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Show confirmation toast with undo option
    const workout = workouts?.find(w => w.id === id);
    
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
      <div className="max-w-4xl mx-auto space-y-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-orange-400">{format(new Date(), "EEEE, d MMMM")}</p>
          <h1 className="text-4xl font-display font-bold tracking-tight mt-1">Training overview</h1>
        </header>
        {isError && <Button onClick={() => refetch()}>Retry loading plans</Button>}
        {workouts && workouts.length > 0 && <>
          <TrainingOverview plans={workouts} />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
            <h2 className="text-xl font-display font-bold">My plans</h2>
            <CreateWorkoutDialog />
          </div>
        </>}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 rounded-2xl w-full bg-slate-800" />
            ))}
          </div>
        ) : workouts?.length === 0 ? (
          <div className="text-center py-10 rounded-3xl border-2 border-dashed border-orange-500/30 bg-orange-500/5">
            <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mx-auto mb-4 text-white">
              <Dumbbell className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No workouts yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              Get started by creating your first workout plan. It only takes a few seconds.
            </p>
            <CreateWorkoutDialog />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {workouts?.map((workout, index) => (
              <motion.div
                key={workout.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link href={`/workout/${workout.id}`}>
                  <Card className="h-full group hover:shadow-2xl hover:shadow-orange-500/20 hover:border-orange-500/60 transition-all duration-300 bg-[#141416] backdrop-blur-sm cursor-pointer overflow-hidden border-white/10 relative hover:-translate-y-1">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="p-6 relative z-10 flex flex-col h-full">
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                          <Dumbbell className="w-5 h-5" />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mr-2 -mt-2 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => handleDelete(e, workout.id, workout.name)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <h3 className="text-xl font-bold mb-2 group-hover:text-orange-500 transition-colors">
                        {workout.name}
                      </h3>
                      
                      {workout.description && (
                        <p className="text-muted-foreground line-clamp-2 text-sm mb-4 flex-1">
                          {workout.description}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between pt-4 border-t border-orange-500/10">
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3 mr-1" />
                          {workout.createdAt && format(new Date(workout.createdAt), 'MMM d, yyyy')}
                        </div>
                        <span className="flex items-center text-sm font-medium text-orange-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all">
                          View Plan <ChevronRight className="w-4 h-4 ml-1" />
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        <div className="pt-8 border-t border-orange-500/10">
          <DataManagement />
        </div>
      </div>
    </Layout>
  );
}
