// Tareas con hora que llegan en los próximos 5 minutos (o que ya pasaron sin avisarse). Corre cada 5 min.
const txt = (p) => (p?.title ?? []).map((t) => t.plain_text).join('');
const limite = Date.now() + 5 * 60000;
return ($input.first().json.results ?? [])
  .filter((r) => {
    const inicio = r.properties.Fecha?.date?.start ?? '';
    return inicio.includes('T') && Date.parse(inicio) <= limite; // solo las que tienen hora
  })
  .map((r) => ({ json: { id: r.id, texto: `⏰ Recordatorio: ${txt(r.properties.Nombre)} (${r.properties.Fecha.date.start.slice(11, 16)})` } }));
