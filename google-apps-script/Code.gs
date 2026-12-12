/**
 * @OnlyCurrentDoc  ← limita los permisos del script a ESTA hoja (no a todo su Google Drive)
 */

/**
 * ============================================================================
 *  NETWORKING TIC — Receptor del formulario de contacto
 *  Formulario web → Google Apps Script → Google Sheets → Notificación a Gmail
 * ============================================================================
 *
 *  Va pegado en: Hoja "REGISTRO_CONTACTOS_PLATAFORMA" → Extensiones → Apps Script
 *  Propietario: la cuenta de Google que crea la hoja (no hay datos de terceros).
 *
 *  Qué hace con cada mensaje:
 *   1. Lee los datos enviados por la página (JSON en texto plano, sin credenciales).
 *   2. Descarta en silencio a los robots (campo trampa invisible y envíos demasiado rápidos).
 *   3. Valida campos obligatorios, longitudes, formato del correo y del teléfono.
 *   4. Evita duplicados (mismo envío repetido o mismo mensaje en 10 minutos).
 *   5. Limita la frecuencia (por correo y en total por minuto).
 *   6. Neutraliza la inyección de fórmulas en la hoja (=, +, -, @ al inicio).
 *   7. Genera un ID único y la fecha en hora de Bogotá, y guarda una fila nueva.
 *   8. Avisa por Gmail al propietario. Si el correo falla, el mensaje YA quedó guardado.
 *   9. Responde a la página con el resultado real ({ ok: true, id } o el motivo del error).
 *
 *  Funciones para ejecutar a mano desde el editor:
 *   - configurar()        → crea/ordena la pestaña "Mensajes", encabezados y formato. Ejecutar 1 vez.
 *   - probarRegistro()    → simula un envío y guarda una fila de prueba (Origen = PRUEBA INTERNA).
 *   - configurarSolicitudes() → crea/ordena la pestaña "Solicitudes" del asistente virtual (chatbot).
 *   - probarSolicitudes()     → guarda una solicitud de prueba de cada tipo (Origen = PRUEBA INTERNA).
 *
 *  ASISTENTE VIRTUAL (chatbot): los envíos con canal = "chatbot" se guardan en la pestaña
 *  "Solicitudes" (no en "Mensajes"). Reglas fijas del servidor:
 *   - Reunión virtual  → siempre "Reunión virtual solicitada" (no hay calendario conectado).
 *                        Solo el equipo la cambia a "Reunión virtual confirmada".
 *   - Visita presencial → siempre "Solicitud de visita presencial pendiente de evaluación".
 *                        El chatbot NUNCA confirma ni reserva visitas presenciales.
 * ============================================================================
 */

const CONFIG = {
  SHEET_NAME: 'Mensajes',
  HEADERS: ['ID', 'Fecha', 'Nombre', 'Correo', 'Teléfono', 'Asunto', 'Mensaje', 'Estado', 'Origen', 'Empresa', 'Ciudad'],
  ESTADOS: ['NUEVO', 'EN PROCESO', 'RESPONDIDO', 'CERRADO'],
  TIMEZONE: 'America/Bogota',

  // Longitud máxima de cada campo (caracteres)
  MAX: { nombre: 100, correo: 254, telefono: 20, empresa: 150, ciudad: 80, mensaje: 3000, origen: 200 },

  // Antispam y límites
  MIN_FILL_MS: 3000,            // un humano tarda más de 3 s en llenar el formulario
  MAX_POR_CORREO: 3,            // máximo 3 mensajes por correo...
  VENTANA_CORREO_SEG: 600,      // ...cada 10 minutos
  MAX_GLOBAL_POR_MINUTO: 20,    // máximo 20 mensajes en total por minuto
  VENTANA_DUPLICADO_SEG: 600,   // un mensaje idéntico en 10 minutos se considera duplicado
};

/* ---------------------------------------------------------------------------
 *  Punto de entrada: la página envía aquí cada mensaje (POST)
 * ------------------------------------------------------------------------- */
