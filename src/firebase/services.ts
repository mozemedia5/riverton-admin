import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp,
  onSnapshot,
  type QueryConstraint,
  type DocumentData
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './config';
import type { 
  Product, Category, Brand, Order, Cart, CartItem, Chat, Message, 
  Announcement, User, AuditLog, Settings, AboutUs, Notification 
} from '@/types';

// Generic CRUD operations
export const createDocument = async <T extends DocumentData>(
  collectionName: string, 
  data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const docRef = await addDoc(collection(db, collectionName), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return docRef.id;
};

export const getDocument = async <T,>(collectionName: string, id: string): Promise<T | null> => {
  const docRef = doc(db, collectionName, id);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as T : null;
};

export const updateDocument = async (
  collectionName: string, 
  id: string, 
  data: Partial<DocumentData>
): Promise<void> => {
  const docRef = doc(db, collectionName, id);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp()
  });
};

export const deleteDocument = async (collectionName: string, id: string): Promise<void> => {
  await deleteDoc(doc(db, collectionName, id));
};

export const queryDocuments = async <T,>(
  collectionName: string, 
  constraints: QueryConstraint[] = []
): Promise<T[]> => {
  const q = query(collection(db, collectionName), ...constraints);
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as T);
};

// Product Services
export const productService = {
  getAll: (activeOnly = false) => {
    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
    if (activeOnly) constraints.push(where('isActive', '==', true));
    return queryDocuments<Product>('products', constraints);
  },
  
  getByCategory: (categoryId: string) => 
    queryDocuments<Product>('products', [
      where('category', '==', categoryId),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    ]),
  
  getByBrand: (brandId: string) => 
    queryDocuments<Product>('products', [
      where('brand', '==', brandId),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    ]),
  
  getFeatured: () => 
    queryDocuments<Product>('products', [
      where('featured', '==', true),
      where('isActive', '==', true),
      limit(8)
    ]),
  
  search: (searchTerm: string) => 
    queryDocuments<Product>('products', [
      where('name', '>=', searchTerm),
      where('name', '<=', searchTerm + '\uf8ff'),
      where('isActive', '==', true)
    ]),
  
  getById: (id: string) => getDocument<Product>('products', id),
  
  create: (data: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'rating' | 'reviewsCount'>) => 
    createDocument<Product>('products', { ...data, rating: 0, reviewsCount: 0 }),
  
  update: (id: string, data: Partial<Product>) => 
    updateDocument('products', id, data),
  
  delete: (id: string) => deleteDocument('products', id),
  
  subscribeToAll: (callback: (products: Product[]) => void) => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Product);
      callback(products);
    });
  }
};

// Category Services
export const categoryService = {
  getAll: () => queryDocuments<Category>('categories', [orderBy('name')]),
  getById: (id: string) => getDocument<Category>('categories', id),
  create: (data: Omit<Category, 'id'>) => createDocument<Category>('categories', data),
  update: (id: string, data: Partial<Category>) => updateDocument('categories', id, data),
  delete: (id: string) => deleteDocument('categories', id)
};

// Brand Services
export const brandService = {
  getAll: () => queryDocuments<Brand>('brands', [orderBy('name')]),
  getById: (id: string) => getDocument<Brand>('brands', id),
  create: (data: Omit<Brand, 'id'>) => createDocument<Brand>('brands', data),
  update: (id: string, data: Partial<Brand>) => updateDocument('brands', id, data),
  delete: (id: string) => deleteDocument('brands', id)
};

// Cart Services
export const cartService = {
  getByUserId: (userId: string) => getDocument<Cart>('carts', userId),
  
  update: async (userId: string, items: CartItem[], total: number) => {
    await updateDocument('carts', userId, { items, total });
  },
  
  addItem: async (userId: string, item: CartItem) => {
    const cart = await cartService.getByUserId(userId);
    if (!cart) return;
    
    const existingItemIndex = cart.items.findIndex(i => i.productId === item.productId);
    
    if (existingItemIndex >= 0) {
      cart.items[existingItemIndex].quantity += item.quantity;
    } else {
      cart.items.push(item);
    }
    
    const total = cart.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    await cartService.update(userId, cart.items, total);
  },
  
  removeItem: async (userId: string, productId: string) => {
    const cart = await cartService.getByUserId(userId);
    if (!cart) return;
    
    cart.items = cart.items.filter(i => i.productId !== productId);
    const total = cart.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    await cartService.update(userId, cart.items, total);
  },
  
  updateQuantity: async (userId: string, productId: string, quantity: number) => {
    const cart = await cartService.getByUserId(userId);
    if (!cart) return;
    
    const itemIndex = cart.items.findIndex(i => i.productId === productId);
    if (itemIndex >= 0) {
      if (quantity <= 0) {
        cart.items.splice(itemIndex, 1);
      } else {
        cart.items[itemIndex].quantity = quantity;
      }
    }
    
    const total = cart.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    await cartService.update(userId, cart.items, total);
  },
  
  clear: async (userId: string) => {
    await cartService.update(userId, [], 0);
  },
  
  subscribe: (userId: string, callback: (cart: Cart | null) => void) => {
    return onSnapshot(doc(db, 'carts', userId), (doc) => {
      callback(doc.exists() ? { id: doc.id, ...doc.data() } as unknown as Cart : null);
    });
  }
};

