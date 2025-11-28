// pipeline/routes/extract.js
// Route to handle file upload and AI extraction ONLY (Does not save to DB)

import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import extractData from '../utils/extractor.js';

const router = express.Router();

// Configure multer storage (temporary folder)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const upload = multer({ dest: path.join(__dirname, '../../', 'uploads') });

// POST /api/extract
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const filePath = req.file.path;
    const originalName = req.file.originalname;
    
    console.log(`Recibido archivo para extracción: ${originalName}`);

    // Extract data using AI
    const extractedData = await extractData(filePath, originalName);
    
    // Cleanup uploaded file immediately after extraction
    try {
      fs.unlinkSync(filePath);
    } catch (e) {
      console.warn("No se pudo eliminar el archivo temporal:", e.message);
    }

    // Return data to frontend for validation (DO NOT SAVE YET)
    res.json({ 
      message: 'Extracción completada. Por favor valide los datos.', 
      data: extractedData 
    });

  } catch (err) {
    console.error('Extraction error:', err);
    res.status(500).json({ error: 'Error durante la extracción: ' + err.message });
  }
});

export default router;
