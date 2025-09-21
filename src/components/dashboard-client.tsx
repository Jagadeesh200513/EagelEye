'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Info, LoaderCircle, ShieldAlert, UploadCloud, Wand2 } from 'lucide-react';
import Image from 'next/image';
import React, { useEffect, useState, useTransition } from 'react';
import { useFormState } from 'react-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  defineCustomAlertRulesAction,
  generateActivityInsightsAction,
  generateHeatmapAction,
} from '@/app/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { cn } from '@/lib/utils';
import type { DefineCustomAlertRulesOutput } from '@/ai/flows/define-custom-alert-rules';

const heatmapFormSchema = z.object({
  areaOfInterest: z.string().min(3, 'Please describe an area of interest.'),
});

const ruleFormSchema = z.object({
  ruleDescription: z.string().min(10, 'Please provide a more detailed rule.'),
});

export function DashboardClient() {
  const { toast } = useToast();
  const [videoObjectUrl, setVideoObjectUrl] = useState<string | null>(null);
  const [videoDataUrl, setVideoDataUrl] = useState<string | null>(null);
  
  const [insights, setInsights] = useState<string | null>(null);
  const [heatmapUrl, setHeatmapUrl] = useState<string | null>(null);
  const [rules, setRules] = useState<DefineCustomAlertRulesOutput[]>([]);

  const [isInsightsPending, startInsightsTransition] = useTransition();
  const [isHeatmapPending, startHeatmapTransition] = useTransition();
  const [isRulePending, startRuleTransition] = useTransition();

  const heatmapForm = useForm<z.infer<typeof heatmapFormSchema>>({
    resolver: zodResolver(heatmapFormSchema),
    defaultValues: { areaOfInterest: '' },
  });

  const ruleForm = useForm<z.infer<typeof ruleFormSchema>>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: { ruleDescription: '' },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (videoObjectUrl) {
        URL.revokeObjectURL(videoObjectUrl);
      }
      const objectUrl = URL.createObjectURL(file);
      setVideoObjectUrl(objectUrl);

      const reader = new FileReader();
      reader.onload = e => {
        setVideoDataUrl(e.target?.result as string);
        setInsights(null);
        setHeatmapUrl(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateInsights = () => {
    if (!videoDataUrl) {
      toast({ variant: 'destructive', title: 'No video selected', description: 'Please upload a video file first.' });
      return;
    }
    startInsightsTransition(async () => {
      const formData = new FormData();
      formData.append('videoDataUri', videoDataUrl);
      formData.append('userRules', JSON.stringify(rules));
      formData.append('pastActivities', insights ?? '');
      const result = await generateActivityInsightsAction(null, formData);
      if (result.type === 'error') {
        toast({ variant: 'destructive', title: 'Insight Generation Failed', description: result.message });
      } else {
        setInsights(result.data?.summary ?? 'No insights could be generated.');
        toast({ title: 'Success', description: 'Activity insights generated.' });
      }
    });
  };

  const onGenerateHeatmap = (values: z.infer<typeof heatmapFormSchema>) => {
    if (!videoDataUrl) {
      toast({ variant: 'destructive', title: 'No video selected', description: 'Please upload a video file first.' });
      return;
    }
    startHeatmapTransition(async () => {
      const formData = new FormData();
      formData.append('videoDataUri', videoDataUrl);
      formData.append('areaOfInterest', values.areaOfInterest);
      const result = await generateHeatmapAction(null, formData);
      if (result.type === 'error') {
        toast({ variant: 'destructive', title: 'Heatmap Generation Failed', description: result.message });
      } else {
        setHeatmapUrl(result.data?.heatmapDataUri ?? null);
        toast({ title: 'Success', description: 'Heatmap generated.' });
      }
    });
  };

  const onDefineRule = (values: z.infer<typeof ruleFormSchema>) => {
    startRuleTransition(async () => {
      const formData = new FormData();
      formData.append('ruleDescription', values.ruleDescription);
      const result = await defineCustomAlertRulesAction(null, formData);
      if (result.type === 'error') {
        toast({ variant: 'destructive', title: 'Rule Definition Failed', description: result.message });
      } else {
        const newRule = result.data;
        if (newRule && (newRule.object || newRule.activity || newRule.zone || newRule.time)) {
          setRules(prev => [...prev, newRule]);
          toast({ title: 'Success', description: 'New custom rule added.' });
          ruleForm.reset();
        } else {
          toast({ variant: 'destructive', title: 'Rule Creation Failed', description: 'The AI could not create a valid rule from your description.' });
        }
      }
    });
  };

  const heatmapPlaceholder = PlaceHolderImages.find(p => p.id === 'heatmap-placeholder');

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Surveillance Dashboard</h1>
      </div>
      <div className="grid auto-rows-max gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Video Feed</CardTitle>
            <CardDescription>Upload a video file for analysis.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center w-full aspect-video rounded-lg border-2 border-dashed border-muted bg-muted/20 p-4">
              {videoObjectUrl ? (
                <video src={videoObjectUrl} controls className="w-full h-full rounded-md object-contain" />
              ) : (
                <div className="text-center">
                  <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">No video selected</p>
                </div>
              )}
            </div>
            <div className="mt-4">
                <Label htmlFor="video-upload" className={cn(buttonVariants({ variant: "outline" }), "w-full cursor-pointer")}>
                    <UploadCloud className="mr-2 h-4 w-4" />
                    Upload Video
                </Label>
                <Input id="video-upload" type="file" accept="video/*" className="sr-only" onChange={handleFileChange} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Analysis & Configuration</CardTitle>
            <CardDescription>Generate insights, heatmaps, and define custom alert rules.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="insights" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="insights">Insights</TabsTrigger>
                <TabsTrigger value="heatmap">Heatmap</TabsTrigger>
                <TabsTrigger value="rules">New Rule</TabsTrigger>
              </TabsList>
              <TabsContent value="insights" className="mt-4">
                <div className="space-y-4 rounded-lg border bg-background p-4">
                    <div className="flex items-start gap-3">
                        <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-muted-foreground">
                        Click the button to generate a summary of activities, potential threats, and triggered alerts based on the video content and any custom rules you've defined.
                        </p>
                    </div>
                    <Button onClick={handleGenerateInsights} disabled={isInsightsPending || !videoDataUrl} className="w-full">
                    {isInsightsPending ? <LoaderCircle className="animate-spin" /> : <Wand2 />}
                    Generate Insights
                    </Button>
                </div>
              </TabsContent>
              <TabsContent value="heatmap" className="mt-4">
                <Form {...heatmapForm}>
                  <form onSubmit={heatmapForm.handleSubmit(onGenerateHeatmap)} className="space-y-4 rounded-lg border bg-background p-4">
                    <FormField
                      control={heatmapForm.control}
                      name="areaOfInterest"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Area of Interest</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., 'the main entrance', 'the red car'" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={isHeatmapPending || !videoDataUrl} className="w-full">
                      {isHeatmapPending ? <LoaderCircle className="animate-spin" /> : <Wand2 />}
                      Generate Heatmap
                    </Button>
                  </form>
                </Form>
              </TabsContent>
              <TabsContent value="rules" className="mt-4">
                <Form {...ruleForm}>
                  <form onSubmit={ruleForm.handleSubmit(onDefineRule)} className="space-y-4 rounded-lg border bg-background p-4">
                    <FormField
                      control={ruleForm.control}
                      name="ruleDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rule in Natural Language</FormLabel>
                          <FormControl>
                            <Textarea placeholder="e.g., 'Alert me if a person is near the restricted area at night'" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={isRulePending} className="w-full">
                      {isRulePending ? <LoaderCircle className="animate-spin" /> : <Wand2 />}
                      Define Rule
                    </Button>
                  </form>
                </Form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="text-accent" />
              Activity Insights & Alerts
            </CardTitle>
            <CardDescription>AI-generated summary of detected activities and potential threats.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-60 w-full rounded-md border bg-muted/20 p-4">
              {isInsightsPending && <div className="flex justify-center items-center h-full"><LoaderCircle className="w-8 h-8 animate-spin text-primary"/></div>}
              {!isInsightsPending && insights && (
                 <Alert variant="default" className="border-accent">
                    <AlertTitle>Analysis Report</AlertTitle>
                    <AlertDescription className="prose prose-sm max-w-none text-foreground">
                        {insights.split('\n').map((line, i) => <p key={i}>{line}</p>)}
                    </AlertDescription>
                </Alert>
              )}
              {!isInsightsPending && !insights && (
                 <div className="flex justify-center items-center h-full text-sm text-muted-foreground">Generate insights to see the analysis here.</div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardContent className="p-0">
             <Tabs defaultValue="heatmap" className="w-full">
              <CardHeader>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="heatmap">Heatmap</TabsTrigger>
                  <TabsTrigger value="defined-rules">Custom Rules</TabsTrigger>
                </TabsList>
              </CardHeader>
              <TabsContent value="heatmap" className="px-6 pb-6">
                <div className="flex items-center justify-center w-full aspect-video rounded-lg border-2 border-dashed border-muted bg-muted/20">
                  {isHeatmapPending && <div className="flex justify-center items-center h-full"><LoaderCircle className="w-8 h-8 animate-spin text-primary"/></div>}
                  {!isHeatmapPending && (heatmapUrl || heatmapPlaceholder) && (
                     <Image
                        src={heatmapUrl || heatmapPlaceholder!.imageUrl}
                        alt="Generated Heatmap"
                        width={800}
                        height={600}
                        className="w-full h-full object-contain rounded-md"
                        data-ai-hint={heatmapPlaceholder!.imageHint}
                      />
                  )}
                </div>
              </TabsContent>
              <TabsContent value="defined-rules" className="px-6 pb-6">
                <ScrollArea className="h-60 w-full rounded-md border bg-muted/20 p-4">
                    {rules.length === 0 ? (
                        <div className="flex justify-center items-center h-full text-sm text-muted-foreground">No custom rules defined yet.</div>
                    ) : (
                        <div className="space-y-2">
                            {rules.map((rule, index) => (
                                <div key={index} className="text-xs p-2 bg-background rounded-md border font-mono">
                                    <pre>{JSON.stringify(rule, null, 2)}</pre>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
