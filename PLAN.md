# 🛒 PLAN DEL PROYECTO — Market Litoral
### Marketplace Regional del Litoral | "El Amazon de nuestra tierra"

---

## 📋 ESTADO ACTUAL (tu base)

| Componente | Estado |
|---|---|
| Backend (Express, SOLID, DI) | ✅ Funcional |
| DB dual (SQLite dev / Postgres prod) | ✅ Listo |
| Auth con sesiones en memoria (cliente/admin) | ⚠️ Funciona, hay que migrar a JWT |
| Catálogo, carrito, checkout | ✅ Básico funcional |
| Panel admin | ✅ Productos, categorías, órdenes, usuarios |
| SEO (sitemap, structured data) | ✅ Buen punto de partida |
| Frontend SPA vanilla JS | ✅ Funcional, hay que escalar |

**Faltante crítico para marketplace:** multivendor (vendedores), pagos reales, imágenes en la nube, JWT, regionalidad.

---

## 🎯 VISIÓN Y POSICIONAMIENTO

**Marketplace regional multivendor.** La diferenciación:
- **Filtro regional:** vendedor y comprador por ciudad/zona de Santa Fe.
- **Logística local:** envíos en moto/local + correo para larga distancia.
- **Confianza/identidad santafesina:** branding, ciudades, verificación local.
- **Multivendor:** cada vendedor tiene su tienda dentro de la plataforma.

---

## 👥 ROLES Y PERMISOS (modelo marketplace)

| Rol | Permisos clave |
|---|---|
| **Cliente** | Comprar, carrito, favoritos, reseñas, mis pedidos, rastreo, mensajes al vendedor. |
| **Vendedor** | Crear/editar sus productos, gestionar stock, ver sus órdenes, responder reseñas, definir envíos/cobertura, ver métricas de su tienda. |
| **Admin** | Aprobar/verificar vendedores, moderar, categorías globales, resolver disputas, comisiones, dashboard global. |

**Conceptos nuevos:**
- Cada producto tiene `vendedor_id`.
- Órdenes partibles por vendedor (order items agrupados por seller) como Mercado Libre.
- Cobertura de envío por ciudad/zona.

---

## 🏗️ ARQUITECTURA TÉCNICA (recomendación)

**Mantener el stack actual y escalarlo** (no reescribir):

- **Frontend:** Mejorar el SPA actual → módulos por feature. Next.js solo si escala mucho (no para MVP).
- **Backend:** Express + servicios SOLID. Sumar:
  - **JWT** en vez de sesiones en memoria (escala horizontal en Render).
  - **Socket.io** para chat cliente↔vendedor y rastreo en vivo.
  - **Cola de jobs** (BullMQ) para emails, notificaciones, webhooks de pago.
- **DB:** PostgreSQL (Render/Neon/Supabase). Rediseñar schema multivendor.
- **Storage de imágenes:** Cloudinary o UploadThing (el filesystem de Render es efímero).
- **Cache:** Redis (Upstash) para sesiones, carrito, ranking.

> ⚠️ **Render:** el filesystem es efímero. Las imágenes en `/uploads` se borran en cada deploy → **migrar a Cloudinary sí o sí**.

---

## ☁️ HOSTING, DOMINIO Y SERVICIOS

| Servicio | Recomendación | Costo aprox. |
|---|---|---|
| **Hosting app + DB** | Render (web service + Postgres) | USD ~15–21/mes |
| **Alternativa DB** | Neon / Supabase (free tier potente) | Free → USD 19 |
| **Dominio** | `.com.ar` (Nic.ar, gratis) o `.com` (Namecheap/Cloudflare) | Gratis / ~USD 10/año |
| **Imágenes** | Cloudinary | Free → escalonado |
| **Email transaccional** | Resend o Brevo | Free hasta 3k/mes |
| **Cache/Queue** | Upstash Redis (serverless) | Free → USD 10 |
| **Pasarelas de pago** | Mercado Pago (principal AR), luego Stripe/dLocal | Comisión por venta (sin fijo) |

---

## 🤖 INTEGRACIONES DE IA

| Caso de uso | IA recomendada | Implementación |
|---|---|---|
| **Agente de soporte** (chat, estados de pedido) | **GLM 5.2 (Z.AI)** | Backend → `/api/chat/soporte` con contexto del pedido/FAQ |
| **Generación de descripciones** para vendedores | Claude o GLM | Botón "mejorar descripción con IA" en panel vendedor |
| **Moderación automática** (prohibidos, estafas) | Claude | Job que analiza productos antes de publicar |
| **Recomendaciones** ("similar", "más vendido en tu zona") | Reglas + embeddings GLM | Ranking regional por ciudad |
| **Detección de reseñas falsas / estafas** | Claude | Análisis de patrones de vendedores nuevos |

