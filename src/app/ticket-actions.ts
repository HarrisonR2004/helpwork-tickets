'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

async function uploadFile(file: File | null) {
  if (!file || file.size === 0) return null
  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  const cleanName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '')
  const filename = `${Date.now()}-${cleanName}`

  const { data, error } = await supabase.storage
    .from('uploads')
    .upload(filename, buffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: false
    })

  if (error) {
    console.error('Error uploading file to Supabase:', error)
    return null
  }

  const { data: publicUrlData } = supabase.storage
    .from('uploads')
    .getPublicUrl(filename)

  return publicUrlData.publicUrl
}

export async function createTicket(formData: FormData, userId: number) {
  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const requestType = formData.get('requestType') as string
  const requestedDepartment = formData.get('requestedDepartment') as string
  const file = formData.get('file') as File | null
  
  if (!title || !description || !requestType || !requestedDepartment) return;

  const fileUrl = await uploadFile(file);

  const dueDate = new Date()
  dueDate.setDate(dueDate.getDate() + 3) // 3 días exactos

  // --- Asignación automática inteligente ---
  // Buscar agentes activos del departamento solicitado (o con acceso Global)
  const departmentAgents = await prisma.user.findMany({
    where: {
      role: 'AGENTE',
      isActive: true,
      OR: [
        { department: requestedDepartment },
        { department: 'Global' }
      ]
    },
    include: {
      assignedTickets: {
        where: { status: { not: 'CERRADO' } }
      }
    }
  });

  // Seleccionar al agente con menos tickets activos (balanceo de carga)
  let selectedAgentId: number | null = null;
  if (departmentAgents.length > 0) {
    departmentAgents.sort((a, b) => a.assignedTickets.length - b.assignedTickets.length);
    selectedAgentId = departmentAgents[0].id;
  }

  await prisma.ticket.create({
    data: {
      title,
      description,
      requestType,
      requestedDepartment,
      creatorId: userId,
      fileUrl,
      dueDate,
      assignedAgentId: selectedAgentId
    }
  })
  revalidatePath('/user')
  revalidatePath('/admin')
  revalidatePath('/agent')
}

export async function updateTicketStatus(ticketId: number, status: string, userRole: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }})
  if (!ticket) return;

  // Lógica restrictiva: Sólo el administrador puede reabrir un ticket cerrado
  if (ticket.status === 'CERRADO' && status !== 'CERRADO') {
    if (userRole !== 'ADMINISTRADOR') {
      return { error: 'Acción denegada: Solo un administrador puede reabrir tickets cerrados.' }
    }
  }

  const isReopening = ticket.status === 'CERRADO' && status !== 'CERRADO'
  
  await prisma.ticket.update({
    where: { id: ticketId },
    data: { 
      status,
      reopenedAt: isReopening ? new Date() : ticket.reopenedAt
    }
  })
  revalidatePath('/agent')
  revalidatePath('/admin')
  revalidatePath('/user')
}

export async function escalateTicket(ticketId: number, targetUserId: string) {
  const escalatedToId = targetUserId ? parseInt(targetUserId) : null;
  await prisma.ticket.update({
    where: { id: ticketId },
    data: { escalatedToId }
  })
  revalidatePath('/agent')
  revalidatePath('/admin')
}


export async function assignTicket(ticketId: number, formData: FormData) {
  const agentId = formData.get('agentId') as string
  if (!agentId) return;
  await prisma.ticket.update({
    where: { id: ticketId },
    data: { assignedAgentId: parseInt(agentId) }
  })
  revalidatePath('/admin')
  revalidatePath('/agent')
}

export async function addComment(formData: FormData, ticketId: number, authorId: number) {
  const content = formData.get('content') as string
  if (!content) return;

  const file = formData.get('file') as File | null
  const fileUrl = await uploadFile(file);

  await prisma.comment.create({
    data: {
      content,
      fileUrl,
      ticketId,
      authorId
    }
  })
  
  // Clear escalation if the author was the one it was escalated to
  if (authorId) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }});
    if (ticket && ticket.escalatedToId === authorId) {
       await prisma.ticket.update({
         where: { id: ticketId },
         data: { escalatedToId: null }
       })
    }
  }
  
  revalidatePath('/agent')
  revalidatePath('/user')
  revalidatePath('/admin')
}

// Para la gestión de Usuarios en el Admin
export async function createUser(formData: FormData) {
  const username = formData.get('username') as string
  const password = formData.get('password') as string
  const fullName = formData.get('fullName') as string
  const company = formData.get('company') as string
  const position = formData.get('position') as string
  const department = formData.get('department') as string
  const role = formData.get('role') as string
  const isActive = formData.get('isActive') !== 'false'

  if (!username || !password || !fullName || !role) return;

  await prisma.user.create({
    data: {
      username, password, fullName, company, position, department, role, isActive
    }
  })
  
  revalidatePath('/admin/users')
}

export async function toggleUserStatus(userId: number, currentStatus: boolean) {
  await prisma.user.update({
    where: { id: userId },
    data: { isActive: !currentStatus }
  })
  revalidatePath('/admin/users')
}

export async function updateUser(formData: FormData) {
  const idStr = formData.get('id') as string
  if (!idStr) return;
  const id = parseInt(idStr)
  
  const username = formData.get('username') as string
  const password = formData.get('password') as string
  const fullName = formData.get('fullName') as string
  const company = formData.get('company') as string
  const position = formData.get('position') as string
  const department = formData.get('department') as string
  const role = formData.get('role') as string
  const isActive = formData.get('isActive') !== 'false'

  if (!username || !password || !fullName || !role) return;

  await prisma.user.update({
    where: { id },
    data: {
      username, password, fullName, company, position, department, role, isActive
    }
  })
  
  revalidatePath('/admin/users')
}

