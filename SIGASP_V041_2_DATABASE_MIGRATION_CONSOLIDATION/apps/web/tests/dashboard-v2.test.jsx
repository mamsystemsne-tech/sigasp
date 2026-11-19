import { render, screen } from '@testing-library/react';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

jest.mock('@/lib/api', () => ({
  apiClient: {
    dashboard: jest.fn(async () => ({ contacts: 12, invoiceTotal: 4021, unreadMessages: 5, upcomingEvents: 3 })),
    dashboardV2: jest.fn(async () => ({
      summary: { contacts: 12, invoiceTotal: 4021, unreadMessages: 5, upcomingEvents: 3 },
      monthlySales: Array.from({ length: 12 }, (_, index) => ({ month: index + 1, total: index === 7 ? 4021 : 0 })),
      salesStatus: { paid: 4021, pending: 0 },
      authors: [{ id: "1", name: "David Hopkins", email: "david@example.test", status: "online" }],
      products: [{ id: "1", name: "Portable Speaker", category: "Audio", description: "Rich sound", photo_path: null, stock_status: "in_stock" }]
    })),
    dashboardV3: jest.fn(async () => ({
      summary: { contacts: 12, invoiceTotal: 4021, unreadMessages: 5, upcomingEvents: 3 },
      networkStats: [{ label: "Backups", value: "Total: 7" }],
      products: []
    })),
    dashboardV4: jest.fn(async () => ({
      summary: { contacts: 12, invoiceTotal: 4021, unreadMessages: 5, upcomingEvents: 3 },
      currentMonth: 2000,
      currentWeek: 500,
      lastMonth: 1500,
      products: []
    }))
  }
}));

describe('Dashboard V2', () => {
  it('renders version-specific sales and monitoring sections', async () => {
    render(<DashboardPage version="v2" />);

    expect(screen.getByRole('heading', { name: /Version 2/i })).toBeInTheDocument();
    expect(await screen.findByText(/This Year Sales/i)).toBeInTheDocument();
    expect(screen.getByText(/Last Month Summary/i)).toBeInTheDocument();
    expect(screen.getByText(/Top Authors/i)).toBeInTheDocument();
    expect(screen.getAllByText("Portable Speaker")).toHaveLength(2);
    expect(screen.getByText("David Hopkins")).toBeInTheDocument();
  });
});

test('Dashboard V3 renders API network stats', async () => {
  render(<DashboardPage version="v3" />);
  expect(await screen.findByText("Total: 7")).toBeInTheDocument();
});

test('Dashboard V4 renders API sales totals', async () => {
  render(<DashboardPage version="v4" />);
  expect((await screen.findAllByText(/\$2,000\.00/)).length).toBeGreaterThan(0);
});
