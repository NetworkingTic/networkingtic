// Lógica del asistente: intención del mensaje, fechas hábiles de Colombia y horas disponibles.
import { fold } from "../Search/searchIndex";

export type Intent = "presencial" | "virtual" | "cotizacion" | "asesor" | "informacion" | "saludo" | "gracias" | "cancelar" | "pregunta";

const has = (text: string, list: string[]) => list.some((w) => text.includes(w));

// Detecta lo que pide el visitante. La visita presencial se revisa ANTES que la reunión virtual:
// "quiero una reunión en mi oficina" debe ir a solicitud presencial, nunca a agendamiento.
export const detectIntent = (raw: string): Intent => {
  const t = ` ${fold(raw).replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ")} `;
  if (/^ (cancelar|cancela|cancel|salir|detener|stop) $/.test(t)) return "cancelar";
  // Frases que por sí solas piden presencia física
  const fuerte = [" presencial", " en persona", " visita", " visitarnos", " visiten", " vengan", " venir a", " vinieran", " pasen por",
    " on site", " onsite", " in person", " visit ", " come to", " come over"];
  // Lugares que indican presencia solo si además piden una reunión
  const lugar = [" en mi oficina", " en nuestra oficina", " en nuestras oficinas", " en sus oficinas", " en la empresa", " a la empresa", " ir a mi", " ir a nuestra", " at our office"];
  const agenda = [" reunion", " agendar", " agenda", " cita", " videollamada", " llamada", " meet", " zoom", " teams", " meeting", " schedule", " book", " call "];
  if (has(t, fuerte) || (has(t, lugar) && has(t, agenda))) return "presencial";
  if (has(t, agenda)) return "virtual";
  if (has(t, [" cotiza", " cotizacion", " precio", " precios", " cuanto cuesta", " cuanto vale", " valor de", " tarifa", " quote", " price", " pricing", " how much"])) return "cotizacion";
  if (has(t, [" asesor", " humano", " persona real", " hablar con alguien", " agente", " vendedor", " comercial", " advisor", " human", " someone", " sales rep"])) return "asesor";
  if (/^ (hola|buenas|buenos dias|buenas tardes|buenas noches|hey|hi|hello|saludos) $/.test(t)) return "saludo";
  if (/^ (gracias|muchas gracias|ok gracias|perfecto gracias|thanks|thank you|listo gracias) $/.test(t)) return "gracias";
  return "pregunta";
};

/* ---------------- Festivos de Colombia (Ley Emiliani) ---------------- */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const easter = (y: number) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
};
const nextMonday = (d: Date) => {
  const r = new Date(d);
  while (r.getDay() !== 1) r.setDate(r.getDate() + 1);
  return r;
};
const holidayCache = new Map<number, Set<string>>();
export const holidays = (y: number) => {
  let set = holidayCache.get(y);
  if (set) return set;
  const fixed = [[1, 1], [5, 1], [7, 20], [8, 7], [12, 8], [12, 25]].map(([m, d]) => new Date(y, m - 1, d));
  const moved = [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]].map(([m, d]) => nextMonday(new Date(y, m - 1, d)));
  const e = easter(y);
  const plus = (n: number) => new Date(e.getFullYear(), e.getMonth(), e.getDate() + n);
  const easterBased = [plus(-3), plus(-2), nextMonday(plus(39)), nextMonday(plus(60)), nextMonday(plus(68))];
  set = new Set([...fixed, ...moved, ...easterBased].map(ymd));
  holidayCache.set(y, set);
  return set;
};

// Fecha y hora actuales en Colombia (UTC-5, sin horario de verano)
const nowColombia = () => {
  const n = new Date();
  return new Date(n.getTime() + n.getTimezoneOffset() * 60000 - 5 * 3600000);
};

export type DayOption = { value: string; date: Date };

// Días hábiles desde mañana (lunes a viernes, sin festivos)
export const businessDays = (count: number, offset = 0): DayOption[] => {
  const out: DayOption[] = [];
  const d = nowColombia();
  d.setHours(12, 0, 0, 0);
  let skipped = 0;
  while (out.length < count) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day === 0 || day === 6 || holidays(d.getFullYear()).has(ymd(d))) continue;
    if (skipped < offset) {
      skipped++;
      continue;
    }
    out.push({ value: ymd(d), date: new Date(d) });
  }
  return out;
};

// Bloques de 30 minutos entre 9:00 y 16:00 (la última reunión empieza a las 15:30)
export const timeSlots = () => {
  const out: string[] = [];
  for (let m = 9 * 60; m + 30 <= 16 * 60; m += 30) out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  return out;
};

export const formatDay = (value: string, lang: "es" | "en", long = false) => {
  const [y, m, d] = value.split("-").map(Number);
  const s = new Date(y, m - 1, d)
    .toLocaleDateString(lang === "es" ? "es-CO" : "en-US", { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" })
    .replace(/\./g, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const formatTime = (value: string, lang: "es" | "en") => {
  const [h, m] = value.split(":").map(Number);
  const suffix = lang === "es" ? (h < 12 ? "a. m." : "p. m.") : h < 12 ? "a.m." : "p.m.";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_OK = /^[\d\s+()-]{7,20}$/;
