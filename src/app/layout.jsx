import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata = {
  title: "SyncBoard - Collaborative Kanban Board",
  description: "Organise tasks, track progress and work together on shared boards in real time",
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
