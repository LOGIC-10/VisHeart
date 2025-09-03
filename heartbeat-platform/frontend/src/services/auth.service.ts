import api from './api'

interface LoginData {
  email: string
  password: string
}

interface RegisterData {
  email: string
  username: string
  password: string
  firstName?: string
  lastName?: string
}

export const authService = {
  async login(email: string, password: string) {
    const response = await api.post('/auth/login', { email, password })
    const { accessToken, refreshToken, user } = response
    
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    
    return { user, accessToken, refreshToken }
  },

  async register(data: RegisterData) {
    const response = await api.post('/auth/register', data)
    const { accessToken, refreshToken, user } = response
    
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    
    return { user, accessToken, refreshToken }
  },

  async logout() {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    }
  },

  async getProfile() {
    return await api.get('/auth/users/profile')
  },

  async updateProfile(data: any) {
    return await api.put('/auth/users/profile', data)
  },

  async verifyToken() {
    try {
      const response = await api.get('/auth/verify')
      return response.valid
    } catch {
      return false
    }
  },

  getToken() {
    return localStorage.getItem('accessToken')
  },

  isAuthenticated() {
    return !!this.getToken()
  },
}