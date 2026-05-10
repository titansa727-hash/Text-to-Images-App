import { GoogleGenAI, Type, ThinkingLevel, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function improvePrompt(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Transform this into a highly detailed, descriptive image generation prompt: "${text}".
    Focus on lighting, composition, texture, and mood. Keep it under 75 words.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
    }
  });
  return response.text;
}

export async function generateImage(prompt: string, style: string, aspectRatio: string) {
  const fullPrompt = `${prompt}${style !== 'none' ? `, in ${style} style` : ""}`;
  
  // Ratios that require 3.1-flash-image-preview
  const needsHighEnd = ["1:4", "1:8", "4:1", "8:1"].includes(aspectRatio);
  const model = needsHighEnd ? 'gemini-3.1-flash-image-preview' : 'gemini-2.5-flash-image';

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: [{ text: fullPrompt }],
      config: {
        imageConfig: {
          aspectRatio: aspectRatio as any,
          imageSize: needsHighEnd ? "1K" : undefined
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data received from model.");
  } catch (err) {
    console.error("Image generation failed:", err);
    throw err;
  }
}

export async function generateVideo(imagePrompt: string, aspectRatio: string) {
  // Veo model for video generation
  const operation = await ai.models.generateVideos({
    model: 'veo-3.1-lite-generate-preview',
    prompt: `Animate this scene: ${imagePrompt}`,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: aspectRatio as any === '1:1' ? '16:9' : (aspectRatio as any) // Veo supports 16:9 or 9:16
    }
  });
  
  return operation; // This returns an operation object that might need polling or just return as is if handled by UI
}

export async function generateMusic(prompt: string) {
  const response = await ai.models.generateContentStream({
    model: "lyria-3-clip-preview",
    contents: `Generate a 30-second royalty-free loops for: ${prompt}`,
  });

  let audioBase64 = "";
  let mimeType = "audio/wav";

  for await (const chunk of response) {
    const parts = chunk.candidates?.[0]?.content?.parts;
    if (!parts) continue;
    for (const part of parts) {
      if (part.inlineData?.data) {
        if (!audioBase64 && part.inlineData.mimeType) {
          mimeType = part.inlineData.mimeType;
        }
        audioBase64 += part.inlineData.data;
      }
    }
  }

  if (!audioBase64) return null;

  const binary = atob(audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}
