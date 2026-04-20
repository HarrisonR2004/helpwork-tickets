import { getCurrentUser, logoutAction } from '../actions'
import { assignTicket, updateTicketStatus } from '../ticket-actions'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function AdminDashboard(props: {
  searchParams: Promise<{ search?: string, status?: string, ticketId?: string }>
}) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMINISTRADOR') redirect('/')

  const querySearch = searchParams?.search || '';
  const queryStatus = searchParams?.status || '';

  const whereClause: any = {};
  
  if (querySearch) {
    const isNum = !isNaN(parseInt(querySearch));
    whereClause.OR = [
      ...(isNum ? [{ id: parseInt(querySearch) }] : []),
      { title: { contains: querySearch } },
      { creator: { fullName: { contains: querySearch } } },
      { assignedAgent: { username: { contains: querySearch } } }
    ];
  }
  
  if (queryStatus) {
    whereClause.status = queryStatus;
  }

  const [tickets, allUsers] = await Promise.all([
    prisma.ticket.findMany({ 
      where: whereClause,
      include: { creator: true, assignedAgent: true, comments: { orderBy: { createdAt: 'desc' }, take: 1, include: { author: true } } }, 
      orderBy: { dueDate: 'asc' } 
    }),
    prisma.user.findMany({ orderBy: { department: 'asc' } })
  ])

  const agents = allUsers.filter(u => u.role === 'AGENTE');

  const activeTicketId = searchParams?.ticketId ? parseInt(searchParams.ticketId) : null
  const activeTicket = activeTicketId ? await prisma.ticket.findUnique({
    where: { id: activeTicketId },
    include: { creator: true, comments: { include: { author: true }, orderBy: { createdAt: 'asc' } } }
  }) : null;

  const notificationTickets = tickets.filter(t => t.status !== 'CERRADO' && t.escalatedToId === user.id);

  // Para escalar / reasignar solicitudes a otros roles
  const staffUsers = await prisma.user.findMany({
    where: { role: { in: ['ADMINISTRADOR', 'AGENTE'] }, id: { not: user.id } },
    orderBy: { fullName: 'asc' }
  });

  const totalTickets = tickets.length;
  const closedTickets = tickets.filter(t => t.status === 'CERRADO').length;
  const overdueTickets = tickets.filter(t => t.status !== 'CERRADO' && new Date(t.dueDate) < new Date()).length;

  return (
    <div className="dashboard-layout">
      {/* Sidebar Oscuro y Formal */}
      <aside className="sidebar">
        <div className="sidebar-brand">
           <div style={{ fontSize: '18px', fontWeight: 'bold' }}>HelpWork</div>
           <div style={{ color: '#aaa', fontSize: '12px', marginTop: '4px' }}>Control Global</div>
        </div>
        <nav className="sidebar-nav">
          <div style={{ padding: '0 24px', margin: '16px 0 8px 0', fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>Dashboard</div>
          <Link href="/admin" className="sidebar-link active">Tickets y Operaciones</Link>
          <Link href="/admin/users" className="sidebar-link">Personal y Cuentas</Link>
          <form action={logoutAction} style={{ marginTop: 'auto' }}>
            <button type="submit" style={{ width: '100%', backgroundColor: '#222', color: '#ccc', textAlign: 'left', padding: '16px 24px', marginTop: '32px' }}>⏏ Cerrar Sesión Segura</button>
          </form>
        </nav>
      </aside>
      
      <main className="main-content">
        <header className="header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '32px' }}>
          <h2>Gestión Máxima: {user.fullName}</h2>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Administrador de Entorno - Visión Global</span>
        </header>

        {/* Notificaciones / Novedades */}
        {notificationTickets.length > 0 && (
          <section className="card shadow-boost" style={{ marginBottom: '32px', borderLeft: '4px solid #e53935' }}>
            <h3 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{ animation: 'pulse 2s infinite' }}>🔔</span> Solicitudes Directas de Ayuda / Permisos</h3>
            <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '8px' }}>
              {notificationTickets.map(t => (
                <Link key={t.id} href={`/admin?ticketId=${t.id}`} style={{ minWidth: '250px', backgroundColor: t.escalatedToId === user.id ? '#fff0f0' : '#fff5f5', border: t.escalatedToId === user.id ? '1px solid #e53935' : '1px solid #ffcdd2', padding: '16px', textDecoration: 'none', color: '#333', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#d32f2f', textTransform: 'uppercase' }}>
                    {t.escalatedToId === user.id ? '🚨 ALERTA ESCALADA HACIA TI' : 'El usuario ha respondido'}
                  </span>
                  <strong style={{ fontSize: '14px' }}>Ticket #{t.id}</strong>
                  <span style={{ fontSize: '13px' }}>{t.title}</span>
                  <span style={{ fontSize: '12px', color: '#888' }}>Mesa: {t.requestedDepartment}</span>
                  <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold', marginTop: 'auto' }}>Entrar al Chat ➔</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Cajas de Métricas Superiores Adaptables */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '32px' }}>
          <div className="card shadow-boost" style={{ borderTop: '4px solid var(--primary)', padding: '24px' }}>
            <h4 style={{ margin: '0 0 12px 0', color: 'var(--text-muted)', fontSize: '13px', textTransform: 'uppercase' }}>Volumen Visualizado</h4>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
               <span style={{ fontSize: '36px', fontWeight: '900', color: '#111' }}>{totalTickets}</span>
               <span style={{ fontSize: '12px', color: '#888' }}>Tickets bajo filtro</span>
            </div>
          </div>
          <div className="card shadow-boost" style={{ borderTop: '4px solid #4caf50', padding: '24px' }}>
            <h4 style={{ margin: '0 0 12px 0', color: 'var(--text-muted)', fontSize: '13px', textTransform: 'uppercase' }}>Tasa de Cierre</h4>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
               <span style={{ fontSize: '36px', fontWeight: '900', color: '#111' }}>{closedTickets}</span>
               <span style={{ fontSize: '12px', color: '#888' }}>Tickets gestionados</span>
            </div>
          </div>
          <div className="card shadow-boost" style={{ borderTop: '4px solid #d32f2f', padding: '24px' }}>
            <h4 style={{ margin: '0 0 12px 0', color: 'var(--text-muted)', fontSize: '13px', textTransform: 'uppercase' }}>Alertas de SLA (Riesgo)</h4>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
               <span style={{ fontSize: '36px', fontWeight: '900', color: overdueTickets > 0 ? '#d32f2f' : '#111' }}>{overdueTickets}</span>
               <span style={{ fontSize: '12px', color: '#888' }}>Tickets vencidos act.</span>
            </div>
          </div>
        </section>

        <section style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>

          {/* Seccion Full: Control Macro de Tickets */}
          <div className="card shadow-boost" style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h3 style={{ margin: '0 0 8px 0' }}>Supervisión de Operaciones</h3>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Mesa absoluta de rastreo de tickets corporativos.</p>
              </div>
              <span className="badge cerrado">Panel Restringido</span>
            </div>
            
            {/* HERRAMIENTA DE FILTRADO NATIVA SIN CLIENT COMPONENTS */}
            <form method="GET" style={{ display: 'flex', gap: '16px', marginBottom: '24px', backgroundColor: '#f9f9f9', padding: '16px', border: '1px solid #ddd' }}>
               {activeTicketId && <input type="hidden" name="ticketId" value={activeTicketId} />}
               <input type="text" name="search" placeholder="ID de ticket, empleado o tema..." defaultValue={querySearch} style={{ flex: 2, padding: '10px' }} />
               <select name="status" defaultValue={queryStatus} style={{ flex: 1, padding: '10px' }}>
                 <option value="">TODOS LOS ESTADOS</option>
                 <option value="ABIERTO">Abierto Múltiple</option>
                 <option value="EN_PROGRESO">En Progreso Activo</option>
                 <option value="CERRADO">Cerrado Completado</option>
               </select>
               <button type="submit" style={{ padding: '10px 24px' }}>FILTRAR BÚSQUEDA</button>
               {(querySearch || queryStatus) && (
                 <Link href={`/admin${activeTicketId ? '?ticketId='+activeTicketId : ''}`} style={{ padding: '10px 24px', backgroundColor: '#555', color: 'white', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center' }}>Limpiar Filtros</Link>
               )}
            </form>

            <table className="interactive-table">
              <thead>
                <tr>
                  <th>Caso / Detalles</th>
                  <th>Área Solicitada</th>
                  <th>Agente Responsable</th>
                  <th>Control de Estado</th>
                  <th>Atribución y Controles Especiales</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(ticket => {
                  const now = new Date();
                  const due = new Date(ticket.dueDate);
                  const isOverdue = now > due && ticket.status !== 'CERRADO';

                  return (
                    <tr key={ticket.id} style={isOverdue ? { backgroundColor: '#fff5f5' } : {}}>
                      <td>
                        <strong style={{ fontSize: '14px' }}>#{ticket.id} - {ticket.title}</strong>
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '6px' }}><strong>De:</strong> {ticket.creator?.fullName}</div>
                        {isOverdue && <div style={{ fontSize: '11px', color: 'red', fontWeight: 'bold', marginTop: '4px' }}>⚠️ SLA VENCIDO</div>}
                      </td>
                      <td>
                         <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--primary)' }}>{ticket.requestedDepartment}</span>
                         <div style={{ fontSize: '11px', marginTop: '4px', color: '#888' }}>{ticket.requestType}</div>
                      </td>
                      <td>
                         {ticket.assignedAgent ? (
                           <div style={{ display: 'inline-block', fontSize: '13px', padding: '4px 8px', backgroundColor: '#e3f2fd', color: '#0d47a1', border: '1px solid #bbdefb' }}>
                             <strong>{ticket.assignedAgent.username}</strong>
                           </div>
                         ) : (
                           <span style={{ fontSize: '13px', color: 'red', fontWeight: 'bold' }}>Esperando Agente</span>
                         )}
                      </td>
                      <td>
                        <span className={`badge ${ticket.status.toLowerCase()}`}>{ticket.status}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <form action={async (fd) => { 'use server'; await assignTicket(ticket.id, fd); }} style={{ display: 'flex' }}>
                            <select name="agentId" style={{ flex: 1, padding: '8px', fontSize: '12px', borderRight: 'none' }}>
                              <option value="">-- Elige Agente --</option>
                              {agents.filter(a => a.department === ticket.requestedDepartment || a.department === 'Global').map(ag => (
                                <option key={ag.id} value={ag.id}>{ag.username}</option>
                              ))}
                            </select>
                            <button type="submit" style={{ padding: '8px', fontSize: '11px', backgroundColor: '#000' }}>ASIGNAR</button>
                          </form>

                          {ticket.status === 'CERRADO' && (
                            <form action={async () => { 'use server'; await updateTicketStatus(ticket.id, 'ABIERTO', user.role); }}>
                              <button type="submit" style={{ width: '100%', backgroundColor: '#d32f2f', padding: '8px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                ⚠ Forzar Apertura
                              </button>
                            </form>
                          )}
                          <Link href={`/admin?ticketId=${ticket.id}${querySearch ? '&search='+querySearch : ''}${queryStatus ? '&status='+queryStatus : ''}`} 
                                style={{ padding: '8px 16px', backgroundColor: activeTicketId === ticket.id ? '#000' : '#444', color: 'white', textDecoration: 'none', display: 'inline-block', fontWeight: 'bold', fontSize: '11px', textAlign: 'center' }}>
                            {activeTicketId === ticket.id ? 'Viendo Chat' : 'Inspeccionar Timeline'} ➔
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            
            {tickets.length === 0 && (
                <div style={{ padding: '48px', textAlign: 'center', color: '#888' }}>No se encontraron resultados para los filtros indicados.</div>
            )}
          </div>

          {activeTicket && (
            <div className="card shadow-boost" style={{ flex: 0.9, borderTop: '4px solid #000', position: 'sticky', top: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, color: '#111' }}>Timeline: #{activeTicket.id}</h3>
                <Link prefetch={false} href={`/admin?${querySearch ? 'search='+querySearch+'&' : ''}${queryStatus ? 'status='+queryStatus : ''}`} style={{ color: 'var(--text-main)', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold', border: '1px solid #ddd', padding: '4px 8px' }}>X Cerrar</Link>
              </div>
              
              {activeTicket.escalatedToId === user.id && (
                 <div style={{ padding: '12px', backgroundColor: '#ffebee', color: '#c62828', textAlign: 'center', fontWeight: 'bold', fontSize: '13px', border: '1px dashed #ef9a9a', marginBottom: '16px' }}>
                   ¡Requiere tu Autorización / Intervención Directa!
                 </div>
              )}
              
              <div style={{ margin: '16px 0', padding: '16px 0', maxHeight: '400px', overflowY: 'auto' }}>
                {activeTicket.comments.length === 0 ? <p style={{ fontSize: '13px', color: '#999', textAlign: 'center', padding: '24px' }}>No hay mensajes registrados.</p> : null}
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {activeTicket.comments.map(comment => (
                    <div key={comment.id} style={{ padding: '12px 16px', backgroundColor: comment.author.role === 'ADMINISTRADOR' ? '#fff9c4' : comment.author.role === 'AGENTE' ? '#e3f2fd' : '#f5f5f5', borderLeft: `4px solid ${comment.author.role === 'ADMINISTRADOR' ? '#fbc02d' : comment.author.role === 'AGENTE' ? 'var(--primary)' : '#999'}` }}>
                      <p style={{ fontSize: '11px', fontWeight: 'bold', margin: '0 0 8px 0', color: '#555', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{comment.author.fullName} ({comment.author.role})</span>
                        <span style={{ fontWeight: 'normal' }}>{comment.createdAt.toLocaleString()}</span>
                      </p>
                      <p style={{ margin: '0', fontSize: '13px', lineHeight: '1.5', color: '#222' }}>{comment.content}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', padding: '16px' }}>
                <form action={async (fd) => { "use server"; const { addComment } = await import('../ticket-actions'); await addComment(fd, activeTicket.id, user.id); }} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Respuesta de Autoridad (Administrador)</label>
                  <textarea name="content" required rows={3} placeholder="Escribe tu autorización o mensaje..." style={{ resize: 'vertical' }}></textarea>
                  
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                     <button type="submit" style={{ padding: '8px 16px', fontSize: '13px', backgroundColor: '#000' }}>Autorizar / Enviar Respuesta ➔</button>
                  </div>
                </form>

                <div style={{ borderTop: '1px solid #ddd', margin: '24px -16px 16px -16px' }}></div>
                
                <div style={{ padding: '16px', backgroundColor: '#f9f9f9', border: '1px solid #ddd' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>ESCALAR O SOLICITAR AYUDA A TERCEROS:</span>
                  <form action={async (fd) => { "use server"; const { escalateTicket } = await import('../ticket-actions'); await escalateTicket(activeTicket.id, fd.get('targetUserId') as string) }} style={{ display: 'flex', gap: '8px' }}>
                    <select name="targetUserId" required style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                      <option value="">-- Selecciona Administrador / Agente --</option>
                      {staffUsers.map(staff => (
                         <option key={staff.id} value={staff.id}>{staff.fullName} ({staff.role})</option>
                      ))}
                    </select>
                    <button type="submit" style={{ backgroundColor: '#e53935', fontSize: '12px', padding: '8px 16px', letterSpacing: '1px' }}>🚨 ENVIAR ALERTA</button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>

      </main>
    </div>
  )
}