// Order Services
export const orderService = {
  getAll: () => queryDocuments<Order>('orders', [orderBy('createdAt', 'desc')]),
  
  getByUserId: (userId: string) => 
    queryDocuments<Order>('orders', [
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    ]),
  
  getById: (id: string) => getDocument<Order>('orders', id),
  
  create: async (data: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => {
    const orderData = {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    const orderRef = await addDoc(collection(db, 'orders'), orderData);
    
    // Update user orders count and total spend
    const userRef = doc(db, 'users', data.userId);
    const userDoc = await getDoc(userRef);
    if (userDoc.exists()) {
      const userData = userDoc.data();
      await updateDoc(userRef, {
        ordersCount: (userData.ordersCount || 0) + 1,
        totalSpend: (userData.totalSpend || 0) + data.total
      });
    }
    
    return orderRef.id;
  },
  
  updateStatus: (id: string, status: Order['status']) => 
    updateDocument('orders', id, { status }),
  
  updatePaymentStatus: (id: string, paymentStatus: Order['paymentStatus']) => 
    updateDocument('orders', id, { paymentStatus }),
  
  getTodayOrders: async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return queryDocuments<Order>('orders', [
      where('createdAt', '>=', today),
      orderBy('createdAt', 'desc')
    ]);
  },
  
  getPendingOrders: () => 
    queryDocuments<Order>('orders', [
      where('status', 'in', ['pending', 'processing']),
      orderBy('createdAt', 'desc')
    ]),
  
  subscribeToAll: (callback: (orders: Order[]) => void) => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Order);
      callback(orders);
    });
  }
};

// Chat Services
export const chatService = {
  getAll: () => queryDocuments<Chat>('chats', [orderBy('updatedAt', 'desc')]),
  
  getByUserId: (userId: string) => 
    queryDocuments<Chat>('chats', [
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    ]),
  
  getById: (id: string) => getDocument<Chat>('chats', id),
  
  create: async (userId: string, userName: string, userEmail: string) => {
    const chatRef = await addDoc(collection(db, 'chats'), {
      userId,
      userName,
      userEmail,
      status: 'active',
      unreadCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return chatRef.id;
  },
  
  updateStatus: (id: string, status: Chat['status']) => 
    updateDocument('chats', id, { status }),
  
  subscribeToMessages: (chatId: string, callback: (messages: Message[]) => void) => {
    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', chatId),
      orderBy('timestamp', 'asc')
    );
    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Message);
      callback(messages);
    });
  },
  
  sendMessage: async (chatId: string, senderId: string, senderType: 'user' | 'agent', content: string) => {
    const messageData = {
      chatId,
      senderId,
      senderType,
      content,
      timestamp: serverTimestamp(),
      read: false
    };
    
    await addDoc(collection(db, 'messages'), messageData);
    
    // Update chat
    await updateDoc(doc(db, 'chats', chatId), {
      lastMessage: messageData,
      updatedAt: serverTimestamp(),
      ...(senderType === 'user' ? { unreadCount: 1 } : {})
    });
  },
  
  markAsRead: async (chatId: string) => {
    await updateDocument('chats', chatId, { unreadCount: 0 });
  },
  
  subscribeToUserChats: (userId: string, callback: (chats: Chat[]) => void) => {
    const q = query(
      collection(db, 'chats'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
      const chats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Chat);
      callback(chats);
    });
  },
  
  subscribeToAllChats: (callback: (chats: Chat[]) => void) => {
    const q = query(collection(db, 'chats'), orderBy('updatedAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const chats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Chat);
      callback(chats);
    });
  }
};

