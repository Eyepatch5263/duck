import "@fontsource-variable/geist";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./theme.css";

export const metadata = {
  title: "BuildRound · Machine coding practice",
  description: "Build working software in your own IDE.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
