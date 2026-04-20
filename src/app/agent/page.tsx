import { getCurrentUser, logoutAction } from '../actions'
import { updateTicketStatus, addComment } from '../ticket-actions'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function AgentDashboard(props: {
  searchParams: Promise<{ ticketId?: string, search?: string, status?: string }>
}) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser()
  if (!user || user.role !== 'AGENTE') redirect('/')

  // Filtering Logic
  const querySearch = searchParams?.search || '';
  const queryStatus = searchParams?.status || '';

  // El agente solo ve: tickets asignados a él O escalados a él
  const baseConditions = {
    OR: [
      { assignedAgentId: user.id },
      { escalatedToId: user.id }
    ]
  };

  const whereClause: any = {
    AND: [baseConditions]
  };
  
  if (querySearch) {
    const isNum = !isNaN(parseInt(querySearch));
    whereClause.AND.push({
      OR: [
        ...(isNum ? [{ id: parseInt(querySearch) }] : []),
        { title: { contains: querySearch } },
        { creator: { fullName: { contains: querySearch } } },
        { creator: { company: { contains: querySearch } } }
      ]
    });
  }
  
  if (queryStatus) {
    whereClause.status = queryStatus;
  }

  const tickets = await prisma.ticket.findMany({
    where: whereClause,
    orderBy: { dueDate: 'asc' },
    include: { creator: true, comments: { orderBy: { createdAt: 'desc' }, take: 1, include: { author: true } } }
  })
  
  const notificationTickets = tickets.filter(t => 
    t.status !== 'CERRADO' && (
      (t.comments.length > 0 && t.comments[0].author.role !== 'AGENTE') || 
      t.escalatedToId === user.id ||
      t.reopenedAt !== null
    )
  );

  // Para el dropdown de escalar
  const staffUsers = await prisma.user.findMany({
    where: { role: { in: ['ADMINISTRADOR', 'AGENTE'] }, id: { not: user.id } },
    orderBy: { fullName: 'asc' }
  });

  // Ticket Modal/Timeline view
  const activeTicketId = searchParams?.ticketId ? parseInt(searchParams.ticketId) : null
  const activeTicket = activeTicketId ? await prisma.ticket.findUnique({
    where: { id: activeTicketId },
    include: { creator: true, comments: { include: { author: true }, orderBy: { createdAt: 'asc' } } }
  }) : null;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
           <div style={{ fontSize: '18px', fontWeight: 'bold' }}>HelpWork</div>
           <div style={{ color: '#aaa', fontSize: '12px', marginTop: '4px' }}>Panel de Soporte</div>
        </div>
        <nav className="sidebar-nav">
          <div style={{ padding: '0 24px', margin: '16px 0 8px 0', fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>MENÚ PRÍNCIPAL</div>
          <Link href="/agent" className="sidebar-link active">✓ Gestión de Tickets</Link>
          <div style={{ padding: '0 24px', margin: '24px 0 8px 0', fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>CUENTA</div>
          <p style={{ margin: '0 24px', fontSize: '12px', color: '#999' }}>Departamento:<br/><strong style={{color: 'white'}}>{user.department}</strong></p>
          
          <form action={logoutAction} style={{ marginTop: 'auto' }}>
            <button type="submit" style={{ width: '100%', backgroundColor: '#222', color: '#ccc', textAlign: 'left', padding: '16px 24px', marginTop: '32px' }}>⏏ Cerrar Sesión</button>
          </form>
        </nav>
      </aside>
      
      <main className="main-content">
        <header className="header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '32px' }}>
          <h2>Hola, {user.fullName}</h2>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Bienvenido a tu panel de atención - {user.position}</span>
        </header>

        {notificationTickets.length > 0 && (
          <section className="card shadow-boost" style={{ marginBottom: '32px', background: 'linear-gradient(135deg, #fff 0%, #fffafa 100%)', borderLeft: '5px solid #ff1744', borderRadius: '12px' }}>
            <h3 style={{ margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '12px', color: '#b71c1c' }}>
              <span className="pulse-icon" style={{ fontSize: '24px' }}>🔔</span> 
              Buzón de Atención Prioritaria ({notificationTickets.length})
            </h3>
            <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', padding: '4px 4px 16px 4px' }}>
              {notificationTickets.map(t => {
                let alertType = "Respuesta Reciente";
                let alertColor = "#2196f3";
                let alertBg = "#e3f2fd";
                
                if (t.escalatedToId === user.id) {
                  alertType = "🚨 ESCALAMIENTO";
                  alertColor = "#ff1744";
                  alertBg = "#fff0f2";
                } else if (t.reopenedAt) {
                  alertType = "♻️ TICKET REABIERTO";
                  alertColor = "#f57c00";
                  alertBg = "#fff3e0";
                }

                return (
                  <Link key={t.id} href={`/agent?ticketId=${t.id}`} style={{ 
                    minWidth: '280px', 
                    backgroundColor: alertBg, 
                    border: `1px solid ${alertColor}`, 
                    padding: '20px', 
                    textDecoration: 'none', 
                    color: '#333', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '10px',
                    borderRadius: '8px',
                    transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                  }} className="hover-lift">
                    <span style={{ fontSize: '11px', fontWeight: '900', color: alertColor, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{alertType}</span>
                    <strong style={{ fontSize: '15px', color: '#1a1a1a' }}>Ticket #{t.id}</strong>
                    <span style={{ fontSize: '13px', lineHeight: '1.4', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{t.title}</span>
                    <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', color: '#666' }}>{t.reopenedAt ? `Desde: ${t.reopenedAt.toLocaleDateString()}` : `Cliente: ${t.creator.company}`}</span>
                      <span style={{ fontSize: '13px', color: alertColor, fontWeight: 'bold' }}>Gestionar ➔</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
          
          <div className="card" style={{ flex: 1.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
              <h3 style={{ margin: 0 }}>Cola de Resoluciones</h3>
              <span className="badge abierto" style={{ backgroundColor: '#e3f2fd', color: '#111', borderColor: 'transparent' }}>Dpto: {user.department}</span>
            </div>
            
            <form method="GET" style={{ display: 'flex', gap: '12px', marginBottom: '24px', backgroundColor: '#fafcfd', padding: '16px', border: '1px solid #eee' }}>
               {/* Usamos inputs hidden para que activeTicketId no se borre si ya estaba abierto al filtrar */}
               {activeTicketId && <input type="hidden" name="ticketId" value={activeTicketId} />}
               <input type="text" name="search" placeholder="Buscar ticket, cliente o asunto..." defaultValue={querySearch} style={{ flex: 2, padding: '10px' }} />
               <select name="status" defaultValue={queryStatus} style={{ flex: 1, padding: '10px' }}>
                 <option value="">TODOS</option>
                 <option value="ABIERTO">Abiertos</option>
                 <option value="EN_PROGRESO">En Progreso</option>
                 <option value="CERRADO">Cerrados</option>
               </select>
               <button type="submit" style={{ padding: '10px 16px' }}>Buscar</button>
               {(querySearch || queryStatus) && (
                 <Link href={`/agent${activeTicketId ? '?ticketId='+activeTicketId : ''}`} style={{ padding: '10px 16px', backgroundColor: '#ddd', color: '#333', textDecoration: 'none', fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center' }}>Limpiar</Link>
               )}
            </form>

            <table className="interactive-table">
              <thead>
                <tr>
                  <th>SLA Time</th>
                  <th>Detalle del Ticket</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(ticket => {
                  const now = new Date();
                  const due = new Date(ticket.dueDate);
                  const diffTime = due.getTime() - now.getTime();
                  const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
                  const isOverdue = diffHours < 0 && ticket.status !== 'CERRADO';

                  return (
                    <tr key={ticket.id} style={isOverdue ? { backgroundColor: '#fff5f5' } : {}}>
                      <td>
                        {ticket.status === 'CERRADO' ? (
                          <span style={{ color: 'gray', fontWeight: 'bold' }}>--</span>
                        ) : isOverdue ? (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ color: '#d32f2f', fontWeight: '900', fontSize: '16px' }}>VENCIDO</span>
                            <span style={{ fontSize: '12px', color: '#d32f2f' }}>URGENTE</span>
                          </div>
                        ) : (
                          <span style={{ fontWeight: 'bold', fontSize: '16px', color: diffHours <= 24 ? '#d32f2f' : 'inherit' }}>
                            {diffHours} hrs
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                           <strong style={{ fontSize: '15px' }}>#{ticket.id} - {ticket.title}</strong>
                           <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>De: <strong>{ticket.creator.fullName}</strong> ({ticket.creator.company})</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${ticket.status.toLowerCase()}`}>{ticket.status}</span>
                      </td>
                      <td>
                        {/* Build link keeping filter params so they dont disappear when opening modal */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <Link href={`/agent?ticketId=${ticket.id}${querySearch ? '&search='+querySearch : ''}${queryStatus ? '&status='+queryStatus : ''}`} 
                                style={{ padding: '8px 16px', backgroundColor: activeTicketId === ticket.id ? '#000' : 'var(--primary)', color: 'white', textDecoration: 'none', display: 'inline-block', fontWeight: 'bold', fontSize: '12px', textAlign: 'center' }}>
                            Atender ➔
                          </Link>
                          {ticket.status !== 'CERRADO' && (
                            <>
                              {ticket.comments.length > 0 && ticket.comments[0].author.role !== 'AGENTE' && (
                                <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'white', backgroundColor: '#d32f2f', padding: '4px 8px', textAlign: 'center', animation: 'pulse 2s infinite', display: 'flex', alignItems: 'center', gap: '4px' }}>💬 NUEVO COMENTARIO</span>
                              )}
                              {ticket.escalatedToId === user.id && (
                                <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'white', backgroundColor: '#000', padding: '4px', textAlign: 'center' }}>🚨 ESCALADO</span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            
            {tickets.length === 0 && (
              <div style={{ padding: '32px', textAlign: 'center', backgroundColor: '#fff', border: '1px dashed #ddd', marginTop: '16px' }}>
                 <p style={{ color: 'var(--text-muted)', margin: 0 }}>🎉 No hay coincidencias o no tienes pendientes en tu área.</p>
              </div>
            )}
          </div>

          {activeTicket && (
            <div className="card shadow-boost" style={{ flex: 1.2, borderTop: '4px solid var(--primary)', position: 'sticky', top: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)' }}>Resolución Ticket #{activeTicket.id}</h3>
                <Link prefetch={false} href={`/agent?${querySearch ? 'search='+querySearch+'&' : ''}${queryStatus ? 'status='+queryStatus : ''}`} style={{ color: 'var(--text-main)', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold', border: '1px solid #ddd', padding: '4px 8px' }}>X Cerrar</Link>
              </div>
              <p style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 'bold' }}>{activeTicket.title}</p>
              
              <div style={{ backgroundColor: '#f5f5f5', padding: '16px', margin: '16px 0', borderLeft: '4px solid #ccc' }}>
                 <p style={{ fontSize: '14px', lineHeight: '1.6', margin: 0, color: '#333' }}>{activeTicket.description}</p>
              </div>

              {activeTicket.fileUrl && (
                <div style={{ margin: '16px 0' }}>
                   <a href={activeTicket.fileUrl} target="_blank" style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 'bold', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                     📎 Ver Archivo Adjunto Original
                   </a>
                </div>
              )}
              
              <div style={{ margin: '24px 0', padding: '16px 0', maxHeight: '350px', overflowY: 'auto' }}>
                <h4 style={{ margin: '0 0 16px 0', borderBottom: '1px solid #eee', paddingBottom: '8px' }}>Línea de Tiempo (Chat)</h4>
                
                {activeTicket.comments.length === 0 ? <p style={{ fontSize: '13px', color: '#999', textAlign: 'center', padding: '24px' }}>Aún no hay interacciones registradas en este ticket.</p> : null}
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {activeTicket.comments.map(comment => (
                    <div key={comment.id} style={{ padding: '12px 16px', backgroundColor: comment.author.role === 'AGENTE' ? '#e3f2fd' : '#f5f5f5', borderLeft: `4px solid ${comment.author.role === 'AGENTE' ? 'var(--primary)' : '#999'}` }}>
                      <p style={{ fontSize: '11px', fontWeight: 'bold', margin: '0 0 8px 0', color: '#555', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{comment.author.fullName} ({comment.author.role})</span>
                        <span style={{ fontWeight: 'normal' }}>{comment.createdAt.toLocaleString()}</span>
                      </p>
                      <p style={{ margin: '0', fontSize: '13px', lineHeight: '1.5', color: '#222' }}>{comment.content}</p>
                      {comment.fileUrl && <div style={{ marginTop: '8px' }}><a href={comment.fileUrl} target="_blank" style={{ fontSize: '12px', textDecoration: 'none', color: 'var(--primary)', fontWeight: 'bold' }}>📎 Archivo Adjunto Registrado</a></div>}
                    </div>
                  ))}
                </div>
              </div>

              {activeTicket.status !== 'CERRADO' ? (
                <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', padding: '16px' }}>
                  <form action={async (fd) => { "use server"; await addComment(fd, activeTicket.id, user.id); }} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Agregar comentario / soporte</label>
                    <textarea name="content" required rows={3} placeholder="Escribe tu informe o respuesta técnica..." style={{ resize: 'vertical' }}></textarea>
                    
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                       <input type="file" name="file" style={{ border: 'none', padding: 0, fontSize: '12px' }} />
                       <button type="submit" style={{ padding: '8px 16px', fontSize: '13px' }}>Responder ➔</button>
                    </div>
                  </form>
                  
                  <div style={{ borderTop: '1px solid #ddd', margin: '24px -16px 16px -16px' }}></div>
                  
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <form action={async () => { "use server"; await updateTicketStatus(activeTicket.id, 'EN_PROGRESO', user.role) }} style={{ flex: 1 }}>
                      <button type="submit" style={{ width: '100%', backgroundColor: '#f57c00', fontSize: '13px', padding: '10px' }}>Marcar En Progreso</button>
                    </form>
                    <form action={async () => { "use server"; await updateTicketStatus(activeTicket.id, 'CERRADO', user.role) }} style={{ flex: 1 }}>
                      <button type="submit" style={{ width: '100%', backgroundColor: '#000', fontSize: '13px', padding: '10px' }}>Cerrar Definitivamente</button>
                    </form>
                  </div>
                  <div style={{ marginTop: '16px' }}>
                    {activeTicket.escalatedToId ? (
                      <div style={{ padding: '12px', backgroundColor: '#ffebee', color: '#c62828', textAlign: 'center', fontWeight: 'bold', fontSize: '13px', border: '1px dashed #ef9a9a' }}>
                        ¡Alerta Escalada enviada a un colega! En espera de revisión.
                      </div>
                    ) : (
                      <div style={{ padding: '16px', backgroundColor: '#f9f9f9', border: '1px solid #ddd' }}>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>ESCALAR O SOLICITAR AYUDA:</span>
                        <form action={async (fd) => { "use server"; const { escalateTicket } = await import('../ticket-actions'); await escalateTicket(activeTicket.id, fd.get('targetUserId') as string) }} style={{ display: 'flex', gap: '8px' }}>
                          <select name="targetUserId" required style={{ flex: 1, padding: '8px', fontSize: '12px' }}>
                            <option value="">-- Selecciona Administrador / Agente --</option>
                            {staffUsers.map(staff => (
                               <option key={staff.id} value={staff.id}>{staff.fullName} ({staff.role})</option>
                            ))}
                          </select>
                          <button type="submit" className="monolith-btn" style={{ backgroundColor: '#e53935', fontSize: '12px', padding: '12px 24px' }}>🚨 ENVIAR ALERTA ESCALADA</button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ backgroundColor: '#f8f9fa', padding: '32px', textAlign: 'center', color: '#666', border: '1px dashed #ced4da' }}>
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔒</div>
                  <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', fontSize: '16px' }}>Ticket Finalizado</p>
                  <p style={{ margin: 0, fontSize: '13px' }}>El administrador es el único con atribución para forzar reaperturas.</p>
                </div>
              )}
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
