const express = require('express');
const router = express.Router();

const baseUrl = require('../config/baseUrl');
const { requireAuth } = require('../middleware/authMiddleware');
const { loadMenus } = require('../middleware/menuMiddleware');
const dashboardController = require('../controllers/dashboardController');
const authRoutes = require('./authRoutes');

function getLoginAlertFromQuery(req) {
    const code = req.query.error;
    if (code === 'expired') {
        return {
            icon: 'warning',
            title: req.__('auth.expired_title'),
            text: req.__('auth.expired_text'),
            confirmButtonText: req.__('action.confirm'),
        };
    }
    if (code === 'kicked') {
        return {
            icon: 'error',
            title: req.__('auth.kicked_title'),
            text: req.__('auth.kicked_text'),
            confirmButtonText: req.__('action.confirm'),
        };
    }
    return null;
}

router.get('/change-lang/:lang', (req, res) => {
    const lang = req.params.lang;
    if (['th', 'en'].includes(lang)) {
        req.session.lang = lang;
        req.session.save((err) => {
            if (err) console.error('Session Save Error:', err);
            res.json({ status: 'success' });
        });
    } else {
        res.redirect('back');
    }
});

router.use('/auth', authRoutes);

router.get('/api/internal/test-sync-users', async (req, res) => {
    try {
        const { startSyncUsersJob } = require('../services/syncUserService');
        console.log('[Manual Test] ผู้ใช้สั่งรันระบบ Sync ด้วยตนเอง...');
        await startSyncUsersJob();
        res.json({ status: 'success', message: 'สั่งรัน Sync Job สำเร็จแล้ว! รบกวนตรวจสอบผลลัพธ์ใน Console หรือตาราง sync_users' });
    } catch (error) {
        res.json({ status: 'error', message: error.message });
    }
});

router.get('/', (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect(`${baseUrl}/dashboard`);
    }
    res.render('login', {
        error: null,
        loginAlert: getLoginAlertFromQuery(req),
    });
});

router.get('/dashboard', requireAuth, loadMenus, dashboardController.showDashboard);

module.exports = {
    router,
    getLoginAlertFromQuery,
};
