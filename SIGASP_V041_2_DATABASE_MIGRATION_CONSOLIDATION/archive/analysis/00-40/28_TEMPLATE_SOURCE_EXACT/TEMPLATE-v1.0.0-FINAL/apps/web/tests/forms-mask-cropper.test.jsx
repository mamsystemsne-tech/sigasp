import { render, screen } from '@testing-library/react';
import InputMaskPage from '@/app/forms/input-mask/page';
import ImageCropperPage from '@/app/forms/img-cropper/page';

describe('Form migration tasks', () => {
  it('renders input mask controls and phone/date formatting', () => {
    render(<InputMaskPage />);

    expect(screen.getByText(/Input mask/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Téléphone/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Date/i)).toBeInTheDocument();
  });

  it('renders the cropper demo with upload and image preview', () => {
    render(<ImageCropperPage />);

    expect(screen.getByText(/Image cropper/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Zoom/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Téléverser une image/i })).toBeInTheDocument();
  });
});
