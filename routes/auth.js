const express = require('express');
const { User } = require('../models');

const router = express.Router();

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Авторизация пользователя по логину
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - login
 *             properties:
 *               login:
 *                 type: string
 *                 example: "ivanov"
 *     responses:
 *       200:
 *         description: Успешный вход
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 login:
 *                   type: string
 *                   example: "ivanov"
 *                 fullName:
 *                   type: string
 *                   example: "Иван Иванов"
 *                 role:
 *                   type: string
 *                   example: "user"
 *       400:
 *         description: Не передан login
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Необходимо передать login"
 *       404:
 *         description: Пользователь не найден
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Пользователь не найден"
 *       500:
 *         description: Внутренняя ошибка сервера
 */
router.post('/login', async (req, res) => {
    try {
        const { login } = req.body;
        if (!login) {
            return res.status(400).json({ message: 'Необходимо передать login' });
        }

        const user = await User.findOne({ where: { login } });
        if (!user) {
            return res.status(404).json({ message: 'Пользователь не найден' });
        }

        res.json({
            id: user.id,
            login: user.login,
            fullName: user.fullName,
            role: user.role,
        });
    } catch (error) {
        res.status(500).json({ message: 'Ошибка при входе', error: error.message });
    }
});

module.exports = router;
