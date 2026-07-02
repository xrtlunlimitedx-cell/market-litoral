/**
 * Market Litoral - Entry Point
 * Marketplace regional del Litoral Argentino
 * Arquitectura SOLID con inyección de dependencias
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const config = require('./src/config');
const db = require('./database');

// Services
const UserService = require('./src/services/userService');
const CategoryService = require('./src/services/categoryService');
const ProductService = require('./src/services/productService');
const OrderService = require('./src/services/orderService');
const TiendaService = require('./src/services/tiendaService');
const PaymentService = require('./src/services/paymentService');
const CloudinaryService = require('./src/services/cloudinaryService');
const AiService = require('./src/services/aiService');

// Routes
const authRoutes = require('./src/routes/authRoutes');
const productRoutes = require('./src/routes/productRoutes');
const categoryRoutes = require('./src/routes/categoryRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const vendedorRoutes = require('./src/routes/vendedorRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');

// Middleware
const { errorHandler } = require('./src/middleware/errorHandler');

// ==================== APP SETUP ====================

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Demasiadas solicitudes. Intentá más tarde.' }
}));

app.use(express.static(path.join(__dirname, 'public')));

// ==================== UPLOAD CONFIG ====================

const cloudinaryService = new CloudinaryService();

const uploadConfig = cloudinaryService.isEnabled
  ? multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, allowed.includes(ext));
      }
    })
  : multer({
      storage: multer.diskStorage({
        destination: (req, file, cb) => {
          const uploadsDir = path.join(__dirname, 'uploads');
          if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
          cb(null, uploadsDir);
        },
        filename: (req, file, cb) => {
          cb(null, `product-${Date.now()}${path.extname(file.originalname)}`);
        }
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, allowed.includes(ext));
      }
    });

if (!cloudinaryService.isEnabled) {
  const uploadsDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
  app.use('/uploads', express.static(uploadsDir));
}

app.post('/api/upload', uploadConfig.single('imagen'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No se subió ninguna imagen' });

    let url;
    if (cloudinaryService.isEnabled && req.file.buffer) {
      const result = await cloudinaryService.uploadBuffer(req.file.buffer);
      url = result.url;
    } else {
      url = `/uploads/${req.file.filename}`;
    }
    res.json({ url });
  } catch (err) {
    res.status(500).json({ error: 'Error al subir imagen: ' + err.message });
  }
});

// ==================== DEPENDENCY INJECTION ====================

const userService = new UserService(db);
const categoryService = new CategoryService(db);
const productService = new ProductService(db);
const orderService = new OrderService(db);
const tiendaService = new TiendaService(db);
const paymentService = new PaymentService();
const aiService = new AiService();

// ==================== ROUTES ====================

app.use('/api/auth', authRoutes(userService));
app.use('/api/productos', productRoutes(productService));
app.use('/api/categorias', categoryRoutes(categoryService));
app.use('/api/ordenes', orderRoutes(orderService));
app.use('/api/admin', adminRoutes({ productService, categoryService, orderService, userService, tiendaService }));
app.use('/api/vendedor', vendedorRoutes({ tiendaService, productService, orderService, userService }));
app.use('/api/pagos', paymentRoutes({ paymentService, orderService, aiService }));

app.get('/api/regiones/ciudades', (req, res) => {
  res.json(config.regiones.ciudades);
});

// ==================== SEO: SITEMAP ====================

app.get('/sitemap.xml', async (req, res) => {
  try {
    const BASE_URL = config.app.baseUrl;
    const today = new Date().toISOString().split('T')[0];
    const pages = [
      { url: '/', priority: '1.0', changefreq: 'daily' },
      { url: '/catalogo', priority: '0.9', changefreq: 'daily' },
    ];

    const categorias = await db.all('SELECT id FROM categorias WHERE activa = 1');
    categorias.forEach(c => pages.push({ url: `/catalogo?categoria_id=${c.id}`, priority: '0.8', changefreq: 'weekly' }));

    const productos = await db.all('SELECT id, fecha_creacion FROM productos WHERE activo = 1');
    productos.forEach(p => pages.push({ url: `/producto/${p.id}`, priority: '0.7', changefreq: 'weekly', lastmod: p.fecha_creacion?.split(' ')[0] || today }));

    const tiendas = await db.all('SELECT slug FROM tiendas WHERE activa = 1');
    tiendas.forEach(t => pages.push({ url: `/tienda/${t.slug}`, priority: '0.6', changefreq: 'weekly' }));

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `  <url><loc>${BASE_URL}${p.url}</loc><lastmod>${p.lastmod || today}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`).join('\n')}
</urlset>`;
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    res.status(500).send('Error generating sitemap');
  }
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use(errorHandler);

// ==================== START ====================

app.listen(config.app.port, () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║   🛒 MARKET LITORAL                          ║
  ║   El Amazon de nuestra tierra                ║
  ║   Servidor: http://localhost:${config.app.port}             ║
  ║   Admin: admin@marketlitoral.com / admin123  ║
  ║   Cloudinary: ${cloudinaryService.isEnabled ? '✅' : '❌ disco'}                ║
  ║   Mercado Pago: ${paymentService.isEnabled ? '✅' : '❌ demo'}               ║
  ║   IA (GLM): ${aiService.isEnabled ? '✅' : '❌ demo'}                    ║
  ╚══════════════════════════════════════════════╝`);
});