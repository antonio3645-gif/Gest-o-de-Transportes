
import { GoogleGenAI, Type } from "@google/genai";
import { TripEntry } from "../types";

export const analyzeFleetPerformance = async (trips: TripEntry[]): Promise<string> => {
  if (trips.length === 0) return "Adicione algumas viagens para obter insights da IA.";

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  const summaryData = trips.slice(-10).map(t => ({
    placa: t.placa,
    frete: t.frete,
    saldo: t.saldo,
    custoCombustivel: t.combustivel,
    kmPercorrido: t.kmFinal - t.kmInicio
  }));

  const prompt = `
    Como um analista de logística sênior, analise os seguintes dados de viagens recentes de caminhão:
    ${JSON.stringify(summaryData, null, 2)}

    Forneça um resumo executivo rápido (máximo 150 palavras) focando em:
    1. Qual placa está sendo mais lucrativa.
    2. Identificação de custos excessivos de combustível ou despesas.
    3. Sugestão prática para melhorar o saldo final.
    Use um tom profissional e direto.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.8,
      }
    });
    return response.text || "Não foi possível gerar a análise no momento.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Erro ao processar análise de IA.";
  }
};

export const calculateRouteDistance = async (origem: string, destino: string): Promise<{ distanceKm: number, mapsUrl?: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Qual é a distância exata de condução em quilômetros entre ${origem} e ${destino}? Retorne apenas o número da quilometragem. Se houver um link de mapa, forneça-o.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
      },
    });

    const text = response.text || "";
    // Extract the first number found in the response text
    const distanceMatch = text.match(/(\d+([.,]\d+)?)/);
    const distanceKm = distanceMatch ? parseFloat(distanceMatch[0].replace(',', '.')) : 0;
    
    // Extract maps URL from grounding chunks
    const mapsUrl = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.find(chunk => chunk.maps?.uri)?.maps?.uri;

    return { 
      distanceKm, 
      mapsUrl 
    };
  } catch (error) {
    console.error("Error calculating distance:", error);
    throw error;
  }
};
