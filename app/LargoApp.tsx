"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Annotation, Lesson, PracticeState, Technique, emptyTab, newId, noteLabel, tabToAscii } from "./domain";
import { repository } from "./storage";

const APP_NAME = "Largo";
const DEMO_LESSON: Lesson = { id: "lesson-demo", date: "2026-08-19", title: "Blues y bends", teacher: "", notes: "Resolución sobre terceras de acordes dominantes." };
const DEMOS: Annotation[] = [
  { id: "bend-demo", lessonId: DEMO_LESSON.id, title: "Bend blues", tab: { ...emptyTab(), chords: [{ id: "c1", symbol: "A7", position: 1 }], notes: [
    { id: "n1", stringId: 2, fret: 7, position: 2, technique: "bend", techniqueTarget: 9 },
    { id: "n2", stringId: 1, fret: 5, position: 7, technique: "hammer", techniqueTarget: 8 },
    { id: "n3", stringId: 1, fret: 8, position: 12, technique: "pull", techniqueTarget: 5 },
    { id: "n4", stringId: 2, fret: 7, position: 18 },
  ] }, tempo: 70, feel: "Shuffle", notes: "Resolver el bend sobre la tercera del acorde.", tags: ["blues", "bend", "pentatónica"], practiceState: "practicing", repetitions: 6, targetRepetitions: 10, createdAt: "2026-08-19T10:00:00Z" },
  { id: "chords-demo", lessonId: DEMO_LESSON.id, title: "Dominantes", tab: { ...emptyTab(), chords: ["F9", "Bb9", "C9", "Bb9"].map((symbol, i) => ({ id: `c${i + 4}`, symbol, position: i * 6 })) }, notes: "Practicar cambio de escala/arpegio siguiendo cada acorde.", tags: ["acordes", "blues"], practiceState: "pending", repetitions: 0, targetRepetitions: 10, createdAt: "2026-08-18T10:00:00Z" },
];

type View = "home" | "lessons" | "practice" | "settings" | "editor" | "practice-focus";
const techniqueOptions: { id: Technique; label: string }[] = [
  { id: "hammer", label: "Hammer" }, { id: "pull", label: "Pull-off" }, { id: "slide-up", label: "Slide ↗" },
  { id: "slide-down", label: "Slide ↘" }, { id: "bend", label: "Bend" }, { id: "release", label: "Release" },
  { id: "vibrato", label: "Vibrato" }, { id: "palm-mute", label: "Palm mute" }, { id: "dead", label: "Mute" }, { id: "let-ring", label: "Let ring" },
];
const stateLabel: Record<PracticeState, string> = { pending: "○ Pendiente", practicing: "◐ Practicando", mastered: "✓ Sale" };

