import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// 1. Security Headers (Helmet)
app.use(helmet());

// 2. CORS configuration with allowed origins
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173').split(',').map(o => o.trim());
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests or same-origin/whitelisted domains
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: Access denied for this origin.'));
  },
  methods: ['GET', 'POST'],
  credentials: true,
}));

// 3. Body parser with strict upper limit
app.use(express.json({ limit: '25mb' }));

// 4. Rate Limiting for Abuse / Brute Force Prevention
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 300,
  message: { success: false, error: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(generalLimiter);

// Strict rate limiter for authentication endpoints (OTP request / verify / Admin login)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, // Max 15 attempts per 15 minutes per IP
  message: { success: false, error: 'Too many authentication attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Directories
const SYNC_DIR = path.join(__dirname, '..', 'data_sync');
const CONFIG_FILE = path.join(__dirname, '..', 'data_sync_config.json');

if (!fs.existsSync(SYNC_DIR)) {
  fs.mkdirSync(SYNC_DIR, { recursive: true });
}

// In-memory OTP storage: email -> { otpHash, expiresAt, mobile, verified, attempts }
interface OtpEntry {
  otpHash: string;
  mobile: string;
  expiresAt: number;
  verified: boolean;
  attempts: number;
  sessionToken?: string;
}
const otpStore = new Map<string, OtpEntry>();

// Active Admin Session Tokens: token -> expiresAt
const adminSessions = new Map<string, number>();

// Clean up expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of otpStore.entries()) {
    if (now > value.expiresAt) otpStore.delete(key);
  }
  for (const [token, expiry] of adminSessions.entries()) {
    if (now > expiry) adminSessions.delete(token);
  }
}, 5 * 60 * 1000);

// Load or initialize admin sync setting
let syncEnabled = process.env.ADMIN_SYNC_ENABLED !== 'false';
if (fs.existsSync(CONFIG_FILE)) {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.syncEnabled === 'boolean') {
      syncEnabled = parsed.syncEnabled;
    }
  } catch (e) {
    console.error('Error reading config file:', e);
  }
}

function saveConfig() {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify({ syncEnabled }, null, 2));
  } catch (e) {
    console.error('Error saving config file:', e);
  }
}

// Constant-time string comparator against timing attacks
function safeCompare(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Input sanitizer helper for filenames and IDs
function sanitizeUserId(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9_-]/g, '_').substring(0, 80);
}

// Mailer
function getMailer() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.example.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  });
}

// ---------------------- ENDPOINTS ---------------------- //

// 1. Get Sync Status
app.get('/api/sync/status', (req, res) => {
  res.json({
    syncEnabled,
    mockOtp: process.env.USE_MOCK_OTP === 'true' && process.env.NODE_ENV !== 'production'
  });
});

// 2. Admin Login (Timing-safe, session-token generated with crypto)
app.post('/api/admin/login', authLimiter, (req, res) => {
  const { username, password } = req.body;
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPass = process.env.ADMIN_PASSWORD || 'chhimpaAdmin@2026';

  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, error: 'Username and password required.' });
  }

  const userMatch = safeCompare(username, expectedUser);
  const passMatch = safeCompare(password, expectedPass);

  if (userMatch && passMatch) {
    // Generate secure 256-bit token
    const token = 'adm_' + crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 4 * 60 * 60 * 1000; // 4 hour validity
    adminSessions.set(token, expiresAt);

    return res.json({
      success: true,
      token,
      syncEnabled,
      message: 'Admin authenticated successfully'
    });
  }

  return res.status(401).json({ success: false, error: 'Invalid admin credentials' });
});

