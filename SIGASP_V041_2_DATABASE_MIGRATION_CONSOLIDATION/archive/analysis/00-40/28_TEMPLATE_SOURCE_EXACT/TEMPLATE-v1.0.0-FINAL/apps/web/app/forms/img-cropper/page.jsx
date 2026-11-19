"use client";

import { useRef, useState } from 'react';
import { Box, Button, Slider, Stack, TextField } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  const inputRef = useRef(null);
  const [zoom, setZoom] = useState(100);
  const [preview, setPreview] = useState('/gull-assets/images/products/headphone-1.jpg');

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  };

  return (
    <FeaturePage title="Image cropper" subtitle="Téléversement, aperçu et zoom">
      <Card>
        <Stack spacing={3}>
          <input type="file" accept="image/*" hidden ref={inputRef} onChange={handleUpload} />
          <Button variant="contained" onClick={() => inputRef.current?.click()}>
            Téléverser une image
          </Button>

          <Box sx={{ width: '100%', maxWidth: 420 }}>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={preview}
                alt="Aperçu cropper"
                className="block h-72 w-full object-cover transition-transform duration-200"
                style={{ transform: `scale(${zoom / 100})` }}
              />
            </div>
          </Box>

          <Box sx={{ width: '100%', maxWidth: 420 }}>
            <label htmlFor="zoom-slider" className="mb-2 block text-sm font-medium text-slate-700">Zoom</label>
            <Slider aria-label="Zoom" id="zoom-slider" value={zoom} min={60} max={150} step={5} onChange={(_, next) => setZoom(next)} />
          </Box>

          <TextField label="Rotation" defaultValue="0°" inputProps={{ readOnly: true }} />
        </Stack>
      </Card>
    </FeaturePage>
  );
}
