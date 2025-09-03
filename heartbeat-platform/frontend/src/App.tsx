import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Box } from '@mui/material'

import Layout from './components/Layout'
import PrivateRoute from './components/PrivateRoute'

// Pages
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AnalysisPage from './pages/AnalysisPage'
import CommunityPage from './pages/CommunityPage'
import ProfilePage from './pages/ProfilePage'
import PostDetailPage from './pages/PostDetailPage'
import CreatePostPage from './pages/CreatePostPage'

import { RootState } from './store'

function App() {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated)

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />} />
          <Route path="register" element={isAuthenticated ? <Navigate to="/" /> : <RegisterPage />} />
          <Route path="community" element={<CommunityPage />} />
          <Route path="post/:postId" element={<PostDetailPage />} />
          
          <Route element={<PrivateRoute />}>
            <Route path="analysis" element={<AnalysisPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="create-post" element={<CreatePostPage />} />
          </Route>
        </Route>
      </Routes>
    </Box>
  )
}

export default App