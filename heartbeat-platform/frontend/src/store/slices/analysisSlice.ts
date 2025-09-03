import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { analysisService } from '@/services/analysis.service'

interface AudioFile {
  id: string
  filename: string
  size: number
  uploadedAt: string
}

interface Analysis {
  id: string
  audioFile: AudioFile
  heartRate: number
  heartRateVariability: number
  dominantFrequency: number
  rhythmRegularity: number
  signalQuality: number
  spectralFeatures: any
  waveformData: number[]
  peaksData: any
  spectrogramUrl: string
  createdAt: string
}

interface AnalysisState {
  currentAnalysis: Analysis | null
  analyses: Analysis[]
  uploadProgress: number
  loading: boolean
  error: string | null
}

const initialState: AnalysisState = {
  currentAnalysis: null,
  analyses: [],
  uploadProgress: 0,
  loading: false,
  error: null,
}

export const uploadAudio = createAsyncThunk(
  'analysis/upload',
  async (file: File, { dispatch }) => {
    const response = await analysisService.uploadAudio(file, (progress) => {
      dispatch(setUploadProgress(progress))
    })
    return response
  }
)

export const analyzeAudio = createAsyncThunk(
  'analysis/analyze',
  async (audioId: string) => {
    const response = await analysisService.analyzeAudio(audioId)
    return response
  }
)

export const getAnalyses = createAsyncThunk(
  'analysis/getAnalyses',
  async ({ skip = 0, limit = 20 }: { skip?: number; limit?: number }) => {
    const response = await analysisService.getAnalyses(skip, limit)
    return response
  }
)

export const getAnalysis = createAsyncThunk(
  'analysis/getAnalysis',
  async (analysisId: string) => {
    const response = await analysisService.getAnalysis(analysisId)
    return response
  }
)

const analysisSlice = createSlice({
  name: 'analysis',
  initialState,
  reducers: {
    setUploadProgress: (state, action: PayloadAction<number>) => {
      state.uploadProgress = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
    clearCurrentAnalysis: (state) => {
      state.currentAnalysis = null
    },
  },
  extraReducers: (builder) => {
    // Upload Audio
    builder
      .addCase(uploadAudio.pending, (state) => {
        state.loading = true
        state.error = null
        state.uploadProgress = 0
      })
      .addCase(uploadAudio.fulfilled, (state) => {
        state.loading = false
        state.uploadProgress = 100
      })
      .addCase(uploadAudio.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Upload failed'
        state.uploadProgress = 0
      })

    // Analyze Audio
    builder
      .addCase(analyzeAudio.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(analyzeAudio.fulfilled, (state, action) => {
        state.loading = false
        state.currentAnalysis = action.payload
      })
      .addCase(analyzeAudio.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Analysis failed'
      })

    // Get Analyses
    builder
      .addCase(getAnalyses.fulfilled, (state, action) => {
        state.analyses = action.payload.analyses
      })

    // Get Analysis
    builder
      .addCase(getAnalysis.fulfilled, (state, action) => {
        state.currentAnalysis = action.payload
      })
  },
})

export const { setUploadProgress, clearError, clearCurrentAnalysis } = analysisSlice.actions
export default analysisSlice.reducer