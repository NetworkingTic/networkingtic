import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import HowToRegIcon from "@mui/icons-material/HowToRegOutlined";
import GppGoodIcon from "@mui/icons-material/GppGoodOutlined";
import LightbulbIcon from "@mui/icons-material/LightbulbOutlined";
import HandshakeIcon from "@mui/icons-material/HandshakeOutlined";
import { AboutContent, ValueId } from "../../i18n/aboutContent";

/* ---------- Aparición al entrar en pantalla (una sola vez) ---------- */
export const useReveal = <T extends HTMLElement>(threshold = 0.16) => {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
};

/* Sección que activa sus animaciones al aparecer */
export const AbSection = ({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) => {
  const { ref, inView } = useReveal<HTMLElement>();
  return (
    <section id={id} ref={ref} className={`ab-section ${className}${inView ? " is-in" : ""}`}>
      {children}
    </section>
  );
};

/* Texto que aparece palabra por palabra */
export const WordReveal = ({ text, className = "" }: { text: string; className?: string }) => (
  <p className={`ab-words ${className}`}>
    <span className="ab-sr">{text}</span>
    {text.split(" ").map((w, i) => (
      <span key={i} aria-hidden="true" style={{ "--w": i } as CSSProperties}>
        {w}{" "}
      </span>
    ))}
  </p>
);

/* ==========================================================
   Núcleo de identidad (encabezado)
   Tres órbitas inclinadas (infraestructura, redes, protección) giran
   alrededor de un núcleo que late: las tres áreas funcionando como un sistema.
   ========================================================== */
const ORBITS = [
  { rot: -18, rx: 190, ry: 62, dur: 9 },
  { rot: 42, rx: 175, ry: 56, dur: 12 },
  { rot: 102, rx: 160, ry: 50, dur: 15 },
];

const ellipsePath = (rx: number, ry: number) =>
  `M ${-rx} 0 A ${rx} ${ry} 0 1 1 ${rx} 0 A ${rx} ${ry} 0 1 1 ${-rx} 0`;

export const IdentityCore = ({ c }: { c: AboutContent["hero"] }) => (
  <figure className="ab-core" aria-label={c.coreLabel}>
    <svg viewBox="-220 -220 440 440" aria-hidden="true">
      <defs>
        <radialGradient id="ab-core-fill" r="0.5">
          <stop offset="0%" stopColor="#bff4ff" />
          <stop offset="35%" stopColor="#3fe3ff" />
          <stop offset="75%" stopColor="#2f8cff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#2f8cff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ab-core-halo" r="0.5">
          <stop offset="0%" stopColor="#3fe3ff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2f8cff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ab-orbit-line" x1="0" x2="1">
          <stop offset="0%" stopColor="#3fe3ff" stopOpacity="0.05" />
          <stop offset="50%" stopColor="#3fe3ff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#2f8cff" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <circle r="205" className="ab-core__ring ab-core__ring--outer" />
      <circle r="150" className="ab-core__ring" />
      <circle r="120" fill="url(#ab-core-halo)" className="ab-core__halo" />

      {ORBITS.map((o, i) => (
        <g key={i} transform={`rotate(${o.rot})`}>
          <path d={ellipsePath(o.rx, o.ry)} className="ab-core__orbit" stroke="url(#ab-orbit-line)" />
          <circle r="6" className="ab-core__sat" style={{ "--o": i } as CSSProperties}>
            <animateMotion dur={`${o.dur}s`} repeatCount="indefinite" path={ellipsePath(o.rx, o.ry)} />
          </circle>
          <circle r="2.4" className="ab-core__trail">
            <animateMotion
              dur={`${o.dur}s`}
              begin={`-${o.dur / 2}s`}
              repeatCount="indefinite"
              path={ellipsePath(o.rx, o.ry)}
            />
          </circle>
        </g>
      ))}

      <circle r="46" className="ab-core__pulse" />
      <circle r="46" className="ab-core__pulse ab-core__pulse--2" />
      <circle r="38" fill="url(#ab-core-fill)" className="ab-core__nucleus" />
      <circle r="14" fill="#ffffff" opacity="0.9" />
    </svg>

    <figcaption className="ab-core__labels">
      {c.orbit.map((label, i) => (
        <span key={label} className={`ab-core__label ab-core__label--${i}`} style={{ "--o": i } as CSSProperties}>
          <i className="ab-dot" />
          {label}
        </span>
      ))}
    </figcaption>
  </figure>
);

/* ==========================================================
   Constelación de valores
   Cuatro principios conectados a un núcleo. Recorre los valores sola hasta
   que el visitante toca o selecciona uno; luego respeta su elección.
   ========================================================== */
const VALUE_ICON: Record<ValueId, ReactNode> = {
  responsabilidad: <HowToRegIcon />,
  seguridad: <GppGoodIcon />,
  claridad: <LightbulbIcon />,
  cercania: <HandshakeIcon />,
};
// Posiciones en un mapa de 600 × 440
const VALUE_POS: Record<ValueId, { x: number; y: number }> = {
  responsabilidad: { x: 110, y: 90 },
  seguridad: { x: 490, y: 90 },
  claridad: { x: 110, y: 350 },
  cercania: { x: 490, y: 350 },
};
const CX = 300;
const CY = 220;

export const ValuesConstellation = ({ c }: { c: AboutContent["values"] }) => {
  const [active, setActive] = useState<ValueId>(c.items[0].id);
  const [auto, setAuto] = useState(true);
  const { ref, inView } = useReveal<HTMLDivElement>(0.3);

  useEffect(() => {
    if (!auto || !inView) return;
    const ids = c.items.map((i) => i.id);
    const timer = window.setInterval(() => {
      setActive((cur) => ids[(ids.indexOf(cur) + 1) % ids.length]);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [auto, inView, c.items]);

  const pick = (id: ValueId) => {
    setAuto(false);
    setActive(id);
  };
  const current = c.items.find((i) => i.id === active) ?? c.items[0];
  const index = c.items.indexOf(current);

  return (
    <div ref={ref} className="ab-values">
      <div className="ab-values__map">
        <svg viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
          {c.items.map((v) => {
            const p = VALUE_POS[v.id];
            const d = `M ${CX} ${CY} L ${p.x} ${p.y}`;
            const on = v.id === active;
            return (
              <g key={v.id} className={`ab-link${on ? " is-on" : ""}`}>
                <path d={d} className="ab-link__base" />
                <path d={d} className="ab-link__flow" />
                {on && (
                  <circle r="4" className="ab-link__packet">
                    <animateMotion dur="1.4s" repeatCount="indefinite" path={`M ${p.x} ${p.y} L ${CX} ${CY}`} />
                  </circle>
                )}
              </g>
            );
          })}
          <circle cx={CX} cy={CY} r="70" className="ab-values__ring" />
          <circle cx={CX} cy={CY} r="100" className="ab-values__ring ab-values__ring--2" />
        </svg>

        <div className="ab-values__core">
          <span>{c.core}</span>
        </div>

        {c.items.map((v, i) => {
          const p = VALUE_POS[v.id];
          return (
            <button
              key={v.id}
              type="button"
              className={`ab-value${v.id === active ? " is-active" : ""}`}
              style={{ left: `${(p.x / 600) * 100}%`, top: `${(p.y / 440) * 100}%`, "--i": i } as CSSProperties}
              aria-pressed={v.id === active}
              onClick={() => pick(v.id)}
            >
              <span className="ab-value__icon">{VALUE_ICON[v.id]}</span>
              <span className="ab-value__name">{v.title}</span>
            </button>
          );
        })}
      </div>

      <div className="ab-values__panel ab-glass" aria-live="polite">
        <div key={current.id} className="ab-values__detail">
          <span className="ab-values__icon">{VALUE_ICON[current.id]}</span>
          <h3>{current.title}</h3>
          <p className="ab-values__text">{current.text}</p>
          <p className="ab-values__more">{current.detail}</p>
        </div>
        <div className="ab-values__dots" role="group" aria-label={c.title}>
          {c.items.map((v, i) => (
            <button
              key={v.id}
              type="button"
              className={i === index ? "is-on" : ""}
              aria-label={v.title}
              onClick={() => pick(v.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
