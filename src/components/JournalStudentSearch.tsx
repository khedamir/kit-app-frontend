import { useEffect, useId, useRef, useState } from "react";
import { Check, Loader2, Search } from "lucide-react";
import { authApi, type JournalStudentOption } from "@/api/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/error-handler";

interface Props {
  value: JournalStudentOption | null;
  onChange: (student: JournalStudentOption | null) => void;
}

export function JournalStudentSearch({ value, onChange }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<JournalStudentOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [retry, setRetry] = useState(0);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 3 || value) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const students = await authApi.searchStudents(term, controller.signal);
        if (!controller.signal.aborted) setResults(students);
      } catch (err) {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Не удалось загрузить список студентов"));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, term, value, retry]);

  const choose = (student: JournalStudentOption) => {
    onChange(student); setOpen(false); setLoading(false); setActive(-1);
  };
  const shown = open && !value && term.length >= 3;

  return (
    <div className="space-y-3" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
      <Label htmlFor={id}>Найди себя в списке</Label>
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input ref={input} id={id} className="pl-9" value={query} maxLength={100}
          placeholder="Фамилия, имя или группа" autoComplete="off" role="combobox"
          aria-autocomplete="list" aria-expanded={shown} aria-controls={shown ? `${id}-results` : undefined}
          aria-activedescendant={shown && active >= 0 ? `${id}-option-${active}` : undefined}
          aria-describedby={`${id}-hint`} onFocus={() => setOpen(true)}
          onChange={event => {
            const text = event.target.value;
            setQuery(text); onChange(null); setResults([]); setError("");
            setLoading(text.trim().length >= 3); setActive(-1); setOpen(true);
          }}
          onKeyDown={event => {
            if (event.key === "Escape") { setOpen(false); return; }
            if (shown && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              setActive(index => {
                if (!results.length) return -1;
                if (index < 0) return event.key === "ArrowDown" ? 0 : results.length - 1;
                return (index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
              });
            }
            if (event.key === "Enter" && !value) {
              event.preventDefault();
              if (shown && active >= 0 && results[active]) choose(results[active]);
            }
          }} />
        {shown && <div className="absolute z-20 mt-2 w-full rounded-xl border bg-card shadow-lg overflow-hidden">
          <div id={`${id}-results`} role="listbox" aria-label="Студенты учебного журнала" className="max-h-64 overflow-y-auto">
            {!loading && !error && results.map((student, index) => (
              <button type="button" key={student.student_workflow_id} id={`${id}-option-${index}`}
                role="option" aria-selected={active === index} tabIndex={-1}
                className={`w-full px-4 py-3 text-left border-b last:border-0 hover:bg-muted ${active === index ? "bg-muted" : ""}`}
                onMouseDown={event => event.preventDefault()} onClick={() => choose(student)}>
                <span className="block font-medium">{student.full_name}</span>
                <span className="block text-sm text-muted-foreground">{student.group_name || "Группа не указана"}</span>
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {loading && <p className="p-4 text-sm flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Ищем в журнале…</p>}
            {!loading && error && <div className="p-4 space-y-2"><p role="alert" className="text-sm text-destructive">{error}</p><Button type="button" size="sm" variant="outline" onClick={() => setRetry(value => value + 1)}>Повторить</Button></div>}
            {!loading && !error && results.length === 0 && <p className="p-4 text-sm text-muted-foreground">Никого не нашли. Попробуй часть фамилии или добавь группу.</p>}
            {!loading && results.length === 12 && <p className="px-4 py-2 text-xs text-muted-foreground">Показаны первые 12 совпадений. Добавь имя или группу, чтобы сузить поиск.</p>}
          </div>
        </div>}
      </div>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">Подсказки появятся после 3 символов. Выбери свою запись и проверь группу.</p>
      {value && <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 flex gap-3">
        <Check className="h-5 w-5 shrink-0 text-primary mt-0.5" />
        <div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground mb-1">Выбран студент</p><p className="font-medium break-words">{value.full_name}</p><p className="text-sm text-muted-foreground">{value.group_name || "Группа не указана"}</p>
          <button type="button" className="text-xs text-primary mt-2 underline underline-offset-4" onClick={() => { onChange(null); setQuery(""); setResults([]); input.current?.focus(); }}>Выбрать другого</button>
        </div>
      </div>}
    </div>
  );
}
