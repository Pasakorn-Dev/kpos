const branchModel = require('../models/branchModel');

// 🟢 1. เปิดหน้าจอจัดการสาขา
exports.branchPage = async (req, res) => {
    res.render('branches', { title: 'จัดการข้อมูลสาขา' });
};

// 🟢 2. ดึงข้อมูลสาขาทั้งหมด (API)
exports.getBranches = async (req, res) => {
    try {
        const branches = await branchModel.getAllBranches();
        res.json({ status: 'success', data: branches });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'ดึงข้อมูลไม่สำเร็จ' });
    }
};

// 🟢 3. บันทึกสาขาใหม่ (API)
exports.addBranch = async (req, res) => {
    try {
        const { branch_code, branch_name, contact_number, address, api_url } = req.body;

        const existing = await branchModel.getBranchByCode(branch_code);
        if (existing) {
            return res.json({ status: 'error', message: 'รหัสสาขานี้มีในระบบแล้ว กรุณาใช้รหัสอื่น' });
        }

        await branchModel.createBranch({ branch_code, branch_name, contact_number, address, api_url });
        res.json({ status: 'success', message: 'บันทึกข้อมูลสาขาสำเร็จ!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'เกิดข้อผิดพลาดในการบันทึก' });
    }
};

// 🟢 4. แก้ไขข้อมูลสาขา (API)
exports.updateBranch = async (req, res) => {
    try {
        const id = req.params.id;
        const { branch_code, branch_name, contact_number, address, api_url } = req.body;

        await branchModel.updateBranch(id, { branch_code, branch_name, contact_number, address, api_url });
        res.json({ status: 'success', message: 'อัปเดตข้อมูลสำเร็จ!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'อัปเดตไม่สำเร็จ' });
    }
};

// 🟢 5. ยกเลิกการใช้งานสาขา (Soft Delete) (API)
exports.deleteBranch = async (req, res) => {
    try {
        const id = req.params.id;
        await branchModel.deleteBranch(id);
        res.json({ status: 'success', message: 'ยกเลิกสาขานี้เรียบร้อยแล้ว' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'ยกเลิกข้อมูลไม่สำเร็จ' });
    }
};