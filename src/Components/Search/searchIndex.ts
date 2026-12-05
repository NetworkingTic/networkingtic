// Índice y motor del buscador global.
// El índice se arma con los MISMOS textos que muestra la página (no se duplica ni se reescribe contenido):
// translations.ts (Inicio, Servicios, Contacto), services.ts, partnerContent.ts, aboutContent.ts y contactContent.ts.
// Todo ocurre en el navegador: sin servicios externos ni librerías adicionales.
import { dictionaries, Lang } from "../../i18n/translations";
import { services } from "../../data/services";
import { partnerContent } from "../../i18n/partnerContent";
import { aboutContent } from "../../i18n/aboutContent";
import { contactContent } from "../../i18n/contactContent";
import { CONTACT } from "../../data/contact";

export type ModuleId = "home" | "services" | "partner" | "about" | "contact";

// Cómo llegar al contenido: ruta, (opcional) un elemento al que hacer clic para abrirlo
// y el elemento al que se desplaza la página, ubicado por selector y texto visible.
export type Target = {
  route: string;
  hash?: string;
  click?: { selector: string; text?: string };
  scroll?: { selector: string; text?: string };
};

export type Entry = {
  id: string;
  module: ModuleId;
  section: string;
  title: string;
  text: string;
  extra: string[];
  target: Target;
};

/* ---------------- Normalización ---------------- */

// Minúsculas y sin tildes; conserva la longitud para poder resaltar el texto original.
export const fold = (s: string) =>
  Array.from(s)
    .map((ch) => ch.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().charAt(0) || ch)
    .join("");

const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);

// Palabras vacías que no aportan a la búsqueda
const STOP = new Set(
  (
    "de la el los las un una unos unas y o u en con contra para por del al a su sus que se es lo le les mi mis " +
    "como sobre sin entre hasta desde mas muy ya the of for and or to a an in on with against by from is are my your our how what"
  ).split(" ")
);

// Términos relacionados y sinónimos (español e inglés)
const SYNONYMS: string[][] = [
  ["proteccion", "proteger", "protegido", "protege", "seguridad", "seguro", "defensa", "bloquea", "bloqueamos", "bloquear", "detiene", "blindaje", "protection", "security", "secure", "antivirus", "block"],
  ["ransomware", "antirransomware", "antiransomware", "secuestro", "rescate", "cifra", "extorsion"],
  ["malware", "virus", "troyano", "troyanos", "spyware", "espia", "antimalware"],
  ["phishing", "suplantacion", "fraude", "estafa", "correo", "email", "mail"],
  ["amenaza", "amenazas", "ataque", "ataques", "riesgo", "riesgos", "threat", "threats", "attack", "attacks", "hacker", "intrusion", "incidente", "incidentes"],
  ["red", "redes", "network", "networking", "wifi", "switch", "switches", "conectividad", "lan"],
  ["servidor", "servidores", "server", "servers", "windows"],
  ["respaldo", "respaldos", "backup", "backups", "copia", "copias", "recuperacion"],
  ["nube", "cloud", "hibrido", "hibridas", "hybrid"],
  ["soporte", "ayuda", "asistencia", "mesa", "support", "help", "helpdesk", "tecnico"],
  ["mantenimiento", "preventivo", "correctivo", "maintenance", "reparacion"],
  ["almacenamiento", "storage", "nas", "san", "discos", "datos"],
  ["virtualizacion", "virtualization", "vmware", "hyper", "virtual", "virtuales"],
  ["cableado", "cable", "cables", "cabling", "estructurado", "rack"],
  ["firewall", "cortafuegos", "perimetro", "puertos"],
  ["kaspersky", "edr", "xdr", "endpoint", "endpoints", "next"],
  ["licencia", "licencias", "cotizar", "cotizacion", "precio", "precios", "costo", "quote", "pricing", "comprar"],
  ["contacto", "contactar", "contact", "escribir", "mensaje", "formulario", "llamar", "telefono", "phone", "whatsapp", "celular"],
  ["ubicacion", "direccion", "bogota", "colombia", "location", "ciudad"],
  ["empresa", "nosotros", "quienes", "about", "company", "equipo", "team"],
  ["mision", "proposito", "mission", "purpose"],
  ["vision", "futuro", "vision", "future"],
  ["valores", "principios", "values", "responsabilidad", "claridad", "cercania"],
  ["consola", "administracion", "centralizada", "console", "management", "gestion"],
  ["movil", "moviles", "celulares", "android", "ios", "mobile"],
  ["parches", "actualizaciones", "patches", "updates"],
  ["diagnostico", "auditoria", "revision", "evaluacion", "assessment"],
];
const SYN_MAP = new Map<string, string[]>();
SYNONYMS.forEach((group) => group.forEach((w) => SYN_MAP.set(w, [...(SYN_MAP.get(w) ?? []), ...group.filter((g) => g !== w)])));

