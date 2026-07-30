import "./globals.css";

export const metadata = {
  title: "VoltFit | Premium Fitness Tracker",
  description: "Track workouts, nutrition, hydration, habits, weight, and progress in one premium dark fitness dashboard.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
