import { useEffect, useRef } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Container, Typography, Button, Grid, Card, Stack } from '@mui/material'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useInView } from 'react-intersection-observer'
import FavoriteIcon from '@mui/icons-material/Favorite'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import PeopleIcon from '@mui/icons-material/People'
import SecurityIcon from '@mui/icons-material/Security'

const HomePage = () => {
  const { scrollY } = useScroll()
  const y1 = useTransform(scrollY, [0, 300], [0, 50])
  const y2 = useTransform(scrollY, [0, 300], [0, -50])
  const opacity = useTransform(scrollY, [0, 300], [1, 0.5])

  const [ref1, inView1] = useInView({ threshold: 0.3, triggerOnce: true })
  const [ref2, inView2] = useInView({ threshold: 0.3, triggerOnce: true })
  const [ref3, inView3] = useInView({ threshold: 0.3, triggerOnce: true })

  return (
    <Box sx={{ overflow: 'hidden' }}>
      {/* Hero Section */}
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          background: 'linear-gradient(135deg, #F2F2F7 0%, #E5E5EA 100%)',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={6}>
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
              >
                <Typography
                  variant="h1"
                  sx={{
                    fontWeight: 700,
                    mb: 3,
                    background: 'linear-gradient(135deg, #007AFF 0%, #FF6B6B 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  聆听心跳
                  <br />
                  守护健康
                </Typography>
                <Typography
                  variant="h5"
                  color="text.secondary"
                  sx={{ mb: 4, fontWeight: 400 }}
                >
                  使用先进的音频分析技术，让每个人都能轻松了解自己的心音状态
                </Typography>
                <Stack direction="row" spacing={2}>
                  <Button
                    component={RouterLink}
                    to="/register"
                    variant="contained"
                    size="large"
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '18px',
                      borderRadius: '100px',
                    }}
                  >
                    立即开始
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/community"
                    variant="outlined"
                    size="large"
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '18px',
                      borderRadius: '100px',
                      borderWidth: 2,
                    }}
                  >
                    探索社区
                  </Button>
                </Stack>
              </motion.div>
            </Grid>
            <Grid item xs={12} md={6}>
              <motion.div style={{ y: y1, opacity }}>
                <Box
                  sx={{
                    position: 'relative',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <FavoriteIcon
                    sx={{
                      fontSize: 400,
                      color: '#FF6B6B',
                      opacity: 0.1,
                      position: 'absolute',
                    }}
                  />
                  <motion.div
                    animate={{
                      scale: [1, 1.1, 1],
                    }}
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    <FavoriteIcon
                      sx={{
                        fontSize: 200,
                        color: '#FF6B6B',
                      }}
                    />
                  </motion.div>
                </Box>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: 12, bgcolor: 'background.paper' }}>
        <Container maxWidth="lg">
          <motion.div
            ref={ref1}
            initial={{ opacity: 0, y: 50 }}
            animate={inView1 ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <Typography
              variant="h2"
              align="center"
              sx={{ mb: 8, fontWeight: 600 }}
            >
              核心功能
            </Typography>
          </motion.div>

          <Grid container spacing={4}>
            {[
              {
                icon: <ShowChartIcon sx={{ fontSize: 48 }} />,
                title: '专业分析',
                description: '实时波形图、频谱图分析，精准计算心率和心率变异性',
              },
              {
                icon: <PeopleIcon sx={{ fontSize: 48 }} />,
                title: '社区交流',
                description: '与全球用户分享经验，获取专业建议和支持',
              },
              {
                icon: <SecurityIcon sx={{ fontSize: 48 }} />,
                title: '隐私保护',
                description: '端到端加密，确保您的健康数据安全私密',
              },
              {
                icon: <FavoriteIcon sx={{ fontSize: 48 }} />,
                title: '健康追踪',
                description: '长期记录分析结果，跟踪心脏健康趋势',
              },
            ].map((feature, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={inView1 ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card
                    sx={{
                      p: 4,
                      height: '100%',
                      textAlign: 'center',
                      border: 'none',
                      boxShadow: '0 2px 20px rgba(0, 0, 0, 0.06)',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.12)',
                      },
                    }}
                  >
                    <Box sx={{ color: 'primary.main', mb: 2 }}>
                      {feature.icon}
                    </Box>
                    <Typography variant="h6" gutterBottom>
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {feature.description}
                    </Typography>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Science Section */}
      <Box sx={{ py: 12, bgcolor: '#F2F2F7' }}>
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={6}>
              <motion.div
                ref={ref2}
                initial={{ opacity: 0, x: -50 }}
                animate={inView2 ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.8 }}
              >
                <Typography variant="h3" gutterBottom sx={{ fontWeight: 600 }}>
                  了解心音科学
                </Typography>
                <Typography variant="body1" color="text.secondary" paragraph>
                  心音是心脏瓣膜关闭和血流产生的声音，通过分析心音的频率、振幅和时间特征，
                  可以了解心脏的工作状态。
                </Typography>
                <Typography variant="body1" color="text.secondary" paragraph>
                  正常心音包括第一心音（S1）和第二心音（S2），分别对应心室收缩和舒张。
                  异常心音可能提示心脏疾病，需要及时就医。
                </Typography>
                <Button
                  variant="text"
                  sx={{ mt: 2, fontSize: '16px' }}
                  endIcon={<ShowChartIcon />}
                >
                  了解更多
                </Button>
              </motion.div>
            </Grid>
            <Grid item xs={12} md={6}>
              <motion.div
                style={{ y: y2 }}
                initial={{ opacity: 0 }}
                animate={inView2 ? { opacity: 1 } : {}}
                transition={{ duration: 0.8 }}
              >
                <Box
                  sx={{
                    height: 400,
                    borderRadius: 3,
                    overflow: 'hidden',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1)',
                    background: 'linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ShowChartIcon sx={{ fontSize: 200, color: 'white', opacity: 0.3 }} />
                </Box>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box
        sx={{
          py: 12,
          background: 'linear-gradient(135deg, #007AFF 0%, #0051D5 100%)',
          color: 'white',
          textAlign: 'center',
        }}
      >
        <Container maxWidth="md">
          <motion.div
            ref={ref3}
            initial={{ opacity: 0, y: 30 }}
            animate={inView3 ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <Typography variant="h3" gutterBottom sx={{ fontWeight: 600 }}>
              开始您的心音健康之旅
            </Typography>
            <Typography variant="h6" sx={{ mb: 4, opacity: 0.9 }}>
              加入数万用户，一起守护心脏健康
            </Typography>
            <Button
              component={RouterLink}
              to="/register"
              variant="contained"
              size="large"
              sx={{
                bgcolor: 'white',
                color: 'primary.main',
                px: 6,
                py: 2,
                fontSize: '18px',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                },
              }}
            >
              免费注册
            </Button>
          </motion.div>
        </Container>
      </Box>
    </Box>
  )
}

export default HomePage