// pipeline/utils/extractor.js
// AI-powered extractor that handles different file types and returns an array of product objects
// Expected output format: [{ nombre, categoria, marca, modelo, material, precio, stock, confianza }, ...]

import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import mammoth from 'mammoth';
import xlsx from 'xlsx';
import { extractStructuredData } from './ai.js';

/**
 * Main extraction function.
 * @param {string} filePath - absolute path to the uploaded file
 * @param {string} originalName - original filename (used to infer type)
 * @returns {Promise<Array<Object>>} array of product objects
 */
export default async function extractData(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const buffer = fs.readFileSync(filePath);
  let rawContent = "";

  console.log(`Procesando archivo: ${originalName} (${ext})`);

  try {
    switch (ext) {
      case '.pdf': {
        const data = await pdfParse(buffer);
        rawContent = data.text;
        break;
      }
      case '.doc':
      case '.docx': {
        // Use mammoth for .docx, for .doc fallback to plain text read
        if (ext === '.docx') {
          const result = await mammoth.extractRawText({ buffer });
          rawContent = result.value;
        } else {
          // .doc – treat as plain text (requires external tool for real parsing usually)
          rawContent = buffer.toString('utf8');
        }
        break;
      }
      case '.xls':
      case '.xlsx': {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        // Convert sheet to JSON to pass to AI for normalization
        const json = xlsx.utils.sheet_to_json(sheet); 
        rawContent = JSON.stringify(json, null, 2);
        break;
      }
      case '.txt':
      case '.csv': {
        rawContent = buffer.toString('utf8');
        break;
      }
      case '.png':
      case '.jpg':
      case '.jpeg':
      case '.gif': {
        // Image extraction – placeholder for OCR
        console.warn('Image extraction not implemented – returning empty list');
        return [];
      }
      default:
        throw new Error(`Unsupported file type: ${ext}`);
    }

    if (!rawContent || rawContent.trim().length === 0) {
      console.warn("Contenido vacío extraído.");
      return [];
    }

    // Limit content length to avoid token limits (simple truncation for now)
    // A production app would split into chunks.
    const maxLength = 15000; 
    if (rawContent.length > maxLength) {
      console.warn(`Contenido muy largo (${rawContent.length} chars), truncando a ${maxLength}...`);
      rawContent = rawContent.substring(0, maxLength);
    }

    console.log("Enviando contenido a la IA para extracción estructurada...");
    const extractedData = await extractStructuredData(rawContent);
    console.log(`IA extrajo ${extractedData.length} items.`);
    
    return extractedData;

  } catch (err) {
    console.error("Error en extracción:", err);
    throw err;
  }
}
