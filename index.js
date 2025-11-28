// pipeline/index.js
// Express server that provides endpoints for file upload, data extraction, storage in MySQL, and PDF generation.

import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import extractRouter from './routes/extract.js';
import productsRouter from './routes/products.js';
import generatePdfRouter from './routes/generatePdf.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '10mb' })); // Increased limit for large JSON payloads

// Simple health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Protected routes


// 1. Extraction Step (Upload -> AI -> JSON)
app.use('/api/extract', extractRouter);

// 2. Save Step (Validated JSON -> MySQL)
app.use('/api/products', productsRouter);

// 3. Report Step (MySQL -> PDF)
app.use('/api/generate-pdf', generatePdfRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Pipeline server listening on http://localhost:${PORT}`);
  console.log(`   - POST /api/extract      (Upload & Extract)`);
  console.log(`   - POST /api/products     (Save Validated Data)`);
  console.log(`   - GET  /api/generate-pdf (Download Report)`);
});
