import { animate } from "animejs";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { FILE_NO, LINKS } from "../data/profile";
import { useGame } from "../lib/game";
import { sfx } from "../lib/sfx";

function Redact({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const deny = () => {
    sfx.deny();
    if (ref.current) animate(ref.current, { x: [0, -5, 5, -3, 3, 0], duration: 360, ease: "linear" });
  };
  return (
    <span
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label="Classified"
      onClick={deny}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && deny()}
      className="redact"
    >
      {"█".repeat(n)}
    </span>
  );
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-6 mb-2 font-elite text-[1.05rem] uppercase tracking-wide text-ink">{children}</h2>;
}

const FIELDS: [string, ReactNode][] = [
  ["Subject", <>ADITHYA <Redact n={5} /></>],
  ["Codename", <Redact n={7} />],
  ["Occupation", "Software Engineer"],
  ["Base of operations", "Denpasar, Bali, Indonesia"],
  ["Current assignment", <>Financial technology firm, <Redact n={6} />, Australia</>],
  ["Primary specialty", "Backend engineering"],
  ["Secondary", "Frontend development, UI & UX"],
  ["Date of birth", <Redact n={8} />],
  ["Clearance", <>LEVEL <Redact n={1} /></>],
];

const link = "underline decoration-1 underline-offset-2 hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper";

const sheetClass =
  "paper relative flex w-full flex-col max-w-[760px] px-5 pt-7 pb-8 sm:px-14 sm:pt-12 sm:pb-10 font-courier text-[14px] sm:text-[15px] leading-relaxed text-ink outline-none";

function PageFoot({ page, children }: { page: number; children?: ReactNode }) {
  return (
    <footer className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-ink/40 pt-3 text-xs">
      {children}
      <span className="ml-auto">
        {FILE_NO} | Page {page} of 2
      </span>
    </footer>
  );
}

