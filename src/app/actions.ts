'use server';

import { z } from 'zod';
import { generateActivityInsights } from '@/ai/flows/generate-activity-insights';
import { generateHeatmap } from '@/ai/flows/generate-heatmaps';
import { defineCustomAlertRules } from '@/ai/flows/define-custom-alert-rules';

const insightSchema = z.object({
  videoDataUri: z.string().min(1, 'Video data is required.'),
  userRules: z.string(),
  pastActivities: z.string().optional(),
});

export async function generateActivityInsightsAction(prevState: any, formData: FormData) {
  try {
    const validatedFields = insightSchema.safeParse({
      videoDataUri: formData.get('videoDataUri'),
      userRules: formData.get('userRules'),
      pastActivities: formData.get('pastActivities') || '',
    });

    if (!validatedFields.success) {
      return {
        type: 'error',
        message: 'Invalid form data for insights.',
        errors: validatedFields.error.flatten().fieldErrors,
      };
    }

    const result = await generateActivityInsights(validatedFields.data);

    return {
      type: 'success',
      message: 'Insights generated successfully.',
      data: result,
    };
  } catch (error) {
    return {
      type: 'error',
      message: 'Failed to generate insights.',
    };
  }
}

const heatmapSchema = z.object({
  videoDataUri: z.string().min(1, 'Video data is required.'),
  areaOfInterest: z.string().min(1, 'Area of interest is required.'),
});

export async function generateHeatmapAction(prevState: any, formData: FormData) {
  try {
    const validatedFields = heatmapSchema.safeParse({
      videoDataUri: formData.get('videoDataUri'),
      areaOfInterest: formData.get('areaOfInterest'),
    });

    if (!validatedFields.success) {
      return {
        type: 'error',
        message: 'Invalid form data for heatmap.',
        errors: validatedFields.error.flatten().fieldErrors,
      };
    }

    const result = await generateHeatmap(validatedFields.data);

    return {
      type: 'success',
      message: 'Heatmap generated successfully.',
      data: result,
    };
  } catch (error) {
    return {
      type: 'error',
      message: 'Failed to generate heatmap.',
    };
  }
}

const ruleSchema = z.object({
  ruleDescription: z.string().min(1, 'Rule description is required.'),
});

export async function defineCustomAlertRulesAction(prevState: any, formData: FormData) {
  try {
    const validatedFields = ruleSchema.safeParse({
      ruleDescription: formData.get('ruleDescription'),
    });

    if (!validatedFields.success) {
      return {
        type: 'error',
        message: 'Invalid form data for rule definition.',
        errors: validatedFields.error.flatten().fieldErrors,
      };
    }

    const result = await defineCustomAlertRules(validatedFields.data);

    return {
      type: 'success',
      message: 'Rule defined successfully.',
      data: result,
    };
  } catch (error) {
    let message = 'Failed to define rule.';
    if (error instanceof Error) {
      message = error.message;
    }
    return {
      type: 'error',
      message,
    };
  }
}
