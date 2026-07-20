// ไฟล์: models/userModel.js
const db = require('../config/dbpg');

/**
 * ดึงข้อมูลผู้ใช้ทั้งหมดพร้อม Pagination และ Search
 * @param {number} start - ตำแหน่งเริ่มต้น
 * @param {number} length - จำนวนรายการที่ต้องการ
 * @param {string} keyword - คำค้นหา
 * @returns {Promise<{total: number, filtered: number, data: Array}>}
 */
const getUsersData = async (start, length, keyword) => {
    let whereClause = '';
    let searchParams = [];
    let paramIndex = 1;

    if (keyword && keyword.trim() !== '') {
        whereClause = `WHERE (u.username LIKE $${paramIndex} OR u.fullname LIKE $${paramIndex + 1})`;
        searchParams = [`%${keyword}%`, `%${keyword}%`];
        paramIndex += 2;
    }

    const baseSql = `
        FROM users u
        LEFT JOIN user_groups  g ON u.group_id  = g.id
        LEFT JOIN branches     b ON u.branch_id  = b.id
        LEFT JOIN departments  d ON u.dept_id    = d.id
        ${whereClause}
    `;

    const totalResult = await db.query(`SELECT COUNT(*) AS recordsTotal FROM users u`);
    const recordsTotal = Number(totalResult.rows[0].recordstotal);

    const filteredResult = await db.query(
        `SELECT COUNT(*) AS recordsFiltered ${baseSql}`,
        searchParams
    );
    const recordsFiltered = Number(filteredResult.rows[0].recordsfiltered);

    const dataParams = [...searchParams, length, start];
    const dataResult = await db.query(
        `SELECT u.id, u.username, u.fullname, u.force_logout, u.expires_at,
                g.group_name, b.branch_name, d.dept_name
         ${baseSql}
         ORDER BY u.id ASC
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        dataParams
    );

    return {
        total: recordsTotal,
        filtered: recordsFiltered,
        data: dataResult.rows
    };
};

/**
 * ดึงข้อมูลผู้ใช้ตาม ID
 * @param {number} id - User ID
 * @returns {Promise<Object|null>}
 */
const getUserById = async (id) => {
    const result = await db.query(`
        SELECT u.*, g.group_name, b.branch_name, d.dept_name
        FROM users u
        LEFT JOIN user_groups g ON u.group_id = g.id
        LEFT JOIN branches b ON u.branch_id = b.id
        LEFT JOIN departments d ON u.dept_id = d.id
        WHERE u.id = $1
    `, [id]);
    return result.rows.length > 0 ? result.rows[0] : null;
};

/**
 * ดึงข้อมูลผู้ใช้พร้อม Branches ที่ map ไว้
 * @param {number} id - User ID
 * @returns {Promise<{user: Object, mappedBranches: Array}>}
 */
const getUserWithBranches = async (id) => {
    const [userResult, mappedResult] = await Promise.all([
        db.query(`
            SELECT u.*, g.group_name, b.branch_name, d.dept_name
            FROM users u
            LEFT JOIN user_groups g ON u.group_id = g.id
            LEFT JOIN branches b ON u.branch_id = b.id
            LEFT JOIN departments d ON u.dept_id = d.id
            WHERE u.id = $1
        `, [id]),
        db.query('SELECT branch_id FROM user_branches WHERE user_id = $1', [id])
    ]);

    const user = userResult.rows.length > 0 ? userResult.rows[0] : null;
    const mappedBranches = mappedResult.rows.map(m => m.branch_id);

    return { user, mappedBranches };
};

/**
 * เพิ่มผู้ใช้ใหม่
 * @param {Object} userData - ข้อมูลผู้ใช้
 * @returns {Promise<number>} - ID ของผู้ใช้ที่เพิ่ม
 */
const createUser = async (userData, accessibleBranches, client) => {
    const { username, password, fullname, group_id, branch_id, dept_id, expires_at } = userData;

    const insertResult = await client.query(
        `INSERT INTO users (username, password, fullname, group_id, branch_id, dept_id, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [username, password, fullname, group_id || null, branch_id || null, dept_id || null, expires_at || null]
    );

    const newUserId = insertResult.rows[0].id;

    if (accessibleBranches && accessibleBranches.length > 0) {
        for (const b_id of accessibleBranches) {
            await client.query(
                'INSERT INTO user_branches (user_id, branch_id) VALUES ($1, $2)',
                [newUserId, b_id]
            );
        }
    }

    return newUserId;
};

/**
 * อัปเดตข้อมูลผู้ใช้
 * @param {number} id - User ID
 * @param {Object} updateData - ข้อมูลที่จะอัปเดต
 * @returns {Promise<void>}
 */
const updateUser = async (id, updateData, accessibleBranches) => {
    const { password, fullname, group_id, branch_id, dept_id, force_logout, expires_at } = updateData;

    const paramExpiresAt = (expires_at && expires_at.trim() !== '') ? expires_at : null;
    const g_id = group_id || null;
    const b_id = branch_id || null;
    const d_id = dept_id || null;

    if (password) {
        await db.query(
            `UPDATE users SET password=$1, fullname=$2, group_id=$3, branch_id=$4, dept_id=$5, force_logout=$6, expires_at=$7 WHERE id=$8`,
            [password, fullname, g_id, b_id, d_id, force_logout, paramExpiresAt, id]
        );
    } else {
        await db.query(
            `UPDATE users SET fullname=$1, group_id=$2, branch_id=$3, dept_id=$4, force_logout=$5, expires_at=$6 WHERE id=$7`,
            [fullname, g_id, b_id, d_id, force_logout, paramExpiresAt, id]
        );
    }

    await db.query('DELETE FROM user_branches WHERE user_id = $1', [id]);

    if (accessibleBranches && accessibleBranches.length > 0) {
        for (const acc_b_id of accessibleBranches) {
            await db.query(
                'INSERT INTO user_branches (user_id, branch_id) VALUES ($1, $2)',
                [id, acc_b_id]
            );
        }
    }
};

/**
 * ลบผู้ใช้
 * @param {number} id - User ID
 * @returns {Promise<void>}
 */
const deleteUser = async (id) => {
    await db.query('DELETE FROM users WHERE id = $1', [id]);
};

/**
 * ดึงข้อมูล Dropdown สำหรับฟอร์ม
 * @returns {Promise<{groups: Array, branches: Array, departments: Array}>}
 */
const getDropdownData = async () => {
    const [groupsResult, branchesResult, departmentsResult] = await Promise.all([
        db.query('SELECT id, group_name FROM user_groups ORDER BY id'),
        db.query('SELECT id, branch_code, branch_name FROM branches ORDER BY id'),
        db.query('SELECT id, dept_name FROM departments ORDER BY id')
    ]);

    return {
        groups: groupsResult.rows,
        branches: branchesResult.rows,
        departments: departmentsResult.rows
    };
};

module.exports = {
    getUsersData,
    getUserById,
    getUserWithBranches,
    createUser,
    updateUser,
    deleteUser,
    getDropdownData
};