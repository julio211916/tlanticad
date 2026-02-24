import { GoogleGenAI } from "@google/genai";

// Initialize Gemini Client
// The API key must be obtained exclusively from the environment variable process.env.API_KEY.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzeSceneImage = async (base64Image: string, prompt: string) => {
  if (!process.env.API_KEY) {
    console.error("API Key is missing.");
    return "API Key is missing. Please configure process.env.API_KEY.";
  }

  try {
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg);base64,/, "");
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Optimized for image analysis
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64
            }
          },
          {
            text: `You are an expert 3D CAD assistant. Analyze this screenshot of a 3D modeling viewport. 
            Identify the geometry, potential anatomical features (if teeth/medical), or mechanical parts. 
            Provide a concise technical summary and suggestions for the user. ${prompt}`
          }
        ]
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return "Error analyzing scene. Please check your network connection and API key.";
  }
};

export const generateMeshCommand = async (userPrompt: string) => {
  if (!process.env.API_KEY) {
    console.error("API Key is missing.");
    return null;
  }

  try {
    // Explicitly using the object structure for contents
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [{
          text: `You are a helper for a 3D CAD application. The user wants to perform an operation.
          Translate their natural language request into a JSON command.
          
          Available operations:
          - SUBDIVIDE (smooth the mesh)
          - DECIMATE (reduce polygon count)
          - FLATTEN (flatten selected area)
          - ROTATE (rotate object, include axis X/Y/Z and degrees)
          
          User Request: "${userPrompt}"
          
          Return ONLY JSON. Do not include markdown formatting. Example: {"operation": "SUBDIVIDE", "intensity": 0.5}`
        }]
      },
      config: {
        responseMimeType: "application/json"
      }
    });
    
    let text = response.text || "";
    // Clean up potential markdown if the model ignores the config
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini Text Error:", error);
    return null;
  }
};