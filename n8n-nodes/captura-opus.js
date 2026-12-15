// Decide si la pregunta merece la orquestación con Opus (él lo pidió o DeepSeek la marcó "profundo"), con tope mensual.
// Si toca, arma el pedido al planificador: Opus solo divide el problema; los datos los leen trabajadores DeepSeek.
const TOPE = 25; // cada orquestación ≈ 2 llamadas cortas a Opus (~US$0,07) → máx ~US$1,8 al mes
const ds = $input.first().json;
const { texto } = $('Preparar prompt').first().json;
let d = {};
try { d = JSON.parse(ds.choices[0].message.content); } catch { /* sin JSON: no escala */ }
const pidio = /(pi[eé]nsalo|a fondo|con opus|razona(lo)? bien|anal[ií]zalo bien)/i.test(texto);
const quiere = pidio || (d.profundo === true && ['consulta', 'charla'].includes(d.tipo));
const s = $getWorkflowStaticData('global');
const mes = $now.toFormat('yyyy-MM');
if (s.opusMes !== mes) { s.opusMes = mes; s.opusUsos = 0; }
const usar = quiere && s.opusUsos < TOPE;
if (usar) s.opusUsos += 1;
const bodyPlan = usar ? {
  model: 'claude-opus-5-5',
  max_tokens: 2000,
  system: `Eres el orquestador de Ly, el asistente personal del usuario. Hoy es ${$now.toISODate()}.
No respondas la pregunta. Divídela en 2 a 4 subtareas concretas e independientes para asistentes que SÍ ven sus datos: tareas pendientes, gastos e ingresos del mes, correos de 7 días (5 cuentas), agenda de 7 días, resúmenes de días anteriores y su perfil.
Responde SOLO con JSON, sin bloques de código: {"subtareas": ["..."], "criterio": "qué debe cuidar la respuesta final (prioridades, riesgos, tono)"}`,
  messages: [{ role: 'user', content: texto }],
} : null;
return [{ json: { ...ds, usar, bodyPlan, tope: quiere && !usar, usos: s.opusUsos, TOPE } }];
