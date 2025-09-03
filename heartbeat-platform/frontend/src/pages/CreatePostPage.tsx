import { Container, Typography, Box } from '@mui/material'

const CreatePostPage = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        创建帖子
      </Typography>
      <Box sx={{ mt: 4 }}>
        <Typography>创建帖子页面开发中...</Typography>
      </Box>
    </Container>
  )
}

export default CreatePostPage