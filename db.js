import mysql from 'mysql2/promise';

let pool = null;
let schemaReady = false;

export function isDatabaseConfigured() {
  return Boolean(
    process.env.DATABASE_URL?.trim() ||
      process.env.MYSQL_URL?.trim() ||
      (process.env.DB_HOST?.trim() && process.env.DB_USER?.trim() && process.env.DB_NAME?.trim())
  );
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!pool) {
    const uri = (process.env.DATABASE_URL || process.env.MYSQL_URL || '').trim();
    if (uri) {
      pool = mysql.createPool({
        uri,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    } else {
      pool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    }
  }
  return pool;
}

export async function ensureSchema() {
  const dbPool = getPool();
  if (!dbPool) return false;
  if (schemaReady) return true;

  const conn = await dbPool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id VARCHAR(32) PRIMARY KEY,
        lives_touched VARCHAR(40) NOT NULL DEFAULT '[ADD NUMBER]',
        families_supported VARCHAR(40) NOT NULL DEFAULT '[ADD NUMBER]',
        volunteers_connected VARCHAR(40) NOT NULL DEFAULT '[ADD NUMBER]',
        social_initiatives VARCHAR(40) NOT NULL DEFAULT '[ADD NUMBER]',
        youtube_video_id VARCHAR(32) NOT NULL DEFAULT '',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS media_assets (
        asset_key VARCHAR(32) PRIMARY KEY,
        mime_type VARCHAR(32) NOT NULL,
        data_url MEDIUMTEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS news_items (
        id VARCHAR(64) PRIMARY KEY,
        title VARCHAR(180) NOT NULL,
        date_label VARCHAR(32) NOT NULL,
        category VARCHAR(16) NOT NULL DEFAULT 'news',
        summary VARCHAR(600) NOT NULL DEFAULT '',
        is_published TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS gallery_items (
        id VARCHAR(64) PRIMARY KEY,
        title VARCHAR(140) NOT NULL,
        media_type VARCHAR(16) NOT NULL DEFAULT 'photo',
        category VARCHAR(60) NOT NULL DEFAULT 'Community',
        media_url VARCHAR(2000) NOT NULL,
        caption VARCHAR(500) NOT NULL DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS projects (
        slug VARCHAR(60) PRIMARY KEY,
        title VARCHAR(140) NOT NULL,
        summary VARCHAR(400) NOT NULL,
        description TEXT,
        location VARCHAR(160) NOT NULL DEFAULT '',
        launch_year VARCHAR(20) NOT NULL DEFAULT '',
        featured TINYINT(1) NOT NULL DEFAULT 0,
        sort_order INT NOT NULL DEFAULT 1,
        image_url VARCHAR(2000) NOT NULL DEFAULT '',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS page_content (
        slug VARCHAR(32) PRIMARY KEY,
        heading VARCHAR(160) NOT NULL,
        subheading VARCHAR(400) NOT NULL DEFAULT '',
        body TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS enquiries (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        mobile VARCHAR(20) NOT NULL,
        email VARCHAR(160) NOT NULL,
        subject VARCHAR(160) NOT NULL,
        message TEXT NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'new',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS volunteers (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        mobile VARCHAR(20) NOT NULL,
        email VARCHAR(160) NOT NULL,
        city VARCHAR(100) NOT NULL,
        profession VARCHAR(120) NOT NULL DEFAULT '',
        interest VARCHAR(60) NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'new',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS donations (
        id VARCHAR(64) PRIMARY KEY,
        receipt_no VARCHAR(40) NOT NULL UNIQUE,
        donor_name VARCHAR(120) NOT NULL,
        mobile VARCHAR(20) NOT NULL,
        email VARCHAR(160) NOT NULL,
        amount INT NOT NULL,
        purpose VARCHAR(80) NOT NULL,
        payment_method VARCHAR(32) NOT NULL,
        utr_reference VARCHAR(64) NOT NULL DEFAULT '',
        status VARCHAR(32) NOT NULL DEFAULT 'pending_verification',
        is_sample TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS admin_credentials (
        email VARCHAR(160) PRIMARY KEY,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash VARCHAR(64) PRIMARY KEY,
        email VARCHAR(160) NOT NULL,
        expires_at BIGINT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    schemaReady = true;
    return true;
  } finally {
    conn.release();
  }
}

export async function testConnection() {
  const dbPool = getPool();
  if (!dbPool) return false;
  await dbPool.query('SELECT 1');
  return true;
}

export default {
  isDatabaseConfigured,
  getPool,
  ensureSchema,
  testConnection,
};
