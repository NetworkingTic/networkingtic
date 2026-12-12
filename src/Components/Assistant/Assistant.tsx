import { CSSProperties, FormEvent, ReactNode, RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import SmartToyIcon from "@mui/icons-material/SmartToyOutlined";
import CloseIcon from "@mui/icons-material/CloseRounded";
import SendIcon from "@mui/icons-material/SendRounded";
import RestartIcon from "@mui/icons-material/RestartAltRounded";
import VideoCallIcon from "@mui/icons-material/VideoCallOutlined";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import RequestQuoteIcon from "@mui/icons-material/RequestQuoteOutlined";
import SupportAgentIcon from "@mui/icons-material/SupportAgentOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import PhoneIcon from "@mui/icons-material/PhoneOutlined";
import ArrowIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckIcon from "@mui/icons-material/CheckCircleRounded";
import ScheduleIcon from "@mui/icons-material/ScheduleRounded";
import { useLanguage } from "../../i18n/LanguageContext";
import { services } from "../../data/services";
import { partnerContent } from "../../i18n/partnerContent";
import { CONTACT } from "../../data/contact";
import { CONTACT_ENDPOINT, newSubmissionId, TIMEOUT_MS } from "../ContactForm/contactApi";
import { search, Target } from "../Search/searchIndex";
import { useJump } from "../Search/GlobalSearch";
import { assistantContent, FieldId, FLOWS, FlowId } from "./assistantContent";
import { businessDays, detectIntent, EMAIL_OK, formatDay, formatTime, PHONE_OK, timeSlots } from "./assistantLogic";
import "./Assistant.css";

/* ---------------- Tipos de mensajes ---------------- */
type Link = { label: string; target: Target };
type Msg =
  | { id: number; from: "user"; text: string }
  | { id: number; from: "bot"; text: string; links?: Link[]; tone?: "ok" | "error" | "note" }
  | { id: number; from: "bot"; kind: "summary"; flow: FlowId; data: Partial<Record<FieldId, string>> }
  | { id: number; from: "bot"; kind: "advisor" };

// Mensaje sin id (se asigna al agregarlo)
type NewMsg = Msg extends unknown ? (Msg extends infer M ? (M extends unknown ? Omit<M, "id"> : never) : never) : never;

type Flow = { id: FlowId; step: number; data: Partial<Record<FieldId, string>> };
type Phase = "chat" | "flow" | "review" | "sending" | "info";

let seq = 0;
const nextId = () => ++seq;

const QUICK_ICON: Record<string, ReactNode> = {
  virtual: <VideoCallIcon fontSize="small" />,
  informacion: <InfoIcon fontSize="small" />,
  cotizacion: <RequestQuoteIcon fontSize="small" />,
  asesor: <SupportAgentIcon fontSize="small" />,
};

const clip = (s: string, n = 240) => (s.length > n ? `${s.slice(0, s.lastIndexOf(" ", n))}…` : s);

export const Assistant = () => {
  const { lang } = useLanguage();
  const c = assistantContent[lang];
  const { pathname } = useLocation();
  const jump = useJump();

  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [phase, setPhase] = useState<Phase>("chat");
  const [flow, setFlow] = useState<Flow | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [datePage, setDatePage] = useState(0);
  const [failed, setFailed] = useState(false);

  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const startedAt = useRef(0);
  const submissionId = useRef("");
  const busy = useRef(false);
  const greeted = useRef(false);

  const serviceOptions = useMemo(() => {
    const list = services.map((s) => s.text[lang].name);
    partnerContent[lang].solutions.items.forEach((s) => list.push(s.name));
    return [...list, c.otherService];
  }, [lang, c.otherService]);

  /* ---------------- Utilidades de conversación ---------------- */
  const push = useCallback((m: NewMsg) => setMsgs((list) => [...list, { ...m, id: nextId() } as Msg]), []);

  // El asistente "escribe" un instante antes de responder: se siente natural y deja leer
  const say = useCallback(
    (items: NewMsg[], delay = 420) => {
      setTyping(true);
      window.setTimeout(() => {
        setTyping(false);
        setMsgs((list) => [...list, ...items.map((m) => ({ ...m, id: nextId() }) as Msg)]);
      }, delay);
    },
    []
  );

  const askFor = useCallback(
    (f: Flow) => {
      const step = FLOWS[f.id][f.step];
      const q = step.field === "motivo" ? c.motivoAsk[f.id] : c.ask[step.field];
      say([{ from: "bot", text: q }], 380);
    },
    [c, say]
  );

  const startFlow = useCallback(
    (id: FlowId, intro = true) => {
      const f: Flow = { id, step: 0, data: {} };
      setFlow(f);
      setPhase("flow");
      setError("");
      setFailed(false);
      setDatePage(0);
      submissionId.current = "";
      if (intro) push({ from: "bot", text: c.intro[id], tone: id === "presencial" ? "note" : undefined });
      askFor(f);
    },
    [askFor, c, push]
  );

  const backToMenu = useCallback(
    (text: string) => {
      setFlow(null);
      setPhase("chat");
      setError("");
      say([{ from: "bot", text }]);
    },
    [say]
  );

  /* ---------------- Apertura ---------------- */
  useEffect(() => {
    if (!open) return;
    if (!startedAt.current) startedAt.current = Date.now();
    if (!greeted.current) {
      greeted.current = true;
      say([{ from: "bot", text: c.greeting }, { from: "bot", text: c.menuPrompt }], 500);
    }
    const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 120);
    return () => window.clearTimeout(id);
  }, [open, c, say]);

  // Desplazamiento automático al último mensaje
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, phase, error]);

  // Esc cierra el panel
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* ---------------- Respuestas con el contenido del sitio ---------------- */
  const answer = useCallback(
    (q: string) => {
      const results = search(q, lang, 3);
      if (!results.length) {
        say([{ from: "bot", text: c.noAnswer }]);
        return false;
      }
      const top = results[0];
      const second = results[1] && results[1].score > top.score * 0.6 ? results[1] : null;
      const links: Link[] = [{ label: top.entry.title, target: top.entry.target }];
      if (second) links.push({ label: second.entry.title, target: second.entry.target });
      say([
        { from: "bot", text: `${c.answerIntro}\n\n${top.entry.title}: ${clip(top.entry.text)}`, links },
        { from: "bot", text: c.afterAnswer },
      ]);
      return true;
    },
    [c, lang, say]
  );

  /* ---------------- Validación de cada paso ---------------- */
  const validate = (field: FieldId, value: string, optional?: boolean) => {
    const v = value.trim();
    if (!v) return optional ? "" : c.errors.required;
    if (field === "correo" && !EMAIL_OK.test(v)) return c.errors.email;
    if (field === "telefono" && !PHONE_OK.test(v)) return c.errors.phone;
    if (field === "nombre" && v.length < 3) return c.errors.short;
    if (field === "motivo" && v.length < 4) return c.errors.short;
    if (field === "fecha" && !businessDays(40).some((d) => d.value === v)) return c.errors.date;
    if (field === "hora" && !timeSlots().includes(v)) return c.errors.time;
    return "";
  };

  const display = (field: FieldId, value: string) =>
    field === "fecha" ? formatDay(value, lang, true) : field === "hora" ? formatTime(value, lang) : value;

  const submitStep = (raw: string, shown?: string) => {
    if (!flow) return;
    const step = FLOWS[flow.id][flow.step];
    const value = raw.trim();
    // Palabra "cancelar" en cualquier paso
    if (value && detectIntent(value) === "cancelar") {
      push({ from: "user", text: value });
      setInput("");
      backToMenu(c.cancelled);
      return;
    }
    const err = validate(step.field, value, step.optional);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setInput("");
    push({ from: "user", text: value ? shown ?? display(step.field, value) : c.skip });
    const data = { ...flow.data, [step.field]: value };
    const next = flow.step + 1;
    if (next >= FLOWS[flow.id].length) {
      setFlow({ ...flow, data, step: next });
      setPhase("review");
      say([{ from: "bot", kind: "summary", flow: flow.id, data }], 450);
      return;
    }
    const f = { ...flow, step: next, data };
    setFlow(f);
    if (step.field === "fecha") setDatePage(0);
    askFor(f);
  };

  /* ---------------- Envío real al registro ---------------- */
  const send = async () => {
    if (!flow || busy.current) return;
    busy.current = true;
    setPhase("sending");
    setFailed(false);
    if (!submissionId.current) submissionId.current = newSubmissionId();
    let reply: { ok?: boolean; id?: string; code?: string; canal?: string } | null = null;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          canal: "chatbot",
          tipo: flow.id,
          ...flow.data,
          origen: `${pathname} | ${lang}`,
          website: "",
          elapsedMs: Date.now() - startedAt.current,
          submissionId: submissionId.current,
        }),
        redirect: "follow",
        signal: controller.signal,
      });
      reply = await res.json();
    } catch (err) {
      console.error("Asistente: no se pudo registrar la solicitud", err);
    } finally {
      window.clearTimeout(timer);
    }
    busy.current = false;

    // Solo se confirma el registro si el script respondió ok para el asistente
    if (reply?.ok && reply.canal === "chatbot" && reply.id) {
      const done = c.done[flow.id](reply.id);
      setFlow(null);
      setPhase("chat");
      submissionId.current = "";
      say([
        { from: "bot", text: done, tone: "ok" },
        { from: "bot", text: c.afterAnswer },
      ]);
      return;
    }
    setPhase("review");
    setFailed(true);
    push({ from: "bot", text: reply?.code === "RATE_LIMIT" ? c.rateLimited : c.failed, tone: "error" });
  };

  const editData = () => {
    if (!flow) return;
    push({ from: "user", text: c.edit });
    startFlow(flow.id, false);
  };

  /* ---------------- Mensajes libres ---------------- */
  const handleFree = (text: string) => {
    push({ from: "user", text });
    setInput("");
    const intent = detectIntent(text);
    if (phase === "info" && (intent === "pregunta" || intent === "saludo")) {
      setPhase("chat");
      if (!answer(text)) say([{ from: "bot", kind: "advisor" }], 700);
      return;
    }
    switch (intent) {
      case "presencial":
        startFlow("presencial");
        break;
      case "virtual":
        startFlow("virtual");
        break;
      case "cotizacion":
        startFlow("cotizacion");
        break;
      case "asesor":
        setPhase("chat");
        say([{ from: "bot", kind: "advisor" }]);
        break;
      case "saludo":
        say([{ from: "bot", text: c.menuPrompt }]);
        break;
      case "gracias":
        say([{ from: "bot", text: c.thanks }]);
        break;
      case "cancelar":
        say([{ from: "bot", text: c.menuPrompt }]);
        break;
      default:
        setPhase("chat");
        answer(text);
    }
  };

  const quick = (id: string) => {
    const label = c.quick.find((q) => q.id === id)?.label ?? id;
    push({ from: "user", text: label });
    if (id === "virtual") startFlow("virtual");
    else if (id === "cotizacion") startFlow("cotizacion");
    else if (id === "asesor") say([{ from: "bot", kind: "advisor" }]);
    else if (id === "informacion") {
      setPhase("info");
      say([{ from: "bot", text: c.infoPrompt }]);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (phase === "flow") {
      submitStep(input);
      return;
    }
    if (!text || phase === "sending") return;
    if (phase === "review") {
      // en el resumen: escribir "cancelar" descarta; cualquier otra cosa se trata como pregunta
      if (detectIntent(text) === "cancelar") {
        push({ from: "user", text });
        setInput("");
        backToMenu(c.cancelled);
        return;
      }
    }
    handleFree(text);
  };

  const restart = () => {
    setMsgs([]);
    setFlow(null);
    setPhase("chat");
    setError("");
    setInput("");
    setFailed(false);
    submissionId.current = "";
    say([{ from: "bot", text: c.greeting }, { from: "bot", text: c.menuPrompt }], 300);
  };

  /* ---------------- Paso actual ---------------- */
  const step = phase === "flow" && flow ? FLOWS[flow.id][flow.step] : null;
  const field = step?.field;
  const days = field === "fecha" ? businessDays(8, datePage * 8) : [];
  const inputType = field === "correo" ? "email" : field === "telefono" ? "tel" : "text";
  const multiline = field === "motivo" || field === "observaciones";
  const showQuick = phase === "chat" && !typing;
  const lastIsSummary = msgs[msgs.length - 1] && "kind" in msgs[msgs.length - 1] && (msgs[msgs.length - 1] as { kind: string }).kind === "summary";

  const renderMsg = (m: Msg) => {
    if (m.from === "user") return <div className="cb-msg cb-msg--user">{m.text}</div>;
    if ("kind" in m && m.kind === "advisor")
      return (
        <div className="cb-msg cb-msg--bot cb-card">
          <p>{c.advisorText}</p>
          <div className="cb-card__actions">
            <a className="cb-btn cb-btn--wa" href={CONTACT.whatsappUrl(c.intro.asesor)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon fontSize="small" />
              {c.whatsapp}
            </a>
            <a className="cb-btn cb-btn--ghost" href={`tel:${CONTACT.phoneE164}`}>
              <PhoneIcon fontSize="small" />
              {c.call} {CONTACT.phoneDisplay}
            </a>
            <button
              type="button"
              className="cb-btn cb-btn--ghost"
              onClick={() => {
                push({ from: "user", text: c.leaveData });
                startFlow("asesor");
              }}
              disabled={phase !== "chat" && phase !== "info"}
            >
              {c.leaveData}
            </button>
          </div>
        </div>
      );
    if ("kind" in m && m.kind === "summary") {
      const fields = FLOWS[m.flow].map((s) => s.field).filter((f) => m.data[f]);
      return (
        <div className={`cb-msg cb-msg--bot cb-card cb-summary cb-summary--${m.flow}`}>
          <p className="cb-summary__title">{c.summaryTitle[m.flow]}</p>
          <dl>
            {fields.map((f) => (
              <div key={f}>
                <dt>{c.summaryLabels[f]}</dt>
                <dd>{display(f, m.data[f] as string)}</dd>
              </div>
            ))}
          </dl>
          {m.flow === "presencial" && <p className="cb-summary__note">{c.presencialNote}</p>}
        </div>
      );
    }
    const b = m as Extract<Msg, { text: string; from: "bot" }>;
    return (
      <div className={`cb-msg cb-msg--bot${b.tone ? ` cb-msg--${b.tone}` : ""}`}>
        {b.tone === "ok" && <CheckIcon className="cb-msg__icon" fontSize="small" />}
        <span>{b.text}</span>
        {b.links && (
          <span className="cb-links">
            {b.links.map((l) => (
              <button
                key={l.label}
                type="button"
                className="cb-link"
                onClick={() => {
                  jump(l.target);
                  if (window.matchMedia("(max-width: 640px)").matches) setOpen(false);
                }}
              >
                {c.seeMore}: {l.label}
                <ArrowIcon fontSize="inherit" />
              </button>
            ))}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="cb">
      {!open && (
        <button ref={launcherRef} type="button" className="cb-launcher" onClick={() => setOpen(true)} aria-label={c.open} title={c.open}>
          <span className="cb-launcher__ring" aria-hidden="true" />
          <SmartToyIcon />
        </button>
      )}

      {open && (
        <section className="cb-panel" role="dialog" aria-label={c.title}>
          <header className="cb-head">
            <span className="cb-head__avatar" aria-hidden="true">
              <SmartToyIcon />
            </span>
            <div className="cb-head__text">
              <strong>{c.title}</strong>
              <span>
                <i className="cb-dot" aria-hidden="true" />
                {c.status}
              </span>
            </div>
            <button type="button" className="cb-icon" onClick={restart} aria-label={c.restart} title={c.restart}>
              <RestartIcon fontSize="small" />
            </button>
            <button
              type="button"
              className="cb-icon"
              onClick={() => {
                setOpen(false);
                window.setTimeout(() => launcherRef.current?.focus(), 30);
              }}
              aria-label={c.close}
              title={c.close}
            >
              <CloseIcon fontSize="small" />
            </button>
          </header>

          <div className="cb-log" ref={logRef} role="log" aria-live="polite">
            {msgs.map((m) => (
              <div key={m.id} className={`cb-row cb-row--${m.from}`}>
                {renderMsg(m)}
              </div>
            ))}
            {typing && (
              <div className="cb-row cb-row--bot">
                <div className="cb-msg cb-msg--bot cb-typing" aria-label="…">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}

            {/* Accesos rápidos */}
            {showQuick && msgs.length > 0 && (
              <div className="cb-quick">
                {c.quick.map((q, i) => (
                  <button key={q.id} type="button" className={`cb-chip${q.id === "virtual" ? " cb-chip--main" : ""}`} style={{ "--i": i } as CSSProperties} onClick={() => quick(q.id)}>
                    {QUICK_ICON[q.id]}
                    {q.label}
                  </button>
                ))}
              </div>
            )}

            {/* Opciones del paso actual */}
            {phase === "flow" && !typing && field === "servicio" && (
              <div className="cb-options">
                {serviceOptions.map((s, i) => (
                  <button key={s} type="button" className="cb-chip" style={{ "--i": Math.min(i, 8) } as CSSProperties} onClick={() => submitStep(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {phase === "flow" && !typing && field === "fecha" && (
              <div className="cb-options cb-options--dates">
                {days.map((d, i) => (
                  <button key={d.value} type="button" className="cb-chip cb-chip--date" style={{ "--i": i } as CSSProperties} onClick={() => submitStep(d.value)}>
                    {formatDay(d.value, lang)}
                  </button>
                ))}
                <button type="button" className="cb-chip cb-chip--more" onClick={() => setDatePage((p) => (p + 1) % 4)}>
                  {c.moreDates}
                </button>
                <p className="cb-hours">
                  <ScheduleIcon fontSize="inherit" />
                  {c.hours}
                </p>
              </div>
            )}
            {phase === "flow" && !typing && field === "hora" && (
              <div className="cb-options cb-options--times">
                {timeSlots().map((t, i) => (
                  <button key={t} type="button" className="cb-chip cb-chip--time" style={{ "--i": Math.min(i, 8) } as CSSProperties} onClick={() => submitStep(t)}>
                    {formatTime(t, lang)}
                  </button>
                ))}
              </div>
            )}
            {phase === "flow" && !typing && step?.optional && (
              <div className="cb-options">
                <button type="button" className="cb-chip cb-chip--ghost" onClick={() => submitStep("")}>
                  {c.skip}
                </button>
              </div>
            )}

            {/* Resumen: confirmar o corregir */}
            {(phase === "review" || phase === "sending") && !typing && (lastIsSummary || failed || phase === "sending") && (
              <div className="cb-options cb-options--review">
                <button type="button" className="cb-btn cb-btn--primary" onClick={send} disabled={phase === "sending"}>
                  {phase === "sending" ? (
                    <>
                      <span className="cb-spinner" aria-hidden="true" />
                      {c.sending}
                    </>
                  ) : (
                    <>
                      <SendIcon fontSize="small" />
                      {failed ? c.retry : c.confirm}
                    </>
                  )}
                </button>
                {phase === "review" && (
                  <>
                    <button type="button" className="cb-btn cb-btn--ghost" onClick={editData}>
                      {c.edit}
                    </button>
                    <button type="button" className="cb-btn cb-btn--ghost" onClick={() => {
                      push({ from: "user", text: c.cancel });
                      backToMenu(c.cancelled);
                    }}>
                      {c.cancel}
                    </button>
                  </>
                )}
                {failed && (
                  <a className="cb-btn cb-btn--wa" href={CONTACT.whatsappUrl(c.intro.asesor)} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon fontSize="small" />
                    {c.whatsapp}
                  </a>
                )}
              </div>
            )}
          </div>

          <form className="cb-input" onSubmit={onSubmit} noValidate>
            {(phase === "flow" || error) && (
              <div className="cb-input__top">
                {error ? (
                  <p className="cb-error" role="alert">
                    {error}
                  </p>
                ) : (
                  <span />
                )}
                {phase === "flow" && (
                  <button
                    type="button"
                    className="cb-cancel"
                    onClick={() => {
                      push({ from: "user", text: c.cancel });
                      backToMenu(c.cancelled);
                    }}
                  >
                    {c.cancel}
                  </button>
                )}
              </div>
            )}
            <div className="cb-input__row">
              {multiline ? (
                <textarea
                  ref={inputRef as RefObject<HTMLTextAreaElement>}
                  value={input}
                  rows={2}
                  maxLength={field === "observaciones" ? 1500 : 1000}
                  placeholder={step?.optional ? `${c.ask[field as FieldId]} (${c.optionalHint})` : c.placeholder}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (error) setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      (e.currentTarget.form as HTMLFormElement).requestSubmit();
                    }
                  }}
                  aria-label={step ? c.ask[step.field] : c.placeholder}
                />
              ) : (
                <input
                  ref={inputRef as RefObject<HTMLInputElement>}
                  type={inputType}
                  value={input}
                  maxLength={field === "correo" ? 254 : field === "telefono" ? 20 : 300}
                  placeholder={
                    field === "fecha" || field === "hora" || field === "servicio"
                      ? c.ask[field]
                      : step?.optional
                        ? c.optionalHint
                        : c.placeholder
                  }
                  readOnly={field === "fecha" || field === "hora"}
                  inputMode={field === "telefono" ? "tel" : field === "correo" ? "email" : undefined}
                  autoComplete={field === "nombre" ? "name" : field === "correo" ? "email" : field === "telefono" ? "tel" : field === "empresa" ? "organization" : "off"}
                  enterKeyHint="send"
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (error) setError("");
                  }}
                  aria-label={step ? c.ask[step.field] : c.placeholder}
                  aria-invalid={Boolean(error)}
                />
              )}
              <button type="submit" className="cb-send" aria-label={c.send} disabled={phase === "sending" || field === "fecha" || field === "hora"}>
                <SendIcon fontSize="small" />
              </button>
            </div>
            <p className="cb-foot">{c.disclaimer}</p>
          </form>
        </section>
      )}
    </div>
  );
};
