/**
 * =============================================================================
 * config/session.js — ตั้งค่า "การจำว่าผู้ใช้ล็อกอินอยู่" (Session + Cookie)
 * =============================================================================
 *
 * หลังล็อกอินสำเร็จ แอปจะเก็บข้อมูล user ใน req.session (ฝั่งเซิร์ฟเวอร์)
 * และส่ง "บัตรจำ" กลับเบราว์เซอร์เป็น Cookie (ชื่อ kpos.sid)
 *
 * ค่าที่ปรับได้ใน .env:
 *   SESSION_SECRET       — รหัสลับสำหรับเข้ารหัส session (production ต้องมี)
 *   SESSION_MAX_MINUTES  — อายุ session เป็นนาที (ค่าเริ่มต้น 30)
 *   SESSION_COOKIE_NAME  — ชื่อ cookie (ค่าเริ่มต้น kpos.sid)
 *
 * ใช้ใน app.js:  app.use(createSessionMiddleware());
 * ใช้ตอน logout:  res.clearCookie(COOKIE_NAME, { path: '/' });
 * =============================================================================
 */
require('dotenv').config();
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');

// -----------------------------------------------------------------------------
// ชื่อ Cookie ที่เบราว์เซอร์เก็บ (ดูได้ใน DevTools > Application > Cookies)
// ต้องใช้ชื่อเดียวกันตอน logout ด้วย ไม่งั้นลบ session ไม่หมด
// -----------------------------------------------------------------------------
const COOKIE_NAME = (process.env.SESSION_COOKIE_NAME || 'kpos.sid').trim() || 'kpos.sid';

/**
 * รหัสลับ (secret) — ใช้ sign/encrypt ข้อมูล session ใน cookie
 * ถ้ารั่ว คนอื่นอาจปลอม session ได้ → production ต้องตั้งใน .env ยาวอย่างน้อย 16 ตัว
 */
function getSessionSecret() {
    const raw = process.env.SESSION_SECRET;
    const trimmed = raw ? String(raw).trim() : '';

    if (trimmed.length >= 16) {
        return trimmed;
    }

    // production ไม่ยอมรันโดยไม่มี secret (กันพลาด deploy แบบไม่ปลอดภัย)
    if (process.env.NODE_ENV === 'production') {
        throw new Error(
            '[kpos] SESSION_SECRET is required in production (at least 16 characters). Set it in .env'
        );
    }

    // development เท่านั้น: ใช้ค่า default ชั่วคราว + เตือนใน console
    console.warn(
        '[kpos] SESSION_SECRET missing or too short; using insecure development default. Set SESSION_SECRET in .env'
    );
    return 'kpos-dev-session-secret-not-for-production';
}

/**
 * อายุ session เป็นมิลลิวินาที (express-session ใช้หน่วย ms)
 * อ่าน SESSION_MAX_MINUTES จาก .env — ถ้าไม่ใส่หรือผิดรูปแบบ → 30 นาที
 * จำกัดสูงสุด 14 วัน กันตั้งค่าผิดพลาดเป็นเดือนๆ
 */
function sessionMaxAgeMs() {
    const mins = parseInt(process.env.SESSION_MAX_MINUTES, 10);
    const maxMins = 60 * 24 * 14; // 14 วัน

    if (Number.isFinite(mins) && mins > 0 && mins <= maxMins) {
        return mins * 60 * 1000;
    }
    return 1000 * 60 * 30; // 30 นาที
}

// -----------------------------------------------------------------------------
// 4. สร้าง Connection Pool ไปยัง PostgreSQL
// -----------------------------------------------------------------------------
const pgPool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
});

// -----------------------------------------------------------------------------
// 5. ตั้งค่า Session Store ให้ชี้ไปที่ Postgres
// -----------------------------------------------------------------------------
const sessionStore = new pgSession({
    pool: pgPool,                // ใช้ Connection Pool ที่สร้างไว้
    tableName: 'session',        // ชื่อตารางที่จะเก็บข้อมูล
    createTableIfMissing: true   // ให้สร้างตารางอัตโนมัติถ้ายังไม่มีใน DB
});

// -----------------------------------------------------------------------------
// 6. สร้าง middleware ของ express-session
// -----------------------------------------------------------------------------
function createSessionMiddleware() {
    return session({
        name: COOKIE_NAME,
        secret: getSessionSecret(),
        store: sessionStore,      // <-- บันทึก Session ลง PostgreSQL ตรงนี้
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: sessionMaxAgeMs(),
            httpOnly: true,
            sameSite: 'lax',
            secure: 'auto',
            path: '/',
        },
    });
}

module.exports = {
    createSessionMiddleware,
    COOKIE_NAME,
};