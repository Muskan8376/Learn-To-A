require('dotenv').config();

const http = require('http');
const app = require('./app');
const { connectDB, sequelize } = require('./config/database');
const { initializeSocket } = require('./config/socket');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // 1. Connect to MySQL
  await connectDB();

  // 2. Sync all Sequelize models with the database
  const models = require('./models');
  await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
  console.log('✅  All MySQL tables synced successfully.');

  // 3. Create HTTP server and attach Socket.IO
  const httpServer = http.createServer(app);
  const io = initializeSocket(httpServer);

  // Make io accessible from routes if needed
  app.set('io', io);

  // 4. Start server (bind 0.0.0.0 for AWS EC2/Docker/ALB)
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀  Lecture-to-A server running on http://localhost:${PORT}`);
    console.log(`💬  Socket.IO ready for real-time chat`);
    console.log(`📦  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️   Database:    ${process.env.DB_NAME}`);
    console.log('─'.repeat(50));
  });

  // Graceful Shutdown
  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    io.close();
    httpServer.close(async () => {
      await sequelize.close();
      console.log('✅  MySQL connection closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((err) => {
  console.error('❌  Failed to start server:', err);
  process.exit(1);
});
