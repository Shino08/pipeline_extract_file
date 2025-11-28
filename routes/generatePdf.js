// pipeline/routes/generatePdf.js
// Route to generate a PDF report from stored product data using HTML templates

import express from 'express';
import puppeteer from 'puppeteer';
import ejs from 'ejs';
import path from 'path';
import { fileURLToPath } from 'url';
import  pool  from '../db.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// GET /api/generate-pdf
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos ORDER BY created_at DESC');
    if (!rows.length) {
      return res.status(404).json({ error: 'No hay productos para generar el PDF' });
    }

    // Path to the EJS template
    const templatePath = path.join(__dirname, '../templates/report.ejs');

    // Render HTML with EJS
    const html = await ejs.renderFile(templatePath, { products: rows });

    // Launch Puppeteer to generate PDF
    // Note: In production (Docker/Cloud), you might need args like '--no-sandbox'
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    
    // Set content and wait for load
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        bottom: '20px',
        left: '20px',
        right: '20px'
      }
    });

    await browser.close();

    // Send PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="reporte_productos.pdf"');
    res.send(pdfBuffer);

  } catch (err) {
    console.error('Error generating PDF:', err);
    res.status(500).json({ error: 'Error interno al generar PDF: ' + err.message });
  }
});

export default router;
