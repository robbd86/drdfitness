import { useLayoutEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useCreateDay } from "@/hooks/use-workouts";

interface Props {
  workoutId: number;
  order: number;
  onCreated: (id: number) => void;
}

export function AddDayForm({ workoutId, order, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const create = useCreateDay();
  const editing = open || order === 0;

  // Some Android browsers pan the visual viewport without resizing the page.
  useLayoutEffect(() => {
    if (!editing) return;
    const viewport = window.visualViewport;
    const reveal = () => {
      if (document.activeElement !== input.current || !form.current) return;
      const top = form.current.getBoundingClientRect().top - (viewport?.offsetTop ?? 0);
      if (top < 0 || top + 110 > (viewport?.height ?? innerHeight)) {
        window.scrollBy({ top: top - 8, behavior: "instant" });
      }
    };
    viewport?.addEventListener("resize", reveal);
    reveal();
    return () => viewport?.removeEventListener("resize", reveal);
  }, [editing]);

  function cancel() {
    if (create.isPending) return;
    create.reset();
    setName("");
    setOpen(false);
    input.current?.blur();
  }

  if (!editing) return (
    <button type="button" onClick={() => setOpen(true)}
      className="inline-flex items-center gap-1 min-h-11 px-2 text-sm font-semibold text-orange-400">
      <Plus size={17} /> Add day
    </button>
  );

  return (
    <form ref={form} autoComplete="off" className="w-full rounded-2xl border border-white/10 bg-[#18191d] px-3 pb-3 mb-2"
      onKeyDown={event => { if (event.key === "Escape") cancel(); }}
      onSubmit={event => {
        event.preventDefault();
        if (!name.trim() || create.isPending) return;
        create.mutate({ workoutId, name: name.trim(), order }, {
          onSuccess(day) {
            input.current?.blur();
            setOpen(false);
            setName("");
            onCreated(day.id);
          }
        });
      }}>
      <div className="flex h-11 items-center justify-between">
        <label htmlFor="training-day" className="font-semibold text-sm">
          {order ? "New training day" : "Add your first training day"}
        </label>
        {order > 0 && <button type="button" disabled={create.isPending} aria-label="Cancel adding day"
          onClick={cancel} className="grid place-items-center h-11 w-11 -mr-2 text-zinc-400"><X size={18}/></button>}
      </div>
      <div className="flex items-center gap-2">
        <input ref={input} id="training-day" type="text" autoComplete="off" enterKeyHint="done"
          autoFocus={open} placeholder="Day name" maxLength={180} value={name}
          readOnly={create.isPending} onChange={event => setName(event.target.value)}
          className="min-w-0 flex-1 h-12 rounded-xl bg-[#0b0c0e] border border-white/15 px-3 text-base outline-none focus:border-orange-400"/>
        <button type="submit" disabled={!name.trim() || create.isPending}
          className="h-12 px-4 rounded-xl bg-[#ff7938] text-black font-bold disabled:opacity-50">
          {create.isPending ? "Saving…" : "Save"}
        </button>
      </div>
      {create.isError && <p role="alert" className="mt-2 text-sm text-orange-300">Couldn’t save this day. Try again.</p>}
      <div className="flex flex-wrap gap-x-1 mt-1 -mb-2">
        {["Push","Pull","Legs","Upper","Lower"].map(label =>
          <button key={label} type="button" disabled={create.isPending} aria-pressed={name === label}
            className="min-h-11 text-xs font-medium px-2 text-zinc-300 aria-pressed:text-orange-400"
            onClick={() => setName(label)}>{label}</button>)}
      </div>
    </form>
  );
}
