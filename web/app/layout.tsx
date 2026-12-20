import "@fontsource-variable/manrope/wght.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./theme.css";

export const metadata = {
  title: "Duck · Machine-coding practice",
  description:
    "Practice machine-coding rounds with a browser-based Monaco workspace, isolated sandbox runs, and GitHub integration.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
