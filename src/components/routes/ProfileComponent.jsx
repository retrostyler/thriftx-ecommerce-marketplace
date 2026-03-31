"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { User, Camera, Bell, MapPin, Plus, Edit, Trash2, Check } from "lucide-react";
import { updateProfile } from "firebase/auth";
import { doc, updateDoc, getDoc } from "firebase/firestore";

import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";
import { db } from "@/firebase/config";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

/* ---------- utils ---------- */
const generateId = () =>
  `addr_${Math.random().toString(36).slice(2, 9)}`;

const ProfileComponent = () => {
  const { currentUser, userProfile, fetchUserProfile } = useAuth();

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [isSubmittingAddress, setIsSubmittingAddress] = useState(false);
  
  const fileInputRef = useRef(null);
  const addressFormRef = useRef(null);

  /* ---------- notifications ---------- */
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    sms: false,
  });

  useEffect(() => {
    if (!currentUser) return;

    (async () => {
      const snap = await getDoc(doc(db, "users", currentUser.uid));
      if (snap.exists()) {
        if (snap.data().notifications) {
          setNotifications(snap.data().notifications);
        }
        if (snap.data().addresses) {
          setAddresses(snap.data().addresses);
        }
      }
    })();
  }, [currentUser]);

  const toggleNotification = async (type) => {
    const updated = { ...notifications, [type]: !notifications[type] };
    setNotifications(updated);
    await updateDoc(doc(db, "users", currentUser.uid), {
      notifications: updated,
    });
    toast.success(`${type} notifications updated`);
  };

  /* ---------- form ---------- */
  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      name: "",
      bio: "",
    },
  });

  // Address form
  const addressForm = useForm({
    defaultValues: {
      label: "Home",
      street: "",
      city: "Mumbai",
      state: "Maharashtra",
      zipCode: "",
      country: "India",
      phone: "",
      instructions: "",
      isDefault: false,
    },
  });

  useEffect(() => {
    if (!userProfile) return;

    reset({
      name: userProfile.name || currentUser?.displayName || "",
      bio: userProfile.bio || "",
    });
    
    if (userProfile.addresses) {
      setAddresses(userProfile.addresses);
    }
  }, [userProfile, currentUser, reset]);

  /* ---------- address management ---------- */
  const handleAddAddress = () => {
    setEditingAddressId(null);
    addressForm.reset({
      label: "Home",
      street: "",
      city: "",
      state: "",
      zipCode: "",
      country: "United States",
      phone: "",
      instructions: "",
      isDefault: addresses.length === 0, 
    });
    setShowAddressForm(true);
  };

  const handleEditAddress = (address) => {
    setEditingAddressId(address.id);
    addressForm.reset({
      label: address.label,
      street: address.street,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      country: address.country || "India",
      phone: address.phone || "",
      instructions: address.instructions || "",
      isDefault: address.isDefault,
    });
    setShowAddressForm(true);
  };

  const handleDeleteAddress = async (addressId) => {
    if (!currentUser) return;
    
    // Prevent deleting the last address
    if (addresses.length <= 1) {
      toast.error("You must have at least one address");
      return;
    }

    const updatedAddresses = addresses.filter(addr => addr.id !== addressId);
    
    // If deleting default address, set first remaining address as default
    const deletedAddress = addresses.find(addr => addr.id === addressId);
    if (deletedAddress?.isDefault && updatedAddresses.length > 0) {
      updatedAddresses[0].isDefault = true;
    }

    setAddresses(updatedAddresses);
    
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        addresses: updatedAddresses,
        updatedAt: new Date(),
      });
      toast.success("Address deleted successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete address");
      // Revert state on error
      setAddresses(addresses);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    if (!currentUser) return;

    const updatedAddresses = addresses.map(addr => ({
      ...addr,
      isDefault: addr.id === addressId
    }));

    setAddresses(updatedAddresses);
    
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        addresses: updatedAddresses,
        updatedAt: new Date(),
      });
      toast.success("Default address updated");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update default address");
      // Revert state on error
      setAddresses(addresses);
    }
  };

  const onSubmitAddress = async (data) => {
    if (!currentUser) return;
    setIsSubmittingAddress(true);

    try {
      let updatedAddresses;
      
      if (editingAddressId) {
        // Edit existing address
        updatedAddresses = addresses.map(addr => 
          addr.id === editingAddressId 
            ? { 
                ...addr, 
                ...data,
                updatedAt: new Date()
              }
            : { 
                ...addr, 
                isDefault: data.isDefault ? false : addr.isDefault 
              }
        );
      } else {
        // Add new address
        const newAddress = {
          id: generateId(),
          label: data.label,
          street: data.street,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode,
          country: data.country,
          phone: data.phone,
          instructions: data.instructions,
          isDefault: data.isDefault || addresses.length === 0,
          createdAt: new Date(),
        };

        updatedAddresses = data.isDefault
          ? [newAddress, ...addresses.map(addr => ({ ...addr, isDefault: false }))]
          : [newAddress, ...addresses];
      }

      // Ensure only one default address
      if (data.isDefault) {
        updatedAddresses = updatedAddresses.map(addr => ({
          ...addr,
          isDefault: editingAddressId ? addr.id === editingAddressId : addr.id === updatedAddresses[0].id
        }));
      }

      await updateDoc(doc(db, "users", currentUser.uid), {
        addresses: updatedAddresses,
        updatedAt: new Date(),
      });

      setAddresses(updatedAddresses);
      setShowAddressForm(false);
      setEditingAddressId(null);
      toast.success(`Address ${editingAddressId ? 'updated' : 'added'} successfully`);
    } catch (err) {
      console.error(err);
      toast.error(`Failed to ${editingAddressId ? 'update' : 'add'} address`);
    } finally {
      setIsSubmittingAddress(false);
    }
  };

  /* ---------- submit ---------- */
  const onSubmit = async (data) => {
    if (!currentUser) return;
    setLoading(true);

    try {
      await updateProfile(currentUser, { displayName: data.name });

      await updateDoc(doc(db, "users", currentUser.uid), {
        name: data.name,
        bio: data.bio,
        updatedAt: new Date(),
      });

      await fetchUserProfile(currentUser.uid);
      toast.success("Profile updated successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  /* ---------- photo ---------- */
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB");
      return;
    }

    try {
      setUploading(true);
      const storage = getStorage();
      const avatarRef = ref(storage, `users/${currentUser.uid}/avatar.jpg`);

      await uploadBytes(avatarRef, file);
      const photoURL = await getDownloadURL(avatarRef);

      await updateProfile(currentUser, { photoURL });
      await updateDoc(doc(db, "users", currentUser.uid), {
        photoURL,
        updatedAt: new Date(),
      });

      await fetchUserProfile(currentUser.uid);
      toast.success("Profile photo updated");
    } catch (err) {
      console.error(err);
      toast.error("Photo upload failed");
    } finally {
      setUploading(false);
    }
  };

  const getInitials = (name) =>
    name
      ? name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "U";

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-100 dark:from-[#0a0a0a] dark:to-[#1a1a1a] text-gray-900 dark:text-white py-14 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12 text-center">
          <h1 className="text-5xl font-extrabold">
            Your <span className="text-lime-500">Profile</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Manage your personal details and preferences
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* LEFT */}
          <div className="rounded-2xl p-6 bg-white/70 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-center">
            <div className="relative mb-4 flex justify-center">
              <div className="w-24 h-24 rounded-full bg-lime-500 overflow-hidden flex items-center justify-center text-3xl font-bold text-black">
                {currentUser?.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    className="w-full h-full object-cover"
                    alt="Profile"
                  />
                ) : (
                  getInitials(userProfile?.name || currentUser?.displayName)
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-1/2 translate-x-12 w-8 h-8 bg-black border border-lime-400 rounded-full flex items-center justify-center"
                disabled={uploading}
              >
                <Camera size={14} />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/*"
                onChange={handlePhotoUpload}
              />
            </div>

            <h3 className="text-xl font-semibold">
              {userProfile?.name || currentUser?.displayName}
            </h3>
            <p className="text-gray-500 text-sm">{currentUser?.email}</p>
          </div>

          {/* RIGHT */}
          <div className="md:col-span-2 space-y-8">
            {/* Personal Information Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-2xl p-8 bg-white/70 dark:bg-white/5 border border-gray-200 dark:border-white/10 space-y-6"
            >
              <h2 className="text-2xl font-semibold text-lime-500 flex items-center gap-2">
                <User size={20} /> Personal Information
              </h2>

              <div className="grid md:grid-cols-2 gap-4">
                <input 
                  {...register("name")} 
                  placeholder="Full Name" 
                  className="input" 
                />
                <input
                  disabled
                  value={currentUser?.email}
                  className="input opacity-60"
                  placeholder="Email"
                />
              </div>

              <textarea 
                {...register("bio")} 
                placeholder="About you..." 
                className="input min-h-[120px]" 
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-lime-500 text-black rounded-xl font-semibold hover:bg-lime-600 transition-colors disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </form>

            {/* Address Management */}
            <div className="rounded-2xl p-8 bg-white/70 dark:bg-white/5 border border-gray-200 dark:border-white/10">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold text-lime-500 flex items-center gap-2">
                  <MapPin size={20} /> Address Book
                </h2>
                <button
                  type="button"
                  onClick={handleAddAddress}
                  className="flex items-center gap-2 px-4 py-2 bg-lime-500 text-black rounded-lg font-semibold hover:bg-lime-600 transition-colors"
                >
                  <Plus size={18} /> Add Address
                </button>
              </div>

              {/* Address Form Modal */}
              {showAddressForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-2xl font-bold">
                        {editingAddressId ? 'Edit Address' : 'Add New Address'}
                      </h3>
                      <button
                        onClick={() => {
                          setShowAddressForm(false);
                          setEditingAddressId(null);
                        }}
                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                      >
                        ✕
                      </button>
                    </div>

                    <form
                      ref={addressFormRef}
                      onSubmit={addressForm.handleSubmit(onSubmitAddress)}
                      className="space-y-4"
                    >
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-sm font-medium">Label</label>
                          <select 
                            {...addressForm.register("label")}
                            className="input bg-gray-100"
                          >
                            <option value="Home">🏠 Home</option>
                            <option value="Work">🏢 Work</option>
                            <option value="Office">💼 Office</option>
                            <option value="Parents">👨‍👩‍👧 Parents</option>
                            <option value="Other">📍 Other</option>
                          </select>
                        </div>
                        
                        <div className="space-y-2">
                          <label className="block text-sm font-medium">Phone</label>
                          <input
                            type="tel"
                            {...addressForm.register("phone")}
                            placeholder="Phone number"
                            className="input"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-medium">Street Address</label>
                        <input
                          {...addressForm.register("street")}
                          placeholder="Street address"
                          className="input"
                          required
                        />
                      </div>

                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <label className="block text-sm font-medium">City</label>
                          <input
                            {...addressForm.register("city")}
                            placeholder="City"
                            className="input"
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="block text-sm font-medium">State</label>
                          <input
                            {...addressForm.register("state")}
                            placeholder="State"
                            className="input"
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="block text-sm font-medium">ZIP Code</label>
                          <input
                            {...addressForm.register("zipCode")}
                            placeholder="ZIP Code"
                            className="input"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-medium">Country</label>
                        <input
                          {...addressForm.register("country")}
                          placeholder="Country"
                          className="input"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-medium">Delivery Instructions (Optional)</label>
                        <textarea
                          {...addressForm.register("instructions")}
                          placeholder="Gate code, building name, etc."
                          className="input min-h-[80px]"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="isDefault"
                          {...addressForm.register("isDefault")}
                          className="w-4 h-4"
                        />
                        <label htmlFor="isDefault" className="text-sm">
                          Set as default address
                        </label>
                      </div>

                      <div className="flex gap-4 pt-4">
                        <button
                          type="submit"
                          disabled={isSubmittingAddress}
                          className="flex-1 py-3 bg-lime-500 text-black rounded-xl font-semibold hover:bg-lime-600 transition-colors disabled:opacity-50"
                        >
                          {isSubmittingAddress ? 'Saving...' : 'Save Address'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddressForm(false);
                            setEditingAddressId(null);
                          }}
                          className="flex-1 py-3 bg-gray-200 dark:bg-gray-800 rounded-xl font-semibold hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Address List */}
              <div className="space-y-4">
                {addresses.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <MapPin size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No addresses saved yet</p>
                    <p className="text-sm mt-2">Add your first address to get started</p>
                  </div>
                ) : (
                  addresses.map((address) => (
                    <div
                      key={address.id}
                      className={`p-6 rounded-xl border ${
                        address.isDefault
                          ? 'border-lime-500 bg-lime-50/50 dark:bg-lime-500/10'
                          : 'border-gray-200 dark:border-white/10'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm font-medium">
                            {address.label}
                          </span>
                          {address.isDefault && (
                            <span className="px-3 py-1 bg-lime-500 text-black rounded-full text-sm font-medium flex items-center gap-1">
                              <Check size={12} /> Default
                            </span>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditAddress(address)}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteAddress(address.id)}
                            className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 rounded-lg"
                            disabled={addresses.length <= 1}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="font-medium">{address.street}</p>
                        <p className="text-gray-600 dark:text-gray-400">
                          {address.city}, {address.state} {address.zipCode}
                        </p>
                        {address.country && (
                          <p className="text-gray-600 dark:text-gray-400">{address.country}</p>
                        )}
                        {address.phone && (
                          <p className="text-gray-600 dark:text-gray-400">📱 {address.phone}</p>
                        )}
                        {address.instructions && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                            <span className="font-medium">Note:</span> {address.instructions}
                          </p>
                        )}
                      </div>

                      {!address.isDefault && (
                        <button
                          onClick={() => handleSetDefaultAddress(address.id)}
                          className="mt-4 text-sm text-lime-600 dark:text-lime-400 hover:underline"
                        >
                          Set as default
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Notifications */}
            <div className="rounded-2xl p-6 bg-white/70 dark:bg-white/5 border border-gray-200 dark:border-white/10">
              <h2 className="text-xl font-semibold text-lime-500 flex items-center gap-2 mb-4">
                <Bell size={18} /> Notifications
              </h2>

              {["email", "push", "sms"].map((type) => (
                <div key={type} className="flex justify-between items-center py-3">
                  <div>
                    <span className="capitalize font-medium">{type} Notifications</span>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Receive {type} notifications about your orders and updates
                    </p>
                  </div>
                  <button
                    onClick={() => toggleNotification(type)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      notifications[type]
                        ? "bg-lime-500"
                        : "bg-gray-300 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        notifications[type] ? "left-7" : "left-1"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .input {
          width: 100%;
          padding: 12px;
          border-radius: 10px;
          border: 1px solid #e5e7eb;
          background: white;
          font-size: 14px;
        }
        :global(.dark) .input {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.15);
          color: white;
        }
        .input:focus {
          outline: none;
          border-color: #84cc16;
          box-shadow: 0 0 0 3px rgba(132, 204, 22, 0.1);
        }
        :global(.dark) .input:focus {
          border-color: #84cc16;
          box-shadow: 0 0 0 3px rgba(132, 204, 22, 0.2);
        }
      `}</style>
    </div>
  );
};

export default ProfileComponent;
