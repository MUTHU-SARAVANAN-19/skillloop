// Builds the Express app. It does not start the server (server.js does that),
// so tests can import the app and send requests to it directly.
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const env = require('./config/environment');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const authRoutes = require('./modules/auth/auth.routes');
const walletRoutes = require('./modules/wallet/wallet.routes');
const usersRoutes = require('./modules/users/users.routes');
const { skillsRouter, userSkillsRouter } = require('./modules/skills/skills.routes');
const exchangeRoutes = require('./modules/exchange/exchange.routes');
const { helpRequestsRouter, helpOffersRouter } = require('./modules/help/help.routes');
const {
  challengesRouter,
  applicationsRouter,
  teamsRouter,
  tasksRouter,
} = require('./modules/challenges/challenges.routes');
const matchingRoutes = require('./modules/matching/matching.routes');
const {
  postsRouter,
  commentsRouter,
  reportsRouter,
  notificationsRouter,
} = require('./modules/community/community.routes');
const adminRoutes = require('./modules/admin/admin.routes');

const app = express();

// Behind Render's proxy, trust it so secure cookies and rate limiting see the real client.
if (env.isProduction) app.set('trust proxy', 1);

app.use(helmet()); // safe HTTP headers
app.use(cors({ origin: env.CLIENT_ORIGIN.split(','), credentials: true })); // allow our client only
app.use(express.json({ limit: '100kb' })); // parse JSON bodies
app.use(cookieParser()); // read cookies into req.cookies
if (!env.isTest) app.use(morgan('dev')); // log each request in the terminal

// Health check: is the API up and connected to the database?
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    message: dbConnected ? 'API is running' : 'Database is not connected',
    data: { database: dbConnected ? 'connected' : 'disconnected' },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/skills', skillsRouter);
app.use('/api/user-skills', userSkillsRouter);
app.use('/api/exchanges', exchangeRoutes);
app.use('/api/help-requests', helpRequestsRouter);
app.use('/api/help-offers', helpOffersRouter);
app.use('/api/challenges', challengesRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/matches', matchingRoutes);
app.use('/api/posts', postsRouter);
app.use('/api/comments', commentsRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
