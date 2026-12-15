// Extrae eventos de hoy de un feed iCal (Google Calendar), expandiendo repeticiones DAILY/WEEKLY/MONTHLY,
// EXDATE y eventos movidos (RECURRENCE-ID).
function agendaHoy(ics, hoyISO, zona) {
  if (!ics) return [];
  const DIA = 86400000;
  const enZona = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  // "20261124T110000Z" → fecha y hora locales; sin Z ya viene en hora local (TZID del calendario).
  const local = (v) => {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?/.exec(v ?? '');
    if (!m) return null;
    const [, y, mo, d, h, mi, z] = m;
    if (!z) return { fecha: `${y}-${mo}-${d}`, hora: h ? `${h}:${mi}` : '' };
    const s = enZona(new Date(`${y}-${mo}-${d}T${h}:${mi}:00Z`));
    return { fecha: s.slice(0, 10), hora: s.slice(11, 16) };
  };
  const campo = (b, n) => new RegExp(`\\n${n}[^:\\r\\n]*:([^\\r\\n]*)`).exec(b)?.[1];
  const DIAS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const dUTC = (s) => new Date(s + 'T00:00:00Z');
  const lunes = (d) => new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DIA);
  function ocurreHoy(regla, fechaIni, b) {
    const r = Object.fromEntries(regla.split(';').map((p) => p.split('=')));
    const ini = dUTC(fechaIni), hoyD = dUTC(hoyISO), intervalo = Number(r.INTERVAL || 1);
    if (hoyD < ini || (r.UNTIL && hoyISO > local(r.UNTIL).fecha)) return false;
    if ([...b.matchAll(/\nEXDATE[^:\r\n]*:([^\r\n]+)/g)].some((m) => m[1].split(',').some((x) => local(x)?.fecha === hoyISO))) return false;
    const coincide = (d) => {
      if (r.FREQ === 'DAILY') return Math.round((d - ini) / DIA) % intervalo === 0;
      if (r.FREQ === 'WEEKLY') {
        return (r.BYDAY || DIAS[ini.getUTCDay()]).split(',').includes(DIAS[d.getUTCDay()])
          && Math.round((lunes(d) - lunes(ini)) / (7 * DIA)) % intervalo === 0;
      }
      if (r.FREQ === 'MONTHLY') {
        if (((d.getUTCFullYear() - ini.getUTCFullYear()) * 12 + d.getUTCMonth() - ini.getUTCMonth()) % intervalo) return false;
        if (r.BYMONTHDAY) return d.getUTCDate() === Number(r.BYMONTHDAY);
        const n = /^(\d)?([A-Z]{2})$/.exec(r.BYDAY || ''); // "3WE" = tercer miércoles
        return n ? DIAS[d.getUTCDay()] === n[2] && Math.ceil(d.getUTCDate() / 7) === Number(n[1] || 1) : d.getUTCDate() === ini.getUTCDate();
      }
      return false;
    };
    if (!coincide(hoyD)) return false;
    if (!r.COUNT) return true;
    let n = 0;
    for (let d = ini; d <= hoyD; d = new Date(d.getTime() + DIA)) if (coincide(d)) n++;
    return n <= Number(r.COUNT);
  }
  const bloques = ics.replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).filter((b) => !/STATUS:CANCELLED/.test(b));
  const movidos = new Set(bloques.filter((b) => campo(b, 'RECURRENCE-ID')).map((b) => `${campo(b, 'UID')}|${local(campo(b, 'RECURRENCE-ID'))?.fecha}`));
  return bloques.map((b) => {
    const ini = local(campo(b, 'DTSTART'));
    const titulo = (campo(b, 'SUMMARY') ?? '').replace(/\\([,;])/g, '$1').trim();
    if (!ini || !titulo) return null;
    const regla = campo(b, 'RRULE');
    if (!regla) return ini.fecha === hoyISO ? { hora: ini.hora, titulo } : null;
    if (movidos.has(`${campo(b, 'UID')}|${hoyISO}`)) return null; // esa repetición se movió: la trae su propio evento
    return ocurreHoy(regla, ini.fecha, b) ? { hora: ini.hora, titulo } : null;
  }).filter(Boolean).sort((a, b) => a.hora.localeCompare(b.hora));
}
