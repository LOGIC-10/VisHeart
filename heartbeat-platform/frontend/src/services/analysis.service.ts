import api from './api'

export const analysisService = {
  async uploadAudio(file: File, onProgress?: (progress: number) => void) {
    const formData = new FormData()
    formData.append('file', file)

    const response = await api.post('/analysis/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      },
    })

    return response
  },

  async analyzeAudio(audioId: string) {
    return await api.post(`/analysis/analyze/${audioId}`)
  },

  async getAnalyses(skip = 0, limit = 20) {
    return await api.get('/analysis/analyses', {
      params: { skip, limit },
    })
  },

  async getAnalysis(analysisId: string) {
    return await api.get(`/analysis/analysis/${analysisId}`)
  },

  async deleteAudio(audioId: string) {
    return await api.delete(`/analysis/audio/${audioId}`)
  },
}