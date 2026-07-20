const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { loadMenus, checkPermission } = require('../middleware/menuMiddleware');
const productController = require('../controllers/productController');

router.get('/product_list', requireAuth, loadMenus, checkPermission, productController.showProductList);
router.post('/api/products_data', requireAuth, productController.getProductsData);
router.post('/api/products/add', requireAuth, productController.addProduct);
router.get('/api/products/get/:id', requireAuth, productController.getProduct);
router.post('/api/products/update', requireAuth, productController.updateProduct);
router.post('/api/products/delete', requireAuth, productController.deleteProduct);
router.get('/api/categories', requireAuth, productController.getCategories);
router.get('/api/units', requireAuth, productController.getUnits);

module.exports = router;
