import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';
import { Button } from '@mui/material';
export default function Page(){return <FeaturePage title="Buttons" subtitle="Material Design controls with Tailwind composition"><Card><div className="flex flex-wrap gap-3"><Button variant="contained">Primary</Button><Button variant="outlined">Outlined</Button><Button variant="text">Text</Button><Button variant="contained" color="success">Success</Button><button className="rounded-md bg-[#663399] px-4 py-2 text-sm font-semibold text-white">Tailwind action</button></div></Card></FeaturePage>}
