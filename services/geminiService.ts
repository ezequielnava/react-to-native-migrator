import { GoogleGenAI, Type } from "@google/genai";
import { MigrationResult } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const migrateCodeToNative = async (sourceCode: string, fileName: string): Promise<MigrationResult> => {
  const modelId = 'gemini-2.5-flash';

  const prompt = `
    You are an expert Senior React and React Native Engineer. 
    Your task is to migrate the following file from a React Web project to a React Native (TypeScript) project.

    File Name: ${fileName}

    Rules:
    1. Analyze the code. If it is a React Component:
       - Replace HTML tags (div, span, p, img, button, input) with React Native equivalents (View, Text, Image, TouchableOpacity, TextInput).
       - Convert CSS styles and inline styles to React Native StyleSheet objects.
       - Handle event listeners: onClick -> onPress, onChange -> onChangeText, etc.
       - Use 'lucide-react-native' for icons if needed.
    2. If it is a utility file or hook:
       - Remove DOM-specific globals (window, document, localStorage).
       - Suggest React Native alternatives (e.g., Dimensions.get('window') instead of window.innerWidth, AsyncStorage instead of localStorage).
       - Keep pure logic (fetch, data processing) as is, just ensure TypeScript types are correct.
    3. General:
       - Ensure the output is a complete, functional TypeScript file.
       - Do not define 'react' or 'react-native' in importsToAdd, assume they are standard.

    Source Code:
    ${sourceCode}
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nativeCode: {
              type: Type.STRING,
              description: "The complete migrated React Native TypeScript code.",
            },
            explanation: {
              type: Type.STRING,
              description: "A summary of the changes made, focusing on platform differences.",
            },
            breakingChanges: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of features that required significant refactoring or removal (e.g., removing window.location).",
            },
            importsToAdd: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of *extra* libraries needed (e.g., @react-native-async-storage/async-storage). Do not list react or react-native.",
            },
          },
          required: ["nativeCode", "explanation", "breakingChanges", "importsToAdd"],
        },
      },
    });

    if (!response.text) {
      throw new Error("No response generated from Gemini.");
    }

    const data = JSON.parse(response.text) as MigrationResult;
    return data;

  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
};