// Announcement Services
export const announcementService = {
  getAll: () => queryDocuments<Announcement>('announcements', [orderBy('createdAt', 'desc')]),
  
  getPublished: () => 
    queryDocuments<Announcement>('announcements', [
      where('isPublished', '==', true),
      orderBy('publishedAt', 'desc')
    ]),
  
  getById: (id: string) => getDocument<Announcement>('announcements', id),
  
  create: async (data: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>) => {
    const announcementRef = await addDoc(collection(db, 'announcements'), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return announcementRef.id;
  },
  
  update: (id: string, data: Partial<Announcement>) => 
    updateDocument('announcements', id, data),
  
  delete: (id: string) => deleteDocument('announcements', id),
  
  publish: (id: string) => 
    updateDocument('announcements', id, { 
      isPublished: true, 
      publishedAt: serverTimestamp() 
    }),
  
  unpublish: (id: string) => 
    updateDocument('announcements', id, { isPublished: false })
};

// User Services
export const userService = {
  getAll: () => queryDocuments<User>('users', [orderBy('createdAt', 'desc')]),
  getById: (id: string) => getDocument<User>('users', id),
  
  suspend: (id: string) => updateDocument('users', id, { isSuspended: true }),
  reactivate: (id: string) => updateDocument('users', id, { isSuspended: false }),
  
  getActiveUsers: async () => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return queryDocuments<User>('users', [
      where('lastActivity', '>=', thirtyDaysAgo)
    ]);
  }
};

// Audit Log Services
export const auditLogService = {
  getAll: () => queryDocuments<AuditLog>('audit_logs', [orderBy('timestamp', 'desc'), limit(100)]),
  
  create: async (data: Omit<AuditLog, 'id' | 'timestamp'>) => {
    await addDoc(collection(db, 'audit_logs'), {
      ...data,
      timestamp: serverTimestamp()
    });
  }
};

// Settings Services
export const settingsService = {
  get: async (): Promise<Settings | null> => {
    const settings = await queryDocuments<Settings>('settings', [limit(1)]);
    return settings[0] || null;
  },
  
  update: async (id: string, data: Partial<Settings>) => {
    await updateDocument('settings', id, data);
  },
  
  create: async (data: Omit<Settings, 'id'>) => {
    const settingsRef = await addDoc(collection(db, 'settings'), data);
    return settingsRef.id;
  }
};

// About Us Services
export const aboutUsService = {
  get: async (): Promise<AboutUs | null> => {
    const about = await queryDocuments<AboutUs>('about_us', [limit(1)]);
    return about[0] || null;
  },
  
  update: async (id: string, content: string, updatedBy: string) => {
    await updateDocument('about_us', id, { content, updatedAt: serverTimestamp(), updatedBy });
  },
  
  create: async (data: Omit<AboutUs, 'id'>) => {
    const aboutRef = await addDoc(collection(db, 'about_us'), {
      ...data,
      updatedAt: serverTimestamp()
    });
    return aboutRef.id;
  }
};

// Notification Services
export const notificationService = {
  getByUserId: (userId: string) => 
    queryDocuments<Notification>('notifications', [
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    ]),
  
  create: async (data: Omit<Notification, 'id' | 'createdAt'>) => {
    await addDoc(collection(db, 'notifications'), {
      ...data,
      createdAt: serverTimestamp()
    });
  },
  
  markAsRead: (id: string) => updateDocument('notifications', id, { read: true }),
  
  markAllAsRead: async (userId: string) => {
    const notifications = await notificationService.getByUserId(userId);
    const unreadNotifications = notifications.filter(n => !n.read);
    
    await Promise.all(
      unreadNotifications.map(n => notificationService.markAsRead(n.id))
    );
  }
};

// Storage Services
export const storageService = {
  uploadImage: async (file: File, path: string): Promise<string> => {
    const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
  },
  
  deleteImage: async (url: string): Promise<void> => {
    const storageRef = ref(storage, url);
    await deleteObject(storageRef);
  }
};

// Analytics Services
export const analyticsService = {
  getDashboardStats: async () => {
    const orders = await orderService.getAll();
    const users = await userService.getAll();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayOrders = orders.filter(o => {
      let orderDate: Date;
      if (o.createdAt && typeof o.createdAt === 'object' && 'toDate' in o.createdAt) {
        orderDate = (o.createdAt as any).toDate();
      } else {
        orderDate = new Date(o.createdAt as any);
      }
      return orderDate >= today;
    });
    
    const totalRevenue = orders
      .filter(o => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.total, 0);
    
    const pendingOrders = orders.filter(o => ['pending', 'processing'].includes(o.status));
    
    return {
      totalRevenue,
      totalOrders: orders.length,
      todayOrders: todayOrders.length,
      todayRevenue: todayOrders
        .filter(o => o.paymentStatus === 'paid')
        .reduce((sum, o) => sum + o.total, 0),
      totalUsers: users.length,
      activeUsers: users.filter(u => !u.isSuspended).length,
      pendingOrders: pendingOrders.length
    };
  },
  
  getRevenueByPaymentMethod: async () => {
    const orders = await orderService.getAll();
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    
    return {
      flutterwave: paidOrders
        .filter(o => o.paymentMethod === 'flutterwave')
        .reduce((sum, o) => sum + o.total, 0),
      cashOnDelivery: paidOrders
        .filter(o => o.paymentMethod === 'cash_on_delivery')
        .reduce((sum, o) => sum + o.total, 0)
    };
  }
};
