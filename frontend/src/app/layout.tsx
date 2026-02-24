import "./globals.css";

import type { ReactNode } from "react";

export const metadata = {
  title: "Church Finance",
  description: "Church income/expense tracking and reporting"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

