import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { communityService } from '@/services/community.service'

interface Post {
  id: string
  userId: string
  username: string
  userAvatar?: string
  title: string
  content: string
  images: string[]
  tags: string[]
  category: string
  likes: number
  comments: number
  views: number
  isLiked?: boolean
  isCollected?: boolean
  createdAt: string
  updatedAt: string
}

interface Comment {
  id: string
  postId: string
  userId: string
  username: string
  userAvatar?: string
  content: string
  parentId?: string
  likes: number
  isLiked?: boolean
  replies?: Comment[]
  replyCount?: number
  createdAt: string
}

interface CommunityState {
  posts: Post[]
  currentPost: Post | null
  comments: Comment[]
  loading: boolean
  error: string | null
  pagination: {
    total: number
    page: number
    limit: number
    pages: number
  }
}

const initialState: CommunityState = {
  posts: [],
  currentPost: null,
  comments: [],
  loading: false,
  error: null,
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    pages: 1,
  },
}

export const getPosts = createAsyncThunk(
  'community/getPosts',
  async (params: any = {}) => {
    const response = await communityService.getPosts(params)
    return response
  }
)

export const getPost = createAsyncThunk(
  'community/getPost',
  async (postId: string) => {
    const response = await communityService.getPost(postId)
    return response
  }
)

export const createPost = createAsyncThunk(
  'community/createPost',
  async (postData: FormData) => {
    const response = await communityService.createPost(postData)
    return response
  }
)

export const likePost = createAsyncThunk(
  'community/likePost',
  async (postId: string) => {
    const response = await communityService.likePost(postId)
    return { postId, ...response }
  }
)

export const unlikePost = createAsyncThunk(
  'community/unlikePost',
  async (postId: string) => {
    const response = await communityService.unlikePost(postId)
    return { postId, ...response }
  }
)

export const getComments = createAsyncThunk(
  'community/getComments',
  async ({ postId, params }: { postId: string; params?: any }) => {
    const response = await communityService.getComments(postId, params)
    return response
  }
)

export const createComment = createAsyncThunk(
  'community/createComment',
  async (commentData: any) => {
    const response = await communityService.createComment(commentData)
    return response
  }
)

const communitySlice = createSlice({
  name: 'community',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearCurrentPost: (state) => {
      state.currentPost = null
      state.comments = []
    },
  },
  extraReducers: (builder) => {
    // Get Posts
    builder
      .addCase(getPosts.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(getPosts.fulfilled, (state, action) => {
        state.loading = false
        state.posts = action.payload.posts
        state.pagination = action.payload.pagination
      })
      .addCase(getPosts.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to load posts'
      })

    // Get Post
    builder
      .addCase(getPost.fulfilled, (state, action) => {
        state.currentPost = action.payload
      })

    // Create Post
    builder
      .addCase(createPost.fulfilled, (state, action) => {
        state.posts.unshift(action.payload)
      })

    // Like/Unlike Post
    builder
      .addCase(likePost.fulfilled, (state, action) => {
        const post = state.posts.find(p => p.id === action.payload.postId)
        if (post) {
          post.isLiked = true
          post.likes = action.payload.likes
        }
        if (state.currentPost?.id === action.payload.postId) {
          state.currentPost.isLiked = true
          state.currentPost.likes = action.payload.likes
        }
      })
      .addCase(unlikePost.fulfilled, (state, action) => {
        const post = state.posts.find(p => p.id === action.payload.postId)
        if (post) {
          post.isLiked = false
          post.likes = action.payload.likes
        }
        if (state.currentPost?.id === action.payload.postId) {
          state.currentPost.isLiked = false
          state.currentPost.likes = action.payload.likes
        }
      })

    // Get Comments
    builder
      .addCase(getComments.fulfilled, (state, action) => {
        state.comments = action.payload.comments
      })

    // Create Comment
    builder
      .addCase(createComment.fulfilled, (state, action) => {
        state.comments.unshift(action.payload)
        if (state.currentPost) {
          state.currentPost.comments += 1
        }
      })
  },
})

export const { clearError, clearCurrentPost } = communitySlice.actions
export default communitySlice.reducer