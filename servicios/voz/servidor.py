# Voz de Ly: recibe {chat, texto} desde n8n (red interna de Docker), lo convierte en nota de voz con Edge TTS y la manda por Telegram.
import asyncio, json, os, re, urllib.request, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import edge_tts

TOKEN = os.environ['TELEGRAM_TOKEN']
VOZ = os.environ.get('VOZ', 'es-CO-SalomeNeural')

def limpiar(t):
    t = re.sub(r'https?://\S+', 'el enlace', t)
    t = re.sub(r'[^\w\s.,;:¿?¡!()%$/-]', ' ', t)  # fuera emojis y markdown
    return re.sub(r'\s+', ' ', t).strip()[:1500]

async def sintetizar(t):
    datos = b''
    async for c in edge_tts.Communicate(t, VOZ, rate='+8%').stream():
        if c['type'] == 'audio':
            datos += c['data']
    return datos

def enviar(chat, mp3):
    b = uuid.uuid4().hex
    cuerpo = (f'--{b}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n{chat}\r\n'
              f'--{b}\r\nContent-Disposition: form-data; name="voice"; filename="ly.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() + mp3 + f'\r\n--{b}--\r\n'.encode()
    req = urllib.request.Request(f'https://api.telegram.org/bot{TOKEN}/sendVoice', cuerpo, {'Content-Type': f'multipart/form-data; boundary={b}'})
    urllib.request.urlopen(req, timeout=30).read()

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            d = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))) or b'{}')
            t = limpiar(str(d.get('texto', '')))
            if not t or not str(d.get('chat', '')).lstrip('-').isdigit():
                raise ValueError('falta chat o texto')
            enviar(d['chat'], asyncio.run(sintetizar(t)))
            self.send_response(200); self.end_headers(); self.wfile.write(b'{"ok":true}')
        except Exception as e:
            self.send_response(500); self.end_headers(); self.wfile.write(json.dumps({'ok': False, 'error': str(e)[:200]}).encode())
    def log_message(self, *a): pass

if __name__ == '__main__':
    assert limpiar('Hola 🧠 **ya** https://x.co') == 'Hola ya el enlace'
    ThreadingHTTPServer(('0.0.0.0', 5050), H).serve_forever()
