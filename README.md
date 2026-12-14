# Daftarcha — Frontend (Next.js App Router + TypeScript + Tailwind + shadcn/ui)

Мувофиқ бо README-и бекенд (FastAPI): ду нақш, склад бо скан, қарздор бо сабад (POS), обуна.

## 1. Насб

```bash
npx create-next-app@latest daftarcha-web --typescript --tailwind --eslint --app --import-alias "@/*"
cd daftarcha-web

npx shadcn@latest init            # base color: Neutral (рангҳоро мо иваз мекунем)
npx shadcn@latest add button input label card table badge skeleton sonner dialog textarea

npm i swr lucide-react @zxing/browser @zxing/library
```

Файлҳои ин бастаро нусха кунед (`app/`, `components/` — аз ҷумла `components/ui/app-dialog.tsx`, `lib/`, `middleware.ts`), `app/globals.css`-и shadcn-ро бо
файли мо иваз кунед, баъд:

```bash
cp .env.example .env.local        # BACKEND_URL-ро ба FastAPI нишон диҳед
npm run dev
```

- **CORS лозим нест**: браузер танҳо ба Next.js муроҷиат мекунад, Next.js ба FastAPI.
- **Скани камера** танҳо дар HTTPS (ё `localhost`) кор мекунад.
- Next.js 16: файл `proxy.ts` аст (дар Next.js 15 онро `middleware.ts` ном кунед ва функсияро `middleware`).
- Агар `cacheComponents` фаъол бошад, ҳамаи саҳифаҳои динамикӣ бояд дар `<Suspense>` бошанд (`/debtors/[id]` аллакай чунин аст).

## 2. Саҳифаҳо

| Роҳ | Нақш | Чӣ мекунад |
|---|---|---|
| `/login` | ҳама | Воридшавӣ бо телефон (Shop Owner) ё email (SuperAdmin). Агар обуна тамом шуда бошад — паёми бекенд нишон дода мешавад. |
| `/dashboard` | ҳама | `GET /stats`: барои Shop Owner — боқимонда, қарздорон, қарзи калонтарин; барои SuperAdmin — рақамҳои платформа. |
| `/debtors` | Shop Owner, SuperAdmin* | Рӯйхат (`?search=`, `?payment_status=`, `skip/limit`), «Бештар нишон додан», пардохти зуд. |
| `/debtors/new` | Shop Owner, SuperAdmin* | **POS**: скан → сабад → маълумоти одам → як `POST /debtors` бо `items`. |
| `/debtors/[id]` | Shop Owner, SuperAdmin* | Профил: боланс, қарзҳо, пардохтҳо; пардохт, таҳрир (`PATCH`), нест кардан (`DELETE`, 204). |
| `/debtors/[id]/debt` | Shop Owner, SuperAdmin* | **Қарз илова кардан**: скани экрани пурра → сабад → як `POST /debts/batch`. |
| `/products` | Shop Owner, SuperAdmin* | Склад: ҷустуҷӯ, таҳрир, нест кардан. |
| `/products/receive` | Shop Owner, SuperAdmin* | **Қабули маҳсулот**: скани экрани пурра → нав (`POST /products`) ё +миқдор (`add-stock`); сканер кушода мемонад. |
| `/shops` | SuperAdmin | Мағозаҳо: сохтан, тамдиди обуна, фаъол/ғайрифаъол, `last_active_at`, `debtors_count`. |

```
app/(auth)/login        → LedgerPanel + LoginForm
app/(app)/layout.tsx    → Sidebar (компютер) + MobileHeader/MobileNav (телефон); меню аз рӯи GET /auth/me
app/api/auth/login      → бо FastAPI form-urlencoded гап мезанад, токенҳоро дар cookie мегузорад
app/api/proxy/[...path] → дархостҳоро бо Bearer мефиристад; 401 → POST /auth/refresh → retry
proxy.ts                → саҳифаҳои муҳофизатшуда бе сессия ба /login мераванд
components/debtors/basket.tsx → useBasket + ScanPanel + BasketList (истифода дар /debtors/new ва «Қарз илова кардан»)
components/scanner/camera-scanner.tsx → скани камера (BarcodeDetector)
```

### SuperAdmin ба ҳама чиз дастрас дорад (*)
SuperAdmin аз номи мағоза кор мекунад: дар `/shops` тугмаи **«Кушодан»** (ё дар `/debtors`, `/products` — рӯйхати мағозаҳо) мағозаро интихоб мекунад,
баъд ҳамаи вазифаҳои соҳибро иҷро мекунад (қарздор, қарз, пардохт, склад, скан). Дар боло навори «Мағоза: … [Иваз кардан]» нишон дода мешавад.

