import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { FeaturesPage, HomePage } from "../pages/customer/index";

describe("HomePage", () => {
  it("renders hero section", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    expect(screen.getByText("Build better woodcraft, together.")).toBeInTheDocument();
  });

  it("renders navigation links in hero", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    expect(screen.getAllByText("Get started").length).toBeGreaterThan(0);
    expect(screen.getByText("Learn more")).toBeInTheDocument();
  });

  it("does not render Customize Furniture button", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    expect(screen.queryByText("Customize Furniture")).not.toBeInTheDocument();
  });

  it("renders traditional Sri Lankan woodworking tools section", () => {
    render(
      <BrowserRouter>
        <FeaturesPage />
      </BrowserRouter>
    );
    expect(screen.getByText("Traditional Sri Lankan Woodworking Tools")).toBeInTheDocument();
    expect(screen.getByText("Adze")).toBeInTheDocument();
    expect(screen.getByText("Wooden mallet")).toBeInTheDocument();
  });

  it("does not advertise invented platform statistics", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    for (const claim of ["2,400", "184", "96.8", "96.8%"]) {
      expect(screen.queryByText(claim)).not.toBeInTheDocument();
    }
  });

  it("renders FAQ section", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    expect(screen.getByText("What is WoodVerse?")).toBeInTheDocument();
  });

  it("renders pricing plans", () => {
    render(
      <BrowserRouter>
        <FeaturesPage />
      </BrowserRouter>
    );
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Pro")).toBeInTheDocument();
    expect(screen.getByText("Enterprise")).toBeInTheDocument();
  });

  it("renders contact section", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    expect(screen.getByText("hello@woodverse.example")).toBeInTheDocument();
    expect(screen.getByText("+94 11 000 0000")).toBeInTheDocument();
  });

  it("renders footer", () => {
    render(
      <BrowserRouter>
        <HomePage addToCart={() => {}} />
      </BrowserRouter>
    );
    expect(screen.getAllByText(/WoodVerse/).length).toBeGreaterThan(0);
  });
});
