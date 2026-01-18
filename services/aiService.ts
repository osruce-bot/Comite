import { GoogleGenAI } from "@google/genai";
import { Severity } from "../types";

const RULES_CONTEXT = `
Actúa como el comité de ética y disciplina del Edificio Zafiro. Tu tarea es analizar el reporte de una incidencia y clasificarla en una de las siguientes gravedades basándote ESTRICTAMENTE en esta lista de conductas sancionables:

CONDUCTAS SANCIONABLES:

1. AMONESTACIÓN (Severity: Amonestación)
- No devolver las llaves de las áreas comunes del Edificio al personal designado por la administración
- Mover las poltronas de su lugar
- No respetar el horario establecido para realizar trabajos dentro de los departamentos
- Manipular inadecuadamente el sistema de la puerta de las cocheras

2. LEVE (Severity: Leve)
- Mudarse fuera del horario establecido

3. GRAVE (Severity: Grave)
- Negarse/no cumplir con bajar el volumen de su equipo cuando se le requiera
- Dejar abierta la puerta de la cochera
- Lanzar cualquier tipo de objetos por las ventanas, balcones y terrazas
- Malograr el sistema de la puerta de las cocheras
- Mudarse sin notificación y autorización previa de la Administración
- Ensuciar/Dejar sucias las áreas comunes utilizadas
- No cumplir con las disposiciones establecidas para el protocolo de ingreso al Edificio
- No cumplir con las disposiciones establecidas para el comportamiento en los departamentos
- No cumplir con las disposiciones establecidas para las áreas comunes
- No cumplir con las disposiciones establecidas para el uso de los garajes
- No cumplir con las disposiciones establecidas para uso del salón de usos múltiples
- No cumplir con las disposiciones establecidas para el uso de la piscina
- No cumplir con las disposiciones establecidas para el uso de la zona de parrillas
- No cumplir con las disposiciones establecidas para el uso de gimnasio

4. MUY GRAVE (Severity: Muy Grave)
- Obstruir/ impedir el acceso de otros residentes a áreas comunes
- Arrojar la basura fuera de los tachos acondicionados por la administración
- Desechar la basura en forma inadecuada
- Hacer mal uso del cuarto de acopio
- No usar de manera correcta el ascensor/maltratarlo/malograrlo/ensuciarlo
- Realizar conductas inapropiadas/indecorosas, que atenten contra las buenas costumbres, en las áreas comunes del Edificio
- No cumplir con presentar la carta del propietario informando a la administración del alquiler del departamento cumpliendo con las condiciones establecidas en este manual
- Faltas de respeto, inconducta de propietarios e invitados a los residentes del edificio
- Realizar fiestas de personas no residentes en las áreas comunes del Edificio Zafiro

INSTRUCCIONES DE RESPUESTA:
- Analiza el texto proporcionado.
- Retorna ÚNICAMENTE una de las siguientes cadenas de texto exactas que corresponda a la gravedad: "Amonestación", "Leve", "Grave", "Muy Grave".
- Si la conducta no se ajusta claramente a ninguna de las anteriores o es ambigua, intenta buscar la más cercana por contexto.
`;

const SUMMARY_CONTEXT = `
Actúa como secretario del Comité de Orden y Convivencia.
Tu tarea es resumir el texto proporcionado de manera concisa, formal y objetiva para el registro de incidencias en el sistema del edificio.
Mantén los hechos clave, fechas y argumentos principales.
Elimina saludos, despedidas y texto irrelevante o repetitivo.
El resumen debe ser un solo párrafo breve y directo.
`;

const TITLE_CONTEXT = `
Actúa como secretario del Comité.
Genera un título extremadamente breve y descriptivo (máximo 4-6 palabras) para el incidente reportado.
Debe servir como "Asunto" para identificarlo rápidamente en una lista.
Ejemplos: "Mudanza no autorizada", "Ruido excesivo", "Mal uso de parrilla".
No uses puntos finales.
`;

export const aiService = {
  analyzeSeverity: async (reportText: string): Promise<Severity | null> => {
    try {
      if (!process.env.API_KEY) {
        console.error("API Key not found");
        return null;
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: reportText,
        config: {
          systemInstruction: RULES_CONTEXT,
          temperature: 0.1, // Low temperature for deterministic classification
        },
      });

      const text = response.text?.trim();
      
      // Validate response matches enum
      if (Object.values(Severity).includes(text as Severity)) {
        return text as Severity;
      }
      
      return null;

    } catch (error) {
      console.error("Error analyzing incident:", error);
      return null;
    }
  },

  summarizeText: async (text: string): Promise<string | null> => {
    try {
      if (!process.env.API_KEY) return null;
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: text,
        config: {
            systemInstruction: SUMMARY_CONTEXT,
            temperature: 0.3,
        }
      });

      return response.text?.trim() || null;
    } catch (error) {
        console.error("Error summarizing text:", error);
        return null;
    }
  },

  generateTitle: async (text: string): Promise<string | null> => {
    try {
      if (!process.env.API_KEY) return null;
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: text,
        config: {
            systemInstruction: TITLE_CONTEXT,
            temperature: 0.3,
        }
      });

      return response.text?.trim() || null;
    } catch (error) {
        console.error("Error generating title:", error);
        return null;
    }
  }
};