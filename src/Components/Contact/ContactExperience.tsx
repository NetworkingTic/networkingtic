import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Formik, FormikErrors, FormikProps } from "formik";
import PersonIcon from "@mui/icons-material/PersonOutline";
import MailIcon from "@mui/icons-material/MailOutline";
import BusinessIcon from "@mui/icons-material/BusinessOutlined";
import PhoneIcon from "@mui/icons-material/PhoneOutlined";
import CityIcon from "@mui/icons-material/LocationCityOutlined";
import ChatIcon from "@mui/icons-material/ChatBubbleOutline";
import SendIcon from "@mui/icons-material/SendRounded";
import CheckIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorIcon from "@mui/icons-material/ErrorOutlineRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import ReplayIcon from "@mui/icons-material/ReplayRounded";
import { useLanguage } from "../../i18n/LanguageContext";
import { ContactContent } from "../../i18n/contactContent";
import { CONTACT } from "../../data/contact";
import {
  CONTACT_MAX,
  type ContactValues,
  EMAIL_REGEX,
  initialContactValues,
  newSubmissionId,
  PHONE_REGEX,
  postContact,
  type ServerReply,
} from "../ContactForm/contactApi";

/* Fases del envío. El éxito solo se muestra cuando el script confirma ok:true. */
type Phase = "idle" | "packing" | "flying" | "success" | "error" | "rate";

const PACK_MS = 1700; // tiempo mínimo para ver el sobre cerrarse
const FLY_MS = 1500; // viaje del sobre hasta el destino

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/* ==========================================================
   Campo del formulario con icono, etiqueta flotante y validación
   ========================================================== */
type FieldProps = {
  name: keyof ContactValues;
  label: string;
  icon: ReactNode;
  required?: boolean;
  type?: string;
  multiline?: boolean;
  autoComplete?: string;
  hint: string;
  formik: FormikProps<ContactValues>;
  c: ContactContent["form"];
  full?: boolean;
};

const Field = ({ name, label, icon, required, type = "text", multiline, autoComplete, hint, formik, c, full }: FieldProps) => {
  const { values, errors, touched, handleChange, handleBlur } = formik;
  const value = values[name];
  const error = touched[name] ? errors[name] : undefined;
  const valid = Boolean(touched[name] && !errors[name] && value.trim());
  const id = `ct-${name}`;
  const common = {
    id,
    name,
    value,
    onChange: handleChange,
    onBlur: handleBlur,
    placeholder: " ",
    maxLength: CONTACT_MAX[name],
    autoComplete,
    required,
    "aria-required": required || undefined,
    "aria-invalid": Boolean(error),
    "aria-describedby": `${id}-msg`,
  };
  return (
    <div
      className={`ct-field${multiline ? " ct-field--area" : ""}${full ? " ct-field--full" : ""}${value ? " is-filled" : ""}${
        error ? " is-error" : ""
      }${valid ? " is-valid" : ""}`}
    >
      <div className="ct-field__box">
        <span className="ct-field__icon" aria-hidden="true">
          {icon}
        </span>
        {multiline ? <textarea rows={5} {...common} /> : <input type={type} {...common} />}
        <label htmlFor={id}>
          {label}
          {required ? (
            <span className="ct-req" title={c.required}>
              *
            </span>
          ) : (
            <span className="ct-opt">{c.optional}</span>
          )}
        </label>
        <span className="ct-field__state" aria-hidden="true">
          {valid && <CheckIcon />}
          {error && <ErrorIcon />}
        </span>
      </div>
      <p className="ct-field__msg" id={`${id}-msg`}>
        <span className={error ? "ct-field__error" : "ct-field__hint"}>
          {error && <ErrorIcon fontSize="inherit" />}
          {error ?? hint}
        </span>
        {multiline && (
          <span className="ct-field__count">
            {value.length} / {CONTACT_MAX[name]} {c.chars}
          </span>
        )}
      </p>
    </div>
  );
};

/* ==========================================================
   Escenario del envío: sobre digital que se cierra y viaja
   ========================================================== */
const PARTICLES = [0, 1, 2, 3, 4, 5];

