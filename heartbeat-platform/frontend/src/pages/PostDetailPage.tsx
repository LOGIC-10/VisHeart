import { Container, Typography, Box } from '@mui/material'

const PostDetailPage = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        帖子详情
      </Typography>
      <Box sx={{ mt: 4 }}>
        <Typography>帖子详情页面开发中...</Typography>
      </Box>
    </Container>
  )
}

export default PostDetailPage