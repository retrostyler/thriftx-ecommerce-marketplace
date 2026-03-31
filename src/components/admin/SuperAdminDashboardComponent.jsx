"use client";

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Package, 
  ShoppingCart, 
  DollarSign, 
  Settings, 
  Shield,
  UserCheck,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  Plus,
  Download,
  RefreshCw,
  Menu,
  X,
  Home,
  LogOut,
  TicketPercent
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, getDocs, query, where, doc, updateDoc, deleteDoc, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import AdminCouponAnalytics from './AdminCouponAnalytics';
import toast from 'react-hot-toast';

// Helper component for conditional Tailwind classes
const ActionButton = ({ children, className = '', onClick, type = 'button' }) => {
  let baseClasses = 'flex items-center gap-2 px-6 py-3 rounded-lg font-semibold cursor-pointer transition-all duration-200 shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  if (className.includes('secondary')) {
    baseClasses += ' bg-gray-500 text-white hover:bg-gray-700 focus:ring-gray-500';
  } else if (className.includes('danger')) {
    baseClasses += ' bg-red-600 text-white hover:bg-red-700 focus:ring-red-600';
  } else {
    baseClasses += ' bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-600';
  }
  
  return (
    <button type={type} className={baseClasses + ' ' + className} onClick={onClick}>
      {children}
    </button>
  );
};

// Helper component for badges
const StatusBadge = ({ children, status }) => {
  let classes = 'px-3 py-1 text-sm font-medium rounded-full whitespace-nowrap';
  
  if (status === 'active' || status === 'delivered') {
    classes += ' bg-green-100 text-green-700';
  } else if (status === 'inactive' || status === 'rejected') {
    classes += ' bg-red-100 text-red-700';
  } else { // pending
    classes += ' bg-yellow-100 text-yellow-700';
  }
  
  return <span className={classes}>{children}</span>;
};

// Sidebar Component
const Sidebar = ({ activeTab, setActiveTab, isSidebarOpen, setIsSidebarOpen }) => {
  const { logout } = useAuth();
  
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'products', label: 'Product Oversight', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'coupons', label: 'Coupon Analytics', icon: TicketPercent },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'settings', label: 'Platform Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white
        transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0 ' : '-translate-x-full lg:translate-x-0'}
        flex flex-col
      `}>
        
        {/* Sidebar Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Shield size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold">Super Admin</h1>
              <p className="text-gray-400 text-sm">ThriftX Marketplace</p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 py-5 text-xl rounded-xl
                  transition-all duration-200 font-medium
                  ${isActive 
                    ? 'bg-blue-600 text-white shadow-lg' 
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }
                `}
              >
                <Icon size={20} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-700 hover:text-white rounded-xl transition-all duration-200"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </div>
    </>
  );
};

