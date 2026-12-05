import { CSSProperties } from "react";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import PhoneIcon from "@mui/icons-material/PhoneOutlined";
import PlaceIcon from "@mui/icons-material/PlaceOutlined";
import ScheduleIcon from "@mui/icons-material/ScheduleOutlined";
import ArrowOutwardIcon from "@mui/icons-material/ArrowOutwardRounded";
import { useLanguage } from "../i18n/LanguageContext";
import { useThemeMode } from "../theme/ThemeContext";
import { contactContent } from "../i18n/contactContent";
import { CONTACT } from "../data/contact";
import { NeuralBackground } from "../Components/NeuralBackground/NeuralBackground";
import { ContactExperience, SignalHub } from "../Components/Contact/ContactExperience";
import "./Pages.css";
import "../Components/Contact/Contact.css";

// Módulo CONTACTO: formulario con sobre digital animado y canales directos.
// Red neuronal del encabezado en tonos más profundos para el tema claro
const LIGHT_NET = { primary: "#1f6fe0", secondary: "#0891b2", node: "#4f8fe8" };

export const Contactanos = () => {
  const { t, lang } = useLanguage();
  const { mode } = useThemeMode();
  const c = contactContent[lang];
  const p = t.contactPage;

  return (
    <main id="contenido" className="page ct">
      {/* Encabezado */}
      <section className="ct-hero">
        <NeuralBackground key={mode} className="ct-hero__net" palette={mode === "light" ? LIGHT_NET : undefined} />
        <div className="ct-hero__glow" aria-hidden="true" />
        <div className="wrap ct-hero__grid">
          <div>
            <p className="ct-kicker ct-in" style={{ "--i": 0 } as CSSProperties}>
              <i className="ct-dot" />
              {c.hero.kicker}
            </p>
            <h1 className="ct-in" style={{ "--i": 1 } as CSSProperties}>
              {c.hero.title}
            </h1>
            <p className="ct-hero__lead ct-in" style={{ "--i": 2 } as CSSProperties}>
              {c.hero.lead}
            </p>
            <ul className="ct-chips ct-in" style={{ "--i": 3 } as CSSProperties}>
              {c.hero.chips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
          </div>
          <div className="ct-in ct-in--zoom" style={{ "--i": 2 } as CSSProperties}>
            <SignalHub label={c.hero.signalLabel} icons={[<WhatsAppIcon key="w" />, <PhoneIcon key="p" />, <PlaceIcon key="l" />]} />
          </div>
        </div>
      </section>

      {/* Formulario y canales */}
      <section className="ct-main">
        <div className="wrap ct-main__grid">
          <div className="ct-in" style={{ "--i": 3 } as CSSProperties}>
            <h2 className="ct-title">{t.form.title}</h2>
            <ContactExperience c={c} />
          </div>

          <aside className="ct-channels ct-in" style={{ "--i": 4 } as CSSProperties} aria-labelledby="canales">
            <h2 id="canales" className="ct-title">
              {p.channels}
            </h2>
            <a className="ct-channel ct-channel--wa" href={CONTACT.whatsappUrl(t.whatsapp.message)} target="_blank" rel="noopener noreferrer">
              <span className="ct-channel__icon">
                <WhatsAppIcon />
              </span>
              <span className="ct-channel__text">
                <small>{p.whatsapp}</small>
                {CONTACT.phoneDisplay}
              </span>
              <span className="ct-channel__go">
                {c.channels.whatsappAction}
                <ArrowOutwardIcon fontSize="inherit" />
              </span>
            </a>
            <a className="ct-channel" href={`tel:${CONTACT.phoneE164}`}>
              <span className="ct-channel__icon">
                <PhoneIcon />
              </span>
              <span className="ct-channel__text">
                <small>{p.phone}</small>
                {CONTACT.phoneDisplay}
              </span>
              <span className="ct-channel__go">
                {c.channels.phoneAction}
                <ArrowOutwardIcon fontSize="inherit" />
              </span>
            </a>
            <div className="ct-channel ct-channel--static">
              <span className="ct-channel__icon">
                <PlaceIcon />
              </span>
              <span className="ct-channel__text">
                <small>{p.location}</small>
                {p.locationValue}
              </span>
            </div>
            <div className="ct-channel ct-channel--static">
              <span className="ct-channel__icon">
                <ScheduleIcon />
              </span>
              <span className="ct-channel__text">
                <small>{c.channels.responseTitle}</small>
                {c.channels.responseText}
              </span>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
};