// Plural sencillo: "servicios" -> "servicio", "redes" -> "red"
const stem = (w: string) => (w.length > 5 && w.endsWith("es") ? w.slice(0, -2) : w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w);

// Distancia de edición (para tolerar errores de escritura)
const lev = (a: string, b: string, max: number) => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
};

// Qué tan bien coincide un término con una lista de palabras (0 a 1)
const termInWords = (term: string, list: string[]) => {
  let best = 0;
  const st = stem(term);
  for (const w of list) {
    if (w === term || stem(w) === st) return 1;
    if (term.length >= 2 && w.startsWith(term)) best = Math.max(best, 0.85);
    else if (term.length >= 4 && w.includes(term)) best = Math.max(best, 0.6);
    else if (term.length >= 5 && w.length >= 4) {
      const max = term.length >= 8 ? 2 : 1;
      if (lev(term, w, max) <= max) best = Math.max(best, 0.5);
    }
  }
  return best;
};

/* ---------------- Construcción del índice ---------------- */

export const buildIndex = (lang: Lang): Entry[] => {
  const t = dictionaries[lang];
  const p = partnerContent[lang];
  const a = aboutContent[lang];
  const c = contactContent[lang];
  const list: Entry[] = [];
  const add = (e: Entry) => list.push(e);

  /* Inicio */
  add({ id: "home-hero", module: "home", section: t.nav.home, title: t.hero.title, text: t.hero.lead, extra: [t.hero.status, t.hero.primary], target: { route: "/", scroll: { selector: "h1" } } });
  add({ id: "home-process", module: "home", section: t.nav.home, title: t.process.title, text: t.process.lead, extra: t.process.steps.map((s) => s.title), target: { route: "/", scroll: { selector: ".process-section" } } });
  t.process.steps.forEach((s, i) =>
    add({ id: `home-step-${i}`, module: "home", section: t.process.title, title: s.title, text: s.text, extra: [], target: { route: "/", scroll: { selector: ".process li", text: s.title } } })
  );
  add({ id: "home-partner", module: "home", section: t.nav.home, title: t.partnerBand.title, text: t.partnerBand.text, extra: ["Kaspersky", t.partnerBand.cta], target: { route: "/", scroll: { selector: ".partner-band" } } });
  add({ id: "home-contact", module: "home", section: t.nav.home, title: t.contactBand.title, text: t.contactBand.text, extra: [t.form.title], target: { route: "/", scroll: { selector: ".contact-split" } } });

  /* Servicios */
  add({ id: "services-page", module: "services", section: t.nav.services, title: t.servicesPage.title, text: t.servicesPage.lead, extra: services.map((s) => s.text[lang].name), target: { route: "/servicios", scroll: { selector: "h1" } } });
  services.forEach((s) => {
    const tx = s.text[lang];
    add({
      id: `service-${s.id}`,
      module: "services",
      section: t.servicesSection.groups[s.group],
      title: tx.name,
      text: `${tx.summary} ${tx.description}`,
      extra: tx.includes,
      target: { route: "/servicios", hash: s.id, click: { selector: `[data-id="${s.id}"]` }, scroll: { selector: `[data-id="${s.id}"]` } },
    });
  });

  /* Partner */
  add({ id: "partner-hero", module: "partner", section: p.hero.badge, title: p.hero.title, text: p.hero.lead, extra: [p.hero.badge, "Kaspersky"], target: { route: "/partners", scroll: { selector: "h1" } } });
  add({ id: "partner-flow", module: "partner", section: t.nav.partners, title: p.flow.title, text: p.flow.lead, extra: p.flow.steps.map((s) => s.title), target: { route: "/partners", scroll: { selector: ".kp-flow-section h2" } } });
  p.flow.steps.forEach((s, i) =>
    add({ id: `partner-flow-${i}`, module: "partner", section: p.flow.title, title: s.title, text: s.text, extra: [], target: { route: "/partners", scroll: { selector: ".kp-flow-section h3", text: s.title } } })
  );
  add({ id: "partner-solutions", module: "partner", section: t.nav.partners, title: p.solutions.title, text: p.solutions.lead, extra: p.solutions.items.map((s) => s.name), target: { route: "/partners", scroll: { selector: "#soluciones h2" } } });
  p.solutions.items.forEach((s) =>
    add({
      id: `partner-sol-${s.id}`,
      module: "partner",
      section: p.solutions.title,
      title: s.name,
      text: `${s.tagline}. ${s.problem} ${s.how} ${s.benefit}`,
      extra: [s.tier, ...s.features],
      target: { route: "/partners", click: { selector: ".kp-sol__toggle", text: s.name }, scroll: { selector: ".kp-sol", text: s.name } },
    })
  );
  add({ id: "partner-threats", module: "partner", section: t.nav.partners, title: p.threats.title, text: p.threats.lead, extra: p.threats.items.map((s) => s.name), target: { route: "/partners", scroll: { selector: ".kp-threats-section h2" } } });
  p.threats.items.forEach((s) =>
    add({ id: `partner-threat-${s.id}`, module: "partner", section: p.threats.title, title: s.name, text: s.text, extra: [], target: { route: "/partners", scroll: { selector: ".kp-threat", text: s.name } } })
  );
  add({ id: "partner-assets", module: "partner", section: t.nav.partners, title: p.assets.title, text: p.assets.lead, extra: p.assets.items.map((s) => s.name), target: { route: "/partners", scroll: { selector: ".kp-asset", text: p.assets.items[0].name } } });
  p.assets.items.forEach((s) =>
    add({ id: `partner-asset-${s.id}`, module: "partner", section: p.assets.title, title: s.name, text: s.text, extra: s.points, target: { route: "/partners", scroll: { selector: ".kp-asset", text: s.name } } })
  );
  add({ id: "partner-center", module: "partner", section: t.nav.partners, title: p.center.title, text: p.center.lead, extra: [p.center.console], target: { route: "/partners", scroll: { selector: ".kp-center-section h2" } } });
  p.center.nodes.forEach((s) =>
    add({
      id: `partner-node-${s.id}`,
      module: "partner",
      section: p.center.title,
      title: s.name,
      text: s.text,
      extra: [],
      target: { route: "/partners", click: { selector: ".kp-center__node", text: s.name }, scroll: { selector: ".kp-center" } },
    })
  );
  add({ id: "partner-cta", module: "partner", section: t.nav.partners, title: p.cta.title, text: p.cta.text, extra: [p.cta.primary, p.cta.secondary], target: { route: "/partners", scroll: { selector: ".kp-cta-section h2" } } });

  /* Nosotros */
  add({ id: "about-hero", module: "about", section: t.nav.about, title: a.hero.title, text: a.hero.lead, extra: [...a.hero.facts, ...a.hero.orbit], target: { route: "/conocenos", scroll: { selector: "h1" } } });
  add({ id: "about-purpose", module: "about", section: t.nav.about, title: a.purpose.title, text: a.purpose.lead, extra: [a.purpose.missionTitle], target: { route: "/conocenos", scroll: { selector: "#proposito h2" } } });
  add({ id: "about-mission", module: "about", section: a.purpose.title, title: a.purpose.missionTitle, text: a.purpose.mission, extra: [], target: { route: "/conocenos", scroll: { selector: ".ab-mission" } } });
  add({ id: "about-values", module: "about", section: t.nav.about, title: a.values.title, text: a.values.lead, extra: a.values.items.map((v) => v.title), target: { route: "/conocenos", scroll: { selector: ".ab-values-section h2" } } });
  a.values.items.forEach((v) =>
    add({
      id: `about-value-${v.id}`,
      module: "about",
      section: a.values.title,
      title: v.title,
      text: `${v.text} ${v.detail}`,
      extra: [],
      target: { route: "/conocenos", click: { selector: ".ab-value", text: v.title }, scroll: { selector: ".ab-values" } },
    })
  );
  add({ id: "about-diff", module: "about", section: t.nav.about, title: a.diff.title, text: a.diff.lead, extra: a.diff.items.map((d) => d.title), target: { route: "/conocenos", scroll: { selector: ".ab-diff-section h2" } } });
  a.diff.items.forEach((d) =>
    add({ id: `about-diff-${d.id}`, module: "about", section: a.diff.title, title: d.title, text: d.text, extra: [], target: { route: "/conocenos", scroll: { selector: ".ab-diff__card", text: d.title } } })
  );
  add({ id: "about-commitment", module: "about", section: t.nav.about, title: a.commitment.title, text: a.commitment.lead, extra: t.process.steps.map((s) => s.title), target: { route: "/conocenos", scroll: { selector: ".ab-commit-section h2" } } });
  add({ id: "about-vision", module: "about", section: a.vision.title, title: a.vision.visionTitle, text: a.vision.vision, extra: [a.vision.title], target: { route: "/conocenos", scroll: { selector: ".ab-vision h2" } } });
  add({ id: "about-cta", module: "about", section: t.nav.about, title: a.cta.title, text: a.cta.text, extra: [a.cta.primary, a.cta.whatsapp], target: { route: "/conocenos", scroll: { selector: ".ab-cta" } } });

  /* Contacto */
  const cp = t.contactPage;
  add({ id: "contact-hero", module: "contact", section: t.nav.contact, title: c.hero.title, text: c.hero.lead, extra: c.hero.chips, target: { route: "/contactanos", scroll: { selector: "h1" } } });
  add({
    id: "contact-form",
    module: "contact",
    section: t.nav.contact,
    title: t.form.title,
    text: c.form.hints.Mensaje,
    extra: [t.form.name, t.form.email, t.form.company, t.form.phone, t.form.city, t.form.submit],
    target: { route: "/contactanos", scroll: { selector: ".ct-form-card" } },
  });
  add({ id: "contact-whatsapp", module: "contact", section: cp.channels, title: cp.whatsapp, text: `${CONTACT.phoneDisplay}. ${c.channels.whatsappAction}`, extra: [], target: { route: "/contactanos", scroll: { selector: ".ct-channel", text: cp.whatsapp } } });
  add({ id: "contact-phone", module: "contact", section: cp.channels, title: cp.phone, text: `${CONTACT.phoneDisplay}. ${c.channels.phoneAction}`, extra: [], target: { route: "/contactanos", scroll: { selector: ".ct-channel", text: cp.phone } } });
  add({ id: "contact-location", module: "contact", section: cp.channels, title: cp.location, text: cp.locationValue, extra: [], target: { route: "/contactanos", scroll: { selector: ".ct-channel", text: cp.location } } });
  add({ id: "contact-response", module: "contact", section: cp.channels, title: c.channels.responseTitle, text: c.channels.responseText, extra: [], target: { route: "/contactanos", scroll: { selector: ".ct-channel", text: c.channels.responseTitle } } });

  return list;
};

