/**
 * Market Litoral - Database Layer
 * Soporta SQLite (desarrollo) y PostgreSQL (producción)
 * Schema: Marketplace multivendor regional
 */

const config = require('./src/config');

const isProduction = config.db.isPostgres;

function convertPlaceholders(sql) {
  if (!isProduction) return sql;
  let i = 1;
  return sql.replace(/\?/g, () => `$${i++}`);
}

let db;

// ==================== SCHEMA MARKETPLACE ====================

const CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    nombre TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'cliente',
    telefono TEXT NOT NULL DEFAULT '',
    ciudad TEXT NOT NULL DEFAULT '',
    provincia TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    verificado INTEGER NOT NULL DEFAULT 0,
    fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tiendas (
    id SERIAL PRIMARY KEY,
    vendedor_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    descripcion TEXT NOT NULL DEFAULT '',
    logo_url TEXT NOT NULL DEFAULT '',
    banner_url TEXT NOT NULL DEFAULT '',
    ciudad TEXT NOT NULL DEFAULT '',
    provincia TEXT NOT NULL DEFAULT 'Santa Fe',
    activa INTEGER NOT NULL DEFAULT 1,
    verificada INTEGER NOT NULL DEFAULT 0,
    fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tiendas_cobertura (
    id SERIAL PRIMARY KEY,
    tienda_id INTEGER NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
    ciudad TEXT NOT NULL,
    costo_envio REAL NOT NULL DEFAULT 0,
    envio_gratis_desde REAL,
    tiempo_entrega TEXT NOT NULL DEFAULT '24-48hs'
  );

  CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL UNIQUE,
    descripcion TEXT NOT NULL DEFAULT '',
    icono TEXT NOT NULL DEFAULT '📦',
    activa INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    vendedor_id INTEGER REFERENCES usuarios(id),
    tienda_id INTEGER REFERENCES tiendas(id),
    nombre TEXT NOT NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    precio REAL NOT NULL DEFAULT 0,
    precio_oferta REAL,
    imagen_url TEXT NOT NULL DEFAULT '',
    imagenes_extra TEXT NOT NULL DEFAULT '',
    categoria_id INTEGER REFERENCES categorias(id),
    stock INTEGER NOT NULL DEFAULT 0,
    sku TEXT NOT NULL DEFAULT '',
    destacado INTEGER NOT NULL DEFAULT 0,
    activo INTEGER NOT NULL DEFAULT 1,
    ciudad TEXT NOT NULL DEFAULT '',
    envio_gratis INTEGER NOT NULL DEFAULT 0,
    fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ordenes (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id),
    vendedor_id INTEGER REFERENCES usuarios(id),
    tienda_id INTEGER REFERENCES tiendas(id),
    nombre_cliente TEXT NOT NULL,
    email_cliente TEXT NOT NULL,
    telefono TEXT NOT NULL DEFAULT '',
    direccion_envio TEXT NOT NULL,
    ciudad TEXT NOT NULL DEFAULT '',
    provincia TEXT NOT NULL DEFAULT 'Santa Fe',
    codigo_postal TEXT NOT NULL DEFAULT '',
    total REAL NOT NULL DEFAULT 0,
    costo_envio REAL NOT NULL DEFAULT 0,
    estado TEXT NOT NULL DEFAULT 'pendiente',
    metodo_pago TEXT NOT NULL DEFAULT 'efectivo',
    payment_id TEXT NOT NULL DEFAULT '',
    payment_status TEXT NOT NULL DEFAULT '',
    notas TEXT NOT NULL DEFAULT '',
    fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orden_items (
    id SERIAL PRIMARY KEY,
    orden_id INTEGER NOT NULL REFERENCES ordenes(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id),
    vendedor_id INTEGER REFERENCES usuarios(id),
    nombre_producto TEXT NOT NULL,
    precio_unitario REAL NOT NULL,
    cantidad INTEGER NOT NULL,
    subtotal REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS carrito_items (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id),
    cantidad INTEGER NOT NULL DEFAULT 1,
    fecha_agregado TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reseñas (
    id SERIAL PRIMARY KEY,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    vendedor_id INTEGER REFERENCES usuarios(id),
    rating INTEGER NOT NULL DEFAULT 5,
    comentario TEXT NOT NULL DEFAULT '',
    fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS favoritos (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    fecha_agregado TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contacto_mensajes (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL,
    asunto TEXT NOT NULL DEFAULT '',
    mensaje TEXT NOT NULL,
    leido INTEGER NOT NULL DEFAULT 0,
    fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

// ==================== SEED DATA ====================

const SEED_CATEGORIAS = `
  INSERT INTO categorias (nombre, descripcion, icono) VALUES
    ('Electrónica', 'Dispositivos y gadgets tecnológicos', '💻'),
    ('Moda', 'Indumentaria, calzado y accesorios', '👕'),
    ('Hogar', 'Artículos para el hogar y decoración', '🏠'),
    ('Deportes', 'Equipamiento deportivo y fitness', '⚽'),
    ('Alimentos', 'Gourmet, bebidas y productos regionales', '☕'),
    ('Belleza', 'Cuidado personal y cosmética', '💄'),
    ('Juguetes', 'Juguetes y juegos', '🎮'),
    ('Servicios', 'Servicios y profesionales', '🔧')
  ON CONFLICT (nombre) DO NOTHING;
`;

// ==================== DATABASE INIT ====================

if (isProduction) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: config.db.url,
    ssl: { rejectUnauthorized: false }
  });

  pool.query(CREATE_TABLES)
    .then(async () => {
      try {
        const bcrypt = require('bcryptjs');

        // Seed admin
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await pool.query(
          `INSERT INTO usuarios (email, password, nombre, rol, verificado) 
           VALUES ('admin@marketlitoral.com', $1, 'Administrador', 'admin', 1) 
           ON CONFLICT (email) DO NOTHING`,
          [hashedPassword]
        );

        // Seed categorías
        const catCount = await pool.query('SELECT COUNT(*) as count FROM categorias');
        if (parseInt(catCount.rows[0].count) === 0) await pool.query(SEED_CATEGORIAS);

        console.log('✅ Base de datos inicializada (PostgreSQL)');
      } catch (err) {
        console.error('Seed error:', err.message);
      }
    })
    .catch(err => console.error('Error creating tables:', err));

  db = {
    async all(sql, params = []) {
      const { rows } = await pool.query(convertPlaceholders(sql), params);
      return rows;
    },
    async get(sql, params = []) {
      const { rows } = await pool.query(convertPlaceholders(sql), params);
      return rows[0] || null;
    },
    async run(sql, params = []) {
      const converted = convertPlaceholders(sql);
      if (converted.trim().toUpperCase().startsWith('INSERT')) {
        const returning = converted.replace(/;?\s*$/, ' RETURNING id');
        const { rows } = await pool.query(returning, params);
        return { lastInsertRowid: rows[0]?.id, changes: 1 };
      }
      const result = await pool.query(converted, params);
      return { lastInsertRowid: null, changes: result.rowCount };
    },
    async withTransaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn({
          async run(sql, params = []) {
            const converted = convertPlaceholders(sql);
            if (converted.trim().toUpperCase().startsWith('INSERT')) {
              const returning = converted.replace(/;?\s*$/, ' RETURNING id');
              const { rows } = await client.query(returning, params);
              return { lastInsertRowid: rows[0]?.id };
            }
            await client.query(converted, params);
            return {};
          }
        });
        await client.query('COMMIT');
        return result;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    }
  };

} else {
  const Database = require('better-sqlite3');
  const path = require('path');
  const bcrypt = require('bcryptjs');
  const sqlite = new Database(path.join(__dirname, 'ecommerce.db'));
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  const sqliteSchema = CREATE_TABLES
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/datetime\('now'\)/g, "datetime('now','localtime')");

  sqlite.exec(sqliteSchema);

  // Seed admin
  const existingAdmin = sqlite.prepare("SELECT id FROM usuarios WHERE email = 'admin@marketlitoral.com'").get();
  if (!existingAdmin) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    sqlite.prepare('INSERT INTO usuarios (email, password, nombre, rol, verificado) VALUES (?, ?, ?, ?, ?)')
      .run('admin@marketlitoral.com', hashedPassword, 'Administrador', 'admin', 1);
  }

  // Seed categorías
  const catCount = sqlite.prepare('SELECT COUNT(*) as count FROM categorias').get();
  if (catCount.count === 0) {
    sqlite.exec(SEED_CATEGORIAS.replace(/ON CONFLICT.*DO NOTHING;/g, ';'));
  }

  console.log('✅ Base de datos inicializada (SQLite)');

  db = {
    async all(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async get(sql, params = []) { return sqlite.prepare(sql).get(...params); },
    async run(sql, params = []) { return sqlite.prepare(sql).run(...params); },
    async withTransaction(fn) {
      return fn({
        async run(sql, params = []) { return sqlite.prepare(sql).run(...params); }
      });
    }
  };
}

module.exports = db;