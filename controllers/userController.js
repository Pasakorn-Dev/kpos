// ไฟล์: controllers/userController.js
const db      = require('../config/dbpg');
const bcrypt  = require('bcryptjs');
const userModel = require('../models/userModel');
// ============================================================
// showUserList — โหลดหน้าเว็บ (ไม่ต้อง query users แล้ว
// เพราะตารางโหลดผ่าน AJAX server-side แทน)
// ============================================================
const showUserList = async (req, res) => {
    try {
        const dropdownData = await userModel.getDropdownData();
        
        const groups = dropdownData.groups;
        const branches = dropdownData.branches;
        const departments = dropdownData.departments;

        res.render('user_list', {
            title:       'จัดการผู้ใช้งาน - Myproject_ww',
            groups,
            branches,
            departments
            // ไม่ส่ง users แล้ว — DataTable ดึงเองผ่าน /api/users_data
        });
    } catch (error) {
        console.error("showUserList Error:", error);
        res.render('user_list', {
            title: 'จัดการผู้ใช้งาน - Myproject_ww',
            groups: [], branches: [], departments: []
        });
    }
};
// ============================================================
// getUsersData — Server-Side DataTable API
// รับ: draw, start, length, search[value]
// ส่ง: { draw, recordsTotal, recordsFiltered, data }
// ============================================================
const getUsersData = async (req, res) => {
    try {
        const draw    = parseInt(req.body.draw)   || 1;
        const start   = parseInt(req.body.start)  || 0;
        const length  = parseInt(req.body.length) || 50;
        const keyword = (req.body.search?.value || '').trim();

        const result = await userModel.getUsersData(start, length, keyword);
        
        res.json({
            draw,
            recordsTotal: result.total,
            recordsFiltered: result.filtered,
            data: result.data
        });
    } catch (error) {
        console.error("getUsersData Error:", error);
        res.json({ draw: 1, recordsTotal: 0, recordsFiltered: 0, data: [] });
    }
};
// ============================================================
// addUser — เพิ่มผู้ใช้ใหม่
// ============================================================
const addUser = async (req, res) => {
    const client = await db.connect();
    try {
        await client.query('BEGIN');

        const { username, password, fullname, group_id, branch_id, dept_id, accessible_branches, expires_at } = req.body;

        if (!username || !password || !fullname) {
            return res.json({ status: 'error', message: 'กรุณากรอกข้อมูลให้ครบ' });
        }

        const salt = await bcrypt.genSalt(10);
        const combined = `${password}_${username}`;
        const hashedPassword = await bcrypt.hash(combined, salt);

        const branchesArray = Array.isArray(accessible_branches)
            ? accessible_branches
            : accessible_branches ? [accessible_branches] : [];

        await userModel.createUser({
            username,
            password: hashedPassword,
            fullname,
            group_id,
            branch_id,
            dept_id,
            expires_at
        }, branchesArray, client);

        await client.query('COMMIT');
        res.json({ status: 'success', message: 'เพิ่มผู้ใช้งานสำเร็จ' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error("Transaction Error:", error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาด (rollback แล้ว)' });
    } finally {
        client.release();
    }
};
// ============================================================
// getUser — โหลดข้อมูลขึ้นฟอร์มแก้ไข
// ============================================================
const getUser = async (req, res) => {
    try {
        const userId = req.params.id;
        const userData = await userModel.getUserWithBranches(userId);

        if (!userData.user) {
            return res.json({ status: 'error', message: 'ไม่พบข้อมูลผู้ใช้งานในระบบ' });
        }

        res.json({
            status: 'success',
            data: userData.user,
            mapped_branches: userData.mappedBranches
        });
    } catch (error) {
        console.error("getUser Error:", error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
    }
};
// ============================================================
// updateUser — อัปเดตข้อมูลผู้ใช้
// ============================================================
const updateUser = async (req, res) => {
    try {
        const { id, password, fullname, group_id, branch_id, dept_id, force_logout, accessible_branches, expires_at } = req.body;

        const updateData = {
            fullname,
            group_id: group_id || null,
            branch_id: branch_id || null,
            dept_id: dept_id || null,
            force_logout,
            expires_at: (expires_at && expires_at.trim() !== '') ? expires_at : null
        };

        const branchesArray = Array.isArray(accessible_branches)
            ? accessible_branches
            : accessible_branches ? [accessible_branches] : [];

        if (password) {
            const userRow = await userModel.getUserById(id);
            if (!userRow) return res.status(404).json({ error: 'ไม่พบ user นี้ในระบบ' });

            const combined = `${password}_${userRow.username}`;
            updateData.password = await bcrypt.hash(combined, 10);
        }

        await userModel.updateUser(id, updateData, branchesArray);
        const updatedUser = await userModel.getUserById(id);

        res.json({
            status: 'success',
            message: 'อัปเดตข้อมูลและสิทธิ์สาขาเรียบร้อยแล้ว!',
            data: updatedUser
        });
    } catch (error) {
        console.error("updateUser Error:", error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาดในการอัปเดตข้อมูล' });
    }
};
// ============================================================
// deleteUser — ลบผู้ใช้
// ============================================================
const deleteUser = async (req, res) => {
    try {
        const { id } = req.body;

        if (id == 1) {
            return res.json({ status: 'error', message: 'ไม่อนุญาตให้ลบ Super Admin ออกจากระบบครับ!' });
        }

        await userModel.deleteUser(id);

        res.json({ status: 'success', message: 'ลบข้อมูลผู้ใช้งานออกจากระบบเรียบร้อยแล้ว!' });
    } catch (error) {
        console.error("deleteUser Error:", error);
        res.json({ status: 'error', message: 'เกิดข้อผิดพลาด ไม่สามารถลบข้อมูลได้' });
    }
};
module.exports = { showUserList, getUsersData, addUser, getUser, updateUser, deleteUser };