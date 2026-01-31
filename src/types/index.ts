// Firestore Timestamp type
export interface Timestamp {
  toDate(): Date;
  toMillis(): number;
  seconds: number;
  nanoseconds: number;
}

// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'user' | 'admin';
  avatar?: string;
  createdAt: Timestamp;
  lastActivity: Timestamp;
  isSuspended: boolean;
  ordersCount: number;
  totalSpend: number;
}

export interface Admin {
  id: string;
  email: string;
  name: string;
  role: 'admin';
  permissions: string[];
  lastLogin: Timestamp;
}

// Product Types
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  stock: number;
  category: string;
  brand: string;
  images: string[];
  isActive: boolean;
  featured: boolean;
  rating: number;
  reviewsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string;
  productCount: number;
}

export interface Brand {
  id: string;
  name: string;
  logo?: string;
  productCount: number;
}

// Cart Types
export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Cart {
  userId: string;
  items: CartItem[];
  total: number;
  updatedAt: Timestamp;
}

// Order Types
export type OrderStatus = 'pending' | 'processing' | 'in_transit' | 'ready_for_pickup' | 'completed' | 'cancelled';
export type PaymentMethod = 'flutterwave' | 'cash_on_delivery';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type NetworkProvider = 'mtn' | 'airtel' | null;

export interface Order {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  networkProvider: NetworkProvider;
  status: OrderStatus;
  pickupDate: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  notes?: string;
}

// Chat Types
export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderType: 'user' | 'agent';
  content: string;
  timestamp: Timestamp;
  read: boolean;
}

export interface Chat {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: 'active' | 'closed';
  unreadCount: number;
  lastMessage?: Message;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Announcement Types
export interface Announcement {
  id: string;
  title: string;
  content: string;
  isPublished: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  publishedAt?: Timestamp;
}

// Analytics Types
export interface Analytics {
  date: Timestamp;
  totalRevenue: number;
  totalOrders: number;
  newUsers: number;
  activeUsers: number;
  conversionRate: number;
}

// Audit Log Types
export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  timestamp: Timestamp;
}

// Settings Types
export interface Settings {
  id: string;
  contactPhone: string;
  whatsappNumber: string;
  pickupRules: string;
  deliveryTimingRules: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
}

// About Us Types
export interface AboutUs {
  id: string;
  content: string;
  updatedAt: Timestamp;
  updatedBy: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'system' | 'promotion';
  read: boolean;
  createdAt: Timestamp;
}
