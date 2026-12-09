import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Product from "./models/Product.js";

export const seedDatabase = async () => {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const adminPassword = await bcrypt.hash("Admin@123", 10);
    const userPassword = await bcrypt.hash("User@123", 10);

    await User.insertMany([
      {
        fullName: "ShopSphere Admin",
        email: "admin@shopsphere.com",
        password: adminPassword,
        role: "admin",
      },
      {
        fullName: "Aarav Patel",
        email: "aarav@example.com",
        password: userPassword,
        role: "customer",
      },
    ]);
    console.log("Seeded default Admin & Customer accounts.");
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany([
      {
        name: "AeroBook Pro 14 Laptop",
        description: "14-inch FHD IPS display, 16GB RAM, 512GB NVMe SSD, lightweight aluminum body.",
        price: 54999,
        category: "Electronics",
        stock: 15,
        imageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&q=80",
      },
      {
        name: "NovaPhone X1 5G",
        description: "6.7-inch AMOLED 120Hz display, 50MP triple camera, 5000mAh fast charging.",
        price: 28999,
        category: "Electronics",
        stock: 25,
        imageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80",
      },
      {
        name: "SonicPulse ANC Headphones",
        description: "Active Noise Cancellation, 40-hour battery life, plush memory foam cushions.",
        price: 6499,
        category: "Audio & Wearables",
        stock: 40,
        imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
      },
      {
        name: "ChronoFit Smart Watch",
        description: "AMOLED always-on display, SpO2 & heart rate tracking, built-in GPS, 10-day battery.",
        price: 4299,
        category: "Audio & Wearables",
        stock: 30,
        imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
      },
      {
        name: "KeyCraft Mechanical Keyboard",
description: "75% compact wireless mechanical keyboard with hot-swappable switches and RGB.",
        price: 5499,
        category: "Workspace",
        stock: 20,
        imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80",
      },
      {
        name: "Lumina Minimal Desk Lamp",
        description: "Stepless touch dimming, 3 color temperatures, built-in USB-C charging port.",
        price: 1899,
        category: "Workspace",
        stock: 35,
        imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80",
      },
      {
        name: "Nomad Tech Backpack 24L",
        description: "Water-resistant fabric, padded 16-inch laptop sleeve, hidden anti-theft pocket.",
        price: 2499,
        category: "Lifestyle",
        stock: 50,
        imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80",
      },
      {
        name: "ThermoFlask Insulated Bottle",
        description: "Double-wall vacuum stainless steel, keeps drinks cold for 24h or hot for 12h.",
        price: 899,
        category: "Lifestyle",
        stock: 60,
        imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80",
      },
    ]);
    console.log("Seeded starter products.");
  }
};
