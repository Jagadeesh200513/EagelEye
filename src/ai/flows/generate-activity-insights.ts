'use server';

/**
 * @fileOverview A flow for generating insights about recognized activities from video feeds.
 *
 * - generateActivityInsights - A function that takes video data and generates a human-readable summary of activities.
 * - GenerateActivityInsightsInput - The input type for the generateActivityInsights function.
 * - GenerateActivityInsightsOutput - The return type for the generateActivityInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateActivityInsightsInputSchema = z.object({
  videoDataUri: z
    .string()
    .describe(
      "A video stream or archived footage, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  userRules: z
    .string()
    .describe("User defined rules for triggering alerts based on combinations of objects, activities and zones."),
  pastActivities: z
    .string()
    .optional()
    .describe("Summary of past activities and events that the system has observed."),
});
export type GenerateActivityInsightsInput = z.infer<typeof GenerateActivityInsightsInputSchema>;

const GenerateActivityInsightsOutputSchema = z.object({
  summary: z
    .string()
    .describe("A human-readable summary of the recognized activities, potential threats, and any alerts triggered, based on the video analysis and user-defined rules."),
});
export type GenerateActivityInsightsOutput = z.infer<typeof GenerateActivityInsightsOutputSchema>;

export async function generateActivityInsights(input: GenerateActivityInsightsInput): Promise<GenerateActivityInsightsOutput> {
  return generateActivityInsightsFlow(input);
}

const activityInsightsPrompt = ai.definePrompt({
  name: 'activityInsightsPrompt',
  input: {schema: GenerateActivityInsightsInputSchema},
  output: {schema: GenerateActivityInsightsOutputSchema},
  prompt: `You are a security analyst AI, tasked with analyzing video feeds and generating insights.

  Analyze the provided video data, considering any user-defined rules and past activities, to identify potential threats and generate a human-readable summary.

  Video Data: {{media url=videoDataUri}}
  User-Defined Rules: {{{userRules}}}
  {{#if pastActivities}}Past Activities: {{{pastActivities}}}{{/if}}

  Provide a concise summary of the recognized activities, potential threats, and any triggered alerts.
  Ensure the summary is easily understandable by a human security analyst.
  The summary should highlight unusual behavior or patterns that warrant further investigation.
  Your insights should consider past activities that have been recorded, to help give context to your insights.
  If user defined rules are provided, then you must evaluate those rules in your reasoning.
  If no user defined rules are provided, disregard that section.
  `,
});

const generateActivityInsightsFlow = ai.defineFlow(
  {
    name: 'generateActivityInsightsFlow',
    inputSchema: GenerateActivityInsightsInputSchema,
    outputSchema: GenerateActivityInsightsOutputSchema,
  },
  async input => {
    const {output} = await activityInsightsPrompt(input);
    return output!;
  }
);
