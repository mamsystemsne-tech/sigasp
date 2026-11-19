import { render, screen } from "@testing-library/react";
import { AppProviders } from "@/components/layout/AppProviders";
import { Sidebar } from "@/components/layout/Sidebar";

jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard/v1" }));
jest.mock("next/link", () => {
  const NextLink = ({ children, href, ...props }) => <a href={href} {...props}>{children}</a>;
  NextLink.displayName = "NextLink";
  return NextLink;
});

test("sidebar-large exposes the primary navigation", () => {
  render(<AppProviders><Sidebar mobileOpen={true} onClose={() => {}} /></AppProviders>);
  expect(screen.getByText("TEMPLATE")).toBeInTheDocument();
  expect(screen.getByText("Version 1")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Apps" })).toBeInTheDocument();
});
