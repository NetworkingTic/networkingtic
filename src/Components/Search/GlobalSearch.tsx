import { CSSProperties, KeyboardEvent, ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import SearchIcon from "@mui/icons-material/SearchRounded";
import CloseIcon from "@mui/icons-material/CloseRounded";
import HomeIcon from "@mui/icons-material/HomeOutlined";
import DnsIcon from "@mui/icons-material/DnsOutlined";
import ShieldIcon from "@mui/icons-material/ShieldOutlined";
import GroupsIcon from "@mui/icons-material/GroupsOutlined";
import MailIcon from "@mui/icons-material/MailOutline";
import ArrowIcon from "@mui/icons-material/ArrowForwardRounded";
import TravelExploreIcon from "@mui/icons-material/TravelExploreRounded";
import { useLanguage } from "../../i18n/LanguageContext";
import { fold, ModuleId, Result, search, snippet, Target } from "./searchIndex";
import "./GlobalSearch.css";

// Textos de la interfaz del buscador
const UI = {
  es: {
    open: "Buscar en el sitio",
    close: "Cerrar buscador",
    placeholder: "Buscar servicios, soluciones, amenazas…",
    label: "Buscar en todo el sitio",
    one: "1 resultado",
    many: (n: number) => `${n} resultados`,
    noneTitle: "No encontramos coincidencias",
    noneText: "Intente con otras palabras clave.",
    suggested: "Búsquedas sugeridas",
    suggestions: ["Ransomware", "Virtualización", "Soporte técnico", "Misión", "Kaspersky XDR", "WhatsApp"],
    related: "Relacionado",
    keys: "Enter para abrir, flechas para moverse, Esc para cerrar",
    drawer: "Buscar",
  },
  en: {
    open: "Search the site",
    close: "Close search",
    placeholder: "Search services, solutions, threats…",
    label: "Search the whole site",
    one: "1 result",
    many: (n: number) => `${n} results`,
    noneTitle: "No matches found",
    noneText: "Try other keywords.",
    suggested: "Suggested searches",
    suggestions: ["Ransomware", "Virtualization", "Technical support", "Mission", "Kaspersky XDR", "WhatsApp"],
    related: "Related",
    keys: "Enter to open, arrows to move, Esc to close",
    drawer: "Search",
  },
};

const MODULE_ICON: Record<ModuleId, ReactNode> = {
  home: <HomeIcon fontSize="small" />,
  services: <DnsIcon fontSize="small" />,
  partner: <ShieldIcon fontSize="small" />,
  about: <GroupsIcon fontSize="small" />,
  contact: <MailIcon fontSize="small" />,
};

/* ---------------- Botón de la lupa ---------------- */
export const SearchTrigger = ({
  onOpen,
  variant,
  expanded,
}: {
  onOpen: () => void;
  variant: "tab" | "icon" | "drawer";
  expanded: boolean;
}) => {
  const { lang } = useLanguage();
  const u = UI[lang];
  return (
    <button
      type="button"
      className={`gs gs-trigger gs-trigger--${variant}`}
      onClick={onOpen}
      aria-label={u.open}
      title={variant === "drawer" ? undefined : `${u.open} (Ctrl + K)`}
      aria-haspopup="dialog"
      aria-expanded={expanded}
    >
      <span className="gs-trigger__icon" aria-hidden="true">
        <SearchIcon fontSize="small" />
      </span>
      {variant === "drawer" && <span className="gs-trigger__text">{u.drawer}</span>}
    </button>
  );
};

/* ---------------- Ir al resultado ---------------- */

// Busca el elemento por selector y, si se indica, por su texto visible (sin tildes ni mayúsculas)
const findEl = (selector: string, text?: string) => {
  const els = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (!text) return els[0] ?? null;
  const ft = fold(text);
  return els.find((el) => fold(el.textContent ?? "").includes(ft)) ?? null;
};

const navHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;

// Marco de luz que se dibuja SOBRE la sección encontrada (no modifica el elemento ni sus animaciones)
const flash = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  const box = document.createElement("div");
  box.className = "gs gs-flash";
  box.setAttribute("aria-hidden", "true");
  const pad = 8;
  Object.assign(box.style, {
    top: `${r.top + window.scrollY - pad}px`,
    left: `${r.left + window.scrollX - pad}px`,
    width: `${r.width + pad * 2}px`,
    height: `${r.height + pad * 2}px`,
    borderRadius: `calc(${getComputedStyle(el).borderTopLeftRadius} + ${pad}px)`,
  });
  document.body.appendChild(box);
  window.setTimeout(() => box.remove(), 2600);
};

const reveal = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  const nav = navHeight();
  const room = window.innerHeight - nav;
  const top =
    r.height > room * 0.75
      ? window.scrollY + r.top - nav - 16 // elementos altos: se muestra su parte superior
      : window.scrollY + r.top - nav - (room - r.height) / 2; // elementos pequeños: centrados
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  window.setTimeout(() => flash(el), 380);
};

