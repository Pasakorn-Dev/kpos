const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { loadMenus, checkPermission } = require('../middleware/menuMiddleware');
const branchController = require('../controllers/branchController');

router.get('/branches', requireAuth, loadMenus, checkPermission, branchController.branchPage);
router.get('/api/branches', requireAuth, branchController.getBranches);
router.post('/api/branches/add', requireAuth, branchController.addBranch);
router.post('/api/branches/update/:id', requireAuth, branchController.updateBranch);
router.post('/api/branches/delete/:id', requireAuth, branchController.deleteBranch);

module.exports = router;
