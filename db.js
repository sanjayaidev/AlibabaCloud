// db.js
import pkg from 'pg';
const { Pool } = pkg;
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CONFIG } from './config.js'; // Assuming you created config.js from previous steps

const pool = new Pool({
  connectionString: CONFIG.DATABASE_URL,
  ssl: CONFIG.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

const JWT_SECRET = CONFIG.JWT_SECRET;

export async function initDatabase() {
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_credentials (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        workspace_id VARCHAR(255),
        api_key VARCHAR(255),
        cloudflare_account_id VARCHAR(255),
        cloudflare_api_token VARCHAR(255),
        region VARCHAR(50) DEFAULT 'singapore',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, region)
      )
    `);

    // Add Cloudflare columns for existing databases
    await pool.query(`
      ALTER TABLE user_credentials 
      ADD COLUMN IF NOT EXISTS cloudflare_account_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS cloudflare_api_token VARCHAR(255)
    `);

    console.log('✓ Database tables initialized');
  } catch (err) {
    console.error('❌ Database initialization error:', err.message);
    throw err;
  }
}

export async function registerUser(email, password) {
  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) return { success: false, error: 'Email already registered' };
    
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
      [email.toLowerCase(), passwordHash]
    );
    const user = result.rows[0];
    
    await pool.query('INSERT INTO user_credentials (user_id, region) VALUES ($1, $2)', [user.id, 'singapore']);
    
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    return { success: true, user: { id: user.id, email: user.email, createdAt: user.created_at }, token };
  } catch (err) {
    console.error('❌ Registration error:', err.message);
    return { success: false, error: 'Registration failed' };
  }
}

export async function loginUser(email, password) {
  try {
    const result = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email.toLowerCase()]);
    if (result.rows.length === 0) return { success: false, error: 'Invalid email or password' };
    
    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return { success: false, error: 'Invalid email or password' };
    
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    return { success: true, user: { id: user.id, email: user.email }, token };
  } catch (err) {
    console.error('❌ Login error:', err.message);
    return { success: false, error: 'Login failed' };
  }
}

export async function getUserCredentials(userId, region = 'singapore') {
  try {
    const result = await pool.query(
      'SELECT workspace_id, api_key, cloudflare_account_id, cloudflare_api_token, region, updated_at FROM user_credentials WHERE user_id = $1 AND region = $2',
      [userId, region]
    );
    if (result.rows.length === 0) return null;
    return result.rows[0];
  } catch (err) {
    console.error('❌ Get credentials error:', err.message);
    return null;
  }
}

export async function saveUserCredentials(userId, workspaceId, apiKey, cfAccountId, cfApiToken, region = 'singapore') {
  try {
    const result = await pool.query(
      `INSERT INTO user_credentials (user_id, workspace_id, api_key, cloudflare_account_id, cloudflare_api_token, region, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP) 
       ON CONFLICT (user_id, region) DO UPDATE SET 
         workspace_id = $2, api_key = $3, cloudflare_account_id = $4, cloudflare_api_token = $5, updated_at = CURRENT_TIMESTAMP 
       RETURNING workspace_id, api_key, cloudflare_account_id, cloudflare_api_token, region`,
      [userId, workspaceId, apiKey, cfAccountId, cfApiToken, region]
    );
    return { success: true, credentials: result.rows[0] };
  } catch (err) {
    console.error('❌ Save credentials error:', err.message);
    return { success: false, error: 'Failed to save credentials' };
  }
}

export async function getUserById(userId) {
  try {
    const result = await pool.query('SELECT id, email, created_at FROM users WHERE id = $1', [userId]);
    if (result.rows.length === 0) return null;
    return result.rows[0];
  } catch (err) {
    console.error('❌ Get user error:', err.message);
    return null;
  }
}

// Updated to check cookies for session persistence
export function authenticateToken(req, res, next) {
  const token = req.cookies?.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);
  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

export function optionalAuth(req, res, next) {
  const token = req.cookies?.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);
  if (token) {
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (!err) req.user = user;
    });
  }
  next();
}

export { pool };