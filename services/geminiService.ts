import { GoogleGenAI, Type } from "@google/genai";
import * as FileSystem from 'expo-file-system';
import { DocumentMetadata, Point } from "../types";

// Ensure your API Key is set in your environment variables or passed securely
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getBase64 = async (uri: string): Promise<string> => {
  // Check if it's already base64
  if (uri.startsWith('data:image')) {
    return uri.split(',')[1];
  }
  // Read file from storage
  return await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
};

export const analyzeDocument = async (imageUri: string): Promise<DocumentMetadata> => {
  try {
    const base64Data = await getBase64(imageUri);

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: 'image/jpeg', 
            },
          },
          {
            text: 'Analyze this document. Provide a short, professional filename (title) and a one-sentence summary.',
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "A short, descriptive filename for the document (e.g., 'Invoice_1234', 'Meeting_Notes_Oct')",
            },
            summary: {
              type: Type.STRING,
              description: "A one-sentence summary of the document content.",
            },
          },
          required: ["title", "summary"],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from AI");
    }

    return JSON.parse(text) as DocumentMetadata;
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      title: `Scan_${new Date().toISOString().split('T')[0]}`,
      summary: "Document scanned with DocuSnap"
    };
  }
};

export const detectDocumentCorners = async (imageUri: string): Promise<Point[] | null> => {
  try {
    const base64Data = await getBase64(imageUri);

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: 'image/jpeg',
            },
          },
          {
            text: "Detect the 4 corners of the document/paper in the image. Return normalized coordinates (0.0 to 1.0) for the corners in this specific order: top-left, top-right, bottom-right, bottom-left. The paper is the main subject.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            corners: {
              type: Type.ARRAY,
              description: "The 4 corners of the document.",
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER, description: "Normalized x coordinate (0-1)" },
                  y: { type: Type.NUMBER, description: "Normalized y coordinate (0-1)" },
                },
                required: ["x", "y"],
              },
            },
          },
        },
      },
    });

    const text = response.text;
    if (!text) return null;

    const data = JSON.parse(text);
    if (data.corners && Array.isArray(data.corners) && data.corners.length === 4) {
      return data.corners as Point[];
    }
    return null;

  } catch (error) {
    console.error("Corner detection failed:", error);
    return null;
  }
}