import { fireEvent, render, screen } from '@testing-library/react';
import ListPage from '@/app/tables/list/page';
import FullPage from '@/app/tables/full/page';
import PagingPage from '@/app/tables/paging/page';
import FilterPage from '@/app/tables/filter/page';

describe('data tables migration', () => {
  it('renders the list table and supports search', () => {
    render(<ListPage />);

    expect(screen.getByText(/DataTable list/i)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /recherche/i })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: /recherche/i }), { target: { value: 'Acme' } });
    expect(screen.getByText(/Acme/i)).toBeInTheDocument();
  });

  it('toggles fullscreen state in the full table view', () => {
    render(<FullPage />);

    expect(screen.getByText(/DataTable fullscreen/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /plein écran/i }));
    expect(screen.getByText(/mode plein écran activé/i)).toBeInTheDocument();
  });

  it('supports paging controls', () => {
    render(<PagingPage />);

    expect(screen.getByText(/DataTable paging/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /suivant/i }));
    expect(screen.getByText('Page 2', { selector: 'div' })).toBeInTheDocument();
  });

  it('supports deterministic filtering and clear action', () => {
    render(<FilterPage />);

    const filterInput = screen.getByRole('textbox', { name: /filtre/i });
    fireEvent.change(filterInput, { target: { value: 'Alpha' } });
    expect(screen.getByText(/Alpha/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /effacer/i }));
    expect(filterInput).toHaveValue('');
    expect(screen.getByText(/Bravo/i)).toBeInTheDocument();
    expect(screen.getByText(/Charlie/i)).toBeInTheDocument();
  });
});
