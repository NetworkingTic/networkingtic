// Textos del módulo NOSOTROS (ES / EN).
// Solo usa información ya publicada en el sitio: misión, visión y valores originales,
// partner Kaspersky, soporte 24/7, on-premise y nube, cobertura nacional desde Bogotá.
import type { Lang } from "./translations";

export type ValueId = "responsabilidad" | "seguridad" | "claridad" | "cercania";
export type DiffId = "partner" | "soporte" | "hibrido" | "integral";

export type AboutContent = {
  hero: {
    kicker: string;
    title: string;
    lead: string;
    primary: string;
    secondary: string;
    facts: string[];
    coreLabel: string;
    orbit: [string, string, string];
  };
  purpose: { title: string; lead: string; missionTitle: string; mission: string; imageAlt: string };
  values: {
    title: string;
    lead: string;
    hint: string;
    core: string;
    items: { id: ValueId; title: string; text: string; detail: string }[];
  };
  diff: { title: string; lead: string; items: { id: DiffId; title: string; text: string }[] };
  commitment: { title: string; lead: string; stepLabel: string };
  vision: { title: string; visionTitle: string; vision: string };
  cta: { title: string; text: string; primary: string; whatsapp: string; message: string };
};

export const aboutContent: Record<Lang, AboutContent> = {
  es: {
    hero: {
      kicker: "Nosotros",
      title: "La tecnología de su empresa, en manos de un equipo que responde por ella",
      lead:
        "NETWORKING TIC S.A.S es una empresa colombiana de servicios de tecnología. Acompañamos a las organizaciones en el diseño, la operación y la protección de su infraestructura, para que su equipo trabaje sin interrupciones.",
      primary: "Hablemos",
      secondary: "Conozca nuestro propósito",
      facts: ["Bogotá, Colombia · Cobertura nacional", "Partner oficial Kaspersky", "Soporte 24/7"],
      coreLabel: "Infraestructura, redes y seguridad trabajando como un solo sistema",
      orbit: ["Infraestructura", "Redes", "Protección y soporte"],
    },
    purpose: {
      title: "Nuestro propósito",
      lead: "Existimos para que la tecnología deje de ser una preocupación y se convierta en una ventaja para su negocio.",
      missionTitle: "Misión",
      mission:
        "Facilitar, mejorar y optimizar los procesos y la gestión de nuestros clientes mediante la implementación de tecnologías seguras, protegiendo sus datos con sistemas confiables y ofreciendo soluciones integrales e inteligentes con altos estándares de calidad.",
      imageAlt: "Equipo de NetWorking TIC",
    },
    values: {
      title: "Lo que nos define",
      lead: "Cuatro principios que conectan todo lo que hacemos y se notan en cada proyecto.",
      hint: "Toque cada principio para conocerlo.",
      core: "Nuestra forma de trabajar",
      items: [
        {
          id: "responsabilidad",
          title: "Responsabilidad",
          text: "Cada proyecto tiene un responsable que responde por él de principio a fin.",
          detail: "Usted siempre sabe con quién hablar y quién da la cara por el resultado.",
        },
        {
          id: "seguridad",
          title: "Seguridad primero",
          text: "La protección de la información guía cada decisión técnica que tomamos.",
          detail: "Antes de conectar, configurar o instalar, pensamos en cómo mantener sus datos a salvo.",
        },
        {
          id: "claridad",
          title: "Claridad",
          text: "Explicamos qué hacemos y por qué, sin tecnicismos innecesarios.",
          detail: "Usted entiende cada propuesta y cada cambio, y decide con información clara.",
        },
        {
          id: "cercania",
          title: "Cercanía",
          text: "Conocemos a nuestros clientes y su operación; no somos un número de ticket.",
          detail: "Hablamos su idioma, conocemos su operación y estamos cuando nos necesita.",
        },
      ],
    },
    diff: {
      title: "Qué nos diferencia",
      lead: "Lo que encuentra al trabajar con nosotros y el respaldo que hay detrás de cada solución.",
      items: [
        {
          id: "partner",
          title: "Partner oficial de Kaspersky",
          text: "Implementamos y administramos las soluciones de seguridad de Kaspersky con respaldo directo del fabricante.",
        },
        {
          id: "soporte",
          title: "Soporte 24/7, remoto y en sitio",
          text: "Monitoreamos, mantenemos y atendemos incidentes para que su infraestructura siga funcionando como el primer día.",
        },
        {
          id: "hibrido",
          title: "On-premise y nube",
          text: "Soluciones híbridas a la medida de su operación, en sus instalaciones o en la nube.",
        },
        {
          id: "integral",
          title: "Toda su base tecnológica, un solo aliado",
          text: "Desde el cable que llega a cada puesto hasta la protección de sus datos, con cobertura nacional desde Bogotá.",
        },
      ],
    },
    commitment: {
      title: "Nuestro compromiso",
      lead: "Un proceso claro, con un responsable desde el primer día y hasta mucho después de la entrega.",
      stepLabel: "Paso",
    },
    vision: {
      title: "Hacia dónde vamos",
      visionTitle: "Visión",
      vision:
        "Ser una empresa reconocida a nivel nacional e internacional, líder en soluciones innovadoras y en la implementación de tecnologías seguras.",
    },
    cta: {
      title: "Su infraestructura merece un aliado que responda",
      text: "Cuéntenos qué está pasando. Le respondemos el mismo día hábil.",
      primary: "Hablemos",
      whatsapp: "Escribir por WhatsApp",
      message: "Hola NetWorking TIC, quiero conocer más sobre su empresa y sus servicios.",
    },
  },
  en: {
    hero: {
      kicker: "About us",
      title: "Your company's technology, in the hands of a team that answers for it",
      lead:
        "NETWORKING TIC S.A.S is a Colombian technology services company. We help organizations design, run and protect their infrastructure, so your team works without interruptions.",
      primary: "Let's talk",
      secondary: "Discover our purpose",
      facts: ["Bogotá, Colombia · Nationwide coverage", "Official Kaspersky partner", "24/7 support"],
      coreLabel: "Infrastructure, networking and security working as one system",
      orbit: ["Infrastructure", "Networking", "Protection & support"],
    },
    purpose: {
      title: "Our purpose",
      lead: "We exist so technology stops being a worry and becomes an advantage for your business.",
      missionTitle: "Mission",
      mission:
        "To facilitate, improve and optimize our clients' processes and management by implementing secure technologies, protecting their data with reliable systems and delivering comprehensive, intelligent solutions to high quality standards.",
      imageAlt: "NetWorking TIC team",
    },
    values: {
      title: "What defines us",
      lead: "Four principles that connect everything we do and show in every project.",
      hint: "Tap each principle to learn more.",
      core: "How we work",
      items: [
        {
          id: "responsabilidad",
          title: "Accountability",
          text: "Every project has one lead who owns it from start to finish.",
          detail: "You always know who to talk to and who stands behind the result.",
        },
        {
          id: "seguridad",
          title: "Security first",
          text: "Protecting information guides every technical decision we make.",
          detail: "Before we connect, configure or install anything, we think about keeping your data safe.",
        },
        {
          id: "claridad",
          title: "Clarity",
          text: "We explain what we do and why, without unnecessary jargon.",
          detail: "You understand every proposal and every change, and decide with clear information.",
        },
        {
          id: "cercania",
          title: "Closeness",
          text: "We know our clients and their operation; you are not a ticket number.",
          detail: "We speak your language, know your operation and are there when you need us.",
        },
      ],
    },
    diff: {
      title: "What sets us apart",
      lead: "What you get when you work with us, and the backing behind every solution.",
      items: [
        {
          id: "partner",
          title: "Official Kaspersky partner",
          text: "We deploy and manage Kaspersky security solutions with direct backing from the vendor.",
        },
        {
          id: "soporte",
          title: "24/7 support, remote and on-site",
          text: "We monitor, maintain and handle incidents so your infrastructure keeps running like day one.",
        },
        {
          id: "hibrido",
          title: "On-premise and cloud",
          text: "Hybrid solutions tailored to your operation, on your premises or in the cloud.",
        },
        {
          id: "integral",
          title: "Your whole tech foundation, one partner",
          text: "From the cable that reaches every desk to the protection of your data, with nationwide coverage from Bogotá.",
        },
      ],
    },
    commitment: {
      title: "Our commitment",
      lead: "A clear process, with one lead from day one and long after delivery.",
      stepLabel: "Step",
    },
    vision: {
      title: "Where we're heading",
      visionTitle: "Vision",
      vision:
        "To be a nationally and internationally recognized company, leading in innovative solutions and in the implementation of secure technologies.",
    },
    cta: {
      title: "Your infrastructure deserves a partner that answers",
      text: "Tell us what's going on. We reply the same business day.",
      primary: "Let's talk",
      whatsapp: "Message us on WhatsApp",
      message: "Hello NetWorking TIC, I'd like to learn more about your company and services.",
    },
  },
};
