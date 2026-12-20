import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/inria-sans/latin-400.css";
import "@fontsource/inria-sans/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./theme.css";
import { ToastProvider } from "./toast";

export const metadata = {
  title: "Duck · Machine-coding practice",
  description:
    "Practice machine-coding rounds with a browser-based Monaco workspace, isolated sandbox runs, and GitHub integration.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
