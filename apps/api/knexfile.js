require('dotenv').config({ path: process.env.ENV_FILE || require('node:path').resolve(__dirname, '../../.env') });
const { createKnexEnvironments, parseEnvironment } = require('./src/config/environment');
module.exports = createKnexEnvironments(parseEnvironment(process.env, 'migration'), 'migration');
