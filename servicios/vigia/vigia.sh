#!/bin/sh
# Vigía de Ly: cada 5 min revisa sitios, contenedores, disco y RAM; avisa por Telegram solo cuando algo CAMBIA (cae o vuelve).
# Corre en el host (no en n8n) para avisar aunque n8n se caiga. Config: /opt/ly/vigia.env (TELEGRAM_TOKEN, TELEGRAM_CHAT_ID, SITIOS).
set -u
. /opt/ly/vigia.env
ESTADO=/opt/ly/vigia.estado
touch "$ESTADO"
problemas=""
for url in $SITIOS; do
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$url" || echo 000)
  case "$code" in 2*|3*|401|403) ;; *) problemas="$problemas
- Sitio caído: $url (código $code)";; esac
done
for c in $(docker ps -a --format '{{.Names}}'); do
  st=$(docker inspect -f '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}' "$c")
  case "$st" in "running "|"running healthy"|"running starting") ;; *) problemas="$problemas
- Contenedor $c: $st";; esac
done
disco=$(df --output=pcent / | tail -1 | tr -dc 0-9)
[ "$disco" -ge 85 ] && problemas="$problemas
- Disco al $disco%"
ram=$(free | awk '/Mem:/ {printf "%d", ($2-$7)*100/$2}')
[ "$ram" -ge 90 ] && problemas="$problemas
- RAM al $ram%"
antes=$(cat "$ESTADO")
[ "$problemas" = "$antes" ] && exit 0
printf '%s' "$problemas" > "$ESTADO"
if [ -n "$problemas" ]; then msg="🚨 Servidor:$problemas"; else msg="✅ Servidor: todo volvió a la normalidad."; fi
curl -s -m 15 "https://api.telegram.org/bot$TELEGRAM_TOKEN/sendMessage" --data-urlencode "chat_id=$TELEGRAM_CHAT_ID" --data-urlencode "text=$msg" >/dev/null
