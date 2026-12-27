# Tanıtım sitesi (Railway). Uygulama ve SMS sunucusu bu imaja girmez.
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY site /srv
