import { SectionHeading } from "../../../components/LayoutParts";

const TRADITIONAL_TOOLS = [
  {
    name: "Adze",
    sinhala: "වෑය",
    romanization: "wēya",
    stage: "Rough shaping",
    image: "/assets/tools/adze.jpg",
    description: "Its blade sits across the handle and shaves wood from beams and other large pieces of timber.",
    howItWorks: "Swung in controlled, sweeping strokes toward the craftsperson to level heavy logs and hollow curved sections before planing.",
    commonUse: "Structural beams, pillar blanks, and curved timber",
  },
  {
    name: "Axe",
    sinhala: "පොරව",
    romanization: "porawa",
    stage: "Timber prep",
    image: "/assets/tools/axe.jpg",
    description: "Used to chop, split, and roughly shape timber.",
    howItWorks: "Its wedged forged-iron head delivers high-impact cuts along or across the grain to break down raw logs into workable slabs.",
    commonUse: "Felling, splitting logs, and rough-sizing timber",
  },
  {
    name: "Hand saw",
    sinhala: "අත් කියත",
    romanization: "ath kiyatha",
    stage: "Sizing & cutting",
    image: "/assets/tools/hand-saw.jpg",
    description: "Cuts boards and beams to size.",
    howItWorks: "A tempered steel toothed blade scores cleanly along marked layout lines for accurate lengths and tenon shoulders.",
    commonUse: "Door stiles, window rails, and furniture planks",
  },
  {
    name: "Wood chisel",
    sinhala: "නියන",
    romanization: "niyana",
    stage: "Joinery & carving",
    image: "/assets/tools/wood-chisel.jpg",
    description: "Cuts slots for joints and shapes carved details.",
    howItWorks: "Driven by hand pressure or a mallet to pare crisp mortises, recesses, and intricate floral or geometric relief motifs.",
    commonUse: "Mortise-and-tenon joints and decorative temple carvings",
  },
  {
    name: "Hand plane",
    sinhala: "යත්ත",
    romanization: "yaththa",
    stage: "Surface finishing",
    image: "/assets/tools/hand-plane.jpg",
    description: "Removes thin shavings to flatten board faces and straighten edges.",
    howItWorks: "A steel iron wedged inside a seasoned hardwood body slices paper-thin curls, leaving a smooth, joinery-ready surface.",
    commonUse: "Tabletops, door panels, and trueing board edges",
  },
  {
    name: "Hand drill",
    sinhala: "අත් බුරුමය",
    romanization: "ath burumaya",
    stage: "Peg boring",
    image: "/assets/tools/hand-drill.jpg",
    description: "Bores holes for wooden pegs and other fastenings.",
    howItWorks: "Twisted by hand to draw a spiral auger bit cleanly through dense hardwood without splitting the grain.",
    commonUse: "Draw-bored wooden pegs and traditional dowel joinery",
  },
  {
    name: "Wooden mallet",
    sinhala: "ලී මිටිය",
    romanization: "lī mitiya",
    stage: "Assembly & striking",
    image: "/assets/tools/wooden-mallet.jpg",
    description: "Taps chisels and seats wooden joints.",
    howItWorks: "Delivers cushioned, non-marring blows to wooden chisel handles and interlocking timber joints during dry-fit and assembly.",
    commonUse: "Driving chisels and locking tight furniture frames",
  },
];

const WORKFLOW_STEPS = [
  ["1. Shape", "Porawa & Wēya rough-hew logs into beams."],
  ["2. True & Size", "Ath kiyatha & Yaththa cut and flatten boards."],
  ["3. Join & Carve", "Niyana, Ath burumaya & Lī mitiya lock joints."],
];

export function TraditionalToolsSection() {
  return (
    <section
      id="traditional-tools"
      className="page-shell py-12 border-y border-line/30 bg-brand-400/5 dark:bg-brand-400/10"
      aria-labelledby="traditional-tools-heading"
    >
      <SectionHeading
        id="traditional-tools-heading"
        title="Traditional Sri Lankan Woodworking Tools"
        subtitle="Hand tools used to make doors, window frames, furniture, and carved pillars."
      />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {TRADITIONAL_TOOLS.map((tool) => (
          <li
            key={tool.name}
            className="group flex flex-col overflow-hidden rounded-xl border border-line/30 bg-paper shadow-sm transition-shadow hover:shadow-md dark:bg-slate-900/50"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line/20 bg-[#faf7f2]">
              <img
                src={tool.image}
                alt={`${tool.name} (${tool.romanization}) — traditional Sri Lankan woodworking tool`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                {tool.stage}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-medium">{tool.name}</h3>
                <p className="text-sm font-medium text-forest dark:text-brand-300">
                  <span lang="si">{tool.sinhala}</span> ({tool.romanization})
                </p>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{tool.description}</p>
              <div className="mt-4 space-y-2 border-t border-line/20 pt-3 text-xs leading-relaxed text-muted">
                <p>
                  <span className="font-semibold text-ink dark:text-slate-200">How it works:</span> {tool.howItWorks}
                </p>
                <p>
                  <span className="font-semibold text-ink dark:text-slate-200">Used for:</span> {tool.commonUse}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 rounded-xl border border-line/30 bg-paper p-5 shadow-sm dark:bg-slate-900/50">
        <div className="grid gap-4 md:grid-cols-[1.2fr_1.8fr] md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest dark:text-brand-300">Traditional workflow &amp; heritage</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              The carved timber pillars and brackets at Embekke Devalaya near Kandy show the detail of historic Sri Lankan woodcarving.
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {WORKFLOW_STEPS.map(([title, detail]) => (
              <div key={title} className="rounded-lg border border-line/20 bg-brand-400/5 p-3">
                <p className="text-xs font-semibold text-forest dark:text-brand-300">{title}</p>
                <p className="mt-1 text-xs text-muted">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
