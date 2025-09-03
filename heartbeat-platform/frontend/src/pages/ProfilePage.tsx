import { Container, Typography, Box } from '@mui/material'

const ProfilePage = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        个人资料
      </Typography>
      <Box sx={{ mt: 4 }}>
        <Typography>个人资料页面开发中...</Typography>
      </Box>
    </Container>
  )
}

export default ProfilePage