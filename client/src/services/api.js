import axios from 'axios';

export const ADMIN_TOKEN_KEY = 'tryon_admin_token';
export const USER_TOKEN_KEY = 'tryon_user_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();
  const isAdminRoute =
    url.startsWith('/admin') ||
    (url.startsWith('/products') && ['post', 'put', 'patch', 'delete'].includes(method));

  const token = isAdminRoute
    ? localStorage.getItem(ADMIN_TOKEN_KEY)
    : localStorage.getItem(USER_TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const checkApiHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

// Admin Auth APIs
export const adminLogin = async (credentials) => {
  const { data } = await api.post('/admin/login', credentials);
  return data;
};

export const getAdminSession = async () => {
  const { data } = await api.get('/admin/me');
  return data;
};

// Customer Auth APIs
export const registerCustomer = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginCustomer = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const getCurrentCustomer = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const logoutCustomer = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};

export const forgotPasswordApi = async (email) => {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
};

export const resetPasswordApi = async (payload) => {
  const { data } = await api.post('/auth/reset-password', payload);
  return data;
};

// User Profile & Address APIs
export const fetchUserProfileApi = async () => {
  const { data } = await api.get('/users/profile');
  return data;
};

export const updateUserProfileApi = async (formData) => {
  const { data } = await api.put('/users/profile', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const changePasswordApi = async (payload) => {
  const { data } = await api.patch('/users/change-password', payload);
  return data;
};

export const fetchAddressesApi = async () => {
  const { data } = await api.get('/users/addresses');
  return data;
};

export const addAddressApi = async (payload) => {
  const { data } = await api.post('/users/addresses', payload);
  return data;
};

export const updateAddressApi = async (id, payload) => {
  const { data } = await api.put(`/users/addresses/${id}`, payload);
  return data;
};

export const deleteAddressApi = async (id) => {
  const { data } = await api.delete(`/users/addresses/${id}`);
  return data;
};

export const setDefaultAddressApi = async (id) => {
  const { data } = await api.patch(`/addresses/${id}/default`);
  return data;
};

// Order & Checkout APIs
export const validateCouponApi = async (couponCode) => {
  const { data } = await api.post('/orders/validate-coupon', { couponCode });
  return data;
};

export const checkoutOrderApi = async (payload) => {
  const { data } = await api.post('/orders/checkout', payload);
  return data;
};

export const fetchMyOrdersApi = async () => {
  const { data } = await api.get('/orders/my-orders');
  return data;
};

export const fetchOrderByIdApi = async (id) => {
  const { data } = await api.get(`/orders/${id}`);
  return data;
};

export const cancelOrderApi = async (id) => {
  const { data } = await api.post(`/orders/${id}/cancel`);
  return data;
};

// Razorpay Payment APIs
export const createPaymentOrderApi = async (orderId) => {
  const { data } = await api.post('/payments/create-order', { orderId });
  return data;
};

export const verifyPaymentApi = async (payload) => {
  const { data } = await api.post('/payments/verify', payload);
  return data;
};

export const recordPaymentFailureApi = async (orderId, reason) => {
  const { data } = await api.post('/payments/failure', { orderId, reason });
  return data;
};

export const requestOrderReturnApi = async (id, reason) => {
  const { data } = await api.post(`/orders/${id}/return`, { reason });
  return data;
};

// Notification APIs
export const fetchNotificationsApi = async () => {
  const { data } = await api.get('/notifications');
  return data;
};

export const markNotificationReadApi = async (id) => {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data;
};

export const markAllNotificationsReadApi = async () => {
  const { data } = await api.patch('/notifications/read-all');
  return data;
};

// Admin Analytics, Orders & RBAC APIs
export const fetchAdminAnalyticsApi = async () => {
  const { data } = await api.get('/admin/analytics');
  return data;
};

export const fetchAdminOrdersApi = async (params = {}) => {
  const { data } = await api.get('/admin/orders', { params });
  return data;
};

export const updateAdminOrderStatusApi = async (id, payload) => {
  const { data } = await api.patch(`/admin/orders/${id}/status`, payload);
  return data;
};

export const handleAdminReturnApi = async (id, status) => {
  const { data } = await api.patch(`/admin/orders/${id}/return`, { status });
  return data;
};

export const downloadOrderInvoiceApi = async (id, orderNumber, isAdmin = false) => {
  const url = isAdmin ? `/admin/orders/${id}/invoice` : `/orders/${id}/invoice`;
  const response = await api.get(url, { responseType: 'blob' });
  const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `INV-${orderNumber || id}.pdf`;
  link.click();
  URL.revokeObjectURL(blobUrl);
};

export const fetchAdminUsersApi = async () => {
  const { data } = await api.get('/admin/users');
  return data;
};

export const updateUserRoleApi = async (id, role) => {
  const { data } = await api.patch(`/admin/users/${id}/role`, { role });
  return data;
};

// Product APIs
export const fetchProducts = async (params = {}) => {
  const { data } = await api.get('/products', { params });
  return data;
};

export const fetchProductById = async (id) => {
  const { data } = await api.get(`/products/${id}`);
  return data;
};

export const compareProductsApi = async (ids = []) => {
  const { data } = await api.get('/products/compare', {
    params: { ids: ids.join(',') },
  });
  return data;
};

export const createProduct = async (formData) => {
  const { data } = await api.post('/products', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const updateProduct = async (id, formData) => {
  const { data } = await api.put(`/products/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};

export const toggleProductStatus = async (id, isActive) => {
  const { data } = await api.patch(`/products/${id}/status`, { isActive });
  return data;
};

// Cart APIs
export const fetchCartApi = async () => {
  const { data } = await api.get('/cart');
  return data;
};

export const addToCartApi = async (productId, quantity = 1) => {
  const { data } = await api.post('/cart/add', { productId, quantity });
  return data;
};

export const updateCartItemApi = async (productId, quantity) => {
  const { data } = await api.patch('/cart/update', { productId, quantity });
  return data;
};

export const removeFromCartApi = async (productId) => {
  const { data } = await api.delete(`/cart/remove/${productId}`);
  return data;
};

export const clearCartApi = async () => {
  const { data } = await api.delete('/cart/clear');
  return data;
};

export const mergeCartApi = async (items) => {
  const { data } = await api.post('/cart/merge', { items });
  return data;
};

// Wishlist APIs
export const fetchWishlistApi = async () => {
  const { data } = await api.get('/wishlist');
  return data;
};

export const addToWishlistApi = async (productId) => {
  const { data } = await api.post('/wishlist/add', { productId });
  return data;
};

export const removeFromWishlistApi = async (productId) => {
  const { data } = await api.delete(`/wishlist/remove/${productId}`);
  return data;
};

export const moveWishlistToCartApi = async (productId, quantity = 1) => {
  const { data } = await api.post('/wishlist/move-to-cart', { productId, quantity });
  return data;
};

export default api;
