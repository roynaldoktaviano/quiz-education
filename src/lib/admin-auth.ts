import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123'
const SESSION_SECRET = process.env.SESSION_SECRET || 'quiz-admin-secret-2024'

export function createAdminSession(): string {
  // Simple token: base64(username:timestamp:secret)
  const payload = `${ADMIN_USERNAME}:${Date.now()}:${SESSION_SECRET}`
  return Buffer.from(payload).toString('base64')
}

export function validateAdminSession(token: string | undefined): boolean {
  if (!token) return false
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8')
    const [username, timestamp, secret] = decoded.split(':')
    
    if (username !== ADMIN_USERNAME) return false
    if (secret !== SESSION_SECRET) return false
    
    // Session expires after 24 hours
    const tokenAge = Date.now() - parseInt(timestamp)
    if (tokenAge > 24 * 60 * 60 * 1000) return false
    
    return true
  } catch {
    return false
  }
}

export function verifyCredentials(username: string, password: string): boolean {
  return username === ADMIN_USERNAME && password === ADMIN_PASSWORD
}