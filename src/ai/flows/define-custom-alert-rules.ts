'use server';

/**
 * @fileOverview Allows a security operator to define custom alert rules using natural language.
 *
 * @remarks
 * This flow takes a natural language description of an alert rule and translates it into a structured format
 * that can be used by the system to monitor video feeds and trigger alerts.
 *
 * @exports defineCustomAlertRules - Function to define custom alert rules.
 * @exports DefineCustomAlertRulesInput - The input type for the defineCustomAlertRules function.
 * @exports DefineCustomAlertRulesOutput - The return type for the defineCustomAlertRules function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DefineCustomAlertRulesInputSchema = z.object({
  ruleDescription: z
    .string()
    .describe(
      'A natural language description of the alert rule (e.g., \'Alert me if a person is near the restricted area at night\').'
    ),
});
export type DefineCustomAlertRulesInput = z.infer<typeof DefineCustomAlertRulesInputSchema>;

const DefineCustomAlertRulesOutputSchema = z.object({
  structuredRule: z
    .string()
    .describe(
      'A structured representation of the alert rule in JSON format, including objects, activities, and zones (e.g., { \'object\': \'person\', \'activity\': \'near\', \'zone\': \'restricted area\', \'time\': \'night\' }).'
    ),
});
export type DefineCustomAlertRulesOutput = z.infer<typeof DefineCustomAlertRulesOutputSchema>;

export async function defineCustomAlertRules(
  input: DefineCustomAlertRulesInput
): Promise<DefineCustomAlertRulesOutput> {
  return defineCustomAlertRulesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'defineCustomAlertRulesPrompt',
  input: {schema: DefineCustomAlertRulesInputSchema},
  output: {schema: DefineCustomAlertRulesOutputSchema},
  prompt: `You are a security system configuration expert. You will translate natural language alert rules into a structured JSON format.

Translate the following rule description into a JSON object with \"object\", \"activity\", \"zone\", and \"time\" fields where appropriate. If a field is not mentioned, omit it from the JSON. Ensure the JSON is valid and parsable.

Rule Description: {{{ruleDescription}}}

Example Output: { \"object\": \"person\", \"activity\": \"near\", \"zone\": \"restricted area\", \"time\": \"night\" }

JSON:`,
});

const defineCustomAlertRulesFlow = ai.defineFlow(
  {
    name: 'defineCustomAlertRulesFlow',
    inputSchema: DefineCustomAlertRulesInputSchema,
    outputSchema: DefineCustomAlertRulesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
