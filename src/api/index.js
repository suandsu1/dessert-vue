import axios from 'axios'

const api = axios.create({
  baseURL: 'https://localhost:5001/api', // ASP.NET Core API URL
  timeout: 5000
})

export default api