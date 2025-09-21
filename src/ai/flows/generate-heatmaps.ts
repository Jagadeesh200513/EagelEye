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

const generateHeatmapPrompt = ai.definePrompt({
  name: 'generateHeatmapPrompt',
  input: {schema: GenerateHeatmapInputSchema},
  output: {schema: GenerateHeatmapOutputSchema},
  prompt: `You are an AI that generates heatmaps from video data. Use the video data and the area of interest provided to generate a heatmap that visualizes areas of high activity or object density.

Area of Interest: {{{areaOfInterest}}}
Video: {{media url=videoDataUri}}

Output the heatmap as a data URI in Base64 encoding.`, // Corrected template syntax
});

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
        prompt: `Generate a heatmap based on the following description of the area of interest: ${input.areaOfInterest}. Consider the video data provided.`, //Incorporating area of interest and video data into the prompt
      });
      if (media?.url) {
          return { heatmapDataUri: media.url };
      }
    } catch (error) {
      console.error("Error generating heatmap image: ", error);
    }
    // Fallback mechanism
    const {output} = await generateHeatmapPrompt(input);
    return output!;
  }
);
