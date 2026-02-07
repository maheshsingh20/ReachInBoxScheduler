import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
}

export interface Email {
  id: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
  scheduledTime: string;
  sentAt?: string;
  status: 'SCHEDULED' | 'SENDING' | 'SENT' | 'FAILED';
  errorMessage?: string;
}

export interface ScheduleEmailRequest {
  senderEmail: string;
  subject: string;
  body: string;
  recipients: string[];
  startTime: string;
  delayBetweenEmails: number;
}

export const authApi = {
  getMe: () => api.get<User>('/api/auth/me'),
  logout: () => api.post('/api/auth/logout'),
};

export const emailApi = {
  schedule: (data: ScheduleEmailRequest) => api.post('/api/emails/schedule', data),
  parseCSV: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<{ count: number; emails: string[] }>('/api/emails/parse-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getScheduled: () => api.get<Email[]>('/api/emails/scheduled'),
  getSent: () => api.get<Email[]>('/api/emails/sent'),
};
