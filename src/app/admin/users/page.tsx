import { getCurrentUser, logoutAction } from '../../actions'
import { createUser, updateUser } from '../../ticket-actions'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function AdminUsersPage(props: {
  searchParams: Promise<{ search?: string, filterRole?: string, editUserId?: string }>
}) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMINISTRADOR') redirect('/')

  // Filtros interactivos
  const querySearch = searchParams?.search || '';
  const queryRole = searchParams?.filterRole || '';
  const queryEditUserId = searchParams?.editUserId ? parseInt(searchParams.editUserId) : null;

  const whereClause: any = {};
  if (querySearch) {
    whereClause.OR = [
      { fullName: { contains: querySearch } },
      { username: { contains: querySearch } },
      { company: { contains: querySearch } }
    ]
  }
  if (queryRole) {
    whereClause.role = queryRole;
  }

  const allUsers = await prisma.user.findMany({
    where: whereClause,
    orderBy: { department: 'asc' }
  })

  let editUser = null;
  if (queryEditUserId) {
    editUser = await prisma.user.findUnique({ where: { id: queryEditUserId } })
  }

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div style={{ fontSize: '18px', fontWeight: 'bold' }}>HelpWork</div>
          <div style={{ color: '#aaa', fontSize: '12px', marginTop: '4px' }}>Control Global</div>
        </div>
        <nav className="sidebar-nav">
          <div style={{ padding: '0 24px', margin: '16px 0 8px 0', fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>Dashboard</div>
          <Link href="/admin" className="sidebar-link">Tickets y Operaciones</Link>
          <Link href="/admin/users" className="sidebar-link active">Personal y Cuentas</Link>
          <form action={logoutAction} style={{ marginTop: 'auto' }}>
            <button type="submit" style={{ width: '100%', backgroundColor: '#222', color: '#ccc', textAlign: 'left', padding: '16px 24px', marginTop: '32px' }}>⏏ Cerrar Sesión Segura</button>
          </form>
        </nav>
      </aside>

      <main className="main-content">
        <header className="header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '32px' }}>
          <h2>Gestión de Recursos Humanos IT</h2>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Crea, edita y administra accesos al HelpDesk</span>
        </header>

        <section style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>

          <div className="card shadow-boost" style={{ flex: 1, position: 'sticky', top: '32px' }}>
            {editUser ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)' }}>Actualizar Empleado</h3>
                <Link href="/admin/users" style={{ fontSize: '12px', fontWeight: 'bold', border: '1px solid #ddd', padding: '4px 8px', textDecoration: 'none', color: '#333' }}>Cancelar</Link>
              </div>
            ) : (
              <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Integración de Nuevo Personal</h3>
            )}

            <form action={editUser ? updateUser : createUser} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {editUser && <input type="hidden" name="id" value={editUser.id} />}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Nombre Completo</label>
                  <input type="text" name="fullName" required placeholder="Ej. Carlos Mendoza" defaultValue={editUser?.fullName || ''} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Rol Asignado</label>
                  <select name="role" required defaultValue={editUser?.role || 'CLIENTE'} style={{ width: '100%', backgroundColor: '#f1f8ff', borderColor: 'var(--primary)' }}>
                    <option value="CLIENTE">Usuario/Cliente Interno</option>
                    <option value="AGENTE">Agente Especializado</option>
                    <option value="ADMINISTRADOR">Administrador Maestro</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Empresa / Entidad</label>
                  <input type="text" name="company" required defaultValue={editUser?.company || "HelpWork Corp"} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Departamento Interno</label>
                  <select name="department" required defaultValue={editUser?.department || 'Global'} style={{ width: '100%' }}>
                    <option value="Global">Acceso Global</option>
                    <option value="Desarrollo">Desarrollo de Software</option>
                    <option value="Nomina">Nómina y Fiscal</option>
                    <option value="Ventas">Ventas Comerciales</option>
                    <option value="Soporte IT interno">Soporte Tecnológico IT</option>
                    <option value="Redes y Comunicaciones">Redes e Infra</option>
                    <option value="Aplicativos y Software">Aplicativos y ERP</option>
                    <option value="Seguridad Interna">Seguridad de la Info.</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Cargo Actual</label>
                  <input type="text" name="position" required placeholder="Ej. Coordinador Comercial" defaultValue={editUser?.position || ''} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Estado Operativo</label>
                  <select name="isActive" required defaultValue={editUser ? String(editUser.isActive) : "true"} style={{ width: '100%' }}>
                    <option value="true">Activo (Acceso Permitido)</option>
                    <option value="false">Inactivo (Acceso Denegado)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', marginTop: '16px', backgroundColor: '#f9f9f9', padding: '16px', border: '1px solid #eee' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Usuario en el Sistema</label>
                  <input type="text" name="username" required placeholder="Ej. C.Mendoza" defaultValue={editUser?.username || ''} style={{ width: '100%' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '12px' }}>Clave de Acceso</label>
                  <input type="text" name="password" required defaultValue={editUser?.password || "Temporal123"} style={{ width: '100%' }} />
                </div>
              </div>

              {editUser ? (
                <button type="submit" style={{ marginTop: '8px', fontSize: '15px', backgroundColor: 'var(--primary)' }}>Guardar Cambios Actualizados</button>
              ) : (
                <button type="submit" style={{ marginTop: '8px', fontSize: '15px' }}>✚ Registrar Empleado en Base de Datos</button>
              )}
            </form>
          </div>

          <div className="card" style={{ flex: 1.2 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
              <h3 style={{ margin: 0 }}>Directorio Oficial de la Empresa</h3>
              <span style={{ fontSize: '12px', color: '#888' }}>Total: {allUsers.length}</span>
            </div>

            <form method="GET" style={{ display: 'flex', gap: '12px', marginBottom: '24px', backgroundColor: '#f9f9f9', padding: '12px', border: '1px solid #ddd' }}>
              <input type="text" name="search" placeholder="Buscar empleado o username..." defaultValue={querySearch} style={{ flex: 2, padding: '8px' }} />
              <select name="filterRole" defaultValue={queryRole} style={{ flex: 1, padding: '8px' }}>
                <option value="">TODOS</option>
                <option value="CLIENTE">Clientes Internos</option>
                <option value="AGENTE">Agentes Soporte</option>
                <option value="ADMINISTRADOR">Administradores</option>
              </select>
              <button type="submit" style={{ padding: '8px 16px' }}>Filtrar</button>
              {(querySearch || queryRole) && (
                <Link href="/admin/users" style={{ padding: '8px 16px', backgroundColor: '#ddd', color: '#333', textDecoration: 'none', fontWeight: 'bold', fontSize: '12px', display: 'flex', alignItems: 'center' }}>Limpiar</Link>
              )}
            </form>

            <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
              <table className="interactive-table" style={{ fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th>Credencial</th>
                    <th>Privilegio</th>
                    <th>Estado</th>
                    <th>Configurar</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers.map(u => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.username}</strong>
                        <div style={{ fontSize: '11px', color: '#777', marginTop: '2px' }}>{u.fullName}</div>
                        <div style={{ fontSize: '10px', color: '#999', marginTop: '2px' }}>{u.department}</div>
                      </td>
                      <td><span className="badge abierto" style={{ backgroundColor: '#eee', borderColor: '#ccc', color: '#333' }}>{u.role}</span></td>
                      <td>
                        {u.isActive ? (
                          <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>ACTIVO</span>
                        ) : (
                          <span style={{ color: 'red', fontWeight: 'bold' }}>INACTIVO</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                          <Link href={`/admin/users?editUserId=${u.id}${querySearch ? '&search=' + querySearch : ''}${queryRole ? '&filterRole=' + queryRole : ''}`}
                            style={{ backgroundColor: '#fff', border: '1px solid #111', padding: '6px 12px', fontSize: '11px', color: '#111', textDecoration: 'none', textAlign: 'center', fontWeight: 'bold' }}>
                            Editar Perfil
                          </Link>

                          <form action={async () => { 'use server'; const { toggleUserStatus } = await import('../../ticket-actions'); await toggleUserStatus(u.id, u.isActive) }}>
                            {u.isActive ? (
                              <button type="submit" style={{ width: '100%', backgroundColor: 'black', padding: '6px 12px', fontSize: '11px' }}>Suspender</button>
                            ) : (
                              <button type="submit" style={{ width: '100%', backgroundColor: '#4caf50', padding: '6px 12px', fontSize: '11px' }}>Reactivar</button>
                            )}
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {allUsers.length === 0 && (
                <div style={{ padding: '32px', textAlign: 'center', border: '1px dashed #ccc' }}>
                  <p style={{ color: 'var(--text-muted)' }}>Ningún usuario coincide con los filtros aplicados.</p>
                </div>
              )}
            </div>
          </div>

        </section>
      </main>
    </div>
  )
}
