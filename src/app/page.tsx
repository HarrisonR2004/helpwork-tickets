'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { loginAction } from './actions'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setError(null)
    setLoading(true)
    try {
      const res = await loginAction(formData)
      if (res?.error) {
        setError(res.error)
        setLoading(false)
      } else if (res?.redirectTo) {
        router.push(res.redirectTo)
      }
    } catch {
      setError('Error de conexión. Intenta de nuevo.')
      setLoading(false)
    }
  }

  return (
    <>
      {/* Meta viewport para móviles */}
      <style>{`
        @media (max-width: 768px) {
          .login-container { flex-direction: column !important; }
          .login-brand { min-height: 180px !important; flex: none !important; }
          .login-brand h1 { font-size: 32px !important; }
          .login-brand p { font-size: 16px !important; }
          .login-form-col { flex: 1 !important; }
          .login-form-wrap { padding: 24px !important; }
          .login-form-wrap h2 { font-size: 22px !important; }
          .seed-users { display: none !important; }
        }
      `}</style>

      <div className="login-container" style={{ display: 'flex', height: '100vh', width: '100vw' }}>
        {/* Columna Izquierda - Branding */}
        <div className="login-brand" style={{ 
          flex: 1, 
          background: 'linear-gradient(rgba(65, 105, 225, 0.85), rgba(20, 40, 100, 0.9)), url("/bg_login.png")', 
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          color: 'white' 
        }}>
          <h1 style={{ fontSize: '48px', margin: 0, fontWeight: '900', letterSpacing: '-1px' }}>HelpWork</h1>
          <p style={{ fontSize: '20px', marginTop: '16px', opacity: 0.9 }}>Sistema de Gestión de Tickets</p>
        </div>

        {/* Columna Derecha - Formulario */}
        <div className="login-form-col" style={{ flex: 1, backgroundColor: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'auto' }}>
          <div className="login-form-wrap" style={{ width: '100%', maxWidth: '400px', padding: '32px' }}>
            <h2 style={{ marginBottom: '24px', fontSize: '28px', color: 'var(--text-main)' }}>Iniciar Sesión</h2>
            
            {error && <div style={{ color: 'white', backgroundColor: '#d32f2f', padding: '12px', marginBottom: '16px', fontWeight: 'bold' }}>{error}</div>}

            <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px' }}>Usuario Interno</label>
                <input type="text" name="username" placeholder="Ej. Harrison.Rodriguez" required autoComplete="username" style={{ width: '100%', padding: '14px', border: '1px solid #ccc', fontSize: '16px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px' }}>Contraseña</label>
                <input type="password" name="password" placeholder="Tu contraseña corporativa" required autoComplete="current-password" style={{ width: '100%', padding: '14px', border: '1px solid #ccc', fontSize: '16px' }} />
              </div>
              <button 
                type="submit" 
                disabled={loading}
                style={{ 
                  padding: '16px', 
                  fontSize: '16px', 
                  marginTop: '8px', 
                  backgroundColor: loading ? '#888' : 'var(--primary)', 
                  color: 'white', 
                  border: 'none', 
                  cursor: loading ? 'wait' : 'pointer', 
                  fontWeight: 'bold',
                  opacity: loading ? 0.7 : 1,
                  transition: 'all 0.2s ease'
                }}
              >
                {loading ? 'Verificando...' : 'Acceder al Panel'}
              </button>
            </form>

            {/* Claves maestras de prueba removidas por seguridad */}
          </div>
        </div>
      </div>
    </>
  )
}
