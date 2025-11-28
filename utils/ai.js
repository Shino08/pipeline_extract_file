// pipeline/utils/ai.js
// Utility to interact with OpenRouter AI API

import axios from 'axios';
import config from '../config.js';

export async function callAI(prompt, systemPrompt = "Eres un asistente útil.") {
  if (!config.ai.apiKey) {
    throw new Error("OpenRouter API Key no configurada. Asegúrate de tener OPENROUTER_API_KEY en tus variables de entorno o en ~/.commitconfig.json");
  }

  try {
    const response = await axios.post(
      config.ai.apiUrl,
      {
        model: config.ai.model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.1 // Low temperature for more deterministic extraction
      },
      {
        headers: {
          "Authorization": `Bearer ${config.ai.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://github.com/commitghiranai", // Placeholder
          "X-Title": "Pipeline AI Extraction"
        },
        timeout: 60000 // 60 seconds timeout for potentially long documents
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error("Error en la API de AI:", error.response?.data || error.message);
    throw new Error("Falló la llamada a la IA: " + (error.response?.data?.error?.message || error.message));
  }
}

export async function extractStructuredData(text) {
  const systemPrompt = `Eres un experto en extracción de datos estructurados. Tu tarea es analizar texto desordenado de facturas, inventarios o listas de productos y extraer información en formato JSON.
  
  El formato de salida DEBE ser un arreglo de objetos JSON, donde cada objeto tenga las siguientes propiedades:
  - nombre (string)
  - categoria (string)
  - marca (string)
  - modelo (string)
  - material (string)
  - precio (number)
  - stock (number)
  - confianza (number, un valor entre 0 y 100 que indica qué tan seguro estás de esta extracción)

  Si algún campo no se encuentra, usa null o 0 para números.
  Responde ÚNICAMENTE con el JSON válido, sin bloques de código markdown ni texto adicional.`;

  const prompt = `Analiza el siguiente texto y extrae los productos:\n\n${text}`;

  const response = await callAI(prompt, systemPrompt);
  
  // Clean up response if it contains markdown code blocks
  let cleanJson = response.replace(/```json/g, '').replace(/```/g, '').trim();
  
  try {
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error("Error parsing AI response as JSON:", response);
    throw new Error("La IA no devolvió un JSON válido.");
  }
}
