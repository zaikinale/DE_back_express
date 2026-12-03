const express = require('express');
const { Op } = require('sequelize');
const { Product, Category } = require('../models');
const {
  calcDiscountFields,
  getRecentOrderedProductIds,
  getProductDiscount,
} = require('../utils/discount');

const router = express.Router();

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Список товаров с категорией, поиском, фильтрацией и сортировкой
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         required: false
 *         description: Поиск по названию и описанию без учёта регистра (Op.iLike)
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         required: false
 *         description: Фильтр по ID категории
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [price_asc, price_desc]
 *         required: false
 *         description: Сортировка по цене
 *     responses:
 *       200:
 *         description: Список товаров с категорией, скидкой (25 или 0) и итоговой ценой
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
 *                     example: "Кроссовки беговые AirRun"
 *                   description:
 *                     type: string
 *                     example: "Лёгкие беговые кроссовки с амортизирующей подошвой."
 *                   price:
 *                     type: number
 *                     example: 5600
 *                   stock:
 *                     type: integer
 *                     example: 12
 *                   image:
 *                     type: string
 *                     nullable: true
 *                     example: "/images/airrun.png"
 *                   categoryId:
 *                     type: integer
 *                     example: 1
 *                   discountPercent:
 *                     type: integer
 *                     enum: [0, 25]
 *                     example: 25
 *                   finalPrice:
 *                     type: number
 *                     example: 4200
 *                   category:
 *                     type: object
 *                     nullable: true
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       name:
 *                         type: string
 *                         example: "Кроссовки"
 *       400:
 *         description: Некорректный categoryId
 *       500:
 *         description: Ошибка получения товаров
 */
router.get('/', async (req, res) => {
  try {
    const { search, categoryId, sort } = req.query;
    const where = {};

    if (search && search.trim()) {
      const pattern = `%${search.trim()}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: pattern } },
        { description: { [Op.iLike]: pattern } },
      ];
    }

    if (categoryId) {
      const parsedCategoryId = Number(categoryId);
      if (!Number.isInteger(parsedCategoryId)) {
        return res.status(400).json({ message: 'Некорректный categoryId' });
      }
      where.categoryId = parsedCategoryId;
    }

    const order = [];
    if (sort === 'price_asc') {
      order.push(['price', 'ASC']);
    } else if (sort === 'price_desc') {
      order.push(['price', 'DESC']);
    } else {
      order.push(['id', 'ASC']);
    }

    const products = await Product.findAll({
      where,
      include: [{ model: Category, as: 'category' }],
      order,
    });

    const recentIds = await getRecentOrderedProductIds(products.map((p) => p.id));

    const result = products.map((product) => {
      const plain = product.toJSON();
      const { discountPercent, finalPrice } = calcDiscountFields(
        plain.price,
        recentIds.has(plain.id)
      );
      return {
        ...plain,
        discountPercent,
        finalPrice,
      };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения товаров', error: error.message });
  }
});

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Получить один товар по ID
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID товара
 *     responses:
 *       200:
 *         description: Товар с категорией, скидкой (25 или 0) и итоговой ценой
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 name:
 *                   type: string
 *                   example: "Кроссовки беговые AirRun"
 *                 description:
 *                   type: string
 *                   example: "Лёгкие беговые кроссовки с амортизирующей подошвой."
 *                 price:
 *                   type: number
 *                   example: 5600
 *                 stock:
 *                   type: integer
 *                   example: 12
 *                 image:
 *                   type: string
 *                   nullable: true
 *                   example: "/images/airrun.png"
 *                 categoryId:
 *                   type: integer
 *                   example: 1
 *                 discountPercent:
 *                   type: integer
 *                   enum: [0, 25]
 *                   example: 25
 *                 finalPrice:
 *                   type: number
 *                   example: 4200
 *                 category:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: "Кроссовки"
 *       404:
 *         description: Товар не найден
 *       500:
 *         description: Ошибка получения товара
 */
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: Category, as: 'category' }],
    });

    if (!product) {
      return res.status(404).json({ message: 'Товар не найден' });
    }

    const plain = product.toJSON();
    const { discountPercent, finalPrice } = await getProductDiscount(plain.id, plain.price);

    res.json({
      ...plain,
      discountPercent,
      finalPrice,
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения товара', error: error.message });
  }
});

module.exports = router;