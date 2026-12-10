import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Afya_Kakuma - Authentication',
  description: 'EMR/HMS Authentication System for Kakuma Refugee Camp',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}