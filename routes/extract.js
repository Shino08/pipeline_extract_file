// pipeline/routes/extract.js
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import extractData from '../utils/extractor.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- CAMBIO IMPORTANTE: Configuración de Storage ---
// Esto reemplaza a "const upload = multer({ dest: ... })"
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads');
    
    // Verificamos si la carpeta existe, si no, la creamos
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // 1. Extraemos la extensión del archivo original (ej: .pdf, .png)
    const ext = path.extname(file.originalname);
    
    // 2. Generamos un nombre único para evitar colisiones
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    
    // 3. Unimos todo: nombre-random + extensión
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ storage: storage });

// POST /api/extract
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Ahora filePath ya incluye la extensión correcta
    const filePath = req.file.path;
    const originalName = req.file.originalname;
    
    console.log(`✅ Archivo guardado correctamente: ${req.file.filename}`);

    // Extract data using AI
    const extractedData = await extractData(filePath, originalName);
    
    // Cleanup: He dejado esto comentado como pediste para que NO se borren
    // try {
    //   fs.unlinkSync(filePath);
    // } catch (e) {
    //   console.warn("No se pudo eliminar el archivo temporal:", e.message);
    // }

    res.json({ 
      message: 'Extracción completada. Por favor valide los datos.', 
      data: extractedData,
      savedFile: req.file.filename // Devuelve el nombre del archivo guardado
    });

  } catch (err) {
    console.error('Extraction error:', err);
    res.status(500).json({ error: 'Error durante la extracción: ' + err.message });
  }
});

export default router;