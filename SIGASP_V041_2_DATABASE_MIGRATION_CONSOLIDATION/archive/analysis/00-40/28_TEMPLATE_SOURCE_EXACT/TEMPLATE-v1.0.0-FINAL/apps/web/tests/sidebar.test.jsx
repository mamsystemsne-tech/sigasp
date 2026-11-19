import { render, screen } from '@testing-library/react';
import { Sidebar } from '@/components/layout/Sidebar';

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard/v1' }));
jest.mock('next/link', () => {
  const NextLink = ({ children, ...props }) => <a {...props}>{children}</a>;
  NextLink.displayName = 'NextLink';
  return NextLink;
});

describe('Gull sidebar-large shell', () => {
  it('renders the primary sections and active dashboard entry', () => {
    render(<Sidebar mobileOpen onClose={() => {}} />);
    expect(screen.getByRole('complementary', { name: 'Navigation principale' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Version 1/i })).toHaveAttribute('aria-current', 'page');
  });
});
