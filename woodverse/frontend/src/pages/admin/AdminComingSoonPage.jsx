

export function AdminComingSoonPage({ section, onCreate }) {
  return (
    <section className="rounded-xl border border-line bg-white p-8 shadow-sm">
      <h2 className="text-2xl font-extrabold text-forest">{section}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">This admin section is ready for its detailed workflow.</p>
      <button onClick={onCreate} className="mt-3 min-h-11 rounded-lg bg-forest px-4 text-sm font-extrabold text-white">Create Setup Task</button>
    </section>
  );
}

