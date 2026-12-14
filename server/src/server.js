// Entry point: connect to the database, then start listening for requests.
const env = require('./config/environment');
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB(env.MONGODB_URI);
    app.listen(env.PORT, () =>
      console.log(`SkillLoop API running on http://localhost:${env.PORT}`),
    );
  } catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  }
}

start();
