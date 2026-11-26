<div dir="rtl" align="right">



\#  منصة حَصاد — Hasad Platform (`ACS - TEAM 01`)



\*\*بورصة المحاصيل المباشرة، خرائط التربة والمحليات (GIS)، والمرشد الزراعي الموسمي لولايتي القضارف والجزيرة في السودان\*\*



مشروع \*\*التحدي البرمجي الرابع (تحدي القطاعات — القطاع الزراعي)\*\* ضمن \*\*المسابقة الوطنية للبرمجة في السودان (ACS National Competition)\*\*.



\---



\##  المشكلة والحل



يعاني أكثر من \*\*80% من المزارعين في السودان\*\* من محدودية الوصول إلى معلومات السوق (\*UNDP \& ITC، أغسطس 2026\*)، مما يضطرهم لبيع محاصيلهم خام بأبخس الأسعار عبر الوسطاء، مع ارتفاع تكاليف الترحيل بنسبة تصل إلى \*\*40%\*\* وفقدان ما يصل إلى \*\*ثلث الإنتاج (\~33%)\*\* بسبب خسائر ما بعد الحصاد (\*WFP\*).



تقدم منصة \*\*«حَصاد»\*\* حلاً عملياً يركز على \*\*ولاية القضارف (الزراعة المطرية — 12 محلية)\*\* و\*\*ولاية الجزيرة (الزراعة المروية — 8 محليات)\*\* عبر:

1\. \*\*خريطة GIS تفاعلية + طبقة قوام التربة السطحية (`ISRIC SoilGrids`)\*\*: تعرض الحدود الرسمية للولايتين والمحليات الـ 20 ونوع التربة (`بادوبة 86%` في القضارف، و`77%` في الجزيرة مع جيوب طميية ورملية في الحصاحيصا والكاملين).

2\. \*\*لوحة الأسعار المرجعية اليومية\*\*: أسعار استرشادية بوحدات كيل موحدة (جوال 90 كجم، قنطار 45 كجم، صفيحة).

3\. \*\*السوق المباشر ومؤشر السعر العادل التلقائي\*\*: يقارن سعر المزارع فورياً بمتوسط السوق بثلاث حالات (تحذير من البخس `<85%` / عادل `85–115%` / أعلى من المتوسط `>115%`) + شارة \*\*«مستعجل قبل التلف»\*\*.

4\. \*\*إدارة العروض ذرياً (`Atomic Transaction`) وخيار «شامل ترحيل العربية»\*\*: عند قبول المزارع لعرض شراء، تُنفذ معاملة PostgreSQL ذرية تحول المحصول إلى `SOLD` وترفض بقية العروض المعلقة تلقائياً.

5\. \*\*المرشد الزراعي الموسمي باللهجة السودانية\*\*: مواعيد الزراعة والحصاد، الريات، التسميد ومثبّت النوارة، الآفات، وتوصيات خدمة الواطة لكل محصول.



\---



\##  المعمارية الهندسية (System Architecture Diagram)



</div>



```mermaid

flowchart LR

&#x20;   subgraph Client\["Frontend (hasad-frontend — React 19 + Tailwind v4)"]

&#x20;       UI\["UI Tabs: MapPrices / Marketplace / SeasonalGuide / OffersPanel"]

&#x20;       GIS\["Leaflet GIS Engine<br/>Sudan Admin1/2 GeoJSON + ISRIC SoilGrids Overlay"]

&#x20;       API\["Axios Client (src/api.js)<br/>withCredentials: true + Graceful Fallback"]

&#x20;       UI --> GIS

&#x20;       UI --> API

&#x20;   end



&#x20;   subgraph Server\["Backend (hasad-backend — Node.js + Express 5 + TS)"]

&#x20;       MW\["Middlewares: CORS (credentials) + CookieParser + Zod + JWT Auth"]

&#x20;       ROUTES\["REST Routes: /auth /states /prices /listings /offers /guides"]

&#x20;       SVC\["Services Layer<br/>Fair-Price Calculator + Atomic Offer Transaction"]

&#x20;       MW --> ROUTES --> SVC

&#x20;   end



&#x20;   subgraph DB\["Database (PostgreSQL + Prisma 7)"]

&#x20;       PG\[("6 Relational Tables<br/>states, market\_prices, crop\_listings,<br/>offers, seasonal\_guides, users")]

&#x20;   end



&#x20;   API <-->|"HTTPS JSON + HttpOnly JWT Cookie"| MW

&#x20;   SVC <-->|"PrismaPg Adapter"| PG

```

---

<div dir="rtl" align="right">

## 🚀 دليل النشر على منصة Render (Render Deployment Guide)

تم إعداد المشروع بالكامل ليكون جاهزاً للرفع على **Render** إما آلياً عبر ملف الـ Blueprint (`render.yaml`) أو يدوياً عبر لوحة تحكم Render.

### الطريقة الأولى: النشر التلقائي عبر Blueprint (موصى بها)
1. في لوحة تحكم Render، اضغط **New +** ثم اختر **Blueprint**.
2. اربط مستودع GitHub: `https://github.com/ZuhairAhmed0/hasad-01.git`.
3. سيقرأ Render ملف `render.yaml` ويُنشئ خدمتين تلقائياً:
   - **hasad-backend** (Web Service): السيرفر مع Prisma وقاعدة البيانات.
   - **hasad-frontend** (Static Site): واجهة React مع دعم التوجيه التلقائي (SPA Rewrite).
4. في متغيرات بيئة الـ Backend، أدخل رابط قاعدة بيانات PostgreSQL (`DATABASE_URL`).
5. في متغيرات بيئة الـ Frontend، أدخل رابط الـ Backend متبوعاً بـ `/api` (مثال: `https://hasad-backend.onrender.com/api`).

---

### الطريقة الثانية: النشر اليدوي خطوة بخطوة

#### 1. إعداد السيرفر الخلفي (Backend Web Service):
- **Name**: `hasad-backend`
- **Root Directory**: `hasad-backend`
- **Runtime**: `Node`
- **Build Command**: `npm install --include=dev && npm run build`
- **Start Command**: `npm run start:migrate`
- **Health Check Path**: `/health`
- **Environment Variables**:
  - `NODE_ENV`: `production`
  - `DATABASE_URL`: `رابط_قاعدة_بيانات_PostgreSQL`
  - `JWT_SECRET`: `مفتاح_سري_لتشفير_التوكن`
  - `JWT_EXPIRES_IN`: `7d`

#### 2. إعداد الواجهة الأمامية (Frontend Static Site):
- **Name**: `hasad-frontend`
- **Root Directory**: `hasad-frontend`
- **Build Command**: `npm install --include=dev && npm run build`
- **Publish Directory**: `dist`
- **Redirects / Rewrites**:
  - Type: `Rewrite`
  - Source: `/*`
  - Destination: `/index.html`
- **Environment Variables**:
  - `VITE_API_URL`: `https://hasad-backend.onrender.com/api`

---

### 📦 أوامر إدارة قاعدة البيانات (Prisma):
- توليد العميل والبناء: `npm run build`
- تطبيق المايجريشن: `npm run prisma:migrate`
- تغذية البيانات الأولية (Seed): `npm run prisma:seed`

</div>

