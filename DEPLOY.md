# 🚀 DEPLOY - Market Litoral

Guía paso a paso para poner Market Litoral en producción.

---

## 📋 PRE-REQUISITOS

1. **Cuenta de GitHub** (ya tenés)
2. **Cuenta de Render** (ya tenés)
3. Crear estas cuentas gratuitas:
   - [Cloudinary](https://cloudinary.com) → para imágenes
   - [Mercado Pago Developers](https://www.mercadopago.com.ar/developers) → para pagos
   - [Z.AI](https://z.ai) → para agente de IA (opcional)
   - [Nic.ar](https://nic.ar) → para dominio `.com.ar` gratis (opcional)

---

## 🔧 PASO 1: Subir el proyecto a GitHub

```bash
cd C:\Users\Gonza\Desktop\ecommerce
git init
git add .
git commit -m "Market Litoral - MVP Marketplace Regional"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/market-litoral.git
git push -u origin main
```

**Para darle acceso a tu socio:**
1. En GitHub: Settings → Collaborators → Add people
2. Le mandás la invitación y acepta.

---

## 🌐 PASO 2: Deploy en Render

### Opción A: Blueprint automático (recomendado)
1. Entrar a [render.com](https://render.com) → New → Blueprint
2. Seleccionar el repo `market-litoral`
3. Render detecta `render.yaml` y crea todo automáticamente (web + DB PostgreSQL)
4. Completar las variables marcadas como `sync: false`:
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY`
   - `ZAI_API_KEY` (opcional)

### Opción B: Manual
1. **Crear DB:** New → PostgreSQL → Name: `market-litoral-db`
2. **Crear Web Service:** New → Web Service → Conectar repo
   - Build: `npm install`
   - Start: `node server.js`
3. **Variables de entorno:** Copiar todas las del `.env.example`

---

## 🔑 PASO 3: Variables de Entorno en Render

| Variable | Dónde obtenerla |
|---|---|
| `DATABASE_URL` | Auto (Render PostgreSQL) |
| `JWT_SECRET` | Auto (generateValue) o usar uno custom |
| `CLOUDINARY_*` | Cloudinary → Dashboard |
| `MP_ACCESS_TOKEN` | MP Developers → Credenciales |
| `MP_PUBLIC_KEY` | MP Developers → Credenciales |
| `ZAI_API_KEY` | Z.AI → API Keys |

---

## 💳 PASO 4: Configurar Mercado Pago

1. Entrar a [Mercado Pago Developers](https://www.mercadopago.com.ar/developers/panel)
2. Crear aplicación → "Market Litoral"
3. Copiar `Access Token` y `Public Key`
4. Configurar webhook: `https://TU-DOMINIO.onrender.com/api/pagos/mercadopago/webhook`
5. Pegar credenciales en Render → Environment

---

## 🖼️ PASO 5: Configurar Cloudinary

1. Crear cuenta gratis en [cloudinary.com](https://cloudinary.com)
2. Copiar del Dashboard: `Cloud Name`, `API Key`, `API Secret`
3. Pegar en Render → Environment

---

## 🌍 PASO 6: Dominio personalizado (opcional)

### Opción .com.ar (gratis):
1. Registrar en [nic.ar](https://nic.ar) → `marketlitoral.com.ar`
2. Configurar DNS apuntando a Render (CNAME)
3. En Render: Settings → Custom Domains → Agregar

### Opción .com (pago):
- [Namecheap](https://namecheap.com) o [Cloudflare](https://cloudflare.com)

---

## ✅ VERIFICACIÓN POST-DEPLOY

1. Abrir la URL de Render → debería mostrar Market Litoral
2. Testear registro de cliente
3. Testear login de admin: `admin@marketlitoral.com` / `admin123`
4. Crear un vendedor → cargar producto
5. Comprar como cliente → checkout

---

## 🔄 ACTUALIZACIONES

Cada `git push` a `main` → Render hace deploy automático.

---

## 🆘 PROBLEMAS COMUNES

| Problema | Solución |
|---|---|
| Las imágenes no suben | Falta configurar Cloudinary |
| El pago no funciona | Falta MP_ACCESS_TOKEN (está en modo demo) |
| El chat IA no responde | Falta ZAI_API_KEY (está en modo demo) |
| Error 500 al registrar | Verificar que `JWT_SECRET` esté configurado |
| DB no conecta | Verificar `DATABASE_URL` de Render PostgreSQL |