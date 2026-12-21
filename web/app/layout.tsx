import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/inria-sans/latin-400.css";
import "@fontsource/inria-sans/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./theme.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ToastProvider } from "./toast";

export const metadata = {
  title: "Duck · Machine-coding practice",
  description:
    "Practice low-level design and machine-coding with a multi-file Monaco workspace, UML diagrams, and a 6-layer deterministic evaluation engine.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const publishableKey =
    process.env.CLERK_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <html lang="en" suppressHydrationWarning>
        <body suppressHydrationWarning>
          <ToastProvider>{children}</ToastProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
