const db = require('../config/dbpg');

const getAllBranches = async () => {
    const result = await db.query(`SELECT * FROM branches WHERE is_active = TRUE ORDER BY id DESC`);
    return result.rows;
};

const getBranchByCode = async (branch_code) => {
    const result = await db.query('SELECT id FROM branches WHERE branch_code = $1', [branch_code]);
    return result.rows.length > 0 ? result.rows[0] : null;
};

const createBranch = async (data) => {
    const { branch_code, branch_name, contact_number, address, api_url } = data;
    const result = await db.query(`
        INSERT INTO branches (branch_code, branch_name, contact_number, address, api_url, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id
    `, [branch_code, branch_name, contact_number, address, api_url]);
    return result.rows[0].id;
};

const updateBranch = async (id, data) => {
    const { branch_code, branch_name, contact_number, address, api_url } = data;
    await db.query(`
        UPDATE branches
        SET branch_code = $1, branch_name = $2, contact_number = $3, address = $4, api_url = $5, updated_at = CURRENT_TIMESTAMP
        WHERE id = $6
    `, [branch_code, branch_name, contact_number, address, api_url, id]);
};

const deleteBranch = async (id) => {
    await db.query('UPDATE branches SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [id]);
};

module.exports = {
    getAllBranches,
    getBranchByCode,
    createBranch,
    updateBranch,
    deleteBranch
};