- Мағозаи интихобшуда дар `localStorage` (`dc_shop`) нигоҳ дошта мешавад; ба `/debtors`, `/debts`, `/payments`, `/products` сарлавҳаи **`X-Shop-Id`** илова мешавад (`lib/api-client.ts`, `lib/shop-context.ts`).
- Proxy сарлавҳаро танҳо агар адади бутун бошад мегузаронад. Пас аз logout ё login контекст тоза мешавад.
- ⚠️ **Ин қисмат тағйири бекендро талаб мекунад** (ҳоло `get_current_shop` токени SuperAdmin-ро бо 401 рад мекунад). Схемаи тағйирот:

```python
# app/api/deps.py — схема (файли воқеиро надидаам; мантиқи худатонро нигоҳ доред)
from fastapi import Header

async def get_current_shop(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
    x_shop_id: int | None = Header(default=None),   # танҳо барои SuperAdmin
):
    payload = decode_access_token(token)             # ҳамон тафтиши ҳозира (token_use == "access")
    if payload.get("type") == "super_admin":
        admin = ...                                  # ҳамон тафтиши мавҷудияти SuperAdmin
        if x_shop_id is None:
            raise HTTPException(401, "Мағоза интихоб нашудааст (X-Shop-Id).")
        shop = db.get(Shop, x_shop_id)
        if shop is None:
            raise HTTPException(404, "Мағоза ёфт нашуд.")
        return shop                                  # is_active ва обуна барои SuperAdmin санҷида намешавад
    ...                                              # shop_owner: мантиқи кӯҳна; X-Shop-Id НОДИДА гирифта мешавад
```
Муҳим: барои Shop Owner сарлавҳа ҳеҷ гоҳ эътибор надорад (бехатарӣ).
Агар бекенд ҳанӯз тағйир наёфта бошад, фронтенд паёми фаҳмо нишон медиҳад ("Бекенд ҳанӯз иҷозат намедиҳад…"), на logout.

### Скан — экрани пурра (мисли барномаҳои сканер)
- Сканер **тамоми экранро** мегирад (`components/scanner/scanner-overlay.tsx`): боло — «✕», сарлавҳа бо нуқтаи сурх, кодгузории дастӣ ⌨, чароғак, камераи дигар; миёна — чаҳорчӯба бо гӯшаҳо ва хати лазерӣ; поён — варақа (сабад / маълумоти маҳсулот).
- **Бо кушодани саҳифа худкор оғоз мешавад** — «скан ё дастӣ?» намепурсем. «Тайёр» онро мебандад, тугмаи калони «Скани маҳсулот» дубора мекушояд.
- Пас аз скан: равшании сабз + ✓ + садо + ларзиш; ном ва нарх зери чаҳорчӯба. Як код дар 2.5 сония такроран қабул намешавад.
- Сабад: варақаи поёнӣ охирин маҳсулотро бо «− +» нишон медиҳад, ҷамъро ҳисоб мекунад.
- Қабули маҳсулот: код ёфт шуд → варақа бо шакл мебарояд (камера мемонад, кодҳо муваққатан қабул намешаванд); пас аз сабт сканер барои маҳсулоти оянда кушода мемонад.
- Мотор: `BarcodeDetector` ё `@zxing/browser` (iOS Safari, Firefox, нотбук) — EAN-13/8, UPC, Code 128/39, ITF, QR.
- Камера кушода нашуд (иҷозат нест, HTTPS нест) → паёми фаҳмо, «Дубора кӯшиш кардан» ва кодгузории дастӣ худкор.
- Камера танҳо дар **HTTPS** (ё `localhost`); барои санҷиш дар телефон: `next dev --experimental-https` ё ngrok/cloudflared.

### Мисли барнома (PWA)
- **Насб**: `app/manifest.ts` + иконкаҳо (`public/icons`, `app/icon.png`, `app/apple-icon.png`). Android/Chrome: «Install app» (дар Dashboard пешниҳод мешавад); iOS Safari: «Мубодила» → «Ба экрани асосӣ». Пас аз насб — `display: standalone` (бе навори браузер).
- Сарлавҳаи торик дар боло (зери статус-бар, `safe-area`), навигатсияи поёнӣ бо нишондиҳандаи фаъол; экранҳои амал (`/debtors/new`, `/debtors/[id]/debt`, `/products/receive`) навигатсияи умумиро пинҳон мекунанд ва тугмаи асосии часпак доранд.
- Ҳаракати мулоими саҳифа (`template.tsx`), фишори тугма (scale), бе «кашидани» саҳифа (`overscroll-behavior`), бе таъхири 300ms, бе интихоби тасодуфии матни меню.
- Диалогҳои хурд дар телефон — варақаи поёнӣ (`components/ui/app-dialog.tsx`).
- ⚠️ Service worker (кори офлайн) нест — барнома бе интернет кор намекунад. Насб бидуни он низ кор мекунад.

