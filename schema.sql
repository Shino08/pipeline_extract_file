CREATE DATABASE IF NOT EXISTS pipeline_db;
USE pipeline_db;

CREATE TABLE IF NOT EXISTS productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(255),
  categoria VARCHAR(255),
  marca VARCHAR(255),
  modelo VARCHAR(255),
  material VARCHAR(255),
  precio DECIMAL(10,2),
  stock INT,
  confianza DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
