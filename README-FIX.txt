Daftarcha - Vercel fix (танҳо ин файлҳо иваз/илова мешаванд; ба дигар файлҳои шумо даст нарасидааст)

ИВАЗ: lib/session.ts, app/api/auth/login/route.ts, app/api/auth/logout/route.ts, app/api/proxy/[...path]/route.ts
НАВ:  lib/backend.ts, app/api/health/route.ts
.env.example - танҳо намуна (ба .env.local нусха накунед, агар худатон BACKEND_URL-ро дошта бошед)

Баъд: npm run build  ->  git push  ->  Vercel: BACKEND_URL (Production + Preview) -> Redeploy  ->  кушодани /api/health
