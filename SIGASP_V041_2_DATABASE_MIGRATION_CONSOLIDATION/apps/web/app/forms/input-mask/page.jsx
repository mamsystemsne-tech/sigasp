"use client";

import { useState } from 'react';
import { TextField, Stack } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  if (digits.length <= 7) return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7)}`;
};

const formatDate = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

export default function Page() {
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');

  return (
    <FeaturePage title="Input mask" subtitle="Formats de saisie pour téléphone et date">
      <Card>
        <Stack spacing={3}>
          <TextField
            label="Téléphone"
            value={phone}
            onChange={(event) => setPhone(formatPhone(event.target.value))}
            placeholder="01 23 45 67 89"
            inputProps={{ inputMode: 'numeric' }}
          />
          <TextField
            label="Date"
            value={date}
            onChange={(event) => setDate(formatDate(event.target.value))}
            placeholder="DD/MM/YYYY"
            inputProps={{ inputMode: 'numeric' }}
          />
        </Stack>
      </Card>
    </FeaturePage>
  );
}
