// Convierte el plan de Opus en un pedido a DeepSeek por subtarea (cada trabajador ve todo el contexto de Ly).
const { texto, body } = $('Preparar prompt').first().json;
const r = $input.first().json;
let plan = {};
try { plan = JSON.parse((r.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('').replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* plan roto */ }
const subtareas = (Array.isArray(plan.subtareas) ? plan.subtareas : []).map(String).filter(Boolean).slice(0, 4);
const lista = subtareas.length ? subtareas : [texto]; // si Opus falló, un solo trabajador con la pregunta completa
return lista.map((sub) => ({ json: { sub, criterio: String(plan.criterio ?? ''), bodyTrabajo: {
  model: 'deepseek-chat',
  temperature: 0.2,
  messages: [{ role: 'system', content: `${body.messages[0].content}

MEMORIA LARGA DEL USUARIO (resumen de su historial; úsalo para dar contexto):
${__MAPA__}

IGNORA el formato JSON de arriba. Esta vez eres un asistente investigador: resuelve SOLO la subtarea que te dan, usando los datos de arriba (cita montos, fechas, remitentes). Texto breve, máximo 900 caracteres. Si los datos no alcanzan, dilo; no inventes.` },
  { role: 'user', content: `Pregunta original: ${texto}\nTu subtarea: ${sub}` }],
} } }));
