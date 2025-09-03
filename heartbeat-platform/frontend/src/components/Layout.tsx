import { useState } from 'react'
import { Outlet, Link as RouterLink, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import {
  AppBar,
  Box,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Container,
  useScrollTrigger,
  Slide,
} from '@mui/material'
import FavoriteIcon from '@mui/icons-material/Favorite'
import PersonIcon from '@mui/icons-material/Person'
import LogoutIcon from '@mui/icons-material/Logout'
import DashboardIcon from '@mui/icons-material/Dashboard'

import { RootState, AppDispatch } from '@/store'
import { logout } from '@/store/slices/authSlice'

interface HideOnScrollProps {
  children: React.ReactElement
}

function HideOnScroll({ children }: HideOnScrollProps) {
  const trigger = useScrollTrigger()

  return (
    <Slide appear={false} direction="down" in={!trigger}>
      {children}
    </Slide>
  )
}

const Layout = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = async () => {
    await dispatch(logout())
    navigate('/')
    handleClose()
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <HideOnScroll>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(20px)',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Container maxWidth="lg">
            <Toolbar disableGutters>
              <IconButton
                component={RouterLink}
                to="/"
                sx={{ mr: 2, color: 'secondary.main' }}
              >
                <FavoriteIcon />
              </IconButton>
              
              <Typography
                variant="h6"
                component={RouterLink}
                to="/"
                sx={{
                  flexGrow: 1,
                  textDecoration: 'none',
                  color: 'text.primary',
                  fontWeight: 600,
                }}
              >
                HeartBeat
              </Typography>

              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Button
                  component={RouterLink}
                  to="/community"
                  sx={{ color: 'text.primary' }}
                >
                  社区
                </Button>
                
                {isAuthenticated ? (
                  <>
                    <Button
                      component={RouterLink}
                      to="/analysis"
                      sx={{ color: 'text.primary' }}
                    >
                      分析
                    </Button>
                    
                    <IconButton onClick={handleMenu}>
                      <Avatar
                        src={user?.avatar}
                        sx={{ width: 32, height: 32 }}
                      >
                        {user?.username?.[0]?.toUpperCase()}
                      </Avatar>
                    </IconButton>
                    
                    <Menu
                      anchorEl={anchorEl}
                      open={Boolean(anchorEl)}
                      onClose={handleClose}
                      anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'right',
                      }}
                      transformOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                      }}
                    >
                      <MenuItem
                        onClick={() => {
                          navigate('/profile')
                          handleClose()
                        }}
                      >
                        <PersonIcon sx={{ mr: 1 }} /> 个人资料
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          navigate('/analysis')
                          handleClose()
                        }}
                      >
                        <DashboardIcon sx={{ mr: 1 }} /> 我的分析
                      </MenuItem>
                      <MenuItem onClick={handleLogout}>
                        <LogoutIcon sx={{ mr: 1 }} /> 退出登录
                      </MenuItem>
                    </Menu>
                  </>
                ) : (
                  <>
                    <Button
                      component={RouterLink}
                      to="/login"
                      sx={{ color: 'text.primary' }}
                    >
                      登录
                    </Button>
                    <Button
                      component={RouterLink}
                      to="/register"
                      variant="contained"
                      size="small"
                    >
                      注册
                    </Button>
                  </>
                )}
              </Box>
            </Toolbar>
          </Container>
        </AppBar>
      </HideOnScroll>

      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>

      <Box
        component="footer"
        sx={{
          py: 3,
          px: 2,
          mt: 'auto',
          backgroundColor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary" align="center">
            © 2024 HeartBeat Platform. All rights reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}

export default Layout