### Телефон-first (80% корбарон бо телефон)
- Ҳамаи саҳифаҳо як `PageHeader` доранд; ҳадафҳои ламсӣ ≥ 44px; кортҳои статистика дар телефон 2 сутуна; ҷадвалҳо → кортҳо.
- **Клик ба сатр** (компютер: ҳар ҷои сатр; телефон: тамоми корт) → `/debtors/[id]`; дар склад — таҳрир.

### Хатогиҳо
- `404`/`409` аз `POST /debtors` ва `/debts/batch` бо рақами сатр ("Сатри 2: …") нишон дода мешаванд; ҳеҷ чиз сабт нашудааст.
- `403` (обуна тамом) → cookie-ҳо тоза мешаванд ва корбар ба `/login` бо паём меравад.
- `401` → refresh; агар кор накунад — `/login?expired=1`.

## 3. Дизайн-система

| Нақш | Ранг | Истифода |
|---|---|---|
| Ҷилди дафтар (sidebar) | `#0E1A3A` | меню, корти «Қарзи боқимонда», панели Login |
| Кабуди амалӣ (primary) | `#1F4FD8` | тугмаҳои асосӣ, ҳолати фаъол |
| Қоғази дафтар (background) | `#F5F7FB` | замина |
| Даромад / пардохт | `#0F9D6B` | маблағҳои воридшуда |
| Қисман | `#E08A3C` | «Қисман пардохт» |
| Қарз / хатогӣ | `#C8372D` | қарзи боқимонда, хатогиҳо |

Шрифт Inter (`latin`, `cyrillic`, `cyrillic-ext` — барои ӣ ӯ қ ғ ҳ ҷ); маблағҳо бо `tabular-nums`. Кунҷҳо: назоратҳо 8px, кортҳо 16px.
Телефон-first: ҷадвалҳо дар экрани хурд корт мешаванд, навигатсия дар поён.

## 4. ⚠️ Тахминҳо (README-и бекенд шакли ин ҷавобҳоро нишон намедиҳад)

| Чӣ | Дар куҷо | Тахмин |
|---|---|---|
| Ҷавоби `GET /products`, `/products/lookup` | `lib/products.ts` | майдонҳо: `id`, `barcode`, `name`, `price`, `quantity` |
| Хондани `GET /debtors` | `lib/debtors.ts` | массив (ё `{items}`); майдонҳои `first_name`, `last_name`, `whatsapp_phone`, `total_*`, `payment_status` — тасдиқ шудааст аз README |
| Дархости сохтани мағоза | `components/shops/shop-dialogs.tsx` | `shop_name`, `owner_name`, `phone`, `password` |
| Ҷавоби `/auth/refresh` | `app/api/proxy/.../route.ts` | `{access_token}` (refresh_token нав намешавад) |
| «Қарзи калонтарин» | `dashboard-view.tsx` | аз 50 қарздори аввал (`?limit=50`), тартиб дар браузер — бекенд тартиби боланс надорад |

## 5. Дар бекенд нест (аз ин рӯ дар UI нест)
Даромад/хароҷот, мӯҳлати қарз («дер шудааст»), логаут-и сервер (токенро танҳо cookie тоза мекунад), ҳисобот.

## 6. Windows: хатои `EPERM: operation not permitted, rename … .next/dev/server/…`
Ин хатои қуфли файл дар Windows аст (на хатои код): антивирус/индексатор/раванди дигар файли `.next`-ро ҳангоми `rename` нигоҳ медорад.
1. Ҳамаи равандҳои Node-ро бибанд: `taskkill /F /IM node.exe` (дар Git Bash: `taskkill //F //IM node.exe`), баъд `rm -rf .next`.
2. Windows Security → Virus & threat protection → Manage settings → Exclusions → Add folder → `D:\daftarcha-web`.
3. Лоиҳа дар папкаи OneDrive/Dropbox/Google Drive ё диски берунӣ/шабакавӣ набошад.
4. Агар боз такрор шавад: `npx next dev --webpack` (ба ҷои Turbopack).

## 7. Нусхабардорӣ: файлҳои кӯҳнаро нест кунед
Нусхаи нав файлҳои кӯҳнаро нест намекунад. Агар аз версияҳои пештар нусха карда бошед, инҳоро нест кунед:
`components/dashboard/cashflow-chart.tsx`, `components/debtors/add-debt-dialog.tsx`, `components/products/receive-dialog.tsx`,
`components/scanner/camera-scanner.tsx` ва `middleware.ts` (Next.js 16: `proxy.ts`).