export function Dossier({ warm = false }: { warm?: boolean }) {
  const { phase, setPhase } = useGame();
  const [visible, setVisible] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLElement[]>([]);
  const backdrop = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    if (phase !== "dossier") return;
    closing.current = false;
    setVisible(true);
  }, [phase]);

  const tilt = () => (matchMedia("(min-width: 640px)").matches ? 1 : 0);

  useLayoutEffect(() => {
    if (!visible || !backdrop.current) return;
    scroller.current?.scrollTo(0, 0);
    const t = tilt();
    animate(backdrop.current, { opacity: [0, 1], duration: 400, ease: "outQuad" });
    sheets.current.forEach((el, i) => {
      animate(el, {
        y: [window.innerHeight, 0],
        rotate: [-3 * t, (i === 0 ? -0.6 : 0.5) * t],
        duration: 750,
        delay: i * 110,
        ease: "outQuart",
      });
    });
    sheets.current[0]?.focus({ preventScroll: true });
  }, [visible]);

  const close = () => {
    if (closing.current || !backdrop.current) return;
    closing.current = true;
    sfx.paperClose();
    const drop = window.innerHeight + (scroller.current?.scrollTop ?? 0);
    animate(backdrop.current, { opacity: 0, duration: 420, ease: "inQuad" });
    sheets.current.forEach((el, i) => {
      animate(el, {
        y: drop,
        rotate: 2 * tilt(),
        duration: 480,
        delay: (sheets.current.length - 1 - i) * 60,
        ease: "inQuart",
        onComplete: () => {
          if (i !== 0) return;
          setVisible(false);
          setPhase("desk");
        },
      });
    });
  };

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!visible && !warm) return null;
  const sheetRef = (i: number) => (el: HTMLElement | null) => void (el && (sheets.current[i] = el));
  const dialog = visible ? { role: "dialog", "aria-modal": true, "aria-labelledby": "dossier-title" } : { inert: true, "aria-hidden": true };

  return (
    <div ref={scroller} className="fixed inset-0 z-30 overflow-x-hidden overflow-y-auto" {...dialog}>
      <div ref={backdrop} className="dossier-backdrop fixed inset-0 bg-black/75" />
      <div
        className="relative grid min-h-full auto-rows-fr justify-items-center gap-6 px-3 py-8 sm:gap-10 sm:px-4 sm:py-16"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <article ref={sheetRef(0)} tabIndex={-1} className={sheetClass}>
          <button
            type="button"
            onClick={close}
            aria-label="Put the report back"
            className="absolute right-2 top-2 grid size-9 place-items-center font-elite text-2xl text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            ×
          </button>

          <div className="mb-8">
            <header className="border-b-2 border-ink pb-3 text-center">
              <p className="font-elite text-[13px] tracking-[0.12em] sm:text-base sm:tracking-[0.18em]">LOS SANTOS INTELLIGENCE BUREAU</p>
              <p className="text-[11px] tracking-widest text-ink/70 sm:text-xs">Directorate of Personnel Assessment</p>
              <p className="mt-2 font-elite text-sm text-stamp tracking-[0.2em] sm:text-base sm:tracking-[0.3em]">TOP SECRET // EYES ONLY</p>
              <p className="text-[11px] sm:text-xs">
                FILE NO. {FILE_NO} | COPY <Redact n={2} /> OF 3
              </p>
            </header>

            <figure className="float-right mt-5 mb-2 ml-3 w-24 rotate-[2.5deg] bg-[#f6f1e4] p-1.5 pb-4 shadow-[3px_5px_10px_rgba(0,0,0,.35)] sm:ml-4 sm:mt-6 sm:w-40 sm:pb-5">
              <span className="paperclip" aria-hidden="true" />
              <img src="/portrait.webp" alt="Portrait of Adithya" className="aspect-[3/4] w-full object-cover object-top grayscale sepia-[.35] contrast-[1.1]" />
              <figcaption className="mt-1 text-center text-[9px] tracking-wider sm:text-[10px]">
                SUBJECT, ca. <Redact n={4} />
              </figcaption>
            </figure>

            <h1 id="dossier-title" className="mt-5 font-elite text-xl uppercase leading-tight sm:mt-6 sm:text-3xl">Personnel Assessment Report</h1>

            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px] max-sm:clear-both sm:mt-4 sm:grid-cols-[minmax(7rem,auto)_1fr] sm:gap-y-1 sm:text-[15px]">
              {FIELDS.map(([k, v]) => (
                <div key={k} className="sm:contents">
                  <dt className="text-[10px] uppercase tracking-wider text-ink/60 sm:text-[15px] sm:tracking-normal">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            <section className="relative clear-both">
              <span className="stamp stamp-red -top-3 right-0 sm:-top-6 sm:right-4" aria-hidden="true">CONFIDENTIAL</span>
              <H2>1. Summary of assessment</H2>
              <p>
                Subject is a software engineer based in Bali, Indonesia, currently embedded with a financial
                technology company headquartered in Australia. Strongest discipline is backend engineering, with
                demonstrated field experience in frontend development. Operates mainly in TypeScript/JavaScript, Python and
                PHP; also fluent in Go, Rust, Java/Kotlin and Swift. <Redact n={14} /> Assessed as widely versatile and able to adapt to a diverse range of
                projects.
              </p>
            </section>
          </div>

          <PageFoot page={1} />
        </article>

        <article ref={sheetRef(1)} className={sheetClass}>
          <div className="mb-8">
            <p className="border-b border-ink/50 pb-2 text-center text-[11px] tracking-widest sm:text-xs">
              {FILE_NO} | CONTINUED | TOP SECRET // EYES ONLY
            </p>

            <section>
              <H2>2. Noted capabilities</H2>
              <ul className="list-['–__'] pl-5">
                <li>Designs and builds backend services and APIs.</li>
                <li>Builds user interfaces and experiences with a keen eye for detail.</li>
                <li>Creates intuitive, user-friendly applications.</li>
                <li>Strong background in DevOps and infrastructure management: Docker, Kubernetes.</li>
                <li>Field experience across AWS, Cloudflare, GCP and Vercel.</li>
                <li>
                  <Redact n={18} />
                </li>
              </ul>
            </section>

            <section>
              <H2>3. Known operations</H2>
              <table className="w-full border-collapse text-left text-[13px] sm:text-sm">
                <tbody>
                  <tr className="border-y border-ink/30">
                    <th scope="row" className="py-1.5 pr-3 align-top font-bold">
                      <a className={link} href="https://wallette.id" target="_blank" rel="noopener">WALLETTE</a>
                    </th>
                    <td className="py-1.5 pr-3">Personal finance management app. Open source.</td>
                    <td className="py-1.5 align-top font-elite text-[#2d5a2d]">ACTIVE</td>
                  </tr>
                  <tr className="border-y border-ink/30">
                    <th scope="row" className="py-1.5 pr-3 align-top font-bold">
                      <a className={link} href="https://github.com/adithyaharun/wyvpn" target="_blank" rel="noopener">WYVPN</a>
                    </th>
                    <td className="py-1.5 pr-3">Alternative OpenVPN client built in Rust. Fast and lightweight.</td>
                    <td className="py-1.5 align-top font-elite text-[#2d5a2d]">ACTIVE</td>
                  </tr>
                  <tr className="border-b border-ink/30">
                    <th scope="row" className="py-1.5 pr-3 align-top font-bold whitespace-nowrap">
                      OP. <Redact n={5} />
                    </th>
                    <td className="py-1.5 pr-3">Details sealed.</td>
                    <td className="py-1.5 align-top font-elite text-stamp">SEALED</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section>
              <H2>4. Known channels of contact</H2>
              <ul className="flex flex-wrap gap-x-6 gap-y-1">
                <li><a className={link} href={LINKS.github} target="_blank" rel="noopener">GitHub</a></li>
                <li><a className={link} href={LINKS.linkedin} target="_blank" rel="noopener">LinkedIn</a></li>
                <li><a className={link} href={LINKS.email}>Email</a></li>
                <li><a className={link} href={LINKS.cv} target="_blank" rel="noopener">Resume / CV</a></li>
              </ul>
            </section>

            <section className="relative">
              <span className="stamp stamp-blue -top-2 right-2 sm:right-8" aria-hidden="true">VERIFIED</span>
              <H2>5. Recommendation</H2>
              <p>
                <Redact n={15} /> Recommend approach. Further material held on the secure terminal at this desk.
              </p>
            </section>
          </div>

          <PageFoot page={2}>
            <span className="font-hand text-3xl -rotate-3 text-[#1d2a55]">A. <Redact n={4} /></span>
            <span>Reviewing officer, Field Office <Redact n={3} /></span>
          </PageFoot>
        </article>
      </div>
    </div>
  );
}
