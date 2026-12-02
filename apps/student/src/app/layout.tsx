import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JK Rankers — Live Classes, Batches & Test Series",
  description: "Live Interactive Classes, Structured Notes, DPPs, Recorded Lectures & Test Series for JEE, NEET & Foundation",
  manifest: "/manifest.json",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('jkr_student_theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.setProperty('color-scheme', dark ? 'dark' : 'light');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <meta name="theme-color" content="#111118" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-[#15121C] dark:bg-[#08080D] dark:text-white antialiased transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
