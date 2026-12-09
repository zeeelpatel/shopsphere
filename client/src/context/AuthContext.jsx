import { createContext, useContext, useState } from "react";
import axios from "axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("shopsphere_user");
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData) => {
    const normalized = {
      ...userData,
      wishlist: userData.wishlist || [],
      savedAddresses: userData.savedAddresses || [],
    };
    setUser(normalized);
    localStorage.setItem("shopsphere_user", JSON.stringify(normalized));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("shopsphere_user");
  };

  const updateSavedAddresses = (savedAddresses) => {
    if (!user) return;
    const updated = { ...user, savedAddresses };
    setUser(updated);
    localStorage.setItem("shopsphere_user", JSON.stringify(updated));
  };

  const toggleWishlist = async (productId) => {
    if (!user) return false;
    const res = await axios.post(
      `http://localhost:5000/api/auth/wishlist/${productId}`,
      {},
      { headers: { Authorization: "Bearer " + user.token } }
    );
    const updatedUser = { ...user, wishlist: res.data.wishlist };
    setUser(updatedUser);
    localStorage.setItem("shopsphere_user", JSON.stringify(updatedUser));
    return true;
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, toggleWishlist, updateSavedAddresses }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
