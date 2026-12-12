import { useEffect, useMemo, useRef, useState } from "react";
import { CreativeCard, SCENES } from "@/components/CreativeCard";
import { markUrl } from "@/assets/markData";
import { useReveal } from "@/hooks/useReveal";
import "./theme.css";

/* ————————————————— shared bits ————————————————— */

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <div className="hud mb-5 flex items-center gap-3 text-[var(--teal)]">
    <span className="h-px w-8 bg-[var(--teal)] opacity-80" />
    {children}
  </div>
);

const CTA = ({
  children,
  href = "#contact",
  ghost = false,
  strategy,
}: {
  children: React.ReactNode;
  href?: string;
  ghost?: boolean;
  /** Opens the strategy-call pop-up (widget.js). href stays as the no-JS fallback. */
  strategy?: string;
}) => (
  <a
    href={href}
    data-hm-strategy={strategy}
    className={
      ghost
        ? "link-underline hud inline-flex items-center gap-2 py-3 text-[var(--text)]"
        : "btn-glow hud inline-flex items-center gap-2 rounded-full bg-[var(--amber)] px-7 py-3.5 text-[#fff7f2]"
    }
  >
    {children}
    <svg width="13" height="12" viewBox="0 0 13 12" fill="none" aria-hidden>
      <path d="M1 6h10M7.5 1.5 12 6l-4.5 4.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  </a>
);

/* ————————————————— nav ————————————————— */

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24);
    fn();
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-[var(--line)] bg-[rgba(11,9,8,.82)] backdrop-blur-md"
          : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-5 py-4 sm:px-8">
        <a href="#top" className="flex items-center gap-3">
          <img src={markUrl} alt="" className="h-8 w-auto" />
          <span className="flex flex-col leading-none">
            <span className="display-wide text-[1rem] tracking-tight">HYPERSCALE</span>
            <span className="display-wide text-[0.72rem] tracking-[0.08em] text-[var(--teal)]">MEDIA</span>
          </span>
        </a>
        <nav className="hidden items-center gap-8 md:flex">
          {[
            ["The work", "#work"],
            ["How it works", "#how"],
            ["All services", "#services"],
            ["Your team", "#team"],
          ].map(([label, href]) => (
            <a key={href} href={href} className="link-underline hud text-[var(--muted)] hover:text-[var(--text)] transition-colors">
              {label}
            </a>
          ))}
        </nav>
        <a
          href="#contact"
          data-hm-strategy="header"
          className="btn-glow hud rounded-full bg-[var(--amber)] px-5 py-2.5 text-[#fff7f2]"
        >
          Request a strategy call
        </a>
      </div>
    </header>
  );
}

/* ————————————————— hero: the render wall ————————————————— */

const HOOKS = ["AI UGC", "TV commercials", "static ads", "product cinematics"];

function useTypedCycle(words: string[]) {
  const [i, setI] = useState(0);
  const [txt, setTxt] = useState("");
  const [del, setDel] = useState(false);
  useEffect(() => {
    const word = words[i % words.length];
    const t = setTimeout(
      () => {
        if (!del) {
          const next = word.slice(0, txt.length + 1);
          setTxt(next);
          if (next === word) setTimeout(() => setDel(true), 1700);
        } else {
          const next = word.slice(0, txt.length - 1);
          setTxt(next);
          if (next === "") {
            setDel(false);
            setI((v) => v + 1);
          }
        }
      },
      del ? 32 : 62
    );
    return () => clearTimeout(t);
  }, [txt, del, i, words]);
  return txt;
}