function doPost(e) {
  try {
    const data = leerCuerpo_(e);
    if (!data) return responder_({ ok: false, code: 'BAD_REQUEST' });

    // 1) Antispam silencioso: a los robots se les responde "ok" pero no se guarda nada
    if (String(data.website || '').trim() !== '') return responder_({ ok: true, id: null });
    const elapsed = Number(data.elapsedMs);
    if (!isFinite(elapsed) || elapsed < CONFIG.MIN_FILL_MS) return responder_({ ok: true, id: null });

    // Asistente virtual (chatbot): va a su propia pestaña. El formulario de contacto sigue igual.
    if (data.canal === 'chatbot') return solicitudChatbot_(data);

    // 2) Validación
    const campos = limpiar_(data);
    const errores = validar_(campos);
    if (Object.keys(errores).length) return responder_({ ok: false, code: 'VALIDATION', fields: errores });

    // 3) Sección crítica: un envío a la vez (evita filas duplicadas por envíos simultáneos)
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return responder_({ ok: false, code: 'BUSY' });

    let id;
    try {
      const cache = CacheService.getScriptCache();
      const submissionId = String(data.submissionId || '').slice(0, 64);
      const huella = huella_(campos.correo + '|' + campos.mensaje);

      // 3a) Duplicados: el mismo envío repetido, o el mismo mensaje en la ventana de tiempo
      const previo = (submissionId && cache.get('sub_' + submissionId)) || cache.get('dup_' + huella);
      if (previo) return responder_({ ok: true, id: previo, duplicate: true });

      // 3b) Límite de frecuencia
      const kCorreo = 'rate_' + huella_(campos.correo);
      const usosCorreo = Number(cache.get(kCorreo) || 0);
      if (usosCorreo >= CONFIG.MAX_POR_CORREO) return responder_({ ok: false, code: 'RATE_LIMIT' });
      const kGlobal = 'global_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHHmm');
      const usosGlobal = Number(cache.get(kGlobal) || 0);
      if (usosGlobal >= CONFIG.MAX_GLOBAL_POR_MINUTO) return responder_({ ok: false, code: 'RATE_LIMIT' });

      // 3c) Registro en la hoja
      id = generarId_();
      const ahora = new Date();
      const fecha = Utilities.formatDate(ahora, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
      const asunto = 'Contacto web' + (campos.empresa ? ' - ' + campos.empresa : '');
      const origen = ('Formulario web' + (campos.origen ? ' | ' + campos.origen : '')).slice(0, CONFIG.MAX.origen);

      const fila = [id, fecha, campos.nombre, campos.correo, campos.telefono, asunto, campos.mensaje, 'NUEVO', origen, campos.empresa, campos.ciudad]
        .map(seguroParaHoja_);
      hoja_().appendRow(fila);
      SpreadsheetApp.flush();

      // 3d) Recordar el envío para detectar duplicados y contar la frecuencia
      if (submissionId) cache.put('sub_' + submissionId, id, CONFIG.VENTANA_DUPLICADO_SEG);
      cache.put('dup_' + huella, id, CONFIG.VENTANA_DUPLICADO_SEG);
      cache.put(kCorreo, String(usosCorreo + 1), CONFIG.VENTANA_CORREO_SEG);
      cache.put(kGlobal, String(usosGlobal + 1), 120);
    } finally {
      lock.releaseLock();
    }

    // 4) Aviso por Gmail. Si falla, el mensaje ya está guardado: solo se registra el error.
    try {
      notificar_(id);
    } catch (err) {
      console.error('No se pudo enviar la notificación del mensaje ' + id + ': ' + err);
    }

    return responder_({ ok: true, id: id });
  } catch (err) {
    console.error('Error inesperado en doPost: ' + (err && err.stack ? err.stack : err));
    return responder_({ ok: false, code: 'SERVER_ERROR' });
  }
}

