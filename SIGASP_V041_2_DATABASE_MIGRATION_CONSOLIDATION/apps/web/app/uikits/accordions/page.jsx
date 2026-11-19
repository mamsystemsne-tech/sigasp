"use client";
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
const items=[['Presentation','Accordions group related information without overwhelming the page.'],['Behavior','Only the active panel needs to be expanded; keyboard navigation is provided by MUI.'],['Accessibility','Native headings, focus states and aria-expanded are preserved.']];
export default function Page(){return <FeaturePage title="Accordions" subtitle="Interactive UI kit primitive"><Card>{items.map(([t,c])=><Accordion key={t}><AccordionSummary expandIcon={<ExpandMore/>}>{t}</AccordionSummary><AccordionDetails>{c}</AccordionDetails></Accordion>)}</Card></FeaturePage>}
