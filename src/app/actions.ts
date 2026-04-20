'use server'

import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'

export async function loginAction(formData: FormData) {
  const username = formData.get('username') as string
  const password = formData.get('password') as string

  if (!username || !password) {
    return { error: 'Por favor, ingresa usuario y contraseña' }
  }

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user || user.password !== password) {
    return { error: 'Credenciales inválidas' }
  }

  if (!user.isActive) {
    return { error: 'Acceso denegado, su cuenta ha sido inactivada' }
  }

  const cookieStore = await cookies()
  cookieStore.set('session_id', String(user.id), { httpOnly: true, path: '/', sameSite: 'lax' })
  cookieStore.set('session_role', user.role, { httpOnly: true, path: '/', sameSite: 'lax' })

  if (user.role === 'ADMINISTRADOR') {
    return { redirectTo: '/admin' }
  } else if (user.role === 'AGENTE') {
    return { redirectTo: '/agent' }
  } else {
    return { redirectTo: '/user' }
  }
}

export async function logoutAction() {
  const cookieStore = await cookies()
  cookieStore.delete('session_id')
  cookieStore.delete('session_role')
  redirect('/')
}

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const userId = cookieStore.get('session_id')?.value

  if (!userId) return null

  const user = await prisma.user.findUnique({
    where: { id: parseInt(userId) }
  });

  return user;
}
