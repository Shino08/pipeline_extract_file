// pipeline/routes/products.js
// Route to save validated products to the database

import express from 'express';
import pool from '../db.js';

const router = express.Router();

// POST /api/products
// Receives an array of validated product objects
router.post('/', async (req, res) => {
  try {
    const products = req.body.products; // Expecting { products: [...] }

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: 'Se requiere un arreglo de productos válido.' });
    }

    console.log(`Guardando ${products.length} productos validados...`);

    const insertPromises = products.map(item => {
      // Ensure values are safe (basic check, parameterized query handles SQL injection)
      const { nombre, categoria, marca, modelo, material, precio, stock, confianza } = item;
      
      return pool.execute(
        `INSERT INTO productos (nombre, categoria, marca, modelo, material, precio, stock, confianza) VALUES (?,?,?,?,?,?,?,?)`,
        [
          nombre || 'Sin Nombre', 
          categoria || null, 
          marca || null, 
          modelo || null, 
          material || null, 
          precio || 0, 
          stock || 0, 
          confianza || 0
        ]
      );
    });

    await Promise.all(insertPromises);

    res.json({ message: 'Productos guardados exitosamente', count: products.length });

  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ error: 'Error al guardar en base de datos: ' + err.message });
  }
});

export default router;
