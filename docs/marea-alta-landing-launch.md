# Marea Alta landing — Fase 4.2 QA y 4.3 deploy

## QA local (4.2)

```bash
cd web
npm ci --include=dev

# Recomendado (mismo artefacto que prod)
export SEO_SYNC_API_BASE=https://<tu-api>/api/v0
npm run build
npm run qa:landing:dist

# Dev rápido (`ng serve` fresco en :4200; si el puerto está ocupado reinicia el server)
npm run qa:landing

# Lighthouse (Chrome instalado). Con dev server:
npm run start -- --host 127.0.0.1 --port 4200
QA_URL=http://127.0.0.1:4200 npm run qa:lighthouse

# O contra dist sin servidor aparte:
QA_SERVE_DIST=1 npm run qa:lighthouse
```

Umbrales Lighthouse: `QA_LIGHTHOUSE_MIN_SEO`, `_A11Y`, `_PERF`, `_BP` (ver `web/scripts/qa-lighthouse.mjs`).

Checklist manual que Playwright no cubre: Safari iOS real, WAVE, GTmetrix, Search Console.

## Deploy producción (4.3)

Stack completo: [`vps-deploy.md`](./vps-deploy.md). Resumen web + SEO:

```bash
cd web
export SEO_SYNC_API_BASE=https://api.marea-alta.ec/api/v0
export PUBLIC_SITE_URL=https://www.marea-alta.ec   # API sitemap dinámico
npm run build
# sirve dist/supply-tracking-web/browser
```

`environment.prod.ts`: `apiBase`, `publicSiteUrl`, `googleAnalyticsMeasurementId` cuando exista GA4.

### nginx — `www.marea-alta.ec`

```nginx
root /var/www/marea-alta/web/dist/supply-tracking-web/browser;
index index.html;

# Sitemap vivo (opcional; si no, el estático del build basta)
location = /sitemap.xml {
  proxy_pass https://api.marea-alta.ec/api/v0/public/seo/sitemap.xml;
  proxy_set_header Host $host;
}

location /api/ {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}

location / {
  try_files $uri $uri/ /index.html;
}

add_header Referrer-Policy "origin-when-cross-origin" always;
```

### Post-launch

- [ ] Search Console: propiedad `www.marea-alta.ec`, enviar sitemap
- [ ] `GET https://www.marea-alta.ec/robots.txt` y canonical en `/`, `/tienda`, `/recetas`
- [ ] GA4 ID en prod
- [ ] Lighthouse ≥90 SEO/A11y en URLs públicas clave