import type { ReactNode } from "react";
import { Logo } from "./SiteHeader";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="bg-hero hidden flex-col justify-between p-10 text-primary-foreground lg:flex">
        <Logo light />
        <div>
          <h2 className="text-4xl font-extrabold leading-tight">Your next chapter<br />starts with one click.</h2>
          <p className="mt-4 max-w-md text-primary-foreground/75">Join thousands of people and teams who find each other on Hirely every day.</p>
        </div>
        <p className="text-sm text-primary-foreground/60">Demo mode — all data is simulated.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-1 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
