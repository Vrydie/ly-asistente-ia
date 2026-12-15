// Deja pasar un fallo solo si no avisamos del mismo (workflow + mensaje) en las últimas 3 horas:
// Recordatorios corre cada 5 minutos y un DNS caído no debe llenarte Telegram de alertas.
const e = $input.first().json;
const clave = `${e.workflow?.name}|${e.execution?.error?.message ?? ''}`.slice(0, 300);
const s = $getWorkflowStaticData('global');
s.avisados ??= {};
const ahora = Date.now();
for (const [k, t] of Object.entries(s.avisados)) if (ahora - t > 24 * 3600e3) delete s.avisados[k]; // no crece sin límite
if (s.avisados[clave] && ahora - s.avisados[clave] < 3 * 3600e3) return [];
s.avisados[clave] = ahora;
const paso = e.execution?.lastNodeExecuted || 'desconocido';
const detalle = String(e.execution?.error?.message || 'sin detalle').slice(0, 200);
return [{ json: { texto: `⚠️ Falló "${e.workflow?.name ?? 'un flujo'}" en el paso "${paso}": ${detalle}. Si se repite, avísale a Claude.` } }];