/* Comprobación rápida desde el navegador: abrir la URL /exec debe mostrar status "online" */
function doGet() {
  return responder_({ ok: true, service: 'networkingtic-contacto', status: 'online' });
}

/* ---------------------------------------------------------------------------
 *  Configuración inicial (ejecutar 1 vez desde el editor)
 * ------------------------------------------------------------------------- */
function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) {
    const primera = ss.getSheets()[0];
    sh = primera.getLastRow() === 0 ? primera.setName(CONFIG.SHEET_NAME) : ss.insertSheet(CONFIG.SHEET_NAME, 0);
  }

  const cols = CONFIG.HEADERS.length;
  sh.getRange(1, 1, 1, cols).setValues([CONFIG.HEADERS])
    .setFontWeight('bold').setFontColor('#ffffff').setBackground('#1271b2')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  sh.setRowHeight(1, 32);

  const anchos = [190, 150, 180, 220, 130, 220, 420, 120, 260, 180, 120];
  anchos.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange('G:G').setWrap(true);
  sh.getRange('A:K').setVerticalAlignment('top');
  sh.getRange('B:B').setNumberFormat('@'); // la fecha se guarda como texto legible

  // Lista desplegable para la columna Estado
  const regla = SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.ESTADOS, true).setAllowInvalid(false).build();
  sh.getRange(2, 8, sh.getMaxRows() - 1, 1).setDataValidation(regla);

  // Colores según el estado
  const rango = sh.getRange(2, 1, sh.getMaxRows() - 1, cols);
  const color = function (estado, fondo) {
    return SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$H2="' + estado + '"').setBackground(fondo).setRanges([rango]).build();
  };
  sh.setConditionalFormatRules([color('NUEVO', '#e3f2fd'), color('EN PROCESO', '#fff8e1'), color('RESPONDIDO', '#e8f5e9'), color('CERRADO', '#eeeeee')]);

  // Hace que Google pida los permisos necesarios (hoja y Gmail) en este momento
  MailApp.getRemainingDailyQuota();

  // Mensaje en el "Registro de ejecución" del editor (sin ventanas emergentes que bloqueen la ejecución)
  console.log('Listo: la pestaña "Mensajes" quedó configurada.');
}

/* Prueba interna desde el editor: guarda una fila de prueba y envía el aviso */
function probarRegistro() {
  const res = doPost({
    postData: {
      contents: JSON.stringify({
        Nombre: 'Prueba interna', Email: Session.getEffectiveUser().getEmail(), NombreEmpresa: 'NETWORKING TIC',
        Telefono: '3000000000', Ciudad: 'Bogotá', Mensaje: 'Mensaje de prueba generado desde el editor de Apps Script.',
        origen: 'PRUEBA INTERNA', website: '', elapsedMs: 10000, submissionId: Utilities.getUuid(),
      }),
    },
  });
  console.log(res.getContent());
}

/* ---------------------------------------------------------------------------
 *  Funciones internas
 * ------------------------------------------------------------------------- */
function leerCuerpo_(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return null;
    const obj = JSON.parse(e.postData.contents);
    return obj && typeof obj === 'object' ? obj : null;
  } catch (err) {
    return null;
  }
}

// Acepta los nombres de campo que ya usa la página (Nombre, Email, NombreEmpresa, Telefono, Ciudad, Mensaje)
function limpiar_(d) {
  const txt = function (v, max) {
    return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
  };
  return {
    nombre: txt(d.Nombre, CONFIG.MAX.nombre),
    correo: txt(d.Email, CONFIG.MAX.correo).toLowerCase(),
    telefono: txt(d.Telefono, CONFIG.MAX.telefono),
    empresa: txt(d.NombreEmpresa, CONFIG.MAX.empresa),
    ciudad: txt(d.Ciudad, CONFIG.MAX.ciudad),
    mensaje: txt(d.Mensaje, CONFIG.MAX.mensaje),
    origen: txt(d.origen, CONFIG.MAX.origen),
  };
}

