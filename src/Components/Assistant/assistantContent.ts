// Textos del asistente virtual (ES / EN).
// Regla de negocio: la reunión VIRTUAL se solicita (queda pendiente de confirmación, no hay calendario conectado);
// la visita PRESENCIAL solo se solicita y queda pendiente de evaluación del equipo comercial. El asistente nunca la confirma.
import type { Lang } from "../../i18n/translations";

export type FlowId = "virtual" | "presencial" | "cotizacion" | "informacion" | "asesor";
export type FieldId =
  | "nombre"
  | "empresa"
  | "correo"
  | "telefono"
  | "motivo"
  | "servicio"
  | "fecha"
  | "hora"
  | "ciudad"
  | "observaciones";

type Texts = {
  title: string;
  status: string;
  open: string;
  close: string;
  restart: string;
  placeholder: string;
  send: string;
  greeting: string;
  menuPrompt: string;
  quick: { id: "virtual" | "informacion" | "cotizacion" | "asesor"; label: string }[];
  intro: Record<FlowId, string>;
  ask: Record<FieldId, string>;
  motivoAsk: Record<FlowId, string>;
  optionalHint: string;
  skip: string;
  cancel: string;
  cancelled: string;
  errors: { required: string; email: string; phone: string; date: string; time: string; short: string };
  otherService: string;
  moreDates: string;
  noTimes: string;
  summaryTitle: Record<FlowId, string>;
  summaryLabels: Record<FieldId, string>;
  confirm: string;
  edit: string;
  sending: string;
  done: Record<FlowId, (id: string) => string>;
  failed: string;
  rateLimited: string;
  retry: string;
  whatsapp: string;
  call: string;
  advisorText: string;
  leaveData: string;
  infoPrompt: string;
  answerIntro: string;
  seeMore: string;
  noAnswer: string;
  afterAnswer: string;
  thanks: string;
  presencialNote: string;
  hours: string;
  disclaimer: string;
};

