const express = require('express');
const { Category } = require('../models');

const router = express.Router();

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: Получить список всех категорий
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: Список категорий, отсортированный по ID
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     example: 1
 *                   name:
 *                     type: string
 *                     example: "Электроника"
 *       500:
 *         description: Ошибка сервера при получении категорий
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Ошибка получения категорий"
 */
router.get('/', async (req, res) => {
    try {
        const categories = await Category.findAll({ order: [['id', 'ASC']] });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Ошибка получения категорий', error: error.message });
    } 
});

module.exports = router;