function validar_(c) {
  const e = {};
  if (!c.nombre) e.Nombre = 'required';
  if (!c.correo) e.Email = 'required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.correo)) e.Email = 'invalid';
  if (c.telefono && !/^[\d\s+()-]{7,20}$/.test(c.telefono)) e.Telefono = 'invalid';
  if (!c.mensaje) e.Mensaje = 'required';
  // Enlaces masivos: típico del spam
  if ((c.mensaje.match(/https?:\/\//gi) || []).length > 3) e.Mensaje = 'spam';
  return e;
}

// Si un valor empieza por = + - @ (o tabulación/retorno), la hoja lo interpretaría como fórmula
function seguroParaHoja_(v) {
  const s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function generarId_() {
  const sello = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMdd-HHmmss');
  return 'NT-' + sello + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
}

function huella_(texto) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto.toLowerCase().replace(/\s+/g, ' '));
  return Utilities.base64EncodeWebSafe(bytes).slice(0, 32);
}

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) throw new Error('No existe la pestaña "' + CONFIG.SHEET_NAME + '". Ejecute configurar().');
  return sh;
}

function responder_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function escaparHtml_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Aviso al propietario de la hoja (la misma cuenta que publicó el script)
function notificar_(id) {
  const sh = hoja_();
  const ultima = sh.getLastRow();
  const valores = sh.getRange(ultima, 1, 1, CONFIG.HEADERS.length).getValues()[0];
  if (valores[0] !== id) return; // seguridad: solo se notifica la fila recién creada

  const destino = Session.getEffectiveUser().getEmail();
  const url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  const filas = CONFIG.HEADERS.map(function (h, i) {
    return '<tr><td style="padding:6px 12px;color:#506273;font-weight:600;vertical-align:top">' + h +
      '</td><td style="padding:6px 12px;white-space:pre-wrap">' + escaparHtml_(String(valores[i]).replace(/^'/, '')) + '</td></tr>';
  }).join('');

  MailApp.sendEmail({
    to: destino,
    replyTo: String(valores[3]),
    name: 'Formulario NETWORKING TIC',
    subject: 'Nuevo mensaje de contacto: ' + String(valores[2]).replace(/^'/, '') + ' (' + id + ')',
    htmlBody:
      '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0d2131">' +
      '<h2 style="color:#1271b2;margin:0 0 12px">Nuevo mensaje desde la página web</h2>' +
      '<table style="border-collapse:collapse;border:1px solid #d6dfe6">' + filas + '</table>' +
      '<p style="margin-top:16px"><a href="' + url + '">Abrir REGISTRO_CONTACTOS_PLATAFORMA</a></p>' +
      '<p style="color:#506273;font-size:12px">Puede responder este correo directamente: la respuesta irá al correo del cliente.</p></div>',
  });
}


/* ============================================================================
 *  ASISTENTE VIRTUAL (chatbot) — pestaña "Solicitudes"
 * ========================================================================== */
const CHAT = {
  SHEET_NAME: 'Solicitudes',
  HEADERS: ['ID', 'Fecha', 'Tipo', 'Estado', 'Nombre', 'Empresa', 'Correo', 'Teléfono', 'Motivo', 'Servicio de interés',
    'Fecha preferida', 'Hora preferida', 'Ciudad / ubicación', 'Observaciones', 'Origen'],
  // Tipo de solicitud → estado con el que SIEMPRE se registra (el chatbot no puede elegir otro)
  TIPOS: {
    virtual: { tipo: 'Reunión virtual', estado: 'Reunión virtual solicitada' },
    presencial: { tipo: 'Visita presencial', estado: 'Solicitud de visita presencial pendiente de evaluación' },
    cotizacion: { tipo: 'Cotización', estado: 'Solicitud recibida' },
    informacion: { tipo: 'Información', estado: 'Solicitud recibida' },
    asesor: { tipo: 'Hablar con un asesor', estado: 'Solicitud recibida' },
  },
  // Estados que el equipo puede elegir en la hoja
  ESTADOS: ['Reunión virtual solicitada', 'Reunión virtual confirmada', 'Solicitud de visita presencial pendiente de evaluación',
    'Solicitud recibida', 'Solicitud atendida'],
  COLORES: {
    'Reunión virtual solicitada': '#e3f2fd',
    'Reunión virtual confirmada': '#e8f5e9',
    'Solicitud de visita presencial pendiente de evaluación': '#fff3e0',
    'Solicitud recibida': '#f3e5f5',
    'Solicitud atendida': '#eeeeee',
  },
  // Horario de reuniones virtuales (hora de Colombia): lunes a viernes, 9:00 a 16:00, bloques de 30 min
  HORA_INICIO: 9 * 60,
  HORA_FIN: 16 * 60,
  MAX: { nombre: 100, empresa: 150, correo: 254, telefono: 20, motivo: 1000, servicio: 150, ciudad: 120, observaciones: 1500, origen: 200 },
};

function solicitudChatbot_(data) {
  const conf = CHAT.TIPOS[String(data.tipo || '')];
  if (!conf) return responder_({ ok: false, code: 'BAD_REQUEST' });

  const txt = function (v, max) {
    return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
  };
  const c = {
    nombre: txt(data.nombre, CHAT.MAX.nombre),
    empresa: txt(data.empresa, CHAT.MAX.empresa),
    correo: txt(data.correo, CHAT.MAX.correo).toLowerCase(),
    telefono: txt(data.telefono, CHAT.MAX.telefono),
    motivo: txt(data.motivo, CHAT.MAX.motivo),
    servicio: txt(data.servicio, CHAT.MAX.servicio),
    fecha: txt(data.fecha, 10),
    hora: txt(data.hora, 5),
    ciudad: txt(data.ciudad, CHAT.MAX.ciudad),
    observaciones: txt(data.observaciones, CHAT.MAX.observaciones),
    origen: txt(data.origen, CHAT.MAX.origen),
  };

  // Validación según el tipo
  const e = {};
  if (!c.nombre) e.nombre = 'required';
  if (!c.correo) e.correo = 'required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.correo)) e.correo = 'invalid';
  if (!c.telefono) e.telefono = 'required';
  else if (!/^[\d\s+()-]{7,20}$/.test(c.telefono)) e.telefono = 'invalid';
  if (!c.motivo) e.motivo = 'required';
  if (data.tipo === 'virtual') {
    if (!c.empresa) e.empresa = 'required';
    if (!c.servicio) e.servicio = 'required';
    if (!fechaValida_(c.fecha)) e.fecha = 'invalid';
    if (!horaValida_(c.hora)) e.hora = 'invalid';
  }
  if (data.tipo === 'presencial' && !c.ciudad) e.ciudad = 'required';
  if ((c.motivo + ' ' + c.observaciones).match(/https?:\/\//gi) && (c.motivo + ' ' + c.observaciones).match(/https?:\/\//gi).length > 3) e.motivo = 'spam';
  if (Object.keys(e).length) return responder_({ ok: false, code: 'VALIDATION', fields: e, canal: 'chatbot' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return responder_({ ok: false, code: 'BUSY', canal: 'chatbot' });

  let id;
  try {
    const cache = CacheService.getScriptCache();
    const submissionId = String(data.submissionId || '').slice(0, 64);
    const huella = huella_(data.tipo + '|' + c.correo + '|' + c.motivo + '|' + c.fecha + '|' + c.hora);
    const previo = (submissionId && cache.get('csub_' + submissionId)) || cache.get('cdup_' + huella);
    if (previo) return responder_({ ok: true, id: previo, duplicate: true, canal: 'chatbot', estado: conf.estado });

    const kCorreo = 'crate_' + huella_(c.correo);
    const usos = Number(cache.get(kCorreo) || 0);
    if (usos >= CONFIG.MAX_POR_CORREO) return responder_({ ok: false, code: 'RATE_LIMIT', canal: 'chatbot' });
    const kGlobal = 'global_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHHmm');
    const usosGlobal = Number(cache.get(kGlobal) || 0);
    if (usosGlobal >= CONFIG.MAX_GLOBAL_POR_MINUTO) return responder_({ ok: false, code: 'RATE_LIMIT', canal: 'chatbot' });

    id = generarId_().replace(/^NT-/, 'NT-S-');
    const fecha = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    const origen = ('Asistente virtual' + (c.origen ? ' | ' + c.origen : '')).slice(0, CHAT.MAX.origen);
    const esVirtual = data.tipo === 'virtual';
    const fila = [id, fecha, conf.tipo, conf.estado, c.nombre, c.empresa, c.correo, c.telefono, c.motivo, c.servicio,
      esVirtual ? c.fecha : '', esVirtual ? c.hora : '', c.ciudad, c.observaciones, origen].map(seguroParaHoja_);
    hojaSolicitudes_().appendRow(fila);
    SpreadsheetApp.flush();

    if (submissionId) cache.put('csub_' + submissionId, id, CONFIG.VENTANA_DUPLICADO_SEG);
    cache.put('cdup_' + huella, id, CONFIG.VENTANA_DUPLICADO_SEG);
    cache.put(kCorreo, String(usos + 1), CONFIG.VENTANA_CORREO_SEG);
    cache.put(kGlobal, String(usosGlobal + 1), 120);
  } finally {
    lock.releaseLock();
  }

  try {
    notificarSolicitud_(id);
  } catch (err) {
    console.error('No se pudo enviar la notificación de la solicitud ' + id + ': ' + err);
  }
  return responder_({ ok: true, id: id, canal: 'chatbot', estado: conf.estado });
}

// Fecha AAAA-MM-DD, de lunes a viernes, desde mañana y hasta 90 días
function fechaValida_(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const p = f.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2], 12));
  if (d.getUTCMonth() !== p[1] - 1) return false;
  const dia = d.getUTCDay();
  if (dia === 0 || dia === 6) return false;
  const hoy = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  const h = hoy.split('-').map(Number);
  const diff = (d - new Date(Date.UTC(h[0], h[1] - 1, h[2], 12))) / 86400000;
  return diff >= 1 && diff <= 90;
}

// Hora HH:MM en bloques de 30 minutos dentro del horario
function horaValida_(h) {
  if (!/^\d{2}:\d{2}$/.test(h)) return false;
  const p = h.split(':').map(Number);
  const m = p[0] * 60 + p[1];
  return p[1] % 30 === 0 && m >= CHAT.HORA_INICIO && m + 30 <= CHAT.HORA_FIN;
}

// Devuelve la pestaña "Solicitudes"; si no existe, la crea con su formato
function hojaSolicitudes_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(CHAT.SHEET_NAME) || configurarSolicitudes();
}

function configurarSolicitudes() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CHAT.SHEET_NAME) || ss.insertSheet(CHAT.SHEET_NAME);
  const cols = CHAT.HEADERS.length;
  sh.getRange(1, 1, 1, cols).setValues([CHAT.HEADERS])
    .setFontWeight('bold').setFontColor('#ffffff').setBackground('#0b5cad')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  sh.setRowHeight(1, 32);
  [190, 150, 160, 300, 180, 180, 220, 130, 320, 220, 120, 110, 170, 300, 240].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange('B:B').setNumberFormat('@');
  sh.getRange('K:L').setNumberFormat('@');
  sh.getRange('I:I').setWrap(true);
  sh.getRange('N:N').setWrap(true);
  sh.getRange(1, 1, sh.getMaxRows(), cols).setVerticalAlignment('top');

  const regla = SpreadsheetApp.newDataValidation().requireValueInList(CHAT.ESTADOS, true).setAllowInvalid(false).build();
  sh.getRange(2, 4, sh.getMaxRows() - 1, 1).setDataValidation(regla);
  const rango = sh.getRange(2, 1, sh.getMaxRows() - 1, cols);
  sh.setConditionalFormatRules(Object.keys(CHAT.COLORES).map(function (estado) {
    return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$D2="' + estado + '"')
      .setBackground(CHAT.COLORES[estado]).setRanges([rango]).build();
  }));
  console.log('Listo: la pestaña "Solicitudes" quedó configurada.');
  return sh;
}