// Lleva a una sección del sitio (lo usa también el asistente virtual)
export const useJump = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const pending = useRef<Target | null>(null);
  const timer = useRef(0);

  const run = useCallback((tgt: Target) => {
    window.clearTimeout(timer.current);
    const started = performance.now();
    let clicked = !tgt.click;
    const tick = () => {
      if (!clicked && tgt.click) {
        const btn = findEl(tgt.click.selector, tgt.click.text);
        if (btn) {
          btn.click();
          clicked = true;
        }
      }
      const el = tgt.scroll ? findEl(tgt.scroll.selector, tgt.scroll.text) : null;
      if (el && clicked) {
        // pequeña espera para que la sección termine de abrir o acomodarse
        timer.current = window.setTimeout(() => reveal(el), tgt.click ? 260 : 80);
        return;
      }
      if (performance.now() - started < 4000) timer.current = window.setTimeout(tick, 120);
    };
    timer.current = window.setTimeout(tick, 60);
  }, []);

  useEffect(() => {
    const tgt = pending.current;
    if (!tgt || location.pathname !== tgt.route) return;
    pending.current = null;
    run(tgt);
  }, [location.key, location.pathname, run]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (tgt: Target) => {
    pending.current = tgt;
    navigate(`${tgt.route}${tgt.hash ? `#${tgt.hash}` : ""}`);
  };
};

/* ---------------- Panel de búsqueda ---------------- */
export const GlobalSearch = ({ open, onOpen, onClose }: { open: boolean; onOpen: () => void; onClose: () => void }) => {
  const { lang, t } = useLanguage();
  const u = UI[lang];
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const jump = useJump();
  const listId = useId();

  const moduleName: Record<ModuleId, string> = {
    home: t.nav.home,
    services: t.nav.services,
    partner: t.nav.partners,
    about: t.nav.about,
    contact: t.nav.contact,
  };

  // Búsqueda con una pequeña espera mientras se escribe
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query), 120);
    return () => window.clearTimeout(id);
  }, [query]);
  const results: Result[] = useMemo(() => search(debounced, lang), [debounced, lang]);
  useEffect(() => setActive(0), [debounced, lang]);

  // Atajo de teclado Ctrl/Cmd + K
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!open) onOpen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpen]);

  // Al abrir: foco en el campo y página quieta detrás; al cerrar: foco de vuelta a la lupa
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(id);
      lastFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Mantener visible el resultado activo al moverse con flechas
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (r: Result) => {
    onClose();
    setQuery("");
    jump(r.entry.target);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && results[active] && document.activeElement === inputRef.current) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Tab") {
      // mantener el foco dentro del buscador
      const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input, button"));
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  if (!open) return null;
  const hasQuery = debounced.trim().length >= 2;

  return createPortal(
    <div className="gs gs-layer" onKeyDown={onKey}>
      <div className="gs-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="gs-panel" role="dialog" aria-modal="true" aria-label={u.label}>
        <div className="gs-bar">
          <span className="gs-bar__icon" aria-hidden="true">
            <SearchIcon />
          </span>
          <input
            ref={inputRef}
            className="gs-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={u.placeholder}
            aria-label={u.label}
            role="combobox"
            aria-expanded={hasQuery && results.length > 0}
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={120}
          />
          <button type="button" className="gs-close" onClick={onClose} aria-label={u.close}>
            <CloseIcon fontSize="small" />
          </button>
          <span className="gs-bar__scan" aria-hidden="true" />
        </div>

        <div className="gs-body">
          {!hasQuery && (
            <div className="gs-suggest">
              <p className="gs-meta">{u.suggested}</p>
              <div className="gs-chips">
                {u.suggestions.map((s, i) => (
                  <button key={s} type="button" className="gs-chip" style={{ "--i": i } as CSSProperties} onClick={() => setQuery(s)}>
                    <SearchIcon fontSize="inherit" />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasQuery && results.length > 0 && (
            <>
              <p className="gs-meta" aria-live="polite">
                {results.length === 1 ? u.one : u.many(results.length)}
                <span className="gs-keys">{u.keys}</span>
              </p>
              <ul className="gs-results" id={listId} role="listbox" ref={listRef} aria-label={u.label}>
                {results.map((r, i) => {
                  const sn = snippet(r);
                  return (
                    <li key={r.entry.id} role="presentation" style={{ "--i": Math.min(i, 10) } as CSSProperties}>
                      <button
                        type="button"
                        id={`${listId}-${i}`}
                        role="option"
                        aria-selected={i === active}
                        data-i={i}
                        className={`gs-card gs-card--${r.entry.module}${i === active ? " is-active" : ""}`}
                        onMouseMove={() => setActive(i)}
                        onClick={() => choose(r)}
                      >
                        <span className="gs-card__icon" aria-hidden="true">
                          {MODULE_ICON[r.entry.module]}
                        </span>
                        <span className="gs-card__body">
                          <span className="gs-card__where">
                            <span className="gs-card__module">{moduleName[r.entry.module]}</span>
                            {r.entry.section !== moduleName[r.entry.module] && <span className="gs-card__section">{r.entry.section}</span>}
                            {r.related && <span className="gs-card__related">{u.related}</span>}
                          </span>
                          <span className="gs-card__title">{r.entry.title}</span>
                          <span className="gs-card__snippet">
                            {sn.pieces.map((p, k) => (p.mark ? <mark key={k}>{p.text}</mark> : <span key={k}>{p.text}</span>))}
                          </span>
                        </span>
                        <span className="gs-card__go" aria-hidden="true">
                          <ArrowIcon fontSize="small" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {hasQuery && results.length === 0 && (
            <div className="gs-empty" role="status">
              <span className="gs-empty__icon" aria-hidden="true">
                <TravelExploreIcon />
              </span>
              <p className="gs-empty__title">{u.noneTitle}</p>
              <p className="gs-empty__text">{u.noneText}</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
