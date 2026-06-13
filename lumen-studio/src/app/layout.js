import "./globals.css";

export const metadata = {
  title: "Lumen Studio",
  description:
    "Real-time WebGL2 visual effect engine — stack, tune, and export stunning image and video effects in your browser.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
