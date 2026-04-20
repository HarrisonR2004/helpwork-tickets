import { getCurrentUser, logoutAction } from '../actions'
import { createTicket } from '../ticket-actions'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function UserDashboard(props: {
  searchParams: Promise<{ ticketId?: string, search?: string, status?: string }>
}) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser()
  if (!user || user.role !== 'CLIENTE') redirect('/')

  // Filtering Logic
  const querySearch = searchParams?.search || '';
  const queryStatus = searchParams?.status || '';

  const whereClause: any = { creatorId: user.id };
  
  if (querySearch) {
    const isNum = !isNaN(parseInt(querySearch));
    whereClause.OR = [
      ...(isNum ? [{ id: parseInt(querySearch) }] : []),
      { title: { contains: querySearch } }
    ];
  }
  
  if (queryStatus) {
    whereClause.status = queryStatus;
  }

  const tickets = await prisma.ticket.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    include: { comments: { orderBy: { createdAt: 'desc' }, take: 1, include: { author: true } } }
  })

  // Modal / Timeline view
  const activeTicketId = searchParams?.ticketId ? parseInt(searchParams.ticketId) : null
  const activeTicket = activeTicketId ? await prisma.ticket.findUnique({
    where: { id: activeTicketId, creatorId: user.id },
    include: { comments: { include: { author: true }, orderBy: { createdAt: 'asc' } } }
  }) : null;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
           <div style={{ fontSize: '18px', fontWeight: 'bold' }}>HelpWork</div>
           <div style={{ color: '#aaa', fontSize: '12px', marginTop: '4px' }}>Área de Cliente</div>
        </div>
        <nav className="sidebar-nav">
          <div style={{ padding: '0 24px', margin: '16px 0 8px 0', fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>ACCIONES</div>
          <Link href="/user" className="sidebar-link active">✚ Nueva Solicitud</Link>
          <div style={{ padding: '0 24px', margin: '24px 0 8px 0', fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>MI PERFIL</div>
          <p style={{ margin: '0 24px', fontSize: '12px', color: '#999' }}>Empresa:<br/><strong style={{color: 'white'}}>{user.company}</strong></p>
          
          <form action={logoutAction} style={{ marginTop: 'auto' }}>
            <button type="submit" style={{ width: '100%', backgroundColor: '#222', color: '#ccc', textAlign: 'left', padding: '16px 24px', marginTop: '32px' }}>⏏ Cerrar Sesión</button>
          </form>
        </nav>
      </aside>
      
      <main className="main-content">
        <header className="header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '32px' }}>
          <h2>Portal de Servicios Básicos</h2>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Hola, {user.fullName} ({user.position})</span>
        </header>

        <section style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
          
          <div style={{ flex: '1.2', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            {/* Formulario de Solicitud */}
            <div className="card shadow-boost" style={{ borderTop: '4px solid var(--primary)' }}>
              <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Generar Nuevo Ticket</h3>
              <form action={async (fd) => { "use server"; await createTicket(fd, user.id) }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div style={{ padding: '16px', backgroundColor: '#f9fafa', border: '1px dashed #ccc', marginBottom: '8px' }}>
                  <p style={{ margin: '0 0 12px 0', fontSize: '12px', fontWeight: 'bold', color: '#888', textTransform: 'uppercase' }}>Datos Pre-cargados a su solicitud</p>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '11px', color: '#555' }}>Nombre Solicitante</label>
                      <input type="text" value={user.fullName} readOnly style={{ backgroundColor: '#eee', color: '#666', padding: '8px' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '11px', color: '#555' }}>Cargo en {user.company}</label>
                      <input type="text" value={user.position} readOnly style={{ backgroundColor: '#eee', color: '#666', padding: '8px' }} />
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '13px' }}>Asunto Breve del Ticket</label>
                  <input type="text" name="title" required placeholder="Fallo en la herramienta o Necesito acceso..." />
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '13px' }}>1. Clasificación</label>
                    <select name="requestType" required>
                      <option value="Requerimiento">Nuevo Requerimiento</option>
                      <option value="Incidencia">Incidencia Simple</option>
                      <option value="Fallo o error">Fallo o Error Grave</option>
                      <option value="Otro">Otro Tipo</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '13px' }}>2. Enviar a Área</label>
                    <select name="requestedDepartment" required>
                      <option value="Soporte IT interno">Soporte IT interno</option>
                      <option value="Desarrollo">Desarrollo de Software</option>
                      <option value="Nomina">Nómina y RRHH</option>
                      <option value="Redes y Comunicaciones">Redes y Comunicaciones</option>
                      <option value="Aplicativos y Software">Aplicativos Clave</option>
                      <option value="Seguridad Interna">Seguridad Interna</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '13px' }}>Descripción Extensa</label>
                  <textarea name="description" required rows={4} placeholder="Por favor detalla tu necesidad..."></textarea>
                </div>

                <div style={{ border: '1px solid #ccc', padding: '16px', backgroundColor: '#fafcfd' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '13px' }}>Documento Adicional (📸 Foto o PDF)</label>
                  <input type="file" name="file" style={{ border: 'none', backgroundColor: 'transparent', padding: '0' }} />
                </div>

                <button type="submit" style={{ marginTop: '16px', fontSize: '15px', padding: '16px' }}>Emitir Solicitud Formal ➔</button>
              </form>
            </div>
          </div>
          
          <div style={{ flex: '2', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            {/* Notificaciones para el Usuario */}
            {tickets.some(t => t.reopenedAt && t.status !== 'CERRADO') && (
              <section className="card shadow-boost" style={{ borderLeft: '4px solid #f57c00', backgroundColor: '#fff8f1' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#e65100', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📢</span> Tickets Reactivados por Administración
                </h4>
                <div style={{ display: 'flex', gap: '12px', flexDirection: 'column' }}>
                  {tickets.filter(t => t.reopenedAt && t.status !== 'CERRADO').map(t => (
                    <Link key={t.id} href={`/user?ticketId=${t.id}`} style={{ textDecoration: 'none', color: '#111', fontSize: '13px', display: 'flex', justifyContent: 'space-between', padding: '8px', border: '1px solid #ffe0b2', backgroundColor: '#fff' }}>
                      <strong>#{t.id} - {t.title}</strong>
                      <span style={{ color: '#f57c00', fontWeight: 'bold' }}>Ver Detalles ➔</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Mi Historial de Solicitudes</h3>
              
              <form method="GET" style={{ display: 'flex', gap: '12px', marginBottom: '24px', backgroundColor: '#f9f9f9', padding: '16px', border: '1px solid #ddd' }}>
                 {activeTicketId && <input type="hidden" name="ticketId" value={activeTicketId} />}
                 <input type="text" name="search" placeholder="Ej: Fallo en red o ID del Ticket" defaultValue={querySearch} style={{ flex: 2, padding: '10px' }} />
                 <select name="status" defaultValue={queryStatus} style={{ flex: 1, padding: '10px' }}>
                   <option value="">TODOS</option>
                   <option value="ABIERTO">Abiertos</option>
                   <option value="EN_PROGRESO">Bajo Revisión</option>
                   <option value="CERRADO">Finalizados</option>
                 </select>
                 <button type="submit" style={{ padding: '10px 16px' }}>Buscar</button>
                 {(querySearch || queryStatus) && (
                   <Link href={`/user${activeTicketId ? '?ticketId='+activeTicketId : ''}`} style={{ padding: '10px 16px', backgroundColor: '#ddd', color: '#333', textDecoration: 'none', fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center' }}>Limpiar</Link>
                 )}
              </form>

              {tickets.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', border: '1px dashed #ccc' }}>
                   <p style={{ color: 'var(--text-muted)' }}>No encontramos tickets bajo esos filtros (o tu historial está vacío).</p>
                </div>
              ) : (
                <table className="interactive-table">
                  <thead>
                    <tr>
                      <th>Info. Básica</th>
                      <th>Estado</th>
                      <th>SLA Restante</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map(ticket => {
                      const now = new Date();
                      const due = new Date(ticket.dueDate);
                      const isOverdue = now > due && ticket.status !== 'CERRADO';
                      const diffTime = due.getTime() - now.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      
                      return (
                        <tr key={ticket.id} style={isOverdue ? { backgroundColor: '#fff5f5' } : {}}>
                          <td>
                            <strong style={{ fontSize: '15px' }}>#{ticket.id} - {ticket.title}</strong>
                            <p style={{ fontSize: '12px', margin: '4px 0 0 0', color: 'var(--text-muted)' }}>Mesa: {ticket.requestedDepartment} ({ticket.requestType})</p>
                          </td>
                          <td>
                            <span className={`badge ${ticket.status.toLowerCase()}`}>
                              {ticket.status}
                            </span>
                          </td>
                          <td>
                            {ticket.status === 'CERRADO' ? (
                              <span style={{ color: 'gray', fontWeight: 'bold', fontSize: '13px' }}>Cumplido</span>
                            ) : isOverdue ? (
                              <span style={{ color: '#d32f2f', fontWeight: '900', fontSize: '14px' }}>Vencido</span>
                            ) : (
                             <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#444' }}>Faltan {diffDays} días</span>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <Link href={`/user?ticketId=${ticket.id}${querySearch ? '&search='+querySearch : ''}${queryStatus ? '&status='+queryStatus : ''}`} 
                                    style={{ padding: '8px 16px', border: activeTicketId === ticket.id ? '1px solid transparent' : '1px solid var(--primary)', backgroundColor: activeTicketId === ticket.id ? '#111' : 'transparent', color: activeTicketId === ticket.id ? 'white' : 'var(--primary)', textDecoration: 'none', display: 'inline-block', fontWeight: 'bold', fontSize: '12px' }}>
                                Ver Timeline
                              </Link>
                              {ticket.comments.length > 0 && ticket.comments[0].authorId !== user.id && ticket.status !== 'CERRADO' && (
                                <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'white', backgroundColor: '#e53935', padding: '4px 10px', textAlign: 'center', animation: 'pulse 2s infinite', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  💬 ¡Nuevo Comentario!
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal/Timeline para el Cliente */}
            {activeTicket && (
              <div className="card shadow-boost" style={{ borderLeft: '4px solid #111' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '16px', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0 }}>Visualizando Ticket #{activeTicket.id}</h3>
                  <Link prefetch={false} href={`/user?${querySearch ? 'search='+querySearch+'&' : ''}${queryStatus ? 'status='+queryStatus : ''}`} style={{ color: 'var(--text-main)', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold', border: '1px solid #ddd', padding: '4px 8px' }}>X Cerrar</Link>
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <p style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold' }}>{activeTicket.title}</p>
                  <p style={{ fontSize: '14px', lineHeight: '1.6', margin: 0, color: '#444' }}>{activeTicket.description}</p>
                </div>

                <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', textTransform: 'uppercase' }}>Progreso de Soporte (Chat)</h4>
                {activeTicket.comments.length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#999', backgroundColor: '#f9f9f9', padding: '16px', textAlign: 'center' }}>Soporte aún no ha respondido o no has hecho comentarios.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', borderBottom: '1px solid #ddd', paddingBottom: '24px', marginBottom: '24px' }}>
                    {activeTicket.comments.map(comment => (
                      <div key={comment.id} style={{ padding: '16px', backgroundColor: comment.author.role === 'AGENTE' ? '#e8f4fd' : '#f5f5f5', border: '1px solid #eee' }}>
                        <p style={{ fontSize: '12px', fontWeight: 'bold', margin: '0 0 8px 0', color: '#333' }}>
                          {comment.author.fullName} <span style={{ color: '#aaa', fontWeight: 'normal' }}>el {comment.createdAt.toLocaleString()}</span>
                        </p>
                        <p style={{ margin: '0', fontSize: '14px' }}>{comment.content}</p>
                        {comment.fileUrl && <a href={comment.fileUrl} target="_blank" style={{ display: 'inline-block', marginTop: '8px', fontSize: '12px', fontWeight: 'bold', color: 'var(--primary)' }}>📎 Ver Archivo Entregado</a>}
                      </div>
                    ))}
                  </div>
                )}

                {activeTicket.status !== 'CERRADO' && (
                  <div>
                    <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', textTransform: 'uppercase' }}>Añadir Información Adicional</h4>
                    <form action={async (fd) => { "use server"; const { addComment } = await import('../ticket-actions'); await addComment(fd, activeTicket.id, user.id); }} style={{ display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: '#f9fafa', padding: '16px', border: '1px dashed #ccc' }}>
                      <textarea name="content" required rows={3} placeholder="Escribe tu respuesta o provee los datos adicionales requeridos aquí..." style={{ padding: '12px', border: '1px solid #ccc', resize: 'vertical' }}></textarea>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                           <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555' }}>Adjuntar (opcional):</label>
                           <input type="file" name="file" style={{ fontSize: '12px', border: 'none', backgroundColor: 'transparent', padding: '0' }} />
                        </div>
                        <button type="submit" style={{ padding: '10px 24px', fontSize: '13px' }}>Enviar Respuesta</button>
                      </div>
                    </form>
                  </div>
                )}
                {activeTicket.status === 'CERRADO' && (
                  <div style={{ backgroundColor: '#f5f5f5', padding: '16px', textAlign: 'center', color: '#666', border: '1px solid #ddd', marginTop: '24px' }}>
                    <span style={{ fontSize: '18px' }}>🔒</span>
                    <p style={{ margin: '8px 0 0 0', fontSize: '13px', fontWeight: 'bold' }}>Este ticket se encuentra cerrado.</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px' }}>Ya no es posible añadir más comentarios. Si el problema persiste, por favor abre un nuevo ticket.</p>
                  </div>
                )}
              </div>
            )}
          </div>

        </section>
      </main>
    </div>
  )
}
