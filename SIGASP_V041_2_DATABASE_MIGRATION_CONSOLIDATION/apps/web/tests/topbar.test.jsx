import { fireEvent, render, screen } from '@testing-library/react';
import { Topbar } from '@/components/layout/Topbar';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

test('topbar exposes search, notifications and user menus', () => {
  render(<Topbar menuOpen={false} onMenu={() => {}} />);

  expect(screen.getByRole('button', { name: /rechercher/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /compte utilisateur/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /rechercher/i }));
  expect(screen.getByRole('dialog', { name: /recherche rapide/i })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });

  fireEvent.click(screen.getByRole('button', { name: /compte utilisateur/i }));
  expect(screen.getByRole('menu', { name: /compte utilisateur/i })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });

  fireEvent.click(screen.getByRole('button', { name: /notifications/i }));
  expect(screen.getByRole('menu', { name: /notifications/i })).toBeInTheDocument();
});