// 3. Admin Toggle Sync Enabled/Disabled
app.post('/api/admin/toggle-sync', (req, res) => {
  const { adminKey, enabled } = req.body;

  if (!adminKey || typeof adminKey !== 'string') {
    return res.status(403).json({ success: false, error: 'Unauthorized: Admin authentication token required' });
  }

  const tokenExpiry = adminSessions.get(adminKey);
  const isValidSession = tokenExpiry && Date.now() < tokenExpiry;

  // Fallback to static secret key check if session not found
  const staticKeyMatch = safeCompare(adminKey, process.env.ADMIN_SECRET_KEY || '');

  if (!isValidSession && !staticKeyMatch) {
    return res.status(403).json({ success: false, error: 'Unauthorized: Session expired or invalid key' });
  }

  syncEnabled = Boolean(enabled);
  saveConfig();
  console.log(`[ADMIN AUDIT] Sync status changed to: ${syncEnabled} at ${new Date().toISOString()}`);

  res.json({ success: true, syncEnabled });
});

// 4. Send OTP
app.post('/api/auth/send-otp', authLimiter, async (req, res) => {
  const { email, mobile } = req.body;

  if (!email || !mobile || typeof email !== 'string' || typeof mobile !== 'string') {
    return res.status(400).json({ success: false, error: 'Valid Email and Mobile Number are required.' });
  }

  // Email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, error: 'Invalid email address format.' });
  }

  // Mobile validation: digits and basic phone characters only
  const cleanMobile = mobile.trim().replace(/[^0-9+]/g, '');
  if (cleanMobile.length < 8 || cleanMobile.length > 15) {
    return res.status(400).json({ success: false, error: 'Invalid mobile phone number format.' });
  }

  const cleanEmail = email.toLowerCase().trim();

  // Cryptographically secure 6 digit OTP
  const rawOtp = crypto.randomInt(100000, 999999).toString();
  const otpHash = crypto.createHash('sha256').update(rawOtp).digest('hex');
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  otpStore.set(cleanEmail, {
    otpHash,
    mobile: cleanMobile,
    expiresAt,
    verified: false,
    attempts: 0,
  });

  const isMock = process.env.USE_MOCK_OTP === 'true' && process.env.NODE_ENV !== 'production';

  if (!isMock) {
    try {
      const transporter = getMailer();
      await transporter.sendMail({
        from: process.env.SMTP_FROM || 'no-reply@chhimpa.org',
        to: cleanEmail,
        subject: 'Your Chhimpa Samaaj Family Tree Sync Verification Code',
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #fdf5e6; border: 2px solid #8b5a2b; border-radius: 8px;">
            <h2 style="color: #4a2e12;">Chhimpa Samaaj Family Tree (वंशावली)</h2>
            <p>Verification request received for <strong>${cleanEmail}</strong>.</p>
            <p style="font-size: 16px;">Your verification OTP is:</p>
            <div style="font-size: 28px; font-weight: bold; color: #8b5a2b; letter-spacing: 6px; margin: 15px 0;">${rawOtp}</div>
            <p style="color: #666; font-size: 12px;">This code is valid for 10 minutes. Never share this code with anyone.</p>
          </div>
        `,
      });
      return res.json({ success: true, message: 'OTP sent to your email.' });
    } catch (err: any) {
      console.error('SMTP Delivery failure:', err?.message);
      return res.status(500).json({ success: false, error: 'Could not send verification email. Check SMTP server configuration.' });
    }
  }

  // Development mock mode
  console.log(`[DEV OTP] Generated for ${cleanEmail}: ${rawOtp}`);
  return res.json({
    success: true,
    message: 'OTP sent (Development mock active)',
    mockOtp: rawOtp,
  });
});

// 5. Verify OTP
app.post('/api/auth/verify-otp', authLimiter, (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp || typeof email !== 'string' || typeof otp !== 'string') {
    return res.status(400).json({ success: false, error: 'Email and OTP are required.' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const record = otpStore.get(cleanEmail);

  if (!record) {
    return res.status(400).json({ success: false, error: 'No OTP requested for this email or it has expired.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return res.status(400).json({ success: false, error: 'OTP has expired. Please request a new one.' });
  }

  // Prevent brute force guessing of the 6-digit code
  record.attempts += 1;
  if (record.attempts > 5) {
    otpStore.delete(cleanEmail);
    return res.status(429).json({ success: false, error: 'Too many incorrect attempts. Code invalidated. Please request a new OTP.' });
  }

  const inputHash = crypto.createHash('sha256').update(otp.trim()).digest('hex');
  if (!safeCompare(inputHash, record.otpHash)) {
    return res.status(400).json({ success: false, error: 'Invalid OTP code. Please check and re-enter.' });
  }

  // Successfully verified: issue a cryptographic session token
  const userSessionToken = 'usr_' + crypto.randomBytes(32).toString('hex');
  record.verified = true;
  record.sessionToken = userSessionToken;

  res.json({
    success: true,
    message: 'OTP verified successfully.',
    sessionToken: userSessionToken,
    user: { email: cleanEmail, mobile: record.mobile },
  });
});

// 6. Sync Data to Server
app.post('/api/sync/upload', (req, res) => {
  if (!syncEnabled) {
    return res.status(403).json({
      success: false,
      code: 'SYNC_DISABLED',
      error: 'Data sync is disabled from backend by Administrator.',
      errorHi: 'प्रशासक द्वारा बैकएंड से डेटा सिंक बंद कर दिया गया है।'
    });
  }

  const { email, sessionToken, nodes, edges, primaryNodeId } = req.body;

  if (!email || !sessionToken || typeof email !== 'string' || typeof sessionToken !== 'string') {
    return res.status(401).json({ success: false, error: 'Authentication required. Missing email or sessionToken.' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const record = otpStore.get(cleanEmail);

  if (!record || !record.verified || !record.sessionToken || !safeCompare(record.sessionToken, sessionToken)) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Session invalid or expired. Please verify OTP again.' });
  }

  // Validate nodes and edges structure
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    return res.status(400).json({ success: false, error: 'Invalid data format: nodes and edges must be arrays.' });
  }

  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeUserPart = sanitizeUserId(cleanEmail);
    const fileName = `sync_${safeUserPart}_${timestamp}.json`;
    const filePath = path.join(SYNC_DIR, fileName);

    const payload = {
      meta: {
        syncedBy: cleanEmail,
        mobile: record.mobile,
        syncedAt: new Date().toISOString(),
        nodeCount: nodes.length,
        edgeCount: edges.length,
      },
      primaryNodeId: typeof primaryNodeId === 'string' ? primaryNodeId : null,
      nodes,
      edges,
    };

    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8');

    const latestFilePath = path.join(SYNC_DIR, `latest_${safeUserPart}.json`);
    fs.writeFileSync(latestFilePath, JSON.stringify(payload, null, 2), 'utf-8');

    console.log(`[SYNC SUCCESS] Secure sync saved for ${cleanEmail} -> ${fileName}`);

    res.json({
      success: true,
      fileName,
      syncedAt: payload.meta.syncedAt,
      message: 'Family tree data successfully synced and securely stored on server.',
    });
  } catch (err: any) {
    console.error('File write error during sync:', err?.message);
    res.status(500).json({ success: false, error: 'Server error while saving sync data.' });
  }
});

// 7. Download latest sync file (Requires sessionToken verification)
app.post('/api/sync/latest', (req, res) => {
  const { email, sessionToken } = req.body;
  if (!email || !sessionToken) {
    return res.status(400).json({ error: 'Email and session token required.' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const record = otpStore.get(cleanEmail);
  if (!record || !record.verified || !record.sessionToken || !safeCompare(record.sessionToken, sessionToken)) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const safeUserPart = sanitizeUserId(cleanEmail);
  const latestFilePath = path.join(SYNC_DIR, `latest_${safeUserPart}.json`);

  if (!fs.existsSync(latestFilePath)) {
    return res.status(404).json({ error: 'No synced data found on server for this account.' });
  }

  try {
    const data = JSON.parse(fs.readFileSync(latestFilePath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read synced data.' });
  }
});

app.listen(PORT, () => {
  console.log(`🛡️  Secure Family Tree Sync Server running on http://localhost:${PORT}`);
  console.log(`📁 Sync Directory: ${SYNC_DIR}`);
  console.log(`⚙️  Admin Sync Status: ${syncEnabled ? 'ENABLED' : 'DISABLED'}`);
});
