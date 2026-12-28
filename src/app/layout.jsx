import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata = {
  title: "SyncBoard — real-time collaborative Kanban",
  description: "A calm, real-time Kanban board: live presence, card locks and conflict-safe moves.",
};

export const viewport = { themeColor: "#F7F1E6" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