const SuperAdminDashboardComponent = () => {
  const { currentUser, isSuperAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0
  });
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('');
  
  // Modals state
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showShiprocketModal, setShowShiprocketModal] = useState(false);
const [shiprocketSeller, setShiprocketSeller] = useState(null);
const [shiprocketCode, setShiprocketCode] = useState('');
const [pickupPincode, setPickupPincode] = useState('');
const [pickupState, setPickupState] = useState('');
const [pickupCity, setPickupCity] = useState('');
const [assigning, setAssigning] = useState(false);



  // Form state for modals
  const [userModalForm, setUserModalForm] = useState({ name: '', email: '', role: 'buyer' });
  const [productModalForm, setProductModalForm] = useState({ name: '', category: '', price: 0 });
  const [productImages, setProductImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);

  useEffect(() => {
    if (!currentUser || !isSuperAdmin(currentUser)) {
      if (!currentUser) return; 
      toast.error('Access denied. Super admin privileges required.');
      return;
    }
    
    fetchDashboardData();
  }, [currentUser, isSuperAdmin]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      let usersData = [];
      try {
        const usersSnapshot = await getDocs(collection(db, 'users'));
        usersData = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), isActive: doc.data().isActive ?? true }));
        setUsers(usersData);
      } catch (error) {
        console.warn('Could not fetch users:', error);
        setUsers([]);
      }

      let productsData = [];
      try {
        const productsSnapshot = await getDocs(collection(db, 'products'));
        productsData = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), isApproved: doc.data().isApproved ?? false }));
        setProducts(productsData);
      } catch (error) {
        console.warn('Could not fetch products:', error);
        setProducts([]);
      }

      let ordersData = [];
      try {
        const ordersSnapshot = await getDocs(collection(db, 'orders'));
        ordersData = ordersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setOrders(ordersData);
      } catch (error) {
        console.warn('Could not fetch orders:', error);
        setOrders([]);
      }

      const totalUsers = usersData.length;
      const totalProducts = productsData.length;
      const totalOrders = ordersData.length;
      let totalRevenue = 0;
      
      ordersData.forEach(order => {
        if (order.status === 'delivered' && order.total) {
          totalRevenue += order.total;
        }
      });

      setStats({
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue
      });
      
      console.log('Dashboard data loaded successfully:', { users: usersData.length, products: productsData.length, orders: ordersData.length });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data. Please check your internet connection and try again.');
      toast.error('Failed to load dashboard data. Please check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUserRoleUpdate = async (userId, newRole) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole, updatedAt: new Date() });
      toast.success('User role updated successfully');
      fetchDashboardData();
    } catch (error) {
      console.error('Error updating user role:', error);
      toast.error('Failed to update user role');
    }
  };

  const handleUserStatusToggle = async (userId, currentStatus) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isActive: !currentStatus, updatedAt: new Date() });
      toast.success('User status updated successfully');
      fetchDashboardData();
    } catch (error) {
      console.error('Error updating user status:', error);
      toast.error('Failed to update user status');
    }
  };

  // Approve a pending seller: set role to 'seller' and status to 'active'
  const handleApproveSeller = async (userId) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: 'seller',
        status: 'active',
        isActive: true,
        updatedAt: new Date()
      });
      toast.success('Seller approved successfully');
      fetchDashboardData();
    } catch (error) {
      console.error('Error approving seller:', error);
      toast.error('Failed to approve seller');
    }
  };

  const handleProductApproval = async (productId, approved) => {
    try {
      await updateDoc(doc(db, 'products', productId), {
        isApproved: approved,
        approvedAt: approved ? new Date() : null,
        updatedAt: new Date()
      });
      toast.success(`Product ${approved ? 'approved' : 'rejected'} successfully`);
      fetchDashboardData();
    } catch (error) {
      console.error('Error updating product approval:', error);
      toast.error('Failed to update product approval');
    }
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Validate file types
    const validFiles = files.filter(file => file.type.startsWith('image/'));
    if (validFiles.length !== files.length) {
      toast.error('Only image files are allowed');
      return;
    }

    // Create preview URLs
    const previews = validFiles.map(file => URL.createObjectURL(file));
    setImagePreviewUrls(prev => [...prev, ...previews]);
    setProductImages(prev => [...prev, ...validFiles]);
  };

  const removeImage = (index) => {
    setProductImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviewUrls(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const uploadProductImages = async (productId) => {
    if (productImages.length === 0) return [];

    const storage = getStorage();
    const uploadPromises = productImages.map(async (file, index) => {
      const storageRef = ref(storage, `products/${productId}/${Date.now()}_${index}_${file.name}`);
      await uploadBytes(storageRef, file);
      return await getDownloadURL(storageRef);
    });

    return await Promise.all(uploadPromises);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (!productModalForm.name || !productModalForm.category || !productModalForm.price) {
      toast.error('All fields are required.');
      return;
    }

    setUploadingImages(true);
    try {
      if (editingProduct) {
        let imageUrls = editingProduct.images || [];
        if (productImages.length > 0) {
          const newImageUrls = await uploadProductImages(editingProduct.id);
          imageUrls = [...imageUrls, ...newImageUrls];
        }

        await updateDoc(doc(db, 'products', editingProduct.id), {
          name: productModalForm.name,
          category: productModalForm.category,
          price: Number(productModalForm.price),
          images: imageUrls,
          updatedAt: new Date()
        });
        toast.success('Product updated successfully!');
      } else {
        toast.error('Product creation from admin panel requires backend integration.');
      }

      setShowProductModal(false);
      setEditingProduct(null);
      setProductImages([]);
      setImagePreviewUrls([]);
      fetchDashboardData();
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error('Failed to save product.');
    } finally {
      setUploadingImages(false);
    }
  };
  
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    if (!userModalForm.name || !userModalForm.email || !userModalForm.role) {
      toast.error('All fields are required.');
      return;
    }
    
    try {
      if (editingUser) {
        await updateDoc(doc(db, 'users', editingUser.id), { ...userModalForm, updatedAt: new Date() });
        toast.success('User updated successfully!');
      } else {
        toast.error('User creation not fully implemented on client-side.');
        setShowUserModal(false);
        setEditingUser(null);
        return;
      }
      
      setShowUserModal(false);
      setEditingUser(null);
      fetchDashboardData();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error('Failed to save user.');
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          user.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = !filterRole || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          product.category?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });
  
  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          order.customerName?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  if (!isSuperAdmin(currentUser)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg">
          <AlertTriangle size={64} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800">Access Denied</h2>
          <p className="text-gray-500">You need super admin privileges to access this dashboard.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto text-center py-16">
          <AlertTriangle size={64} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-gray-800 mb-4">Dashboard Error</h2>
          <p className="text-lg text-gray-600 mb-8">{error}</p>
          <ActionButton onClick={fetchDashboardData}>
            <RefreshCw size={20} />
            Retry Loading Data
          </ActionButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      {/* Main Content */}
      <div className="flex-1 lg:ml-0">
        
        {/* Top Header Bar */}
        <header className="bg-white shadow-sm border-b border-gray-200 lg:static sticky top-0 z-30">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <h1 className="text-2xl font-bold text-gray-900">
                {activeTab === 'overview' && 'Dashboard Overview'}
                {activeTab === 'users' && 'User Management'}
                {activeTab === 'products' && 'Product Oversight'}
                {activeTab === 'orders' && 'Order Management'}
                {activeTab === 'coupons' && 'Coupon Analytics'}
                {activeTab === 'analytics' && 'Analytics'}
                {activeTab === 'settings' && 'Platform Settings'}
              </h1>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-white 
                bg-gradient-to-r from-indigo-500 to-purple-600 shadow-lg">
                <Shield size={20} />
                Super Administrator
              </div>
              <ActionButton 
                onClick={fetchDashboardData}
                className="secondary"
              >
                <RefreshCw size={20} />
                Refresh
              </ActionButton>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="p-6">
          
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                
                {/* Total Users Stat Card */}
                <div className="bg-white rounded-xl p-6 shadow-md text-center transition duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-full mb-3 text-white">
                    <Users size={28} />
                  </div>
                  <div className="text-4xl font-bold text-gray-900">{stats.totalUsers}</div>
                  <div className="text-gray-500 mt-1">Total Users</div>
                </div>

                {/* Total Products Stat Card */}
                <div className="bg-white rounded-xl p-6 shadow-md text-center transition duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500 rounded-full mb-3 text-white">
                    <Package size={28} />
                  </div>
                  <div className="text-4xl font-bold text-gray-900">{stats.totalProducts}</div>
                  <div className="text-gray-500 mt-1">Total Products</div>
                </div>

                {/* Total Orders Stat Card */}
                <div className="bg-white rounded-xl p-6 shadow-md text-center transition duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-500 rounded-full mb-3 text-white">
                    <ShoppingCart size={28} />
                  </div>
                  <div className="text-4xl font-bold text-gray-900">{stats.totalOrders}</div>
                  <div className="text-gray-500 mt-1">Total Orders</div>
                </div>

                {/* Total Revenue Stat Card */}
                <div className="bg-white rounded-xl p-6 shadow-md text-center transition duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-500 rounded-full mb-3 text-white">
                    <DollarSign size={28} />
                  </div>
                  <div className="text-4xl font-bold text-gray-900">₹{stats.totalRevenue.toLocaleString()}</div>
                  <div className="text-gray-500 mt-1">Total Revenue</div>
                </div>
              </div>

              {/* Recent Activity Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl p-6 shadow-md">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Users</h3>
                  <div className="space-y-3">
                    {users.slice(0, 5).map(user => (
                      <div key={user.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">{user.name || 'N/A'}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </div>
                        <StatusBadge status={user.isActive ? 'active' : 'inactive'}>
                          {user.role}
                        </StatusBadge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-md">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Pending Approvals</h3>
                  <div className="space-y-3">
                    {products.filter(p => !p.isApproved).slice(0, 5).map(product => (
                      <div key={product.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">{product.name}</p>
                          <p className="text-sm text-gray-500">{product.category}</p>
                        </div>
                        <StatusBadge status="pending">
                          Pending
                        </StatusBadge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* User Management Tab */}
          {activeTab === 'users' && (
            <>
              {/* Search Bar */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-grow">
                  <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search users by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600 text-base"
                  />
                </div>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="py-3 px-4 border-2 border-gray-200 rounded-lg bg-white focus:outline-none focus:border-blue-600 text-base min-w-[150px]"
                >
                  <option value="">All Roles</option>
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                  <option value="seller_pending">Pending Sellers</option>
                  <option value="admin">Admin</option>
                </select>
                <ActionButton 
                  onClick={() => { 
                    setEditingUser(null);
                    setUserModalForm({ name: '', email: '', role: 'buyer' });
                    setShowUserModal(true); 
                  }}
                >
                  <Plus size={20} />
                  Add User
                </ActionButton>
              </div>

              {/* Data Table */}
              <div className="bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                
                {/* Table Header - UPDATED TO 6 COLUMNS */}
                <div className="grid grid-cols-6 gap-4 p-4 bg-gray-50 border-b border-gray-200 font-semibold text-gray-700">
                  <div>Name</div>
                  <div>Email</div>
                  <div>Role</div>
                  <div>Status</div>
                  <div>Seller Location</div>
                  <div className="text-right pr-4">Actions</div>
                </div>
                
                {/* Table Rows - UPDATED TO 6 COLUMNS */}
                {filteredUsers.map(user => (
                  <div key={user.id} className="grid grid-cols-6 gap-4 p-4 border-b border-gray-100 items-center hover:bg-gray-50">
                    <div className="text-gray-800 truncate">{user.name || 'N/A'}</div>
                    <div className="text-gray-800 truncate">{user.email}</div>
                    
                    <div className="text-gray-800">
                      <select
                        value={user.role || 'buyer'}
                        onChange={(e) => handleUserRoleUpdate(user.id, e.target.value)}
                        className="py-1 px-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="buyer">Buyer</option>
                        <option value="seller">Seller</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    {/* Status Column */}
                    <div>
                      <StatusBadge status={user.isActive ? 'active' : 'inactive'}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </div>

                    <div className="text-sm text-gray-700">
                      {user.role === 'seller' ? (
                        user.location ? (
                          <div>
                            <div className="font-medium">
                              {user.location}
                            </div>
                          
                            <div className="text-xs text-gray-500">
                              {user.storeName}
                            </div>
                            <div className="text-xs text-gray-500">
                             Email - {user.email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-yellow-600 text-xs">
                            Not assigned
                          </span>
                        )
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </div>
                    
                    {/* Actions Column */}
                    <div className="flex justify-end gap-2 text-right">
                      <ActionButton
                        className="secondary !p-2 !px-3"
                        onClick={() => handleUserStatusToggle(user.id, user.isActive)}
                        title={user.isActive ? 'Deactivate User' : 'Activate User'}
                      >
                        {user.isActive ? <XCircle size={18} /> : <UserCheck size={18} />}
                      </ActionButton>
                      {user.role === 'seller_pending' || user.status === 'pending' ? (
                        <ActionButton
                          className="!p-2 !px-3"
                          onClick={() => handleApproveSeller(user.id)}
                          title="Approve Seller"
                        >
                          <CheckCircle size={18} />
                        </ActionButton>
                        
                      ) : null}
                      {user.role === 'seller' && !user.shiprocketPickupLocation && (
                      
  <ActionButton
    className="!p-2 !px-3"
    onClick={() => {
      setShiprocketSeller(user);
      setShiprocketCode('');
      setShowShiprocketModal(true);
    }}
    title="Assign Shiprocket Pickup Location"
  >
    🚚
  </ActionButton>
)}





                      <ActionButton
                        className="secondary !p-2 !px-3"
                        onClick={() => {
                          setEditingUser(user);
                          setUserModalForm({ name: user.name || '', email: user.email || '', role: user.role || 'buyer' });
                          setShowUserModal(true);
                        }}
                        title="Edit User"
                      >
                        <Edit size={18} />
                      </ActionButton>
                    </div>
                  </div>
                ))}
                {!filteredUsers.length && (
                  <div className="p-4 text-center text-gray-500">No users found matching the filter.</div>
                )}
              </div>
            </>
          )}

          {/* Product Oversight Tab */}
          {activeTab === 'products' && (
            <>
              {/* Search Bar */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-grow">
                  <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search products by name or category..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600 text-base"
                  />
                </div>
                <ActionButton onClick={() => { setEditingProduct(null); setProductModalForm({ name: '', category: '', price: 0 }); setShowProductModal(true); }}>
                  <Plus size={20} />
                  Add Product
                </ActionButton>
              </div>
              
              {/* Data Table */}
              <div className="bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                
                {/* Table Header */}
                <div className="grid grid-cols-6 gap-4 p-4 bg-gray-50 border-b border-gray-200 font-semibold text-gray-700">
                  <div className="col-span-1">Image</div>
                  <div className="col-span-1">Name</div>
                  <div className="col-span-1">Category</div>
                  <div className="col-span-1">Price</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-1 text-right pr-4">Actions</div>
                </div>
                
                {/* Table Rows */}
                {filteredProducts.map(product => (
                  <div key={product.id} className="grid grid-cols-6 gap-4 p-4 border-b border-gray-100 items-center hover:bg-gray-50">
                    <div className="flex items-center">
                      {product.images && product.images.length > 0 ? (
                        <div className="relative">
                          <img 
                            src={product.images[0]} 
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                            onError={(e) => {
                              e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23e5e7eb" width="100" height="100"/%3E%3Ctext fill="%239ca3af" font-family="sans-serif" font-size="14" x="50%" y="50%" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                            }}
                          />
                          {product.images.length > 1 && (
                            <span className="absolute -bottom-1 -right-1 bg-blue-500 text-white text-xs rounded-full px-1.5 py-0.5 font-semibold">
                              +{product.images.length - 1}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200">
                          <Package size={24} className="text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="text-gray-800 truncate">{product.name}</div>
                    <div className="text-gray-800 truncate">{product.category}</div>
                    <div className="text-gray-800">₹{product.price?.toLocaleString() || '0'}</div>
                    
                    <div>
                      <StatusBadge status={product.isApproved ? 'active' : 'pending'}>
                        {product.isApproved ? 'Approved' : 'Pending'}
                      </StatusBadge>
                    </div>
                    
                    <div className="flex justify-end gap-2 text-right">
                      <ActionButton
                        className={product.isApproved ? 'danger !p-2 !px-3' : 'secondary !p-2 !px-3'}
                        onClick={() => handleProductApproval(product.id, !product.isApproved)}
                        title={product.isApproved ? 'Reject Product' : 'Approve Product'}
                      >
                        {product.isApproved ? <XCircle size={18} /> : <CheckCircle size={18} />}
                      </ActionButton>
                      <ActionButton
                        className="secondary !p-2 !px-3"
                        onClick={() => {
                          setEditingProduct(product);
                          setProductModalForm({ name: product.name, category: product.category, price: product.price });
                          setProductImages([]);
                          setImagePreviewUrls([]);
                          setShowProductModal(true);
                        }}
                        title="Edit Product"
                      >
                        <Edit size={18} />
                      </ActionButton>
                    </div>
                  </div>
                ))}
                {!filteredProducts.length && (
                  <div className="p-4 text-center text-gray-500">No products found matching the filter.</div>
                )}
              </div>
            </>
          )}
          
          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <>
              {/* Search Bar */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-grow">
                  <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search orders..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600 text-base"
                  />
                </div>
                <ActionButton>
                  <Download size={20} />
                  Export Orders
                </ActionButton>
              </div>

              {/* Data Table */}
              <div className="bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                
                {/* Table Header */}
                <div className="grid grid-cols-5 gap-4 p-4 bg-gray-50 border-b border-gray-200 font-semibold text-gray-700">
                  <div className="col-span-1">Order ID</div>
                  <div className="col-span-1">Customer</div>
                  <div className="col-span-1">Total</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-1 text-right pr-4">Actions</div>
                </div>
                
                {/* Table Rows */}
                {filteredOrders.map(order => (
                  <div key={order.id} className="grid grid-cols-5 gap-4 p-4 border-b border-gray-100 items-center hover:bg-gray-50">
                    <div className="text-gray-800 truncate">{order.id.slice(-8)}</div>
                    <div className="text-gray-800 truncate">{order.customerName || 'N/A'}</div>
                    <div className="text-gray-800">₹{order.total?.toLocaleString() || '0'}</div>
                    
                    <div>
                      <StatusBadge status={order.status}>
                        {order.status}
                      </StatusBadge>
                    </div>
                    
                    <div className="flex justify-end gap-2 text-right">
                      <ActionButton className="secondary !p-2 !px-3">
                        <Eye size={18} />
                      </ActionButton>
                    </div>
                  </div>
                ))}
                {!filteredOrders.length && (
                  <div className="p-4 text-center text-gray-500">No orders found matching the filter.</div>
                )}
              </div>
            </>
          )}

          {/* Coupon Analytics Tab */}
          {activeTab === 'coupons' && (
            <AdminCouponAnalytics />
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div className="text-center py-16">
              <BarChart3 size={64} className="text-gray-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-800">Advanced Analytics</h2>
              <p className="text-gray-600 mb-6">Detailed analytics and reporting features coming soon...</p>
              <ActionButton>
                <Download size={20} />
                Generate Report
              </ActionButton>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="text-center py-16">
              <Settings size={64} className="text-gray-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-800">Platform Settings</h2>
              <p className="text-gray-600 mb-6">Platform configuration and settings coming soon...</p>
              <ActionButton>
                <Edit size={20} />
                Configure Platform
              </ActionButton>
            </div>
          )}
        </main>
      </div>

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000]" onClick={() => setShowUserModal(false)}>
          <div className="bg-white rounded-xl p-8 max-w-lg w-11/12 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h3>
              <button className="text-gray-500 text-3xl hover:text-gray-800" onClick={() => setShowUserModal(false)}>
                &times;
              </button>
            </div>
            
            <form onSubmit={handleUserSubmit}>
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">Name</label>
                <input 
                  defaultValue={userModalForm.name} 
                  onChange={(e) => setUserModalForm({ ...userModalForm, name: e.target.value })}
                  placeholder="Enter user name"
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">Email</label>
                <input 
                  defaultValue={userModalForm.email} 
                  onChange={(e) => setUserModalForm({ ...userModalForm, email: e.target.value })}
                  placeholder="Enter user email"
                  type="email"
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">Role</label>
                <select 
                  defaultValue={userModalForm.role}
                  onChange={(e) => setUserModalForm({ ...userModalForm, role: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600 bg-white"
                >
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              
              <div className="flex gap-4 justify-end mt-8">
                <ActionButton className="secondary" type="button" onClick={() => setShowUserModal(false)}>
                  Cancel
                </ActionButton>
                <ActionButton type="submit">
                  {editingUser ? 'Update User' : 'Add User'}
                </ActionButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {showShiprocketModal && shiprocketSeller && (
  <div
    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000]"
    onClick={() => setShowShiprocketModal(false)}
  >
    <div
      className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <h3 className="text-xl font-bold mb-4">
        Assign Shiprocket Pickup ID
      </h3>

      <p className="text-sm text-gray-600 mb-3">
        Seller: <b>{shiprocketSeller.name}</b>
      </p>

      <input
        type="text"
        placeholder="SELLER_xxxxxxxxxxxxx"
        value={shiprocketCode}
        onChange={(e) => setShiprocketCode(e.target.value)}
        className="w-full p-3 border border-gray-300 rounded-lg mb-4"
      />

      <input
  type="text"
  placeholder="Pickup Pincode (e.g. 400001)"
  value={pickupPincode}
  onChange={(e) => setPickupPincode(e.target.value)}
  className="w-full p-3 border border-gray-300 rounded-lg mb-3"
/>

<input
  type="text"
  placeholder="Pickup State (e.g. Maharashtra)"
  value={pickupState}
  onChange={(e) => setPickupState(e.target.value)}
  className="w-full p-3 border border-gray-300 rounded-lg mb-3"
/>

<input
  type="text"
  placeholder="Pickup City (optional)"
  value={pickupCity}
  onChange={(e) => setPickupCity(e.target.value)}
  className="w-full p-3 border border-gray-300 rounded-lg mb-4"
/>


      <div className="flex justify-end gap-3">
        <ActionButton
          className="secondary"
          onClick={() => setShowShiprocketModal(false)}
        >
          Cancel
        </ActionButton>

        <ActionButton
          onClick={async () => {
           if (
  !shiprocketCode.trim() ||
  !pickupPincode.trim() ||
  !pickupState.trim()
) {
  toast.error('Pickup ID, Pincode and State are required');
  return;
}

if (!/^\d{6}$/.test(pickupPincode)) {
  toast.error('Pickup pincode must be exactly 6 digits');
  return;
}


            try {
              await updateDoc(doc(db, 'users', shiprocketSeller.id), {
                shiprocketPickupLocation: shiprocketCode.trim(),
                shiprocketPickupCreated: true,
                pickupPincode: pickupPincode.trim(),
                pickupState: pickupState.trim(),
                pickupCity: pickupCity.trim() || null,
                status: 'active',
                updatedAt: new Date(),
              });

              toast.success('Shiprocket pickup assigned');
              setShowShiprocketModal(false);
              setShiprocketSeller(null);
              setShiprocketCode('');
              setPickupPincode('');
    setPickupState('');
    setPickupCity('');
              fetchDashboardData();
            } catch (err) {
              console.error(err);
              toast.error('Failed to assign Shiprocket ID');
            }
          }}
        >
          Assign
        </ActionButton>
      </div>
    </div>
  </div>
)}


      {/* Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000]" onClick={() => setShowProductModal(false)}>
          <div className="bg-white rounded-xl p-8 max-w-lg w-11/12 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button className="text-gray-500 text-3xl hover:text-gray-800" onClick={() => setShowProductModal(false)}>
                &times;
              </button>
            </div>
            
            <form onSubmit={handleProductSubmit}>
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">Product Name</label>
                <input 
                  value={productModalForm.name}
                  onChange={(e) => setProductModalForm({ ...productModalForm, name: e.target.value })}
                  placeholder="Enter product name"
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">Category</label>
                <select 
                  value={productModalForm.category}
                  onChange={(e) => setProductModalForm({ ...productModalForm, category: e.target.value })}
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600 bg-white"
                  required
                >
                  <option value="">Select Category</option>
                  <option value="womens-clothing">Women's Clothing</option>
                  <option value="mens-clothing">Men's Clothing</option>
                  <option value="dresses">Dresses</option>
                  <option value="shoes">Shoes</option>
                  <option value="bags-accessories">Bags & Accessories</option>
                  <option value="jewelry">Jewelry</option>
                  <option value="vintage">Vintage</option>
                  <option value="designer">Designer</option>
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">Price (₹)</label>
                <input 
                  value={productModalForm.price}
                  onChange={(e) => setProductModalForm({ ...productModalForm, price: e.target.value })}
                  placeholder="Enter price in INR"
                  type="number"
                  className="w-full p-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              {/* Product Images Section */}
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-2">Product Images</label>
                
                {/* Existing Images */}
                {editingProduct && editingProduct.images && editingProduct.images.length > 0 && (
                  <div className="mb-3">
                    <p className="text-sm text-gray-600 mb-2">Current Images ({editingProduct.images.length}):</p>
                    <div className="grid grid-cols-4 gap-2">
                      {editingProduct.images.map((img, idx) => (
                        <div key={idx} className="relative group">
                          <img 
                            src={img} 
                            alt={`Product ${idx + 1}`}
                            className="w-full h-24 object-cover rounded-lg border border-gray-200"
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded-lg flex items-center justify-center">
                            <span className="text-white text-xs opacity-0 group-hover:opacity-100">#{idx + 1}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Image Previews */}
                {imagePreviewUrls.length > 0 && (
                  <div className="mb-3">
                    <p className="text-sm text-green-600 mb-2 font-medium">📤 New Images to Upload ({imagePreviewUrls.length}):</p>
                    <div className="grid grid-cols-4 gap-2">
                      {imagePreviewUrls.map((url, idx) => (
                        <div key={idx} className="relative group">
                          <img 
                            src={url} 
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-24 object-cover rounded-lg border-2 border-green-300"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600"
                            title="Remove image"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Upload Button */}
                <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all">
                  <Plus size={20} className="text-gray-500" />
                  <span className="text-gray-600 font-medium">Add More Images</span>
                  <input 
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500 mt-1">📷 Select one or more images. Supported: JPG, PNG, WEBP</p>
              </div>
              
              <div className="flex gap-4 justify-end mt-8">
                <ActionButton 
                  className="secondary" 
                  type="button" 
                  onClick={() => {
                    setShowProductModal(false);
                    setProductImages([]);
                    setImagePreviewUrls([]);
                  }}
                  disabled={uploadingImages}
                >
                  Cancel
                </ActionButton>
                <ActionButton type="submit" disabled={uploadingImages}>
                  {uploadingImages ? (
                    <>
                      <RefreshCw size={18} className="animate-spin" />
                      Uploading Images...
                    </>
                  ) : (
                    <>
                      {editingProduct ? 'Update Product' : 'Add Product'}
                    </>
                  )}
                </ActionButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminDashboardComponent;