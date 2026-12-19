import "@fontsource-variable/geist";
import "@fontsource-variable/dm-sans";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./theme.css";

export const metadata = {
  title: "BuildRound · Machine coding practice",
  description: "Practice machine-coding problems in a focused browser editor.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
