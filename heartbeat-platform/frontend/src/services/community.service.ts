import api from './api'

export const communityService = {
  async getPosts(params: any = {}) {
    return await api.get('/community/posts', { params })
  },

  async getPost(postId: string) {
    return await api.get(`/community/posts/${postId}`)
  },

  async createPost(formData: FormData) {
    return await api.post('/community/posts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  async updatePost(postId: string, formData: FormData) {
    return await api.put(`/community/posts/${postId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  async deletePost(postId: string) {
    return await api.delete(`/community/posts/${postId}`)
  },

  async likePost(postId: string) {
    return await api.post(`/community/likes/post/${postId}`)
  },

  async unlikePost(postId: string) {
    return await api.delete(`/community/likes/post/${postId}`)
  },

  async collectPost(postId: string) {
    return await api.post(`/community/posts/${postId}/collect`)
  },

  async uncollectPost(postId: string) {
    return await api.delete(`/community/posts/${postId}/collect`)
  },

  async getComments(postId: string, params: any = {}) {
    return await api.get(`/community/comments/post/${postId}`, { params })
  },

  async createComment(data: any) {
    return await api.post('/community/comments', data)
  },

  async deleteComment(commentId: string) {
    return await api.delete(`/community/comments/${commentId}`)
  },

  async likeComment(commentId: string) {
    return await api.post(`/community/likes/comment/${commentId}`)
  },

  async unlikeComment(commentId: string) {
    return await api.delete(`/community/likes/comment/${commentId}`)
  },
}