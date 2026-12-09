import axios from 'axios'

export const API_BASE = 'http://127.0.0.1:5000'

const API = axios.create({

  baseURL: API_BASE

})

// Attach the login token to every request automatically.
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const errMsg = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || fallback

export function saveSession(data) {
  localStorage.setItem('token', data.token)
  localStorage.setItem('username', data.username)
  localStorage.setItem('wallet_balance', data.wallet_balance)
}

export default API
