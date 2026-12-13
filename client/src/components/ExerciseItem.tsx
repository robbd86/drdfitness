import { type Exercise } from "@shared/schema";
import { useUpdateExercise, useDeleteExercise, useExerciseLogs } from "@/hooks/use-workouts";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Trash2, GripVertical, Settings2, TrendingUp, TrendingDown, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { EditExerciseDialog } from "./EditExerciseDialog";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface EditableInputProps {
  value: number;
  onSave: (value: string) => void;
  inputMode: "numeric" | "decimal";
  className?: string;
  testId: string;
}

function EditableInput({ value, onSave, inputMode, className, testId }: EditableInputProps) {
  const [localValue, setLocalValue] = useState(String(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setLocalValue(String(value));
    }
  }, [value]);

  const handleBlur = () => {
    if (localValue !== String(value)) {
      onSave(localValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      inputRef.current?.blur();
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={inputMode}
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={className}
      aria-label={`${inputMode === "decimal" ? "Weight in kilograms" : "Reps"} for set ${Number(testId.split("-").pop()) + 1}`}
      data-testid={testId}
    />
  );
}

interface ExerciseItemProps {
  initiallyOpen?: boolean;
  exercise: Exercise;
  workoutId: number;
}

type SetDataEntry = {
  reps?: number;
  weight?: number;
  completed?: boolean;
};

export function ExerciseItem({ exercise, workoutId, initiallyOpen }: ExerciseItemProps) {
  const updateExercise = useUpdateExercise();
  const deleteExercise = useDeleteExercise();
  const { toast } = useToast();
  const [showSets, setShowSets] = useState(Boolean(initiallyOpen));
  
  // Fetch previous performance
  const { data: previousLogs } = useExerciseLogs(exercise.name);
  const lastLog = previousLogs?.[0];

  const setData: SetDataEntry[] = (exercise.setData as SetDataEntry[] | null) ?? [];

  const formatKg = (value: number) =>
    value.toLocaleString(undefined, {
      minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
      maximumFractionDigits: 1,
    });
  
  // Calculate if current weight is higher/lower than last session
  const currentMaxWeight = setData.reduce(
    (max, s) => Math.max(max, s.weight ?? 0),
    0
  ) || exercise.weight || 0;
  const lastWeight = lastLog?.weight || 0;
  const weightTrend = currentMaxWeight > lastWeight ? "up" : currentMaxWeight < lastWeight ? "down" : "same";

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: exercise.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 0,
  };

  const handleToggle = (checked: boolean) => {
    updateExercise.mutate({
      id: exercise.id,
      workoutId,
      setData: setData.map(row => ({ ...row, completed: checked })),
      completed: checked
    });
  };

  const handleWeightChange = (setIndex: number, value: string) => {
    const newData = [...setData];
    if (!newData[setIndex]) return;
    const parsed = parseFloat(value);
    newData[setIndex].weight = isNaN(parsed) ? 0 : Math.max(0, parsed);
    updateExercise.mutate({ id: exercise.id, workoutId, setData: newData });
  };

  const handleRepsChange = (setIndex: number, value: string) => {
    const newData = [...setData];
    if (!newData[setIndex]) return;
    const parsed = parseInt(value, 10);
    newData[setIndex].reps = isNaN(parsed) ? 1 : Math.max(1, parsed);
    updateExercise.mutate({ id: exercise.id, workoutId, setData: newData });
  };

  const toggleSetComplete = (setIndex: number) => {
    const newData = [...setData];
    if (!newData[setIndex]) return;
    newData[setIndex].completed = !newData[setIndex].completed;
    
    // Auto-complete main exercise if all sets are done
    const allDone = newData.length > 0 && newData.every((s) => Boolean(s.completed));
    updateExercise.mutate({ 
      id: exercise.id, 
      workoutId, 
      setData: newData,
      completed: allDone
    });
  };

  const applyProgression = (target: { weight: number; reps: number }) => {
    if (!setData.length) return;
    const newData = setData.map((s) => ({
      ...s,
      weight: target.weight,
      reps: target.reps,
      completed: false,
    }));

    updateExercise.mutate({
      id: exercise.id,
      workoutId,
      weight: target.weight,
      reps: target.reps,
      setData: newData,
      completed: false,
    });
  };

  const getProgressionSuggestions = () => {
    if (!lastLog) return [] as Array<{ label: string; target: { weight: number; reps: number } }>;
    const lastWeight = Number(lastLog.weight ?? 0);
    const lastReps = Number(lastLog.reps ?? 0);
    if (!(lastWeight > 0) || !(lastReps > 0)) return [];

    const weightStep = 2.5;
    return [
      {
        label: `Aim: ${formatKg(lastWeight)}kg × ${lastReps + 1}`,
        target: { weight: lastWeight, reps: lastReps + 1 },
      },
      {
        label: `Aim: ${formatKg(lastWeight + weightStep)}kg × ${lastReps}`,
        target: { weight: lastWeight + weightStep, reps: lastReps },
      },
    ];
  };

  const addSet = () => {
    const last = setData[setData.length - 1];
    const next: SetDataEntry = {
      reps: last?.reps ?? exercise.reps ?? 1,
      weight: last?.weight ?? exercise.weight ?? 0,
      completed: false,
    };
    const newData = [...setData, next];
    updateExercise.mutate({
      id: exercise.id,
      workoutId,
      setData: newData,
      sets: newData.length,
      completed: false,
    });
  };

  const removeLastSet = () => {
    if (setData.length <= 1) return;
    const newData = setData.slice(0, -1);
    const allDone = newData.length > 0 && newData.every((s) => Boolean(s.completed));
    updateExercise.mutate({
      id: exercise.id,
      workoutId,
      setData: newData,
      sets: newData.length,
      completed: allDone,
    });
  };

  // Initialize sets if needed
  useEffect(() => {
    if (!setData || setData.length === 0) {
      const setCount = Math.max(1, exercise.sets ?? 1);
      const initialSets: SetDataEntry[] = Array.from({ length: setCount }).map(() => ({
        weight: exercise.weight || 0,
        reps: exercise.reps ?? 1,
        completed: false
      }));
      updateExercise.mutate({ id: exercise.id, workoutId, setData: initialSets });
    }
  }, [exercise.id, exercise.sets, exercise.weight, exercise.reps, exercise.setData, workoutId]);

  if (!setData || setData.length === 0) {
    return (
      <Card className="p-4 border-white/10 bg-[#17181c] rounded-2xl">
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-5 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      ref={setNodeRef} 
      style={style}
      className={cn(
        "group relative border-white/10 bg-[#17181c] rounded-2xl transition-all duration-300",
        exercise.completed && "opacity-60 bg-secondary/10",
        isDragging && "shadow-xl ring-2 ring-orange-500 border-orange-500/50"
      )}
    >
      <div className="p-3 md:p-4">
        <div className="flex items-start gap-1.5">
          <div {...attributes} {...listeners} className="mt-1 cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-orange-500 transition-colors">
            <GripVertical className="h-5 w-5" />
          </div>

          <Checkbox 
            checked={exercise.completed || false} 
            onCheckedChange={handleToggle}
            className="mt-1 h-5 w-5 rounded-md border-2"
          />
          
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <h4 className={cn(
                "font-bold text-base md:text-lg tracking-tight break-words min-w-0",
                exercise.completed && "line-through text-muted-foreground"
              )}>
                {exercise.name}
              </h4>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-expanded={showSets} className="h-10 w-auto gap-1 text-orange-400 px-1"
                  onClick={() => setShowSets(!showSets)}
                  data-testid={`button-expand-sets-${exercise.id}`}
                >
                  {showSets ? "Hide sets" : "Log sets"}<Settings2 className={cn("h-4 w-4 transition-transform", showSets && "rotate-90")} />
                </Button>
                <EditExerciseDialog exercise={exercise} workoutId={workoutId} />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  aria-label="Delete exercise" onClick={() => window.confirm("Delete this exercise?") && deleteExercise.mutate({ id: exercise.id, workoutId })}
                  data-testid={`button-delete-exercise-${exercise.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-1">
              <Badge variant="secondary" className="font-mono px-2 py-0 h-6 text-xs">
                {exercise.sets} Sets
              </Badge>
              <Badge variant="outline" className="font-mono px-2 py-0 h-6 text-xs border-orange-500/20 text-orange-500">
                {exercise.reps} Reps
              </Badge>
              {Boolean(exercise.weight) && (
                <Badge variant="outline" className="bg-orange-500/10 text-orange-300 hover:bg-orange-500/20 border-none px-2 py-0 h-6 text-xs font-bold">
                  {exercise.weight} KG
                </Badge>
              )}
              {lastLog && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "font-mono px-2 py-0 h-6 text-xs cursor-help",
                          weightTrend === "up" && "border-green-500/30 text-green-500",
                          weightTrend === "down" && "border-red-500/30 text-red-500",
                          weightTrend === "same" && "border-muted-foreground/30 text-muted-foreground"
                        )}
                      >
                        {weightTrend === "up" && <TrendingUp className="w-3 h-3 mr-1" />}
                        {weightTrend === "down" && <TrendingDown className="w-3 h-3 mr-1" />}
                        {weightTrend === "same" && <Minus className="w-3 h-3 mr-1" />}
                        Last: {lastLog.weight}kg
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="font-medium">Last session: {lastLog.sets} sets · Best {lastLog.reps} @ {lastLog.weight}kg</p>
                      <p className="text-xs text-muted-foreground">{new Date(lastLog.completedAt).toLocaleDateString()}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
        </div>

        {showSets && (
          <div className="mt-2 space-y-2 border-t border-border/20 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
            {setData.map((set, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "flex items-center justify-between p-2 rounded-lg transition-colors gap-2",
                  set.completed ? "bg-orange-500/10 ring-1 ring-inset ring-orange-500/30" : "bg-secondary/20"
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-muted-foreground w-5">#{idx + 1}</span>
                  <Checkbox 
                    checked={Boolean(set.completed)} 
                    onCheckedChange={() => toggleSetComplete(idx)}
                    aria-label={`Complete ${exercise.name} set ${idx + 1}`}
                    className="h-11 w-11 rounded-xl border-orange-500/40 data-[state=checked]:bg-orange-500"
                  />
                </div>

                <div className="flex flex-col items-center">
                  <EditableInput
                    value={set.reps ?? exercise.reps ?? 1}
                    onSave={(val) => handleRepsChange(idx, val)}
                    inputMode="numeric"
                    className={cn(
                      "w-14 h-11 text-center text-base font-bold font-mono bg-background border border-border/50 rounded",
                      set.completed && "line-through text-muted-foreground"
                    )}
                    testId={`input-reps-${idx}`}
                  />
                  <span className="text-[11px] text-muted-foreground uppercase font-bold mt-0.5">Reps</span>
                </div>

                <div className="flex flex-col items-center">
                  <EditableInput
                    value={set.weight ?? exercise.weight ?? 0}
                    onSave={(val) => handleWeightChange(idx, val)}
                    inputMode="decimal"
                    className="w-16 h-11 text-center text-base font-bold font-mono bg-background border border-border/50 rounded"
                    testId={`input-weight-${idx}`}
                  />
                  <span className="text-[11px] text-muted-foreground uppercase font-bold mt-0.5">KG</span>
                </div>
              </div>
            ))}

            {(() => {
              const suggestions = getProgressionSuggestions();
              if (!suggestions.length) return null;
              return (
                <div className="p-2 rounded-lg bg-orange-500/5 border border-orange-500/20">
                  <div className="text-xs text-muted-foreground mb-2">
                    Progressive overload suggestion (based on last session)
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {suggestions.map((s) => (
                      <Button
                        key={s.label}
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="justify-start"
                        onClick={() => applyProgression(s.target)}
                        data-testid={`button-apply-progression-${exercise.id}-${s.target.weight}-${s.target.reps}`}
                      >
                        {s.label}
                      </Button>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-2 gap-2 mt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={addSet}
                data-testid={`button-add-set-${exercise.id}`}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add set
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={removeLastSet}
                disabled={setData.length <= 1}
                data-testid={`button-remove-last-set-${exercise.id}`}
              >
                <Minus className="mr-2 h-4 w-4" />
                Remove last
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
