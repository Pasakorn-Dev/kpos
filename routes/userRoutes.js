const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { loadMenus, checkPermission } = require('../middleware/menuMiddleware');
const userController = require('../controllers/userController');

// Routes สำหรับจัดการผู้ใช้งาน
router.get('/user_list', requireAuth, loadMenus, checkPermission, userController.showUserList);
router.post('/api/add_user', requireAuth, userController.addUser);
router.get('/api/get_user/:id', requireAuth, userController.getUser);
router.post('/api/update_user', requireAuth, userController.updateUser);
router.post('/api/delete_user', requireAuth, userController.deleteUser);
router.post('/api/users_data', requireAuth, userController.getUsersData);

module.exports = router;