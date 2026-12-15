// Foto o documento (PDF/imagen) que llegó por Telegram → pedido a Haiku para leerlo. Lo que extrae entra al flujo como si él lo hubiera escrito.
const msg = $('Telegram Trigger').first().json.message;
const mime = msg.photo ? 'image/jpeg' : String(msg.document?.mime_type ?? '');
const tipo = mime === 'application/pdf' ? 'document' : /^image\/(jpeg|png|gif|webp)$/.test(mime) ? 'image' : null;
if (!tipo) return [{ json: { bodyArchivo: null, aviso: 'Por ahora leo fotos, imágenes y PDFs.' } }];
const datos = (await this.helpers.getBinaryDataBuffer(0, 'data')).toString('base64');
return [{ json: { bodyArchivo: {
  model: 'claude-haiku-5-5',
  max_tokens: 1500,
  messages: [{ role: 'user', content: [
    { type: tipo, source: { type: 'base64', media_type: mime, data: datos } },
    { type: 'text', text: `El usuario te manda esto por Telegram${msg.caption ? ` con el mensaje: "${msg.caption}"` : ''}. Extrae en español, en texto plano y breve, lo útil:
- Si es factura, recibo o comprobante: comercio, monto total en pesos (número), fecha (AAAA-MM-DD) y medio de pago.
- Si es un documento, captura o foto con texto: resumen de lo importante, fechas límite y lo que el usuario tendría que hacer.
- Si es otra cosa: qué es en una línea.
Máximo 900 caracteres. No inventes lo que no se lea.` },
  ] }],
} } }];
