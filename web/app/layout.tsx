import "@fontsource/inria-sans/latin-400.css";
import "@fontsource/inria-sans/latin-700.css";
import "@fontsource/inria-serif/latin-400.css";
import "@fontsource/inria-serif/latin-400-italic.css";
import "@fontsource/inria-serif/latin-700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./theme.css";
import "./refined-ui.css";

export const metadata = {
  title: "Duck · Machine coding practice",
  description: "Practice machine-coding problems in Duck's focused browser editor.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