function RenderWall() {
  // three columns, duplicated content for seamless loop
  const cols = useMemo(() => {
    const a = [SCENES[2], SCENES[3], SCENES[7]];
    const b = [SCENES[5], SCENES[9], SCENES[2]];
    const c = [SCENES[7], SCENES[3], SCENES[5]];
    return [a, b, c];
  }, []);
  const speeds = ["52s", "68s", "60s"];
  return (
    <div
      className="pointer-events-none absolute inset-y-0 right-[-6%] hidden w-[54%] select-none lg:block"
      style={{
        maskImage:
          "linear-gradient(90deg, transparent 0%, black 22%)",
        WebkitMaskImage:
          "linear-gradient(90deg, transparent 0%, black 22%)",
        transform: "rotate(3deg) scale(1.08)",
      }}
      aria-hidden
    >
      <div className="flex h-full gap-4">
        {cols.map((col, ci) => (
          <div key={ci} className="w-1/3 overflow-hidden">
            <div
              className={`marquee-col flex flex-col gap-4 ${ci === 1 ? "reverse" : ""}`}
              style={{ "--speed": speeds[ci] } as React.CSSProperties}
            >
              {[...col, ...col].map((s, i) => (
                <CreativeCard key={`${s.id}-${i}`} s={s} video={false} shimmerDelay={(ci * 1.1 + i) % 3.2} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Hero() {
  const typed = useTypedCycle(HOOKS);
  return (
    <section id="top" className="stage-light relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <RenderWall />
      {/* left readability scrim over the wall */}
      <div
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            "linear-gradient(90deg, var(--bg) 34%, rgba(11,9,8,.55) 52%, transparent 72%)",
        }}
      />
      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="max-w-[640px]">
          <Eyebrow>Own attention. Drive results.</Eyebrow>
          <h1 className="display text-[clamp(2.7rem,6.2vw,4.9rem)]">
            The AI ads you keep seeing everywhere?
            <br />
            <span className="text-[var(--amber)]">We make those.</span>
          </h1>
          <p className="mt-7 max-w-[52ch] text-[1.05rem] leading-relaxed text-[var(--muted)]">
            Hyperscale Media is a production studio built on the newest AI
            platforms — Higgsfield and beyond. We deliver{" "}
            <span className="text-[var(--text)] caret font-medium">{typed}</span>
            <br className="hidden sm:block" />
            for brands whose teams are too stretched to learn another tool. You
            brief us. We ship the creative.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-7">
            <CTA strategy="hero">Request a strategy call</CTA>
            <CTA href="#work" ghost>
              See the work
            </CTA>
          </div>
          <div className="mt-14 grid max-w-[480px] grid-cols-3 gap-4 border-t border-[var(--line)] pt-6">
            {[
              ["Wk 1", "first creative drop"],
              ["Zero", "new tools to learn"],
              ["$0", "retainers on day one"],
            ].map(([n, l]) => (
              <div key={l}>
                <div className="display text-[1.6rem] text-[var(--text)]">{n}</div>
                <div className="hud-sm mt-1 text-[var(--faint)]">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* mobile strip of creatives */}
      <div className="relative z-10 mt-14 flex gap-3 overflow-x-auto px-5 lg:hidden" style={{ scrollbarWidth: "none" }}>
        {[SCENES[2], SCENES[3], SCENES[5], SCENES[7], SCENES[9]].map((s, i) => (
          <div key={s.id} className="w-[64vw] max-w-[260px] shrink-0 sm:w-[40vw]">
            <CreativeCard s={s} video={false} shimmerDelay={i * 0.8} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ————————————————— the work ————————————————— */

const FILTERS = ["All", "AI UGC", "AI TV Commercial", "Static Ad", "Product Cinematic"] as const;

function Work() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const visible = SCENES.filter(
    (s) => filter === "All" || s.label.toLowerCase() === filter.toLowerCase()
  );
  return (
    <section id="work" className="relative border-t border-[var(--line)] py-24 sm:py-32">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="reveal flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow>The work</Eyebrow>
            <h2 className="display max-w-[16ch] text-[clamp(2rem,4.4vw,3.4rem)]">
              Proof first. Strategy decks later.
            </h2>
          </div>
          <p className="max-w-[38ch] text-[0.95rem] leading-relaxed text-[var(--muted)]">
            Every tile below is a format we produce end-to-end — scripted,
            generated, edited, and versioned for testing. Your brand takes the
            frame within days of a brief.
          </p>
        </div>

        <div className="reveal mt-10 flex flex-wrap gap-2" style={{ "--reveal-delay": ".1s" } as React.CSSProperties}>
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`hud rounded-full border px-4 py-2 transition-colors ${
                filter === f
                  ? "border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]"
                  : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--text)]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="mt-8 columns-2 gap-4 sm:columns-3 [column-fill:balance]">
          {visible.map((s, i) => (
            <div key={s.id} className="reveal is-visible mb-4 break-inside-avoid">
              <CreativeCard s={s} shimmerDelay={(i * 0.6) % 3} />
            </div>
          ))}
        </div>

        <p className="hud-sm mt-6 text-[var(--faint)]">
          AI-produced concept creative featuring real Australian products — made
          in-house as capability demos, not commissioned client work. Full reels on
          your strategy call.
        </p>
        <p className="hud-sm mt-2 text-[var(--faint)]">
          Want more?{" "}
          <a
            className="link-underline text-[var(--teal)]"
            href="https://transformvideo.hyperscalemedia.com.au"
            target="_blank"
            rel="noreferrer"
          >
            Watch the transformation video showcase →
          </a>
        </p>
      </div>
    </section>
  );
}

/* ————————————————— how it works ————————————————— */

function How() {
  const steps = [
    {
      k: "BRIEF",
      t: "You talk. We translate.",
      d: "A strategy call maps your offer, audience and funnel. We turn it into scripts, shot lists and hooks — you never open an AI tool.",
    },
    {
      k: "PRODUCE",
      t: "We run the machines.",
      d: "Our producers work across Higgsfield-class platforms daily: generation, lip-sync, edit, grade, captioning, and versioning for testing.",
    },
    {
      k: "SHIP",
      t: "You get a weekly drop.",
      d: "Ready-to-run creative lands in your ad account or content calendar. We iterate on what performs, and kill what doesn't.",
    },
  ];
  return (
    <section id="how" className="border-t border-[var(--line)] bg-[var(--bg-2)] py-24 sm:py-32">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="reveal max-w-[640px]">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="display text-[clamp(2rem,4.4vw,3.4rem)]">
            You don't need to learn the tools.
            <span className="text-[var(--muted)]"> That's the point.</span>
          </h2>
          <p className="mt-6 text-[1rem] leading-relaxed text-[var(--muted)]">
            There are 180+ AI creative tools and a new launch every Tuesday —
            and nobody on your team has time to learn ComfyUI. Keeping up is a
            full-time job: ours, not yours. We plug in as an extension of your
            team and hand back finished creative, not another dashboard.
          </p>
        </div>
        <div className="mt-14 grid gap-px overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--line)] md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.k} className="reveal bg-[var(--bg-2)] p-8" style={{ "--reveal-delay": `${i * 0.12}s` } as React.CSSProperties}>
              <div className="hud flex items-center gap-3 text-[var(--amber)]">
                <span className="grid h-7 w-7 place-items-center rounded-full border border-[var(--amber)] text-[0.6rem]">
                  {i + 1}
                </span>
                {s.k}
              </div>
              <h3 className="display mt-6 text-[1.35rem]">{s.t}</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-[var(--muted)]">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ————————————————— the reveal: full services ————————————————— */

const SERVICES = [
  ["Growth strategy & ICPs", "Positioning, ideal-customer profiling and offer design that the creative plugs into."],
  ["Lead magnets & funnels", "Assets and journeys built to capture and convert the attention the ads earn."],
  ["CRM & automation", "Pipelines, follow-up sequences and integrations that stop leads leaking."],
  ["Content strategy & calendars", "A 90-day plan mapped to your funnel — once the creative has proven itself."],
  ["Paid media management", "Meta, TikTok, YouTube and Google — buying, testing and scaling the winners."],
  ["Email & lifecycle", "Flows and campaigns that turn one purchase into repeat revenue."],
  ["Landing pages & CRO", "Pages that match the ad's promise, tested until conversion climbs."],
  ["Analytics & reporting", "One clear scoreboard: spend, CAC, output shipped, and what to do next."],
];

function Services() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section id="services" className="relative border-t border-[var(--line)] py-24 sm:py-32">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="reveal mx-auto max-w-[720px] text-center">
          <div className="hud mb-5 flex items-center justify-center gap-3 text-[var(--teal)]">
            <span className="h-px w-8 bg-[var(--teal)] opacity-80" />
            Beyond the creative
            <span className="h-px w-8 bg-[var(--teal)] opacity-80" />
          </div>
          <h2 className="display text-[clamp(2rem,4.4vw,3.4rem)]">
            The creative gets attention.
            <br />
            The system turns it into growth.
          </h2>
          <p className="mx-auto mt-6 max-w-[52ch] text-[1rem] leading-relaxed text-[var(--muted)]">
            Behind the AI production studio sits a full growth-performance
            agency. Most clients start with creative — then hand us the rest.
          </p>
          <div className="mt-10">
            <button
              onClick={() => {
                setOpen((v) => !v);
                if (!open) setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 500);
              }}
              className="btn-glow hud inline-flex items-center gap-3 rounded-full border border-[var(--amber)] bg-transparent px-7 py-3.5 text-[var(--amber)]"
              aria-expanded={open}
            >
              {open ? "Hide our other services" : "Click to see our other services"}
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                className={`transition-transform duration-500 ${open ? "rotate-180" : ""}`}
                aria-hidden
              >
                <path d="M1 3.5 6 8.5l5-5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
          </div>
        </div>

        <div ref={ref} className={`expander ${open ? "open" : ""}`}>
          <div>
            <div className="mt-14 grid gap-px overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map(([t, d], i) => (
                <div key={t} className="group bg-[var(--bg)] p-7 transition-colors hover:bg-[var(--bg-2)]">
                  <div className="hud-sm text-[var(--faint)]">{String(i + 1).padStart(2, "0")}</div>
                  <h3 className="mt-4 text-[1.02rem] font-semibold leading-snug">{t}</h3>
                  <p className="mt-2.5 text-[0.88rem] leading-relaxed text-[var(--muted)]">{d}</p>
                  <div className="mt-5 h-px w-6 bg-[var(--amber)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                </div>
              ))}
            </div>
            <p className="hud-sm mt-6 text-center text-[var(--faint)]">
              Engagements are modular — take the studio alone, or the full stack.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ————————————————— extension of your team ————————————————— */

function Team() {
  const fit = [
    "Founders who know AI should multiply their output but can't spare a week to learn it",
    "Marketing managers stretched across strategy, content and reporting",
    "Lean teams that need agency-grade creative without agency-grade retainers",
  ];
  return (
    <section id="team" className="border-t border-[var(--line)] bg-[var(--bg-2)] py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.05fr_.95fr]">
        <div className="reveal">
          <Eyebrow>Who we work with</Eyebrow>
          <h2 className="display text-[clamp(2rem,4.4vw,3.4rem)]">
            An extension of your team — not another vendor.
          </h2>
          <p className="mt-6 max-w-[52ch] text-[1rem] leading-relaxed text-[var(--muted)]">
            We sit inside your Slack, your standups, your ad accounts. You keep
            the strategy seat; we bring the production horsepower and the
            judgement about which AI tools are actually worth using this month.
          </p>
          <ul className="mt-8 space-y-4">
            {fit.map((f) => (
              <li key={f} className="flex items-start gap-3.5 text-[0.98rem] leading-relaxed">
                <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-[var(--amber)]" />
                <span className="text-[var(--text)]">{f}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="reveal relative" style={{ "--reveal-delay": ".15s" } as React.CSSProperties}>
          <div className="relative overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel)] p-8 sm:p-10">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full" style={{ background: "radial-gradient(circle, rgba(254,83,1,.2), transparent 70%)" }} />
            <div className="hud text-[var(--teal)]">A typical month with us</div>
            <div className="mt-7 space-y-5">
              {[
                ["Wk 1", "Strategy call, hook bank, first scripts — first creative drop live for testing"],
                ["Wk 2", "Full UGC set + statics; early read on what's working"],
                ["Wk 3", "Performance read; winners scaled into TVC-grade cuts"],
                ["Wk 4", "Second drop + next month's plan, in one page not forty"],
              ].map(([w, d]) => (
                <div key={w} className="flex gap-5 border-b border-[var(--line)] pb-5 last:border-0 last:pb-0">
                  <span className="hud w-10 shrink-0 pt-0.5 text-[var(--faint)]">{w}</span>
                  <span className="text-[0.94rem] leading-relaxed text-[var(--muted)]">{d}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ————————————————— final CTA ————————————————— */

function Contact() {
  return (
    <section id="contact" className="relative overflow-hidden border-t border-[var(--line)] py-28 sm:py-36">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 70% at 50% 118%, rgba(254,83,1,.26), transparent 68%), radial-gradient(40% 50% at 12% -10%, rgba(0,143,148,.12), transparent 70%)",
        }}
      />
      <div className="relative mx-auto max-w-[820px] px-5 text-center sm:px-8">
        <div className="hud mb-6 text-[var(--teal)]">Ready when you are</div>
        <h2 className="display text-[clamp(2.4rem,5.6vw,4.2rem)]">
          Your competitors are still watching tutorials.
        </h2>
        <p className="mx-auto mt-6 max-w-[46ch] text-[1.05rem] leading-relaxed text-[var(--muted)]">
          Bring one product and one goal to a 30-minute strategy call. You'll
          leave with a concrete plan for your first AI creative drop — whether
          you work with us or not.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-7">
          <CTA href="mailto:hello@hyperscalemedia.com.au?subject=Strategy%20call" strategy="contact">Request a strategy call</CTA>
          <CTA href="#work" ghost>
            Rewatch the work
          </CTA>
        </div>
        <p className="hud-sm mt-8 text-[var(--faint)]">No retainers on day one · No tools for you to learn · Brisbane / remote worldwide</p>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-[var(--line)] py-10">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-3">
          <img src={markUrl} alt="Hyperscale Media" className="h-7 w-auto" />
          <span className="flex flex-col leading-none">
            <span className="display-wide text-[0.85rem]">HYPERSCALE</span>
            <span className="display-wide text-[0.62rem] tracking-[0.08em] text-[var(--teal)]">MEDIA</span>
          </span>
        </div>
        <p className="hud-sm text-[var(--faint)]">
          Own attention. Drive results. · © 2026 Hyperscale Media ·{" "}
          <a href="/privacy/" className="link-underline hover:text-[var(--text)]">Privacy</a>
        </p>
      </div>
    </footer>
  );
}

/* ————————————————— app ————————————————— */

export default function App() {
  useReveal();
  return (
    <main className="min-h-screen">
      <Nav />
      <Hero />
      <Work />
      <How />
      <Services />
      <Team />
      <Contact />
      <Footer />
    </main>
  );
}
