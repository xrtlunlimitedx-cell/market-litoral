/**
 * Configuración centralizada de Market Litoral
 * Single Responsibility: Proveer configuración validada a toda la app
 */

require('dotenv').config();

const config = {
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT) || 3000,
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    isProduction: process.env.NODE_ENV === 'production',
    name: 'Market Litoral',
    slogan: 'El Amazon de nuestra tierra'
  },

  db: {
    url: process.env.DATABASE_URL || '',
    isPostgres: !!(process.env.DATABASE_URL)
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'market-litoral-dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    isEnabled: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
  },

  mercadopago: {
    accessToken: process.env.MP_ACCESS_TOKEN || '',
    publicKey: process.env.MP_PUBLIC_KEY || '',
    webhookSecret: process.env.MP_WEBHOOK_SECRET || '',
    isEnabled: !!process.env.MP_ACCESS_TOKEN
  },

  ai: {
    zaiApiKey: process.env.ZAI_API_KEY || '',
    zaiBaseUrl: process.env.ZAI_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4',
    isEnabled: !!process.env.ZAI_API_KEY
  },

  // Ciudades/zonas de Santa Fe cubiertas (Fase 1)
  regiones: {
    provincias: ['Santa Fe'],
    ciudades: [
      'Rosario', 'Granadero Baigorria', 'Villa Gobernador Gálvez', 'Pérez', 'Funes',
      'Santa Fe Capital', 'Rafaela', 'Venado Tuerto', 'Reconquista', 'Esperanza',
      'Villa Constitución', 'Casilda', 'Santo Tomé', 'Villa Ocampo'
    ]
  }
};

// Validaciones críticas en producción
if (config.app.isProduction) {
  if (config.jwt.secret === 'market-litoral-dev-secret-change-me') {
    console.error('⚠️  FATAL: JWT_SECRET no configurado en producción');
    process.exit(1);
  }
  if (!config.db.url) {
    console.error('⚠️  FATAL: DATABASE_URL no configurado en producción');
    process.exit(1);
  }
}

module.exports = config;