export const assistantContent: Record<Lang, Texts> = {
  es: {
    title: "Asistente NetWorking TIC",
    status: "En línea · responde al instante",
    open: "Abrir el asistente virtual",
    close: "Cerrar el asistente",
    restart: "Empezar de nuevo",
    placeholder: "Escriba su pregunta…",
    send: "Enviar",
    greeting:
      "¡Hola! Soy el asistente virtual de NetWorking TIC. Puedo responder preguntas sobre nuestros servicios y soluciones, y ayudarle a solicitar una reunión virtual.",
    menuPrompt: "¿En qué le puedo ayudar?",
    quick: [
      { id: "virtual", label: "Agendar reunión virtual" },
      { id: "informacion", label: "Solicitar información" },
      { id: "cotizacion", label: "Solicitar cotización" },
      { id: "asesor", label: "Hablar con un asesor" },
    ],
    intro: {
      virtual:
        "Perfecto, solicitemos su reunión virtual (30 minutos, por videollamada). Le haré unas preguntas cortas; puede escribir «cancelar» en cualquier momento.",
      presencial:
        "¡Por supuesto! Podemos revisar la posibilidad de coordinar una visita presencial. Permítame registrar su solicitud y compartirla con nuestro equipo comercial para que evalúe la disponibilidad y se comunique con usted.",
      cotizacion: "Con gusto preparamos su cotización. Necesito algunos datos para que un asesor le responda.",
      informacion: "Con gusto. Dejemos su solicitud de información para que un asesor le responda con el detalle.",
      asesor: "Perfecto. Déjeme sus datos y un asesor le contactará.",
    },
    ask: {
      nombre: "¿Cuál es su nombre y apellido?",
      empresa: "¿En qué empresa trabaja?",
      correo: "¿A qué correo electrónico le escribimos?",
      telefono: "¿Cuál es su número de contacto?",
      motivo: "Cuénteme brevemente el motivo.",
      servicio: "¿Qué servicio o solución le interesa?",
      fecha: "¿Qué fecha prefiere? (lunes a viernes, hora de Colombia)",
      hora: "¿A qué hora prefiere? (bloques de 30 minutos entre 9:00 a. m. y 4:00 p. m.)",
      ciudad: "¿En qué ciudad o ubicación sería la visita?",
      observaciones: "¿Alguna observación adicional?",
    },
    motivoAsk: {
      virtual: "¿Cuál es el motivo de la reunión?",
      presencial: "¿Cuál es el motivo de la visita?",
      cotizacion: "Cuénteme qué necesita cotizar (cantidad de equipos, usuarios o alcance, si lo sabe).",
      informacion: "¿Qué información necesita?",
      asesor: "¿Sobre qué tema quiere hablar con el asesor?",
    },
    optionalHint: "Opcional",
    skip: "Omitir",
    cancel: "Cancelar",
    cancelled: "Listo, cancelé la solicitud. No se registró nada.",
    errors: {
      required: "Necesito este dato para continuar.",
      email: "Ese correo no parece válido. Revíselo, por ejemplo: nombre@empresa.com",
      phone: "Escriba un número de contacto válido (7 a 20 dígitos).",
      date: "Elija una de las fechas disponibles.",
      time: "Elija una de las horas disponibles.",
      short: "Cuénteme un poco más, por favor.",
    },
    otherService: "Otro / aún no lo sé",
    moreDates: "Ver más fechas",
    noTimes: "No hay horas disponibles para esa fecha. Elija otra.",
    summaryTitle: {
      virtual: "Revise su solicitud de reunión virtual",
      presencial: "Revise su solicitud de visita presencial",
      cotizacion: "Revise su solicitud de cotización",
      informacion: "Revise su solicitud de información",
      asesor: "Revise sus datos",
    },
    summaryLabels: {
      nombre: "Nombre",
      empresa: "Empresa",
      correo: "Correo",
      telefono: "Teléfono",
      motivo: "Motivo",
      servicio: "Servicio",
      fecha: "Fecha preferida",
      hora: "Hora preferida",
      ciudad: "Ciudad / ubicación",
      observaciones: "Observaciones",
    },
    confirm: "Enviar solicitud",
    edit: "Corregir datos",
    sending: "Registrando su solicitud…",
    done: {
      virtual: (id) =>
        `Su solicitud de reunión virtual quedó registrada (${id}). Está pendiente de confirmación: nuestro equipo revisará la agenda y le confirmará la reunión y el enlace por correo.`,
      presencial: (id) =>
        `Su solicitud de visita presencial quedó registrada (${id}) y pasó a nuestro equipo comercial. Ellos evaluarán la disponibilidad y se comunicarán con usted. La visita no queda programada hasta que el equipo se la confirme.`,
      cotizacion: (id) => `Su solicitud de cotización quedó registrada (${id}). Un asesor le responderá con la propuesta.`,
      informacion: (id) => `Su solicitud de información quedó registrada (${id}). Un asesor le responderá pronto.`,
      asesor: (id) => `Listo (${id}). Un asesor le contactará pronto.`,
    },
    failed: "No pude registrar su solicitud en este momento. Sus datos siguen aquí: intente de nuevo o escríbanos por WhatsApp.",
    rateLimited: "Ya recibimos varias solicitudes desde este correo. Espere unos minutos o escríbanos por WhatsApp.",
    retry: "Intentar de nuevo",
    whatsapp: "Escribir por WhatsApp",
    call: "Llamar",
    advisorText: "Puede hablar ahora mismo con un asesor por WhatsApp o por teléfono. Si prefiere, deje sus datos y le contactamos.",
    leaveData: "Dejar mis datos",
    infoPrompt: "¿Sobre qué tema necesita información? Escriba su pregunta y le respondo con lo que tenemos publicado.",
    answerIntro: "Esto es lo que encontré:",
    seeMore: "Ver en la página",
    noAnswer: "No encontré información publicada sobre eso. Puedo registrar su pregunta para que un asesor le responda.",
    afterAnswer: "¿Le ayudo con algo más?",
    thanks: "¡Con gusto! ¿Le ayudo con algo más?",
    presencialNote: "Esta es una solicitud: la visita queda sujeta a la evaluación de nuestro equipo comercial y no se programa hasta que ellos se la confirmen.",
    hours: "Reuniones virtuales: lunes a viernes, 9:00 a. m. a 4:00 p. m. (hora de Colombia).",
    disclaimer: "Respuestas basadas en el contenido publicado en este sitio.",
  },
  en: {
    title: "NetWorking TIC Assistant",
    status: "Online · instant replies",
    open: "Open the virtual assistant",
    close: "Close the assistant",
    restart: "Start over",
    placeholder: "Type your question…",
    send: "Send",
    greeting:
      "Hi! I'm NetWorking TIC's virtual assistant. I can answer questions about our services and solutions, and help you request a virtual meeting.",
    menuPrompt: "How can I help you?",
    quick: [
      { id: "virtual", label: "Book a virtual meeting" },
      { id: "informacion", label: "Request information" },
      { id: "cotizacion", label: "Request a quote" },
      { id: "asesor", label: "Talk to an advisor" },
    ],
    intro: {
      virtual:
        "Great, let's request your virtual meeting (30 minutes, video call). I'll ask a few short questions; type “cancel” at any time.",
      presencial:
        "Of course! We can look into arranging an on-site visit. Let me record your request and share it with our sales team so they can review availability and get in touch with you.",
      cotizacion: "Happy to prepare your quote. I need a few details so an advisor can reply.",
      informacion: "Sure. Let's leave your information request so an advisor can reply with the details.",
      asesor: "Great. Leave your details and an advisor will contact you.",
    },
    ask: {
      nombre: "What is your first and last name?",
      empresa: "Which company do you work for?",
      correo: "Which email should we write to?",
      telefono: "What is your contact number?",
      motivo: "Briefly tell me the reason.",
      servicio: "Which service or solution are you interested in?",
      fecha: "Which date do you prefer? (Monday to Friday, Colombia time)",
      hora: "What time do you prefer? (30-minute slots between 9:00 a.m. and 4:00 p.m.)",
      ciudad: "In which city or location would the visit be?",
      observaciones: "Any additional notes?",
    },
    motivoAsk: {
      virtual: "What is the reason for the meeting?",
      presencial: "What is the reason for the visit?",
      cotizacion: "Tell me what you need quoted (number of devices, users or scope, if you know).",
      informacion: "What information do you need?",
      asesor: "What would you like to talk to the advisor about?",
    },
    optionalHint: "Optional",
    skip: "Skip",
    cancel: "Cancel",
    cancelled: "Done, I cancelled the request. Nothing was recorded.",
    errors: {
      required: "I need this to continue.",
      email: "That email doesn't look valid. Please check it, e.g. name@company.com",
      phone: "Please enter a valid contact number (7 to 20 digits).",
      date: "Please choose one of the available dates.",
      time: "Please choose one of the available times.",
      short: "Please tell me a bit more.",
    },
    otherService: "Other / not sure yet",
    moreDates: "More dates",
    noTimes: "No times available for that date. Choose another one.",
    summaryTitle: {
      virtual: "Review your virtual meeting request",
      presencial: "Review your on-site visit request",
      cotizacion: "Review your quote request",
      informacion: "Review your information request",
      asesor: "Review your details",
    },
    summaryLabels: {
      nombre: "Name",
      empresa: "Company",
      correo: "Email",
      telefono: "Phone",
      motivo: "Reason",
      servicio: "Service",
      fecha: "Preferred date",
      hora: "Preferred time",
      ciudad: "City / location",
      observaciones: "Notes",
    },
    confirm: "Send request",
    edit: "Edit details",
    sending: "Recording your request…",
    done: {
      virtual: (id) =>
        `Your virtual meeting request was recorded (${id}). It is pending confirmation: our team will check the schedule and confirm the meeting and link by email.`,
      presencial: (id) =>
        `Your on-site visit request was recorded (${id}) and passed to our sales team. They will review availability and contact you. The visit is not scheduled until the team confirms it.`,
      cotizacion: (id) => `Your quote request was recorded (${id}). An advisor will reply with the proposal.`,
      informacion: (id) => `Your information request was recorded (${id}). An advisor will reply soon.`,
      asesor: (id) => `Done (${id}). An advisor will contact you soon.`,
    },
    failed: "I couldn't record your request right now. Your details are still here: try again or message us on WhatsApp.",
    rateLimited: "We already received several requests from this email. Please wait a few minutes or message us on WhatsApp.",
    retry: "Try again",
    whatsapp: "Message on WhatsApp",
    call: "Call",
    advisorText: "You can talk to an advisor right now on WhatsApp or by phone. If you prefer, leave your details and we'll contact you.",
    leaveData: "Leave my details",
    infoPrompt: "What topic do you need information about? Type your question and I'll answer with what we have published.",
    answerIntro: "Here's what I found:",
    seeMore: "See it on the site",
    noAnswer: "I couldn't find published information about that. I can record your question so an advisor can reply.",
    afterAnswer: "Anything else I can help with?",
    thanks: "You're welcome! Anything else I can help with?",
    presencialNote: "This is a request: the visit is subject to our sales team's review and is not scheduled until they confirm it.",
    hours: "Virtual meetings: Monday to Friday, 9:00 a.m. to 4:00 p.m. (Colombia time).",
    disclaimer: "Answers based on the content published on this site.",
  },
};

// Pasos de cada flujo (en orden). "optional" permite omitir.
export const FLOWS: Record<FlowId, { field: FieldId; optional?: boolean }[]> = {
  virtual: [
    { field: "nombre" },
    { field: "empresa" },
    { field: "correo" },
    { field: "telefono" },
    { field: "motivo" },
    { field: "servicio" },
    { field: "fecha" },
    { field: "hora" },
    { field: "observaciones", optional: true },
  ],
  presencial: [
    { field: "nombre" },
    { field: "empresa", optional: true },
    { field: "correo" },
    { field: "telefono" },
    { field: "motivo" },
    { field: "ciudad" },
    { field: "observaciones", optional: true },
  ],
  cotizacion: [
    { field: "nombre" },
    { field: "empresa", optional: true },
    { field: "correo" },
    { field: "telefono" },
    { field: "servicio" },
    { field: "motivo" },
    { field: "observaciones", optional: true },
  ],
  informacion: [
    { field: "nombre" },
    { field: "empresa", optional: true },
    { field: "correo" },
    { field: "telefono" },
    { field: "motivo" },
  ],
  asesor: [{ field: "nombre" }, { field: "telefono" }, { field: "correo" }, { field: "motivo" }],
};
