// Textos del módulo CONTACTO (ES / EN).
// Las etiquetas de los campos y los mensajes de validación siguen saliendo de translations.ts (t.form).
import type { Lang } from "./translations";

export type ContactContent = {
  hero: { kicker: string; title: string; lead: string; chips: string[]; signalLabel: string };
  form: {
    required: string;
    optional: string;
    hints: { Nombre: string; Email: string; NombreEmpresa: string; Telefono: string; Ciudad: string; Mensaje: string };
    chars: string;
  };
  send: {
    packing: string;
    waiting: string;
    flying: string;
    destination: string;
    successTitle: string;
    successText: string;
    another: string;
    errorTitle: string;
    retry: string;
    rateTitle: string;
    back: string;
    whatsapp: string;
  };
  channels: { whatsappAction: string; phoneAction: string; responseTitle: string; responseText: string };
};

export const contactContent: Record<Lang, ContactContent> = {
  es: {
    hero: {
      kicker: "Contacto",
      title: "Hablemos de su infraestructura",
      lead: "Escríbanos por el formulario o por el canal que prefiera. Le respondemos el mismo día hábil.",
      chips: ["Respuesta el mismo día hábil", "Bogotá, Colombia"],
      signalLabel: "Sus mensajes llegan a NetWorking TIC por WhatsApp, teléfono o correo",
    },
    form: {
      required: "Obligatorio",
      optional: "Opcional",
      hints: {
        Nombre: "Su nombre y apellido",
        Email: "Le responderemos a este correo",
        NombreEmpresa: "Nombre de su empresa",
        Telefono: "Para llamarle si lo prefiere",
        Ciudad: "Dónde está su operación",
        Mensaje: "Cuéntenos qué necesita o qué está pasando",
      },
      chars: "caracteres",
    },
    send: {
      packing: "Preparando su mensaje…",
      waiting: "Enviando a NetWorking TIC…",
      flying: "Mensaje en camino",
      destination: "NetWorking TIC",
      successTitle: "¡Mensaje enviado correctamente!",
      successText: "Hemos recibido su solicitud. Nuestro equipo se pondrá en contacto con usted lo antes posible.",
      another: "Enviar otro mensaje",
      errorTitle: "No pudimos enviar su mensaje",
      retry: "Intentar de nuevo",
      rateTitle: "Espere unos minutos",
      back: "Volver al formulario",
      whatsapp: "Escribir por WhatsApp",
    },
    channels: {
      whatsappAction: "Abrir chat",
      phoneAction: "Llamar",
      responseTitle: "Tiempo de respuesta",
      responseText: "Le respondemos el mismo día hábil.",
    },
  },
  en: {
    hero: {
      kicker: "Contact",
      title: "Let's talk about your infrastructure",
      lead: "Write to us using the form or your preferred channel. We reply the same business day.",
      chips: ["Same business day reply", "Bogotá, Colombia"],
      signalLabel: "Your messages reach NetWorking TIC by WhatsApp, phone or email",
    },
    form: {
      required: "Required",
      optional: "Optional",
      hints: {
        Nombre: "Your first and last name",
        Email: "We'll reply to this email",
        NombreEmpresa: "Your company's name",
        Telefono: "So we can call you if you prefer",
        Ciudad: "Where your operation is",
        Mensaje: "Tell us what you need or what's going on",
      },
      chars: "characters",
    },
    send: {
      packing: "Preparing your message…",
      waiting: "Sending to NetWorking TIC…",
      flying: "Message on its way",
      destination: "NetWorking TIC",
      successTitle: "Message sent successfully!",
      successText: "We've received your request. Our team will get in touch with you as soon as possible.",
      another: "Send another message",
      errorTitle: "We couldn't send your message",
      retry: "Try again",
      rateTitle: "Please wait a few minutes",
      back: "Back to the form",
      whatsapp: "Message us on WhatsApp",
    },
    channels: {
      whatsappAction: "Open chat",
      phoneAction: "Call",
      responseTitle: "Response time",
      responseText: "We reply the same business day.",
    },
  },
};