**Claude Code** = herramienta de desarrollo (no va al producto).

---

## 🚀 ROADMAP POR FASES

### Fase 0 — Decisiones y branding (1 semana)
- Nombre + dominio + logo + paleta de colores.
- Definir comisiones, políticas, ciudades cubiertas.

### Fase 1 — MVP Marketplace (2–3 semanas) ⬅️ PRIORIDAD
**Objetivo:** alta de vendedor, alta de cliente, compra completa end-to-end.
1. Rediseño de schema multivendor (`vendedor_id`, `tiendas`, cobertura de envío, reseñas, disputas).
2. Migrar auth a **JWT**.
3. Migrar imágenes a **Cloudinary**.
4. Rol **vendedor**: alta de tienda, productos propios, panel vendedor.
5. **Compra completa:** carrito → checkout → Mercado Pago real → orden confirmada.
6. **Filtro regional** por ciudad/zona.
7. **Deploy** en Render + GitHub.

### Fase 2 — Confianza y operativa (2 semanas)
- Verificación de vendedores (DNI/datos), **reseñas con estrellas**, reputación.
- **Rastreo de envío** (estados + WebSocket en vivo).
- Chat cliente↔vendedor.
- **Agente de soporte con GLM 5.2.**
- Páginas legales.

### Fase 3 — Escala y monetización (ongoing)
- Comisiones por venta, programa de afiliados, promociones.
- Panel de métricas para vendedores.
- App móvil (PWA primero, React Native después).

---

## 💰 PRESUPUESTO ORIENTATIVO (MVP, mes 1–3)

| Ítem | USD/mes |
|---|---|
| Render (web + DB) | ~15–21 |
| Dominio (amortizado) | ~1 |
| Cloudinary | 0 (free) |
| Email (Resend) | 0 (free) |
| Upstash Redis | 0 (free) |
| **Total recurrente** | **~USD 20/mes** |

- Branding/logo: ~USD 100–300 (o IA + ajustes).
- Desarrollo: lo hacemos juntos.
- **Fee a vendedores:** definir modelo (suscripción fija, % comisión por venta, o híbrido).

---

## ⚖️ PÁGINAS LEGALES Y DE CONFIANZA

**MVP (Fase 1):**
- [ ] Términos y condiciones
- [ ] Políticas de Devoluciones
- [ ] Cómo cuidamos tu privacidad
- [ ] Defensa del Consumidor

**Fase 2:**
- [ ] Verificación de vendedores
- [ ] Ayuda
- [ ] Información al usuario financiero
- [ ] Información sobre seguros
- [ ] Libro de quejas online
- [ ] Accesibilidad
- [ ] Trabajá con nosotros
- [ ] Promociones
- [ ] Programa de Afiliados

---

## 🔑 ACCESOS Y DEPLOY (a documentar en `DEPLOY.md`)

- Conectar GitHub → Render (auto-deploy).
- Variables de entorno: `DATABASE_URL`, `JWT_SECRET`, `MP_ACCESS_TOKEN`, `CLOUDINARY_*`, `ZAI_API_KEY`.
- Local: `iniciar.bat` → `npm start`.
- Cómo compartir accesos del admin, DB y pasarelas.

---

## ✅ DECISIONES CONFIRMADAS

1. **Nombre:** Market Litoral (juega con "ML" para SEO + identidad litoraleña).
2. **Zona de cobertura inicial:** Provincia de Santa Fe (Rosario, Baigorria, Pérez, Funes, Santa Fe Capital, etc.).
3. **Monetización:** A definir (arrancamos sin cobrar, iteramos después).
4. **Cuentas existentes:** GitHub + Render. Faltan: Mercado Pago vendedor, Cloudinary, Nic.ar.
   - GitHub: proyecto compartido para el socio (colaborador).
5. **Scope MVP (Fase 1):** ✅ Confirmado, arrancamos.

---

## 🎨 BRANDING — Market Litoral

**Estilo:** Premium-Tech Regional (confianza + orgullo litoraleño)

### Sistema Visual (Regla 60-30-10)
| Uso | Color | Hex |
|---|---|---|
| 60% Dominante (Fondo) | Arena Claro | `#FDFBF7` |
| 30% Secundario (Estructura) | Azul Nocturno / "Río Profundo" | `#0A192F` |
| 10% Acento — Violeta Innovación | Banners, etiquetas, interactivo | `#6200EE` |
| 10% Acento — Naranja Atardecer | Botones de compra, checkout, carrito | `#FF6B00` |

### Tipografía
- **Títulos:** Archivo Bold (fuerte, corporativa, geométrica)
- **Textos y precios:** Inter (neutralidad y legibilidad)

### Logo
Monograma geométrico "M+L" con ondas de río estilizadas + flecha de envío.
Flat design, líneas afiladas, fondo Arena Claro.
