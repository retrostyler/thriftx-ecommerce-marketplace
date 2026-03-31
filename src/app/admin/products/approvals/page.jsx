"use client";

import React, { useState, useEffect } from "react";
import {
  Package,
  User,
  Calendar,
  IndianRupee,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  Upload,
  Eye,
  Tag,
  Image as ImageIcon,
  Filter,
  Power,
  PowerOff,
  X,
} from "lucide-react";

import { collection, query, where, getDocs, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db, storage } from "@/firebase/config";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import AdminLayout from "../../../../components/admin/AdminLayout";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { formatPrice } from "@/utils/formatters";
import { PRODUCT_PLACEHOLDER_IMAGE, getProductImages } from "@/utils/productUtils";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { v4 as uuidv4 } from 'uuid';

const ProductApprovals = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  
  // Modal state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [newImages, setNewImages] = useState([]);
  const [rejectionReason, setRejectionReason] = useState("");

  const { currentUser } = useAuth();

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [products, searchTerm, statusFilter]);

  const loadProducts = async () => {
    try {
      setIsRefreshing(true);
      
      // Get all products (we'll filter in memory for now)
      const productsRef = collection(db, "products");
      const snapshot = await getDocs(productsRef);
      
      const productData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setProducts(productData);
    } catch (error) {
      toast.error("Failed to load products");
      console.error("Error loading products:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    await loadProducts();
    toast.success("Products refreshed successfully");
  };

  const filterProducts = () => {
    let filtered = products;

    // Filter by approval status
    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (product) => (product.approvalStatus || "approved") === statusFilter
      );
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (product) =>
          product.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.sellerName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProducts(filtered);
  };

  const formatDate = (date) => {
    if (!date) return "Not available";
    
    try {
      const dateObj = date.toDate ? date.toDate() : new Date(date);
      return dateObj.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch (error) {
      return "Invalid date";
    }
  };

  const handleImageUpload = (files) => {
    const maxFilesToAdd = 5 - newImages.length;
    const filesArray = Array.from(files).slice(0, maxFilesToAdd);

    if (filesArray.length === 0 && files.length > 0) {
      toast.error('Maximum of 5 images allowed.');
      return;
    }

    filesArray.forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setNewImages(prev => [...prev, {
            id: uuidv4(),
            file,
            preview: e.target.result
          }]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const removeImage = (imageId) => {
    setNewImages(prev => prev.filter(img => img.id !== imageId));
  };

  const uploadImagesToStorage = async (productId) => {
    if (newImages.length === 0) return [];

    const uploadPromises = newImages.map(async (image) => {
      const storageRef = ref(storage, `products/${productId}/${uuidv4()}_${image.file.name}`);
      await uploadBytes(storageRef, image.file);
      return getDownloadURL(storageRef);
    });

    return Promise.all(uploadPromises);
  };

  const handleApproveProduct = async () => {
    if (!selectedProduct) return;

    if (newImages.length === 0) {
      toast.error('Please upload at least one product image before approving.');
      return;
    }

    try {
      setUploadingImages(true);

      // Upload images to Firebase Storage
      const imageUrls = await uploadImagesToStorage(selectedProduct.id);

      // Update product with approval and images
      const productRef = doc(db, "products", selectedProduct.id);
      await updateDoc(productRef, {
        approvalStatus: 'approved',
        images: imageUrls,
        isLive: false, // Not live yet - admin needs to toggle
        approvedBy: currentUser?.uid || 'admin',
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success('Product approved successfully! Use "Go Live" to publish it.');
      
      // Reset modal state
      setShowApprovalModal(false);
      setSelectedProduct(null);
      setNewImages([]);
      
      // Reload products
      loadProducts();
    } catch (error) {
      console.error('Error approving product:', error);
      toast.error('Failed to approve product. Please try again.');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRejectProduct = async () => {
    if (!selectedProduct) return;

    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection.');
      return;
    }

    try {
      const productRef = doc(db, "products", selectedProduct.id);
      await updateDoc(productRef, {
        approvalStatus: 'rejected',
        rejectionReason: rejectionReason.trim(),
        rejectedBy: currentUser?.uid || 'admin',
        rejectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success('Product rejected.');
      
      // Reset modal state
      setShowApprovalModal(false);
      setSelectedProduct(null);
      setRejectionReason("");
      
      // Reload products
      loadProducts();
    } catch (error) {
      console.error('Error rejecting product:', error);
      toast.error('Failed to reject product.');
    }
  };

  const handleToggleLive = async (product) => {
    if (product.approvalStatus !== 'approved') {
      toast.error('Product must be approved before going live.');
      return;
    }

    try {
      const productRef = doc(db, "products", product.id);
      const newLiveStatus = !product.isLive;
      
      await updateDoc(productRef, {
        isLive: newLiveStatus,
        updatedAt: serverTimestamp(),
        ...(newLiveStatus && { publishedAt: serverTimestamp() })
      });

      toast.success(newLiveStatus ? 'Product is now live! 🚀' : 'Product unpublished.');
      loadProducts();
    } catch (error) {
      console.error('Error toggling live status:', error);
      toast.error('Failed to update live status.');
    }
  };

  const openApprovalModal = (product) => {
    setSelectedProduct(product);
    setShowApprovalModal(true);
    setNewImages([]);
    setRejectionReason("");
  };

  const closeApprovalModal = () => {
    setShowApprovalModal(false);
    setSelectedProduct(null);
    setNewImages([]);
    setRejectionReason("");
  };

  const getStatusBadge = (product) => {
    const status = product.approvalStatus || 'approved';
    
    if (status === 'approved') {
      return (
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
            Approved
          </span>
          {product.isLive ? (
            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700 flex items-center gap-1">
              <Power className="w-3 h-3" />
              Live
            </span>
          ) : (
            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 flex items-center gap-1">
              <PowerOff className="w-3 h-3" />
              Draft
            </span>
          )}
        </div>
      );
    } else if (status === 'rejected') {
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700">Rejected</span>;
    } else {
      return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-700">Pending</span>;
    }
  };

  if (loading) {
    return (
      <AdminLayout
        title="Product Approvals"
        description="Review and approve vendor products"
        breadcrumb="Product Approvals"
      >
        <div className="flex justify-center items-center min-h-[400px]">
          <LoadingSpinner />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Product Approvals"
      description="Review and approve vendor products"
      breadcrumb="Product Approvals"
    >
      <div className="flex flex-col gap-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Product Approvals</h1>
            <p className="text-gray-600 mt-1">Review products, add images, and publish to marketplace</p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
            {/* Search */}
            <div className="relative flex-1 min-w-[300px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by product name, category, or seller..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>

            {/* Status Filters */}
            <div className="flex flex-wrap gap-2">
              {[
                { value: "pending", label: "Pending" },
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
                { value: "all", label: "All" },
              ].map((status) => (
                <button
                  key={status.value}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition ${
                    statusFilter === status.value
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-gray-400"
                  }`}
                  onClick={() => setStatusFilter(status.value)}
                >
                  <Filter className="w-3 h-3" />
                  {status.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No products found
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {searchTerm || statusFilter !== "all"
                ? "No products match your current filters."
                : "No products pending approval."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const productImages = getProductImages(product.images);
              
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition duration-200"
                >
                  {/* Product Image */}
                  <div
                    className="w-full h-48 bg-gray-100 bg-cover bg-center relative flex items-center justify-center"
                    style={{
                      backgroundImage: `url(${productImages[0]})`,
                    }}
                  >
                    <div className="absolute top-3 right-3">
                      {getStatusBadge(product)}
                    </div>
                    
                    {productImages[0] === PRODUCT_PLACEHOLDER_IMAGE && (
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <div className="bg-white/90 px-3 py-1 rounded-full text-xs font-medium">
                          Awaiting Images
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <div className="mb-3">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-1">
                        {product.title || "Untitled Product"}
                      </h3>
                      <div className="flex items-center text-gray-600 text-sm">
                        <Tag className="w-3.5 h-3.5 mr-1.5" />
                        {product.category || "Uncategorized"}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="flex items-center text-green-700 font-bold text-xl mb-4">
                      <IndianRupee className="w-5 h-5 mr-0.5" />
                      {formatPrice(product.price || 0)}
                    </div>

                    {/* Details */}
                    <div className="flex flex-col gap-1.5 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-200">
                      <div className="flex items-center">
                        <User className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                        <span className="truncate">{product.sellerName || "Unknown Seller"}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                        Submitted: {formatDate(product.createdAt)}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      {(product.approvalStatus === 'pending' || !product.approvalStatus) && (
                        <button
                          onClick={() => openApprovalModal(product)}
                          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Review & Approve
                        </button>
                      )}
                      
                      {product.approvalStatus === 'approved' && (
                        <button
                          onClick={() => handleToggleLive(product)}
                          className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                            product.isLive
                              ? 'bg-gray-600 text-white hover:bg-gray-700'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {product.isLive ? (
                            <>
                              <PowerOff className="w-4 h-4" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Power className="w-4 h-4" />
                              Go Live
                            </>
                          )}
                        </button>
                      )}
                      
                      {product.approvalStatus === 'rejected' && (
                        <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                          <strong>Reason:</strong> {product.rejectionReason || 'Not specified'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary Stats */}
        {filteredProducts.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex flex-wrap gap-6 text-sm text-gray-600">
              <div>
                <span className="font-medium text-gray-900">{filteredProducts.length}</span> product(s) found
              </div>
              <div>
                Pending: <span className="font-medium text-yellow-600">
                  {products.filter(p => (p.approvalStatus || 'approved') === 'pending').length}
                </span>
              </div>
              <div>
                Approved: <span className="font-medium text-green-600">
                  {products.filter(p => p.approvalStatus === 'approved').length}
                </span>
              </div>
              <div>
                Live: <span className="font-medium text-blue-600">
                  {products.filter(p => p.approvalStatus === 'approved' && p.isLive).length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Approval Modal */}
      {showApprovalModal && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Review Product</h2>
                <p className="text-gray-600 text-sm mt-1">{selectedProduct.title}</p>
              </div>
              <button
                onClick={closeApprovalModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {/* Product Details */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Product Information</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Category:</span> {selectedProduct.category}
                  </div>
                  <div>
                    <span className="text-gray-600">Condition:</span> {selectedProduct.condition}
                  </div>
                  <div>
                    <span className="text-gray-600">Price:</span> ₹{formatPrice(selectedProduct.price)}
                  </div>
                  <div>
                    <span className="text-gray-600">Stock:</span> {selectedProduct.stock} units
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-600">Seller:</span> {selectedProduct.sellerName}
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-600">Description:</span>
                    <p className="mt-1 text-gray-900">{selectedProduct.description}</p>
                  </div>
                </div>
              </div>

              {/* Image Upload Section */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Upload Product Images</h3>
                
                <div
                  className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition"
                  onClick={() => document.getElementById('approvalImageInput').click()}
                >
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-700 font-medium mb-1">Click to upload product images</p>
                  <p className="text-sm text-gray-500">PNG, JPG, GIF up to 10MB (max 5 images)</p>
                  <input
                    id="approvalImageInput"
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files)}
                    disabled={newImages.length >= 5}
                  />
                </div>

                {/* Image Previews */}
                {newImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    {newImages.map((image) => (
                      <div key={image.id} className="relative group">
                        <img
                          src={image.preview}
                          alt="Preview"
                          className="w-full h-32 object-cover rounded-lg border border-gray-200"
                        />
                        <button
                          onClick={() => removeImage(image.id)}
                          className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Rejection Reason (for reject action) */}
              <div className="mb-6">
                <label className="block font-semibold text-gray-900 mb-2">
                  Rejection Reason (Optional)
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide a reason if rejecting this product..."
                  className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={closeApprovalModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRejectProduct}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
                <button
                  onClick={handleApproveProduct}
                  disabled={uploadingImages || newImages.length === 0}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploadingImages ? (
                    <>
                      <LoadingSpinner size="16px" inline />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Approve
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default ProductApprovals;
