export const metadata = {
  title: 'Afya Kakuma Authentication',
  description: 'Staff authentication for Afya Kakuma',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
