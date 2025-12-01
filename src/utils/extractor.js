import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import { extractStructuredData } from './ai.js';

const require = createRequire(import.meta.url);

// Importar librerías
const pdfParseModule = require('pdf-parse');
// pdf-parse exporta: { default: function }
const pdfParse = typeof pdfParseModule === 'function' 
  ? pdfParseModule 
  : pdfParseModule.default;

const mammoth = require('mammoth');
const xlsx = require('xlsx');
const Tesseract = require('tesseract.js');

/**
 * Main extraction function.
 */
export default async function extractData(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const buffer = fs.readFileSync(filePath);
  let rawContent = "";

  console.log(`Procesando archivo: ${originalName} (${ext})`);

  try {
    switch (ext) {
      case '.pdf': {
        // Verificar que pdfParse sea una función
        if (typeof pdfParse !== 'function') {
          console.error("DEBUG - pdfParse tipo:", typeof pdfParse);
          console.error("DEBUG - pdfParse contenido:", Object.keys(pdfParseModule));
          throw new Error(`pdf-parse no es una función. Tipo: ${typeof pdfParse}`);
        }

        const data = await pdfParse(buffer);
        rawContent = data.text || '';
        console.log(`✅ PDF parseado: ${rawContent.length} caracteres extraídos`);
        break;
      }

      case '.doc':
      case '.docx': {
        if (ext === '.docx') {
          const result = await mammoth.extractRawText({ buffer });
          rawContent = result.value;
          console.log(`✅ DOCX parseado: ${rawContent.length} caracteres extraídos`);
        } else {
          rawContent = buffer.toString('utf8', 0, Math.min(buffer.length, 10000));
          console.log(`✅ DOC parseado (legacy): ${rawContent.length} caracteres extraídos`);
        }
        break;
      }

      case '.xls':
      case '.xlsx': {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        const json = xlsx.utils.sheet_to_json(sheet);
        rawContent = JSON.stringify(json, null, 2);
        console.log(`✅ XLSX parseado: ${json.length} filas extraídas`);
        break;
      }

      case '.txt':
      case '.csv': {
        rawContent = buffer.toString('utf8');
        console.log(`✅ Texto parseado: ${rawContent.length} caracteres extraídos`);
        break;
      }

      case '.png':
      case '.jpg':
      case '.jpeg':
      case '.gif':
      case '.bmp':
      case '.webp': {
        console.log("🔍 Iniciando OCR para imagen...");
        try {
          const { data: { text } } = await Tesseract.recognize(
            filePath,
            'spa'
          );
          rawContent = text;
          console.log(`✅ OCR completado: ${rawContent.length} caracteres extraídos`);
        } catch (ocrError) {
          console.error("❌ Error en OCR:", ocrError.message);
          throw new Error("Falló el procesamiento de la imagen con OCR.");
        }
        break;
      }

      default:
        throw new Error(`❌ Tipo de archivo no soportado: ${ext}`);
    }

    if (!rawContent || rawContent.trim().length === 0) {
      console.warn("⚠️ Contenido vacío extraído del archivo.");
      return [];
    }

    const maxLength = 15000;
    if (rawContent.length > maxLength) {
      console.warn(`⚠️ Contenido muy largo (${rawContent.length} chars), truncando a ${maxLength}...`);
      rawContent = rawContent.substring(0, maxLength);
    }

    console.log("📤 Enviando contenido a la IA para extracción estructurada...");
    const extractedData = await extractStructuredData(rawContent);
    console.log(`✅ IA extrajo ${extractedData.length} productos.`);
    
    return extractedData;

  } catch (err) {
    console.error("❌ Error en extracción:", err.message);
    throw err;
  }
}
