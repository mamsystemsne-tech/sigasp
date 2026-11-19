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
    dashboardV4: jest.fn(async () => ({
      summary: { contacts: 12, invoiceTotal: 4021, unreadMessages: 5, upcomingEvents: 3 },
      currentMonth: 2000,
      currentWeek: 500,
      lastMonth: 1500,
      products: [{ id: "1", name: "Portable Speaker", category: "Audio", description: "Rich sound", photo_path: null }]
    }))
  }
}));

describe('Dashboard V4', () => {
  it('renders the V4 KPI and table layout', async () => {
    render(<DashboardPage version="v4" />);

    expect(screen.getByRole('heading', { name: /Version 4/i })).toBeInTheDocument();
    expect(await screen.findAllByText(/Sales in current month/i)).toHaveLength(2);
    expect(screen.getAllByText(/Pages \/ Visit/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Portable Speaker/i)).toBeInTheDocument();
  });
});
