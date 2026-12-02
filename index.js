const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const cors = require('cors');
require('dotenv').config();

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Необработанная ошибка промиса:', reason);
});

const { sequelize } = require('./models');
const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/categories');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'My Express API',
      version: '1.0.0',
    },
    servers: [
      {
        url: `http://localhost:${PORT}/api`,
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use((req, res) => {
  res.status(404).json({ message: 'Маршрут не найден' });
});

async function start() {
  try {
    console.log('⏳ Шаг 1: Попытка подключения к базе данных...');
    await sequelize.authenticate();
    console.log('✅ Шаг 1: Подключение к БД успешно.');

    console.log('⏳ Шаг 2: Синхронизация моделей (sequelize.sync)...');
    await sequelize.sync(); 
    console.log('✅ Шаг 2: Синхронизация завершена.');

    console.log(`⏳ Шаг 3: Запуск сервера на порту ${PORT}...`);
    app.listen(PORT, () => {
      console.log(`🚀 Сервер успешно запущен: http://localhost:${PORT}`);
      console.log(`📄 Swagger UI доступен по адресу: http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error('❌ КРИТИЧЕСКАЯ ОШИБКА ПРИ ЗАПУСКЕ:');
    console.error(error.message);
    console.error(error);
    console.log('⚠️ Процесс остановлен. Изучите ошибку выше.');
  }
}

start();
