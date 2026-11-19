import { render, screen } from '@testing-library/react';
import { FinanceDashboard } from '@/features/finance/FinanceDashboard';

describe('Finance dashboard SYSCOHADA', () => {
  it('renders the revised OHADA accounting summary and key accounts', () => {
    render(<FinanceDashboard />);

    expect(screen.getByText(/SYSCOHADA révisé/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Trésorerie/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Actif immobilisé/i)).toBeInTheDocument();
    expect(screen.getByText(/Compte de résultat/i)).toBeInTheDocument();
  });
});