export default function LargoApp() {
  const [view, setView] = useState<View>("home");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([repository.allAnnotations(), repository.allLessons()]).then(async ([saved, savedLessons]) => {
      if (!saved.length) { for (const item of DEMOS) await repository.saveAnnotation(item); saved = DEMOS; }
      if (!savedLessons.length) { await repository.saveLesson(DEMO_LESSON); savedLessons = [DEMO_LESSON]; }
      setAnnotations(saved.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setLessons(savedLessons);
      setReady(true);
    }).catch(() => { setAnnotations(DEMOS); setLessons([DEMO_LESSON]); setReady(true); });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.toLocaleLowerCase();
    return annotations.filter(a => [a.title, a.notes, a.tags.join(" "), a.tab.chords.map(c => c.symbol).join(" ")].join(" ").toLocaleLowerCase().includes(needle));
  }, [annotations, query]);

  const startNew = () => {
    setDraft({ id: newId(), title: "", tab: emptyTab(), notes: "", tags: [], practiceState: "pending", repetitions: 0, targetRepetitions: 10, createdAt: new Date().toISOString() });
    setView("editor");
  };
  const edit = (annotation: Annotation) => { setDraft(structuredClone(annotation)); setView("editor"); };
  const save = async (annotation: Annotation) => {
    const normalized = { ...annotation, title: annotation.title.trim() || "Anotación sin título" };
    await repository.saveAnnotation(normalized);
    setAnnotations(current => [normalized, ...current.filter(item => item.id !== normalized.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    setDraft(null); setView("home");
  };

  if (!ready) return <main className="loading"><span className="brand-mark">L</span><p>Abriendo tu cuaderno…</p></main>;
  if (view === "editor" && draft) return <Editor draft={draft} lessons={lessons} onChange={setDraft} onSave={save} onClose={() => setView("home")} />;
  if (view === "practice-focus" && draft) return <PracticeFocus annotation={draft} onChange={async updated => { setDraft(updated); await repository.saveAnnotation(updated); setAnnotations(items => items.map(i => i.id === updated.id ? updated : i)); }} onClose={() => { setDraft(null); setView("practice"); }} />;

  return <div className="app-shell">
    <header className="topbar"><div><span className="eyebrow">CUADERNO DE GUITARRA</span><h1>{APP_NAME}</h1></div><button className="avatar" aria-label="Ajustes" onClick={() => setView("settings")}>IL</button></header>
    <main className="main-content">
      {view === "home" && <>
        <section className="hero"><p>Miércoles, 19 de agosto</p><h2>¿Qué vamos a<br/><em>guardar hoy?</em></h2><button className="primary-action" onClick={startNew}><span>＋</span><span><strong>Nueva anotación</strong><small>Tablatura, acorde, audio o idea</small></span><b>→</b></button></section>
        <Search value={query} onChange={setQuery}/>
        <SectionTitle title="Recientes" action={`${filtered.length} ideas`} />
        <AnnotationList items={filtered.slice(0, 5)} onEdit={edit} onPractice={item => { setDraft(item); setView("practice-focus"); }} />
      </>}
      {view === "lessons" && <Lessons lessons={lessons} annotations={annotations} onNew={async lesson => { await repository.saveLesson(lesson); setLessons(items => [lesson, ...items]); }} onEdit={edit} />}
      {view === "practice" && <><div className="page-heading"><span className="eyebrow">TU RUTINA</span><h2>Práctica</h2><p>Un poco mejor, una repetición a la vez.</p></div>{(["practicing", "pending", "mastered"] as PracticeState[]).map(state => <section key={state} className="practice-group"><SectionTitle title={stateLabel[state]} action={`${annotations.filter(a => a.practiceState === state).length}`} /><AnnotationList items={annotations.filter(a => a.practiceState === state)} onEdit={edit} onPractice={item => { setDraft(item); setView("practice-focus"); }} /></section>)}</>}
      {view === "settings" && <Settings annotations={annotations} lessons={lessons} />}
    </main>
    <button className="floating-add" aria-label="Nueva anotación" onClick={startNew}>＋</button>
    <nav className="bottom-nav">{([ ["home", "⌂", "Inicio"], ["lessons", "◇", "Clases"], ["practice", "▷", "Práctica"], ["settings", "⚙", "Ajustes"] ] as [View,string,string][]).map(([id, icon, label]) => <button key={id} className={view === id ? "active" : ""} onClick={() => setView(id)}><span>{icon}</span>{label}</button>)}</nav>
  </div>;
}

function Search({ value, onChange }: { value: string; onChange: (value: string) => void }) { return <label className="search"><span>⌕</span><input value={value} onChange={e => onChange(e.target.value)} placeholder="Buscar licks, acordes, tags…" /></label>; }
function SectionTitle({ title, action }: { title: string; action: string }) { return <div className="section-title"><h3>{title}</h3><span>{action}</span></div>; }
function AnnotationList({ items, onEdit, onPractice }: { items: Annotation[]; onEdit: (item: Annotation) => void; onPractice: (item: Annotation) => void }) {
  if (!items.length) return <div className="empty">No hay nada acá todavía.</div>;
  return <div className="annotation-list">{items.map(item => <article className="annotation-row" key={item.id} onClick={() => onEdit(item)}><div className="row-meta"><span>{item.tab.chords[0]?.symbol || "TAB"}</span><small>{item.tempo ? `${item.tempo} BPM` : "IDEA"}</small></div><div className="row-body"><h4>{item.title}</h4><pre>{tabToAscii(item.tab, 15).split("\n").slice(0,3).join("\n")}</pre><div className="tag-line">{item.tags.slice(0,3).map(tag => <span key={tag}>#{tag}</span>)}</div></div><button className="play-mini" aria-label={`Practicar ${item.title}`} onClick={e => { e.stopPropagation(); onPractice(item); }}>▷</button></article>)}</div>;
}

function Lessons({ lessons, annotations, onNew, onEdit }: { lessons: Lesson[]; annotations: Annotation[]; onNew: (lesson: Lesson) => void; onEdit: (item: Annotation) => void }) {
  const [creating, setCreating] = useState(false); const [title, setTitle] = useState("");
  return <><div className="page-heading"><span className="eyebrow">ARCHIVO</span><h2>Clases</h2><p>Lo que aprendiste, ordenado por encuentro.</p></div><button className="outline-action" onClick={() => setCreating(true)}>＋ Agregar clase</button>{creating && <div className="inline-form"><input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej. Bends y vibrato"/><button onClick={() => { onNew({ id: newId(), date: new Date().toISOString().slice(0,10), title: title || "Nueva clase", notes: "" }); setCreating(false); setTitle(""); }}>Guardar</button></div>}<div className="lesson-list">{lessons.sort((a,b) => b.date.localeCompare(a.date)).map(lesson => { const content = annotations.filter(a => a.lessonId === lesson.id); return <section className="lesson" key={lesson.id}><div className="lesson-date"><b>{new Date(`${lesson.date}T12:00:00`).getDate()}</b><span>{new Date(`${lesson.date}T12:00:00`).toLocaleDateString("es-AR", { month: "short" })}</span></div><div><h3>{lesson.title}</h3><p>{lesson.notes || `${content.length} anotaciones`}</p>{content.map(item => <button className="lesson-item" key={item.id} onClick={() => onEdit(item)}>→ {item.title}</button>)}<button className="text-action" onClick={() => exportLessonPdf(lesson, content)}>Exportar clase ↗</button></div></section>; })}</div></>;
}

function Editor({ draft, lessons, onChange, onSave, onClose }: { draft: Annotation; lessons: Lesson[]; onChange: (draft: Annotation) => void; onSave: (draft: Annotation) => void; onClose: () => void }) {
  const [stringId, setStringId] = useState(2); const [selectedId, setSelectedId] = useState<string>(); const [history, setHistory] = useState<Annotation[]>([]); const [future, setFuture] = useState<Annotation[]>([]); const [recentFrets, setRecentFrets] = useState([5,7,8,10,12]);
  const selected = draft.tab.notes.find(n => n.id === selectedId);
  const update = (next: Annotation) => { setHistory(h => [...h.slice(-29), structuredClone(draft)]); setFuture([]); onChange(next); };
  const addFret = (fret: number) => { const position = Math.max(2, ...draft.tab.notes.map(n => n.position + noteLabel(n).length + 2)); const note = { id: newId(), stringId, fret, position }; update({ ...draft, tab: { ...draft.tab, notes: [...draft.tab.notes, note] } }); setSelectedId(note.id); setRecentFrets(current => [fret, ...current.filter(f => f !== fret)].slice(0,5)); };
  const applyTechnique = (technique: Technique) => { if (!selected) return; const needsTarget = ["hammer","pull","slide-up","slide-down","bend","release"].includes(technique); const target = needsTarget ? Math.min(24, selected.fret + (technique === "pull" || technique === "slide-down" || technique === "release" ? -2 : 2)) : undefined; update({ ...draft, tab: { ...draft.tab, notes: draft.tab.notes.map(n => n.id === selected.id ? { ...n, technique, techniqueTarget: target } : n) } }); };
  const undo = () => { const previous = history.at(-1); if (!previous) return; setFuture(f => [structuredClone(draft), ...f]); setHistory(h => h.slice(0,-1)); onChange(previous); };
  const redo = () => { const next = future[0]; if (!next) return; setHistory(h => [...h, structuredClone(draft)]); setFuture(f => f.slice(1)); onChange(next); };
  return <div className="editor-screen"><header className="editor-header"><button onClick={onClose}>←</button><span>{draft.id.includes("demo") ? "EDITAR ANOTACIÓN" : "NUEVA ANOTACIÓN"}</span><button className="save-button" onClick={() => onSave(draft)}>Guardar</button></header><main>
    <input className="title-input" value={draft.title} onChange={e => onChange({ ...draft, title: e.target.value })} placeholder="¿Qué estás aprendiendo?" aria-label="Título" />
    <div className="quick-meta"><label>BPM <input type="number" value={draft.tempo ?? ""} onChange={e => onChange({ ...draft, tempo: Number(e.target.value) || undefined })} placeholder="—"/></label><label>FEEL <input value={draft.feel ?? ""} onChange={e => onChange({ ...draft, feel: e.target.value })} placeholder="Shuffle"/></label><label>CLASE <select value={draft.lessonId ?? ""} onChange={e => onChange({ ...draft, lessonId: e.target.value || undefined })}><option value="">Sin clase</option>{lessons.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label></div>
    <div className="editor-toolbar"><span>TABLatura</span><div><button disabled={!history.length} onClick={undo}>↶</button><button disabled={!future.length} onClick={redo}>↷</button></div></div>
    <div className="chord-editor"><span>ACORDES</span><input value={draft.tab.chords.map(c => c.symbol).join(" | ")} onChange={e => onChange({ ...draft, tab: { ...draft.tab, chords: e.target.value.split("|").map((symbol,i) => ({ id: draft.tab.chords[i]?.id ?? newId(), symbol: symbol.trim(), position: i * 6 })).filter(c => c.symbol) } })} placeholder="A7 | D9 | E9"/></div>
    <div className="tab-editor" role="group" aria-label="Editor de tablatura"><div className="chord-track">{draft.tab.chords.map(chord => <span key={chord.id} style={{ left: `${Math.min(86, 9 + chord.position * 3)}%` }}>{chord.symbol}</span>)}</div>{draft.tab.strings.map(string => <button key={string.id} className={`tab-string ${stringId === string.id ? "active" : ""}`} onClick={() => setStringId(string.id)}><b>{string.label}</b><span className="line"></span>{draft.tab.notes.filter(n => n.stringId === string.id).map(note => <i key={note.id} className={selectedId === note.id ? "selected" : ""} style={{ left: `${Math.min(89, 11 + note.position * 3.3)}%` }} onClick={e => { e.stopPropagation(); setSelectedId(note.id); }}>{noteLabel(note)}</i>)}</button>)}</div>
    <p className="editor-hint">Tocá una cuerda y elegí un traste. Tocá una nota para aplicarle técnica.</p>
    {selected && <div className="note-actions"><div><strong>Nota {noteLabel(selected)}</strong><button onClick={() => { update({ ...draft, tab: { ...draft.tab, notes: draft.tab.notes.filter(n => n.id !== selected.id) } }); setSelectedId(undefined); }}>Borrar</button></div><div className="technique-scroll">{techniqueOptions.map(option => <button key={option.id} className={selected.technique === option.id ? "active" : ""} onClick={() => applyTechnique(option.id)}>{option.label}</button>)}</div></div>}
    <div className="fret-picker"><div><span>TRASTES</span><div className="recent">Recientes {recentFrets.map(f => <button key={f} onClick={() => addFret(f)}>{f}</button>)}</div></div><div className="fret-grid">{Array.from({length:25},(_,f) => <button key={f} onClick={() => addFret(f)}>{f}</button>)}</div></div>
    <label className="notes-field"><span>NOTAS</span><textarea value={draft.notes} onChange={e => onChange({ ...draft, notes: e.target.value })} placeholder="Algo importante para recordar…"/></label><label className="notes-field"><span>TAGS</span><input value={draft.tags.join(", ")} onChange={e => onChange({ ...draft, tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })} placeholder="blues, bend, clase"/></label>
    <div className="editor-bottom-actions"><button onClick={() => exportAnnotationPdf(draft)}>Exportar PDF ↗</button><button className="primary-small" onClick={() => onSave(draft)}>Guardar anotación</button></div>
  </main></div>;
}

function PracticeFocus({ annotation, onChange, onClose }: { annotation: Annotation; onChange: (a: Annotation) => void; onClose: () => void }) {
  const [playing, setPlaying] = useState(false); const timer = useRef<number>(); const audio = useRef<AudioContext>();
  const stop = () => { setPlaying(false); if (timer.current) window.clearTimeout(timer.current); };
  const tick = () => { if (!audio.current) audio.current = new AudioContext(); const ctx = audio.current; const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.frequency.value = 880; gain.gain.setValueAtTime(.12, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .06); osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .07); timer.current = window.setTimeout(tick, 60000 / (annotation.tempo || 70)); };
  const toggle = () => { if (playing) stop(); else { setPlaying(true); tick(); } };
  useEffect(() => stop, []);
  return <div className="practice-focus"><header><button onClick={onClose}>×</button><span>MODO PRÁCTICA</span><i></i></header><main><span className="practice-badge">{stateLabel[annotation.practiceState]}</span><h1>{annotation.title}</h1><div className="practice-meta"><button onClick={() => onChange({ ...annotation, tempo: Math.max(30, (annotation.tempo || 70) - 1) })}>−</button><strong>{annotation.tempo || 70}<small>BPM</small></strong><button onClick={() => onChange({ ...annotation, tempo: Math.min(240, (annotation.tempo || 70) + 1) })}>＋</button><button className={playing ? "metronome playing" : "metronome"} onClick={toggle}>{playing ? "■ Stop" : "▶ Metrónomo"}</button></div><pre className="practice-tab">{annotation.tab.chords.map(c => c.symbol).join("     ")}\n\n{tabToAscii(annotation.tab, 26)}</pre>{annotation.notes && <blockquote>{annotation.notes}</blockquote>}<div className="repetitions"><span>REPETICIONES</span><div><button onClick={() => onChange({ ...annotation, repetitions: Math.max(0, annotation.repetitions - 1) })}>−</button><strong>{annotation.repetitions}<small>/ {annotation.targetRepetitions}</small></strong><button onClick={() => onChange({ ...annotation, repetitions: annotation.repetitions + 1 })}>＋</button></div></div><button className="master-button" onClick={() => onChange({ ...annotation, practiceState: annotation.practiceState === "mastered" ? "practicing" : "mastered" })}>{annotation.practiceState === "mastered" ? "Volver a practicando" : "✓ Marcar como sale"}</button></main></div>;
}

function Settings({ annotations, lessons }: { annotations: Annotation[]; lessons: Lesson[] }) {
  const backup = () => { const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), lessons, annotations }, null, 2)], { type: "application/json" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `largo-backup-${new Date().toISOString().slice(0,10)}.json`; link.click(); URL.revokeObjectURL(link.href); };
  return <><div className="page-heading"><span className="eyebrow">TU CUADERNO</span><h2>Ajustes</h2><p>Todo vive localmente en este dispositivo.</p></div><div className="settings-list"><button onClick={backup}><span>⇩</span><div><strong>Exportar backup</strong><small>{annotations.length} anotaciones · {lessons.length} clases</small></div><b>→</b></button><div><span>◉</span><div><strong>Disponible offline</strong><small>La app y tus datos funcionan sin conexión</small></div></div><div><span>◇</span><div><strong>Datos privados</strong><small>Nada se envía a un servidor</small></div></div></div><p className="version">{APP_NAME.toUpperCase()} · MVP 0.1</p></>;
}

function printDocument(title: string, body: string) {
  const popup = window.open("", "_blank", "noopener,noreferrer"); if (!popup) return;
  popup.document.write(`<!doctype html><html><head><title>${title}</title><style>@page{size:A4;margin:18mm}body{font-family:Arial;color:#171714}h1{font-size:28px;margin:0 0 4px}header{border-bottom:2px solid #cfef3b;margin-bottom:24px;padding-bottom:12px}.brand{letter-spacing:.2em;font-weight:800;color:#5f7200}pre{font:14px/1.65 ui-monospace,Consolas,monospace;white-space:pre-wrap;margin:24px 0}section{break-inside:avoid;margin-bottom:36px}.meta{color:#666}p{line-height:1.6}</style></head><body>${body}<script>setTimeout(()=>print(),250)<\/script></body></html>`); popup.document.close();
}
function exportAnnotationPdf(a: Annotation) { printDocument(a.title, `<header><div class="brand">${APP_NAME.toUpperCase()}</div><h1>${a.title || "Anotación"}</h1><div class="meta">${new Date(a.createdAt).toLocaleDateString("es-AR", { dateStyle: "long" })}${a.tempo ? ` · ${a.tempo} BPM` : ""}${a.feel ? ` · ${a.feel}` : ""}</div></header><b>${a.tab.chords.map(c => c.symbol).join("  |  ")}</b><pre>${tabToAscii(a.tab, 32)}</pre><h3>Notas</h3><p>${a.notes || "—"}</p><p class="meta">${a.tags.map(t => `#${t}`).join(" · ")}</p>`); }
function exportLessonPdf(lesson: Lesson, items: Annotation[]) { printDocument(lesson.title, `<header><div class="brand">${APP_NAME.toUpperCase()}</div><h1>${lesson.title}</h1><div class="meta">${new Date(`${lesson.date}T12:00:00`).toLocaleDateString("es-AR", { dateStyle: "long" })}</div><p>${lesson.notes}</p></header>${items.map((a,i) => `<section><h2>${i+1}. ${a.title}</h2><b>${a.tab.chords.map(c => c.symbol).join(" | ")}</b><pre>${tabToAscii(a.tab, 30)}</pre><p>${a.notes}</p></section>`).join("")}`); }
