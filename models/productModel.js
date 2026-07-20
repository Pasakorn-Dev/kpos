const db = require('../config/dbpg');

const getProductsData = async (start, length, keyword) => {
    let whereClause = '';
    const searchParams = [];

    if (keyword && keyword.trim() !== '') {
        whereClause = `WHERE p.name LIKE $1 OR p.barcode LIKE $1 OR c.name LIKE $1`;
        searchParams.push(`%${keyword}%`);
    }

    const baseSql = `FROM products p
                     LEFT JOIN categories c ON p.category_id = c.id
                     LEFT JOIN units u ON p.unit_id = u.id
                     ${whereClause}`;

    const totalResult = await db.query(`SELECT COUNT(*) AS recordsTotal FROM products`);
    const recordsTotal = Number(totalResult.rows[0].recordstotal);

    const filteredResult = await db.query(`SELECT COUNT(*) AS recordsFiltered ${baseSql}`, searchParams);
    const recordsFiltered = Number(filteredResult.rows[0].recordsfiltered);

    const dataParams = [...searchParams, length, start];
    const dataResult = await db.query(
        `SELECT p.*, c.name as category_name, u.name as unit_name
         ${baseSql}
         ORDER BY p.id DESC
         LIMIT $${searchParams.length + 1} OFFSET $${searchParams.length + 2}`,
        dataParams
    );

    return { total: recordsTotal, filtered: recordsFiltered, data: dataResult.rows };
};

const createProduct = async (data) => {
    const { name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description } = data;
    const result = await db.query(
        `INSERT INTO products (name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING id`,
        [name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description]
    );
    return result.rows[0].id;
};

const getProductById = async (id) => {
    const result = await db.query(
        `SELECT p.*, c.name as category_name, u.name as unit_name
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN units u ON p.unit_id = u.id
         WHERE p.id = $1`,
        [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
};

const updateProduct = async (id, data) => {
    const { name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description } = data;
    await db.query(
        `UPDATE products
         SET name = $1, barcode = $2, category_id = $3, unit_id = $4,
             cost_price = $5, selling_price = $6, min_stock = $7, description = $8, updated_at = CURRENT_TIMESTAMP
         WHERE id = $9`,
        [name, barcode, category_id, unit_id, cost_price, selling_price, min_stock, description, id]
    );
};

const hasStockMovements = async (id) => {
    const result = await db.query('SELECT COUNT(*) AS count FROM stock_movements WHERE product_id = $1', [id]);
    return Number(result.rows[0].count) > 0;
};

const deleteProduct = async (id) => {
    await db.query('DELETE FROM products WHERE id = $1', [id]);
};

const getCategories = async () => {
    const result = await db.query('SELECT id, name FROM categories ORDER BY name');
    return result.rows;
};

const getUnits = async () => {
    const result = await db.query('SELECT id, name FROM units ORDER BY name');
    return result.rows;
};

module.exports = {
    getProductsData,
    createProduct,
    getProductById,
    updateProduct,
    hasStockMovements,
    deleteProduct,
    getCategories,
    getUnits
};
