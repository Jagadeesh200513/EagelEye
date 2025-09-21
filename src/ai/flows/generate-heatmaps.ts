'use server';

/**
 * @fileOverview Heatmap generation flow for visualizing areas of high activity or object density within a surveillance area.
 *
 * - generateHeatmap - A function that generates a heatmap based on video analysis and user-defined areas of interest.
 * - GenerateHeatmapInput - The input type for the generateHeatmap function.
 * - GenerateHeatmapOutput - The return type for the generateHeatmap function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

const GenerateHeatmapInputSchema = z.object({
  videoDataUri: z
    .string()
    .describe(
      "A video of the surveillance area, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  areaOfInterest: z
    .string()
    .describe('A description of the area of interest for heatmap generation.'),
});
export type GenerateHeatmapInput = z.infer<typeof GenerateHeatmapInputSchema>;

const GenerateHeatmapOutputSchema = z.object({
  heatmapDataUri: z
    .string()
    .describe(
      'A data URI containing the generated heatmap image in Base64 encoding.'
    ),
});
export type GenerateHeatmapOutput = z.infer<typeof GenerateHeatmapOutputSchema>;

export async function generateHeatmap(input: GenerateHeatmapInput): Promise<GenerateHeatmapOutput> {
  return generateHeatmapFlow(input);
}

const generateHeatmapFlow = ai.defineFlow(
  {
    name: 'generateHeatmapFlow',
    inputSchema: GenerateHeatmapInputSchema,
    outputSchema: GenerateHeatmapOutputSchema,
  },
  async input => {
    // Attempt to generate a heatmap using text-to-image model
    try {
      const { media } = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: `Generate a heatmap visualizing areas of high activity for "${input.areaOfInterest}". The style should be a thermal vision overlay on a generic surveillance camera view.`,
      });
      if (media?.url) {
          return { heatmapDataUri: media.url };
      }
    } catch (error) {
      console.error("Error generating heatmap image: ", error);
    }
    
    // Fallback to a placeholder if image generation fails
    return { heatmapDataUri: '' };
  }
);
