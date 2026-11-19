import { render, screen } from '@testing-library/react';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

jest.mock('@/lib/api', () => ({
  apiClient: {
    dashboard: jest.fn(async () => ({
    contacts: 12,
    invoiceTotal: 4021,
    unreadMessages: 5,
    upcomingEvents: 3
    })),
    dashboardV3: jest.fn(async () => ({
      summary: { contacts: 12, invoiceTotal: 4021, unreadMessages: 5, upcomingEvents: 3 },
      networkStats: [{ label: "Backups", value: "Total: 7" }],
      products: []
    }))
  }
}));

describe('Dashboard V3', () => {
  it('renders the V3 network stats and featured metrics layout', async () => {
    render(<DashboardPage version="v3" />);

    expect(screen.getByRole('heading', { name: /Version 3/i })).toBeInTheDocument();
    expect(await screen.findByText(/Network Stats/i)).toBeInTheDocument();
    expect(screen.getByText(/Subscription\/Registration/i)).toBeInTheDocument();
    expect(screen.getByText(/Server failures/i)).toBeInTheDocument();
  });
});
