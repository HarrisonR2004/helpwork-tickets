export const metadata = {
  title: 'HelpWork',
  description: 'Sistema Profesional de Gestión de Tickets de Servicio',
}

import './globals.css';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body style={{ backgroundColor: '#f4f6f8', margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  )
}
