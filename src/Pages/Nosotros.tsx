import { CSSProperties, PointerEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUserOutlined";
import SupportAgentIcon from "@mui/icons-material/SupportAgentOutlined";
import CloudSyncIcon from "@mui/icons-material/CloudSyncOutlined";
import HubIcon from "@mui/icons-material/HubOutlined";
import SearchIcon from "@mui/icons-material/SearchOutlined";
import DescriptionIcon from "@mui/icons-material/DescriptionOutlined";
import BuildIcon from "@mui/icons-material/BuildOutlined";
import AutorenewIcon from "@mui/icons-material/AutorenewOutlined";
import visionImg from "@assets/vision-mision.jpg";
import { useLanguage } from "../i18n/LanguageContext";
import { useThemeMode } from "../theme/ThemeContext";
import { aboutContent, DiffId } from "../i18n/aboutContent";
import { CONTACT } from "../data/contact";
import { NeuralBackground } from "../Components/NeuralBackground/NeuralBackground";
import { AbSection, IdentityCore, ValuesConstellation, WordReveal } from "../Components/About/AboutVisuals";
import "../Components/About/About.css";

// Módulo NOSOTROS: identidad, propósito, valores, diferenciales, compromiso y visión
// con estética tecnológica oscura (azul eléctrico y cian de la marca).

const DIFF_ICON: Record<DiffId, ReactNode> = {
  partner: <VerifiedUserIcon />,
  soporte: <SupportAgentIcon />,
  hibrido: <CloudSyncIcon />,
  integral: <HubIcon />,
};
// Red neuronal del encabezado en tonos más profundos para el tema claro
const LIGHT_NET = { primary: "#1f6fe0", secondary: "#0891b2", node: "#4f8fe8" };

const STEP_ICON = [<SearchIcon key="s" />, <DescriptionIcon key="d" />, <BuildIcon key="b" />, <AutorenewIcon key="a" />];

// Luz que sigue al puntero (o al dedo) dentro de la tarjeta
const trackLight = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

const Head = ({ title, lead }: { title: string; lead?: string }) => (
  <header className="ab-head">
    <h2 className="ab-reveal">{title}</h2>
    {lead && (
      <p className="ab-reveal" style={{ "--i": 1 } as CSSProperties}>
        {lead}
      </p>
    )}
  </header>
);

export const Nosotros = () => {
  const { lang, t } = useLanguage();
  const { mode } = useThemeMode();
  const c = aboutContent[lang];
  const steps = t.process.steps;

  return (
    <main id="contenido" className="page ab">
      {/* A. Quiénes somos */}
      <section className="ab-hero">
        <NeuralBackground key={mode} className="ab-hero__net" palette={mode === "light" ? LIGHT_NET : undefined} />
        <div className="ab-hero__glow" aria-hidden="true" />
        <div className="wrap ab-hero__grid">
          <div className="ab-hero__copy">
            <p className="ab-kicker ab-in" style={{ "--i": 0 } as CSSProperties}>
              <i className="ab-dot" />
              {c.hero.kicker}
            </p>
            <h1 className="ab-in" style={{ "--i": 1 } as CSSProperties}>
              {c.hero.title}
            </h1>
            <p className="ab-hero__lead ab-in" style={{ "--i": 2 } as CSSProperties}>
              {c.hero.lead}
            </p>
            <div className="ab-actions ab-in" style={{ "--i": 3 } as CSSProperties}>
              <Link to="/contactanos" className="ab-btn ab-btn--primary">
                {c.hero.primary}
                <ArrowForwardIcon fontSize="small" />
              </Link>
              <a href="#proposito" className="ab-btn ab-btn--ghost">
                {c.hero.secondary}
                <ArrowDownwardIcon fontSize="small" />
              </a>
            </div>
            <ul className="ab-facts ab-in" style={{ "--i": 4 } as CSSProperties}>
              {c.hero.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div className="ab-in ab-in--zoom" style={{ "--i": 2 } as CSSProperties}>
            <IdentityCore c={c.hero} />
          </div>
        </div>
      </section>

      {/* B. Identidad y propósito */}
      <AbSection id="proposito" className="ab-purpose">
        <div className="wrap ab-purpose__grid">
          <div className="ab-purpose__media ab-reveal">
            <div className="ab-frame">
              <img src={visionImg} alt={c.purpose.imageAlt} loading="lazy" />
              <span className="ab-frame__scan" aria-hidden="true" />
              <span className="ab-frame__corner ab-frame__corner--tl" aria-hidden="true" />
              <span className="ab-frame__corner ab-frame__corner--br" aria-hidden="true" />
            </div>
          </div>
          <div className="ab-purpose__text">
            <h2 className="ab-reveal">{c.purpose.title}</h2>
            <p className="ab-purpose__lead ab-reveal" style={{ "--i": 1 } as CSSProperties}>
              {c.purpose.lead}
            </p>
            <div className="ab-mission ab-glass ab-reveal" style={{ "--i": 2 } as CSSProperties}>
              <h3>{c.purpose.missionTitle}</h3>
              <WordReveal text={c.purpose.mission} />
            </div>
          </div>
        </div>
      </AbSection>

      {/* C. Lo que nos define */}
      <AbSection className="ab-values-section">
        <div className="wrap">
          <Head title={c.values.title} lead={c.values.lead} />
          <p className="ab-hint ab-reveal" style={{ "--i": 2 } as CSSProperties}>
            {c.values.hint}
          </p>
          <div className="ab-reveal" style={{ "--i": 3 } as CSSProperties}>
            <ValuesConstellation c={c.values} />
          </div>
        </div>
      </AbSection>

      {/* D. Qué nos diferencia */}
      <AbSection className="ab-diff-section">
        <div className="wrap">
          <Head title={c.diff.title} lead={c.diff.lead} />
          <ul className="ab-diff">
            {c.diff.items.map((d, i) => (
              <li
                key={d.id}
                className="ab-diff__card ab-glass ab-reveal"
                style={{ "--i": i } as CSSProperties}
                onPointerMove={trackLight}
                onPointerDown={trackLight}
              >
                <span className="ab-diff__icon">{DIFF_ICON[d.id]}</span>
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </AbSection>

      {/* E. Experiencia y compromiso */}
      <AbSection className="ab-commit-section">
        <div className="wrap">
          <Head title={c.commitment.title} lead={c.commitment.lead} />
          <div className="ab-steps-wrap">
          <span className="ab-steps__rail" aria-hidden="true">
            <span className="ab-steps__beam" />
          </span>
          <ol className="ab-steps">
            {steps.map((s, i) => (
              <li key={s.title} className="ab-step ab-reveal" style={{ "--i": i } as CSSProperties}>
                <span className="ab-step__node" aria-hidden="true">
                  {STEP_ICON[i]}
                </span>
                <div className="ab-step__body ab-glass">
                  <span className="ab-step__num">
                    {c.commitment.stepLabel} {i + 1}
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </AbSection>

      {/* F. Visión de futuro */}
      <AbSection className="ab-vision">
        <div className="ab-vision__sky" aria-hidden="true">
          <span className="ab-vision__sun" />
          <span className="ab-vision__floor" />
        </div>
        <div className="wrap ab-vision__content">
          <h2 className="ab-reveal">{c.vision.title}</h2>
          <p className="ab-vision__label ab-reveal" style={{ "--i": 1 } as CSSProperties}>
            {c.vision.visionTitle}
          </p>
          <WordReveal text={c.vision.vision} className="ab-vision__text" />
        </div>
      </AbSection>

      {/* G. Confianza y respaldo */}
      <AbSection className="ab-cta-section">
        <div className="wrap">
          <div className="ab-cta ab-reveal">
            <h2>{c.cta.title}</h2>
            <p>{c.cta.text}</p>
            <div className="ab-actions">
              <Link to="/contactanos" className="ab-btn ab-btn--primary">
                {c.cta.primary}
                <ArrowForwardIcon fontSize="small" />
              </Link>
              <a className="ab-btn ab-btn--ghost" href={CONTACT.whatsappUrl(c.cta.message)} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon fontSize="small" />
                {c.cta.whatsapp}
              </a>
            </div>
          </div>
        </div>
      </AbSection>
    </main>
  );
};
