const productModel = require('../models/productModel');

// โหลดหน้าเว็บ
const showProductList = async (req, res) => {
    try {
        res.render('product_list', { title: 'จัดการสินค้า - ร้านโชห่วย' });
    } catch (error) {
        console.error('Error:', error);
        res.render('product_list', { title: 'จัดการสินค้า' });
    }
};

// ดึงข้อมูลเข้า DataTables
const getProductsData = async (req, res) => {
    try {
        const draw = parseInt(req.body.draw) || 1;
        const start = parseInt(req.body.start) || 0;
        const length = parseInt(req.body.length) || 50;
        const keyword = (req.body.search?.value || '').trim();

        const result = await productModel.getProductsData(start, length, keyword);

        res.json({
            draw,
            recordsTotal: result.total,
            recordsFiltered: result.filtered,
            data: result.data
        });
    } catch (error) {
        console.error('Error:', error);
        res.json({ draw: 1, recordsTotal: 0, recordsFiltered: 0, data: [] });
    }
};

// เพิ่มสินค้า
const addProduct = async (req, res) => {
    try {
        const { name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description } = req.body;

        await productModel.createProduct({ name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description });

        res.json({ status: 'success', message: 'เพิ่มสินค้าเรียบร้อยแล้ว' });
    } catch (error) {
        console.error('Error:', error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาดในการบันทึก' });
    }
};

// ============================================================
// getProduct — โหลดข้อมูลสินค้า 1 รายการขึ้นฟอร์มแก้ไข
// URL: GET /api/products/get/:id
// ============================================================
const getProduct = async (req, res) => {
    try {
        const prodId = req.params.id;
        const product = await productModel.getProductById(prodId);
        if (!product) return res.json({ status: 'error', message: 'ไม่พบข้อมูลสินค้าในระบบ' });
        res.json({ status: 'success', data: product });
    } catch (error) {
        console.error('getProduct Error:', error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
    }
};

// ============================================================
// updateProduct — อัปเดตข้อมูลสินค้า
// URL: POST /api/products/update
// ============================================================
const updateProduct = async (req, res) => {
    try {
        const { id, name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description } = req.body;

        if (!id || !name || !unit_id) {
            return res.json({ status: 'error', message: 'กรุณากรอกข้อมูลสำคัญให้ครบถ้วนครับ' });
        }

        await productModel.updateProduct(id, { name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description });

        res.json({ status: 'success', message: 'อัปเดตข้อมูลสินค้าเรียบร้อยแล้ว!' });
    } catch (error) {
        console.error('updateProduct Error:', error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาดในการอัปเดตข้อมูลสินค้า' });
    }
};

// ============================================================
// deleteProduct — ลบสินค้า
// URL: POST /api/products/delete
// ============================================================
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) return res.json({ status: 'error', message: 'ไม่ระบุรหัสสินค้าที่ต้องการลบ' });

        const hasMovements = await productModel.hasStockMovements(id);
        if (hasMovements) {
            return res.json({ status: 'error', message: 'ไม่สามารถลบได้ เนื่องจากสินค้านี้มีประวัติการเคลื่อนไหวสต็อก กรุณาลบประวัติก่อนครับ' });
        }

        await productModel.deleteProduct(id);
        res.json({ status: 'success', message: 'ลบข้อมูลสินค้าออกจากระบบเรียบร้อยแล้ว!' });
    } catch (error) {
        console.error('deleteProduct Error:', error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาด ไม่สามารถลบข้อมูลสินค้าได้' });
    }
};

// ============================================================
// getCategories — ดึงรายการหมวดหมู่สำหรับ Dropdown
// URL: GET /api/categories
// ============================================================
const getCategories = async (req, res) => {
    try {
        const categories = await productModel.getCategories();
        res.json({ status: 'success', data: categories });
    } catch (error) {
        console.error('Error loading categories:', error);
        res.json({ status: 'error', message: error.message });
    }
};

// ============================================================
// getUnits — ดึงรายการหน่วยนับสำหรับ Dropdown
// URL: GET /api/units
// ============================================================
const getUnits = async (req, res) => {
    try {
        const units = await productModel.getUnits();
        res.json({ status: 'success', data: units });
    } catch (error) {
        console.error('Error loading units:', error);
        res.json({ status: 'error', message: error.message });
    }
};

module.exports = {
    showProductList,
    getProductsData,
    addProduct,
    getProduct,
    updateProduct,
    deleteProduct,
    getCategories,  // เพิ่ม exports ตัวใหม่
    getUnits        // เพิ่ม exports ตัวใหม่
};