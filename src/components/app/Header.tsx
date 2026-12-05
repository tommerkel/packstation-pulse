import type { ReactElement, ReactNode } from "react";
import { Link } from "@tanstack/react-router";

export function Header({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }): ReactElement {
  return (
    <header className="bg-header">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Link to="/" className="text-sm font-bold uppercase tracking-wide text-brand">
          Live · DHL Packstation
        </Link>
        <h1 className="mt-2 font-display text-5xl font-bold text-foreground">{title}</h1>
        <p className="mt-2 text-foreground/80">{subtitle}</p>
        {children}
      </div>
    </header>
  );
}