const EnvelopeStage = ({
  phase,
  s,
  errorText,
  rateText,
  onRetry,
  onBack,
  onAnother,
}: {
  phase: Phase;
  s: ContactContent["send"];
  errorText: string;
  rateText: string;
  onRetry: () => void;
  onBack: () => void;
  onAnother: () => void;
}) => {
  const actionRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === "success" || phase === "error" || phase === "rate") actionRef.current?.focus();
  }, [phase]);

  const status = phase === "packing" ? s.packing : phase === "flying" ? s.flying : "";

  return (
    <div className={`ct-stage is-${phase}`} role="status" aria-live="assertive">
      {phase !== "success" && (
        <svg className="ct-stage__svg" viewBox="0 0 400 250" aria-hidden="true">
          <defs>
            <linearGradient id="ct-route-grad" x1="0" x2="1">
              <stop offset="0%" stopColor="#3fe3ff" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#3fe3ff" />
            </linearGradient>
            <radialGradient id="ct-dest-grad" r="0.5">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#3fe3ff" />
              <stop offset="100%" stopColor="#2f8cff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ruta digital hacia NetWorking TIC */}
          <path className="ct-route ct-route--base" d="M200 150 C 250 125, 300 50, 352 46" />
          <path className="ct-route ct-route--draw" d="M200 150 C 250 125, 300 50, 352 46" />
          <g className="ct-dest">
            <circle cx="352" cy="46" r="22" className="ct-dest__ripple" />
            <circle cx="352" cy="46" r="22" className="ct-dest__ripple ct-dest__ripple--2" />
            <circle cx="352" cy="46" r="16" fill="url(#ct-dest-grad)" className="ct-dest__core" />
            <text x="352" y="84" textAnchor="middle" className="ct-dest__label">
              {s.destination}
            </text>
          </g>

          {/* Estela de partículas que sigue al sobre */}
          {PARTICLES.map((i) => (
            <circle
              key={i}
              cx="200"
              cy="150"
              r={5 - i * 0.6}
              className="ct-particle"
              style={{ "--p": i } as CSSProperties}
            />
          ))}

          {/* Sobre */}
          <g className="ct-env">
            <ellipse cx="200" cy="206" rx="58" ry="7" className="ct-env__shadow" />
            <rect x="140" y="110" width="120" height="80" rx="8" className="ct-env__body" />
            <path d="M140 110 L200 68 L260 110 Z" className="ct-env__flap-open" />
            <g className="ct-env__letter">
              <rect x="154" y="114" width="92" height="70" rx="5" className="ct-env__paper" />
              <path d="M166 130 H234 M166 142 H226 M166 154 H232 M166 166 H212" className="ct-env__lines" />
            </g>
            <path d="M140 110 L200 152 L260 110 L260 190 L140 190 Z" className="ct-env__pocket" />
            <path d="M140 118 L200 160 L260 118" className="ct-env__fold" />
            <path d="M140 110 L200 152 L260 110 Z" className="ct-env__flap" />
            <g className="ct-env__seal">
              <circle cx="200" cy="150" r="13" />
              <path d="M194 150 l4 4 l8 -9" />
            </g>
          </g>
          <circle cx="200" cy="150" r="78" className="ct-env__scan" />
        </svg>
      )}

      {(phase === "packing" || phase === "flying") && (
        <p className="ct-stage__status">
          <span className="ct-stage__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {phase === "packing" ? (
            <span className="ct-stage__swap">
              <span className="ct-stage__st ct-stage__st--a">{s.packing}</span>
              <span className="ct-stage__st ct-stage__st--b">{s.waiting}</span>
            </span>
          ) : (
            status
          )}
        </p>
      )}

      {phase === "success" && (
        <div className="ct-result ct-result--ok">
          <svg className="ct-check" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="50" className="ct-check__ring" />
            <circle cx="60" cy="60" r="50" className="ct-check__circle" />
            <path d="M38 62 L53 77 L84 45" className="ct-check__mark" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <circle key={i} cx="60" cy="60" r="3" className="ct-check__spark" style={{ "--a": `${i * 45}deg` } as CSSProperties} />
            ))}
          </svg>
          <h3>{s.successTitle}</h3>
          <p>{s.successText}</p>
          <button ref={actionRef} type="button" className="ct-btn ct-btn--ghost" onClick={onAnother}>
            {s.another}
          </button>
        </div>
      )}

      {(phase === "error" || phase === "rate") && (
        <div className="ct-result ct-result--error">
          <h3>
            <ErrorIcon />
            {phase === "rate" ? s.rateTitle : s.errorTitle}
          </h3>
          <p>{phase === "rate" ? rateText : errorText}</p>
          <div className="ct-result__actions">
            {phase === "error" ? (
              <button ref={actionRef} type="button" className="ct-btn ct-btn--primary" onClick={onRetry}>
                <ReplayIcon fontSize="small" />
                {s.retry}
              </button>
            ) : (
              <button ref={actionRef} type="button" className="ct-btn ct-btn--primary" onClick={onBack}>
                {s.back}
              </button>
            )}
            {phase === "error" && (
              <button type="button" className="ct-btn ct-btn--ghost" onClick={onBack}>
                {s.back}
              </button>
            )}
            <a className="ct-btn ct-btn--ghost" href={CONTACT.whatsappUrl(s.whatsapp)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon fontSize="small" />
              {s.whatsapp}
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==========================================================
   Formulario del módulo Contacto
   Usa exactamente la misma integración que el resto del sitio (contactApi):
   mismos campos, mismo destino, misma protección antispam y antiduplicados.
   ========================================================== */
export const ContactExperience = ({ c }: { c: ContactContent }) => {
  const { t, lang } = useLanguage();
  const f = t.form;
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>("idle");

  const startedAt = useRef(Date.now());
  const submissionId = useRef("");
  const honeypot = useRef<HTMLInputElement>(null);
  const busy = useRef(false); // bloquea envíos duplicados por doble clic o doble toque
  const cardRef = useRef<HTMLDivElement>(null);
  // En celular el formulario es alto: si la parte de arriba de la tarjeta no se ve,
  // se sube hasta ella para que el visitante vea el sobre y la confirmación.
  const showStage = () => {
    const el = cardRef.current;
    if (!el) return;
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;
    if (el.getBoundingClientRect().top < navH) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const mounted = useRef(true);
  useEffect(() => {
    startedAt.current = Date.now();
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const validate = (v: ContactValues) => {
    const e: FormikErrors<ContactValues> = {};
    if (!v.Nombre.trim()) e.Nombre = f.errors.name;
    if (!v.Email.trim()) e.Email = f.errors.email;
    else if (!EMAIL_REGEX.test(v.Email.trim())) e.Email = f.errors.emailInvalid;
    if (v.Telefono && !PHONE_REGEX.test(v.Telefono)) e.Telefono = f.errors.phone;
    if (!v.Mensaje.trim()) e.Mensaje = f.errors.message;
    return e;
  };

  const submit = async (values: ContactValues, helpers: {
    resetForm: () => void;
    setErrors: (e: FormikErrors<ContactValues>) => void;
    setTouched: FormikProps<ContactValues>["setTouched"];
  }) => {
    if (busy.current) return;
    busy.current = true;
    setPhase("packing");
    window.setTimeout(showStage, 60); // después de pintar el escenario y de soltar el toque
    if (!submissionId.current) submissionId.current = newSubmissionId(); // se conserva al reintentar

    let reply: ServerReply | null = null;
    const minimum = wait(PACK_MS);
    try {
      reply = await postContact(values, {
        origen: `${pathname} | ${lang}`,
        website: honeypot.current?.value ?? "",
        elapsedMs: Date.now() - startedAt.current,
        submissionId: submissionId.current,
      });
    } catch (err) {
      console.error("Error al enviar el formulario:", err);
    }
    await minimum;
    if (!mounted.current) return;

    if (reply?.ok) {
      // Confirmado por el script: ahora sí el sobre viaja y se muestra el éxito
      submissionId.current = "";
      startedAt.current = Date.now();
      setPhase("flying");
      await wait(FLY_MS);
      if (!mounted.current) return;
      helpers.resetForm();
      setPhase("success");
    } else if (reply?.code === "VALIDATION" && reply.fields) {
      const map: Record<string, string> = {
        Nombre: f.errors.name,
        Email: reply.fields.Email === "invalid" ? f.errors.emailInvalid : f.errors.email,
        Telefono: f.errors.phone,
        Mensaje: f.errors.message,
      };
      const errs: FormikErrors<ContactValues> = {};
      Object.keys(reply.fields).forEach((k) => {
        if (k in map) errs[k as keyof ContactValues] = map[k];
      });
      setPhase("idle");
      helpers.setTouched({ Nombre: true, Email: true, Telefono: true, Mensaje: true }, false);
      helpers.setErrors(errs);
    } else {
      setPhase(reply?.code === "RATE_LIMIT" ? "rate" : "error");
    }
    busy.current = false;
  };

  return (
    <Formik
      initialValues={initialContactValues}
      validate={validate}
      onSubmit={(values, helpers) => submit(values, helpers)}
    >
      {(formik) => {
        const active = phase !== "idle";
        return (
          <div ref={cardRef} className={`ct-form-card${active ? " is-active" : ""}`}>
            <form className="ct-form" onSubmit={formik.handleSubmit} noValidate aria-busy={phase === "packing" || phase === "flying"}>
              {/* Campo trampa para robots: invisible para las personas y para lectores de pantalla */}
              <input
                ref={honeypot}
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="ct-trap"
                defaultValue=""
              />
              <fieldset className="ct-form__fields" disabled={active} aria-hidden={active || undefined}>
                <div className="ct-form__grid">
                  <Field name="Nombre" label={f.name} icon={<PersonIcon />} required autoComplete="name" hint={c.form.hints.Nombre} formik={formik} c={c.form} />
                  <Field name="Email" label={f.email} icon={<MailIcon />} required type="email" autoComplete="email" hint={c.form.hints.Email} formik={formik} c={c.form} />
                  <Field name="NombreEmpresa" label={f.company} icon={<BusinessIcon />} autoComplete="organization" hint={c.form.hints.NombreEmpresa} formik={formik} c={c.form} />
                  <Field name="Telefono" label={f.phone} icon={<PhoneIcon />} type="tel" autoComplete="tel" hint={c.form.hints.Telefono} formik={formik} c={c.form} />
                  <Field name="Ciudad" label={f.city} icon={<CityIcon />} autoComplete="address-level2" hint={c.form.hints.Ciudad} formik={formik} c={c.form} full />
                  <Field name="Mensaje" label={f.message} icon={<ChatIcon />} required multiline hint={c.form.hints.Mensaje} formik={formik} c={c.form} full />
                </div>
                <div className="ct-form__foot">
                  <p className="ct-form__legend">
                    <span className="ct-req">*</span> {c.form.required}
                  </p>
                  <button type="submit" className="ct-submit" disabled={active || formik.isSubmitting}>
                    <span className="ct-submit__label">{active ? f.sending : f.submit}</span>
                    <span className="ct-submit__icon" aria-hidden="true">
                      <SendIcon fontSize="small" />
                    </span>
                  </button>
                </div>
              </fieldset>
            </form>

            {active && (
              <EnvelopeStage
                phase={phase}
                s={c.send}
                errorText={f.error}
                rateText={f.rateLimit}
                onRetry={() => {
                  setPhase("idle");
                  void formik.submitForm();
                }}
                onBack={() => setPhase("idle")}
                onAnother={() => setPhase("idle")}
              />
            )}
          </div>
        );
      }}
    </Formik>
  );
};

/* ==========================================================
   Señal de comunicación (encabezado): canales que convergen en un núcleo
   ========================================================== */
const SOURCES = [
  { x: 70, y: 70, d: 2.6 },
  { x: 60, y: 250, d: 3.2 },
  { x: 360, y: 270, d: 2.9 },
];
export const SignalHub = ({ label, icons }: { label: string; icons: ReactNode[] }) => (
  <figure className="ct-signal" aria-label={label}>
    <svg viewBox="0 0 420 320" aria-hidden="true">
      <defs>
        <radialGradient id="ct-hub" r="0.5">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="40%" stopColor="#3fe3ff" />
          <stop offset="100%" stopColor="#2f8cff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="230" cy="160" r="120" className="ct-signal__ring" />
      <circle cx="230" cy="160" r="80" className="ct-signal__ring ct-signal__ring--2" />
      {SOURCES.map((p, i) => {
        const d = `M${p.x} ${p.y} Q ${(p.x + 230) / 2} ${i === 2 ? 220 : 160 - (160 - p.y) * 0.2} 230 160`;
        return (
          <g key={i}>
            <path d={d} className="ct-signal__line" />
            <circle r="4" className="ct-signal__packet">
              <animateMotion dur={`${p.d}s`} begin={`${i * 0.7}s`} repeatCount="indefinite" path={d} />
            </circle>
          </g>
        );
      })}
      <circle cx="230" cy="160" r="30" className="ct-signal__wave" />
      <circle cx="230" cy="160" r="30" className="ct-signal__wave ct-signal__wave--2" />
      <circle cx="230" cy="160" r="30" className="ct-signal__wave ct-signal__wave--3" />
      <circle cx="230" cy="160" r="34" fill="url(#ct-hub)" className="ct-signal__core" />
    </svg>
    <span className="ct-signal__hub" aria-hidden="true">
      <MailIcon />
    </span>
    {icons.map((icon, i) => (
      <span
        key={i}
        className={`ct-signal__src ct-signal__src--${i}`}
        style={{ left: `${(SOURCES[i].x / 420) * 100}%`, top: `${(SOURCES[i].y / 320) * 100}%`, "--i": i } as CSSProperties}
        aria-hidden="true"
      >
        {icon}
      </span>
    ))}
  </figure>
);