function notificarSolicitud_(id) {
  const sh = hojaSolicitudes_();
  const ultima = sh.getLastRow();
  const v = sh.getRange(ultima, 1, 1, CHAT.HEADERS.length).getValues()[0];
  if (v[0] !== id) return;
  const limpio = function (x) { return String(x).replace(/^'/, ''); };
  const tipo = limpio(v[2]);
  const estado = limpio(v[3]);
  const filas = CHAT.HEADERS.map(function (h, i) {
    if (String(v[i]) === '') return '';
    return '<tr><td style="padding:6px 12px;color:#506273;font-weight:600;vertical-align:top">' + h +
      '</td><td style="padding:6px 12px;white-space:pre-wrap">' + escaparHtml_(limpio(v[i])) + '</td></tr>';
  }).join('');
  const aviso = tipo === 'Visita presencial'
    ? '<p style="background:#fff3e0;padding:10px 12px;border-radius:6px"><b>Visita presencial pendiente de evaluación.</b> El asistente NO la confirmó: el equipo comercial decide si se realiza y se comunica con el cliente.</p>'
    : tipo === 'Reunión virtual'
      ? '<p style="background:#e3f2fd;padding:10px 12px;border-radius:6px"><b>Reunión virtual solicitada.</b> Pendiente de confirmación: revise su agenda, confirme con el cliente y cambie el estado a "Reunión virtual confirmada".</p>'
      : '';
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    replyTo: limpio(v[6]),
    name: 'Asistente virtual NETWORKING TIC',
    subject: '[' + estado + '] ' + limpio(v[4]) + ' (' + id + ')',
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0d2131">' +
      '<h2 style="color:#0b5cad;margin:0 0 12px">Nueva solicitud del asistente virtual: ' + escaparHtml_(tipo) + '</h2>' + aviso +
      '<table style="border-collapse:collapse;border:1px solid #d6dfe6">' + filas + '</table>' +
      '<p style="margin-top:16px"><a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">Abrir REGISTRO_CONTACTOS_PLATAFORMA → pestaña Solicitudes</a></p>' +
      '<p style="color:#506273;font-size:12px">Puede responder este correo directamente: la respuesta irá al correo del cliente.</p></div>',
  });
}

/* Prueba interna desde el editor: una solicitud de reunión virtual y una de visita presencial */
function probarSolicitudes() {
  const yo = Session.getEffectiveUser().getEmail();
  const manana = new Date(Date.now() + 86400000 * 3);
  while (manana.getDay() === 0 || manana.getDay() === 6) manana.setDate(manana.getDate() + 1);
  const base = { canal: 'chatbot', website: '', elapsedMs: 20000, nombre: 'Prueba interna', empresa: 'NETWORKING TIC', correo: yo,
    telefono: '3000000000', origen: 'PRUEBA INTERNA' };
  [
    Object.assign({}, base, { tipo: 'virtual', motivo: 'Prueba de reunión virtual', servicio: 'Virtualización',
      fecha: Utilities.formatDate(manana, CONFIG.TIMEZONE, 'yyyy-MM-dd'), hora: '10:00', submissionId: Utilities.getUuid() }),
    Object.assign({}, base, { tipo: 'presencial', motivo: 'Prueba de visita presencial', ciudad: 'Bogotá', submissionId: Utilities.getUuid() }),
  ].forEach(function (d) { console.log(doPost({ postData: { contents: JSON.stringify(d) } }).getContent()); });
}
