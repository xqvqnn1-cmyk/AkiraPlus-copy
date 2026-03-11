import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FAQPage from "@/pages/FAQPage";
import TermsPage from "@/pages/TermsPage";
import PrivacyPage from "@/pages/PrivacyPage";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter>{children}</MemoryRouter>
  </QueryClientProvider>
);

describe("FAQPage", () => {
  it("renders heading and FAQ items", () => {
    render(<FAQPage />, { wrapper });
    expect(screen.getByText("FAQ")).toBeInTheDocument();
    expect(screen.getByText("What is Akira+?")).toBeInTheDocument();
    expect(screen.getByText("Is Akira+ free to use?")).toBeInTheDocument();
  });
});

describe("TermsPage", () => {
  it("renders terms of service content", () => {
    render(<TermsPage />, { wrapper });
    expect(screen.getByText("Terms of Service")).toBeInTheDocument();
  });
});

describe("PrivacyPage", () => {
  it("renders privacy policy content", () => {
    render(<PrivacyPage />, { wrapper });
    expect(screen.getByText("Privacy Policy")).toBeInTheDocument();
  });
});
