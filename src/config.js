// pipeline/config.js
// Central configuration for the pipeline module

import path from 'path';
import fs from 'fs';
import os from 'os';
import dotenv from 'dotenv';

dotenv.config();

const ENV_VAR_NAME = "OPENROUTER_API_KEY";
const CONFIG_PATH = path.join(os.homedir(), ".commitconfig.json");

function loadApiKeyFromJson() {
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
      return config[ENV_VAR_NAME];
    } catch {
      return null;
    }
  }
  return null;
}

const openRouterApiKey = process.env[ENV_VAR_NAME] || loadApiKeyFromJson();

export default {
  // JWT secret – in production use env variable
  jwtSecret: process.env.JWT_SECRET || 'supersecretkey',

  // MySQL connection settings – replace with real credentials
  db: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pipeline_db',
    // optional: port
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 3306,
  },

  // Directory to store uploaded files temporarily
  uploadDir: 'uploads',

  // AI Configuration
  ai: {
    apiKey: openRouterApiKey,
    model: "openai/gpt-oss-20b:free", // Using the same model as the CLI tool
    apiUrl: "https://openrouter.ai/api/v1/chat/completions"
  }
};
