// Lógica de envío del formulario de contacto, compartida por el formulario de Inicio
// y el del módulo Contacto. Es la misma que existía en ContactForm.tsx, sin cambios.

// URL /exec del Google Apps Script PROPIO de NETWORKING TIC (ver google-apps-script/Code.gs).
// Guarda cada mensaje en la hoja REGISTRO_CONTACTOS_PLATAFORMA y avisa por Gmail.
// Es una dirección pública por diseño: no contiene contraseñas ni credenciales.
// Se puede cambiar sin tocar el código con la variable VITE_CONTACT_ENDPOINT.
export const CONTACT_ENDPOINT: string =
  import.meta.env.VITE_CONTACT_ENDPOINT ??
  "https://script.google.com/macros/s/AKfycbwLLvIW_-oV65aUSjevhd4Cswuwg9v6yKU29Rgk9J4z3rQPk96iZjy0I1cKD5H66A-7Uw/exec";

export const TIMEOUT_MS = 20000;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_REGEX = /^[\d\s+()-]{7,20}$/;

// Los nombres de campo se mantienen igual que antes para no romper la hoja de Google.
export type ContactValues = {
  Nombre: string;
  Email: string;
  NombreEmpresa: string;
  Telefono: string;
  Ciudad: string;
  Mensaje: string;
};

export const initialContactValues: ContactValues = {
  Nombre: "",
  Email: "",
  NombreEmpresa: "",
  Telefono: "",
  Ciudad: "",
  Mensaje: "",
};

export const CONTACT_MAX: Record<keyof ContactValues, number> = {
  Nombre: 100,
  Email: 254,
  NombreEmpresa: 150,
  Telefono: 20,
  Ciudad: 80,
  Mensaje: 3000,
};

export type ServerReply = { ok?: boolean; id?: string | null; code?: string; fields?: Record<string, string> };

export const newSubmissionId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Envía el mensaje y devuelve la respuesta REAL del script (no se simula el éxito).
// Se usa texto plano para que el navegador no haga una consulta previa (CORS) que Apps Script no admite.
// Lanza un error si no hay conexión, se agota el tiempo o la respuesta no es válida.
export const postContact = async (
  values: ContactValues,
  meta: { origen: string; website: string; elapsedMs: number; submissionId: string }
): Promise<ServerReply> => {
  if (!CONTACT_ENDPOINT) throw new Error("Formulario sin configurar: falta VITE_CONTACT_ENDPOINT");
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(CONTACT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...values, ...meta }),
      redirect: "follow",
      signal: controller.signal,
    });
    return (await res.json()) as ServerReply;
  } finally {
    window.clearTimeout(timer);
  }
};