/* ---------------- Búsqueda ---------------- */

type Prepared = Entry & { w: { title: string[]; section: string[]; text: string[]; extra: string[] }; f: { title: string; text: string } };

export type Result = { entry: Entry; score: number; related: boolean; terms: string[] };

const cache = new Map<Lang, Prepared[]>();
const prepared = (lang: Lang) => {
  let idx = cache.get(lang);
  if (!idx) {
    idx = buildIndex(lang).map((e) => ({
      ...e,
      w: { title: words(e.title), section: words(e.section), text: words(e.text), extra: words(e.extra.join(" ")) },
      f: { title: fold(e.title), text: fold(e.text) },
    }));
    cache.set(lang, idx);
  }
  return idx;
};

const FIELD_WEIGHT = { title: 10, section: 3, text: 5, extra: 3 } as const;

export const search = (query: string, lang: Lang, limit = 24): Result[] => {
  const all = words(query);
  if (!all.length || fold(query).trim().length < 2) return [];
  let terms = all.filter((w) => !STOP.has(w));
  if (!terms.length) terms = all;
  terms = [...new Set(terms)];
  const phrase = all.join(" ");

  const out: Result[] = [];
  const seen = new Set<string>();
  for (const e of prepared(lang)) {
    let score = 0;
    let hit = 0;
    let direct = 0;
    const used: string[] = [];
    const fieldScore = (cand: string) => {
      let s = 0;
      (Object.keys(FIELD_WEIGHT) as (keyof typeof FIELD_WEIGHT)[]).forEach((field) => {
        s += termInWords(cand, e.w[field]) * FIELD_WEIGHT[field];
      });
      return s;
    };
    for (const term of terms) {
      // Coincidencia con la palabra escrita (manda) + un aporte menor de términos relacionados
      const own = fieldScore(term);
      let syn = 0;
      for (const cand of SYN_MAP.get(stem(term)) ?? SYN_MAP.get(term) ?? []) {
        const s = fieldScore(cand);
        if (s > 0) used.push(cand);
        syn = Math.max(syn, s);
      }
      if (own > 0) {
        used.push(term);
        direct++;
        // la palabra exacta en el título pesa mucho más
        if (e.w.title.some((w) => w === term || stem(w) === stem(term))) score += 14;
      }
      const termScore = own + syn * (own > 0 ? 0.25 : 0.55);
      if (termScore > 0) {
        hit++;
        score += termScore;
      }
    }
    if (!hit) continue;
    const coverage = hit / terms.length;
    if (terms.length > 1 && coverage < 0.5) continue;
    score *= Math.pow(coverage, 1.5);
    if (all.length > 1) {
      if (e.f.title.includes(phrase)) score += 18;
      else if (e.f.text.includes(phrase)) score += 9;
    }
    // Evita duplicados: el mismo título y texto en dos lugares se muestra una sola vez
    const key = `${e.f.title}|${e.f.text.slice(0, 60)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ entry: e, score, related: direct === 0, terms: [...new Set(used)] });
  }
  // Solo resultados relevantes: se descartan los muy lejanos al mejor
  const top = Math.max(0, ...out.map((r) => r.score));
  return out.filter((r) => r.score >= top * 0.2).sort((x, y) => y.score - x.score).slice(0, limit);
};

/* ---------------- Fragmento con la coincidencia ---------------- */

export type Piece = { text: string; mark: boolean };

// Devuelve un fragmento (~150 caracteres) del texto donde aparece la coincidencia, con las palabras marcadas.
export const snippet = (r: Result, size = 150): { pieces: Piece[]; from: "text" | "extra" } => {
  const terms = r.terms;
  const matches = (w: string) => {
    const fw = fold(w);
    return fw.length > 0 && terms.some((t) => fw === t || stem(fw) === stem(t) || (t.length >= 2 && fw.startsWith(t)) || (t.length >= 4 && fw.includes(t)));
  };
  const pick = (source: string) => {
    const re = /[\p{L}\p{N}]+/gu;
    let m: RegExpExecArray | null;
    let first = -1;
    const ranges: [number, number][] = [];
    while ((m = re.exec(source))) {
      if (matches(m[0])) {
        if (first < 0) first = m.index;
        ranges.push([m.index, m.index + m[0].length]);
      }
    }
    return { first, ranges };
  };
  let source = r.entry.text;
  let from: "text" | "extra" = "text";
  let found = pick(source);
  if (found.first < 0 && r.entry.extra.length) {
    const alt = r.entry.extra.join(" · ");
    const f2 = pick(alt);
    if (f2.first >= 0) {
      source = alt;
      found = f2;
      from = "extra";
    }
  }
  let start = 0;
  if (found.first > size * 0.45) {
    start = source.lastIndexOf(" ", found.first - Math.floor(size * 0.35));
    start = start < 0 ? 0 : start + 1;
  }
  const end = Math.min(source.length, start + size);
  const cut = source.slice(start, end);
  const pieces: Piece[] = [];
  let pos = start;
  for (const [a, b] of found.ranges) {
    if (b <= start || a >= end) continue;
    const s = Math.max(a, start);
    const e = Math.min(b, end);
    if (s > pos) pieces.push({ text: source.slice(pos, s), mark: false });
    pieces.push({ text: source.slice(s, e), mark: true });
    pos = e;
  }
  if (pos < end) pieces.push({ text: source.slice(pos, end), mark: false });
  if (!pieces.length) pieces.push({ text: cut, mark: false });
  if (start > 0) pieces.unshift({ text: "… ", mark: false });
  if (end < source.length) pieces.push({ text: " …", mark: false });
  return { pieces, from };
};
