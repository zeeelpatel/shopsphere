import Product from "./models/Product.js";

const CATALOG_BLUEPRINTS = {
  Electronics: {
    images: [
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80",
    ],
    models: [
      { base: "AeroBook Pro 14 Laptop", desc: "14-inch 2.8K IPS display, 16GB LPDDR5 RAM, 512GB NVMe SSD, backlit keyboard, and Thunderbolt 4.", price: 64999 },
      { base: "NovaTab Ultra 11 Tablet", desc: "11-inch 120Hz laminated display, octa-core processor, stylus support, and 8000mAh all-day battery.", price: 24999 },
      { base: "VoltCore 100W GaN Charger", desc: "4-port USB-C PD 3.1 fast wall adapter with intelligent thermal protection for laptops and phones.", price: 3499 },
      { base: "PixelView 27 4K IPS Monitor", desc: "27-inch UHD 3840x2160 HDR10 panel, 99% sRGB color accuracy, USB-C 65W power delivery, and slim bezels.", price: 27499 },
      { base: "HyperDrive 2TB NVMe SSD", desc: "Pocket-sized aluminum external solid-state drive with 1050MB/s USB 3.2 Gen 2 transfer speeds.", price: 11999 },
      { base: "CineCam 4K Mirrorless Kit", desc: "24.2MP APS-C sensor, 4K 60fps video recording, fast hybrid autofocus, and 15-45mm kit lens.", price: 54990 },
      { base: "ThunderDock 12-in-1 USB-C Hub", desc: "Dual 4K HDMI, Gigabit Ethernet, SD/microSD UHS-II reader, 100W PD pass-through, and USB 3.2 ports.", price: 4799 },
      { base: "PowerVault 20000mAh PD Bank", desc: "65W two-way fast charging portable power bank with digital percentage display and airline-safe cells.", price: 3999 },
      { base: "StreamDeck Mini Capture Card", desc: "4K60 HDR pass-through and 1080p60 ultra-low-latency USB-C video capture for streaming and recording.", price: 6499 },
      { base: "MeshWave Wi-Fi 6E Router", desc: "Tri-band AXE5400 gigabit wireless router covering up to 2,800 sq. ft. with WPA3 security.", price: 9499 },
    ],
    variants: [
      "Standard Edition",
      "Pro Edition",
      "Max Edition",
      "Space Gray",
      "Silver Finish",
      "Midnight Black",
      "Creator Bundle",
      "2026 Gen-2",
      "Plus Pack",
      "Studio Spec",
    ],
  },

  "Audio & Wearables": {
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?auto=format&fit=crop&w=800&q=80",
    ],
    models: [
      { base: "SonicPulse ANC Over-Ear Headphones", desc: "Hybrid -42dB active noise cancellation, 40mm custom bio-cellulose drivers, and 45-hour playback.", price: 7999 },
      { base: "AirBuds Pro True Wireless Earbuds", desc: "Adaptive transparency mode, spatial audio, dual-mic ENC calls, and Qi wireless charging case.", price: 3299 },
      { base: "ChronoFit AMOLED Smartwatch", desc: "1.43-inch always-on AMOLED screen, built-in GPS, SpO2 & heart-rate tracking, and 10-day battery.", price: 5499 },
      { base: "BoomBox 360 Waterproof Speaker", desc: "30W stereo bass radiator, IP67 dust/water resistance, Bluetooth 5.3, and TWS party pairing.", price: 4299 },
      { base: "StudioMonitor Wired Reference Headset", desc: "Closed-back 50mm neodymium drivers with detachable coiled cable for mixing, editing, and gaming.", price: 6199 },
      { base: "PulseBand Active Fitness Tracker", desc: "Ultra-light 18g slim health band with 24/7 sleep stage analysis, 100+ workout modes, and 5ATM rating.", price: 2199 },
      { base: "ClearCast USB Condenser Mic", desc: "Cardioid studio microphone with tap-to-mute sensor, gain dial, and zero-latency headphone jack.", price: 4899 },
      { base: "AuraRing Smart Health Tracker", desc: "Titanium smart ring monitoring recovery score, resting heart rate, skin temperature, and daily steps.", price: 14999 },
      { base: "BassCore Soundbar 2.1 System", desc: "120W cinematic desktop & TV soundbar with wireless subwoofer, HDMI ARC, and optical input.", price: 8999 },
      { base: "AeroRun Open-Ear Bone Headphones", desc: "Featherweight wraparound titanium frame for safe outdoor running with IP68 sweat protection.", price: 4599 },
    ],
    variants: [
      "Obsidian Black",
      "Arctic White",
      "Cobalt Blue",
      "Titanium Gray",
      "Rose Gold",
      "Matte Charcoal",
      "Sport Edition",
      "ANC Plus",
      "Gen-2",
      "Signature Edition",
    ],
  },

  Workspace: {
    images: [
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1616628188859-7a11abb6fcc9?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=800&q=80",
    ],
    models: [
      { base: "KeyCraft 75% Mechanical Keyboard", desc: "Hot-swappable tactile switches, CNC aluminum frame, PBT double-shot keycaps, and tri-mode wireless.", price: 5999 },
      { base: "ErgoGlide Wireless Vertical Mouse", desc: "57-degree ergonomic grip, 4000 DPI optical sensor, silent clicks, and multi-device Bluetooth pairing.", price: 2499 },
      { base: "LumiBar Asymmetric Monitor Light", desc: "Glare-free screen light bar with stepless color temperature (2700K–6500K) and wireless dial.", price: 3199 },
      { base: "AeroSpine Ergonomic Mesh Chair", desc: "Breathable Korean mesh back, 3D adjustable armrests, dynamic lumbar support, and 135° recline.", price: 15999 },
      { base: "Elevate Aluminum Laptop Stand", desc: "Anodized CNC unibody riser with ventilated cooling cutout and anti-slip silicone pads.", price: 1799 },
      { base: "DeskMat Vegan Leather XL Pad", desc: "900x400mm water-resistant dual-sided desk mat with stitched edges and smooth mouse tracking.", price: 1299 },
      { base: "FlexArm Gas-Spring Monitor Mount", desc: "Heavy-duty VESA desk arm supporting 17–34 inch monitors with 360° rotation and hidden cable channels.", price: 3499 },
      { base: "FocusTimer Pomodoro Desk Clock", desc: "Minimalist LED flip productivity timer with silent mode, USB-C rechargeable battery, and magnetic base.", price: 1499 },
      { base: "CableTidy Under-Desk Tray Kit", desc: "Powder-coated steel cable management tray with reusable Velcro straps and clamp-on installation.", price: 1699 },
      { base: "Walnut Wood Monitor Riser Shelf", desc: "Solid walnut desktop shelf with steel legs, keyboard parking slot, and accessory organizer tray.", price: 4299 },
    ],
    variants: [
      "Graphite Gray",
      "Walnut & Black",
      "Arctic Silver",
      "Matte Black",
      "Nordic Oak",
      "Compact Edition",
      "Pro Setup",
      "Wireless Edition",
      "Studio Series",
      "Ergonomic Plus",
    ],
  },

  Lifestyle: {
    images: [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=800&q=80",
    ],
    models: [
      { base: "NomadShield 28L Anti-Theft Backpack", desc: "Water-repellent ballistic nylon commuter backpack with padded 16-inch laptop vault and luggage strap.", price: 3799 },
      { base: "HydroLock Insulated Steel Flask 1L", desc: "Double-wall vacuum 304 stainless steel bottle keeping drinks cold for 24h or hot for 12h.", price: 1199 },
      { base: "AeroStride Knit Running Sneakers", desc: "Breathable engineered mesh upper with responsive EVA foam midsole and high-traction rubber outsole.", price: 3499 },
      { base: "BrewMaster Pour-Over Coffee Kettle", desc: "Precision gooseneck stainless steel kettle with built-in thermometer for specialty manual brewing.", price: 2599 },
      { base: "SunGuard Polarized Aviator Sunglasses", desc: "UV400 polarizedTAC lenses with lightweight stainless steel frame and spring hinges.", price: 1899 },
      { base: "TechPouch Everyday Cable Organizer", desc: "Accordion-style water-resistant travel organizer with elastic loops for chargers, SSDs, and adapters.", price: 1399 },
      { base: "ZenMist Ultrasonic Aroma Diffuser", desc: "Whisper-quiet 300ml essential oil diffuser with warm ambient LED glow and auto shut-off.", price: 1999 },
      { base: "GlideCab Hard-Shell Carry-On 20\"", desc: "Scratch-resistant polycarbonate cabin trolley with TSA lock, 360° silent spinner wheels, and USB port.", price: 5499 },
      { base: "PureBreathe HEPA Desktop Air Purifier", desc: "True H13 HEPA + activated carbon filter capturing 99.97% of dust, pollen, and smoke in bedrooms.", price: 4999 },
      { base: "FlexMat Cork & TPE Yoga Mat 6mm", desc: "Natural antimicrobial cork top layer with high-density non-slip base and carrying strap.", price: 2299 },
    ],
    variants: [
      "Charcoal Black",
      "Olive Green",
      "Navy Blue",
      "Sandstone Beige",
      "Terracotta",
      "Arctic Mist",
      "Travel Edition",
      "Classic Series",
      "Urban Pack",
      "Everyday Edition",
    ],
  },
};

export const seedDatabase = async () => {
  try {
    const categories = Object.keys(CATALOG_BLUEPRINTS);

    for (const category of categories) {
      const existingCount = await Product.countDocuments({ category });
      const targetCount = 100;

      if (existingCount >= targetCount) continue;

      const blueprint = CATALOG_BLUEPRINTS[category];
      const existingNames = new Set(
        (await Product.find({ category }).select("name")).map((p) => p.name)
      );

      const docsToInsert = [];
      let index = 0;

      while (existingCount + docsToInsert.length < targetCount && index < 150) {
        const model = blueprint.models[index % blueprint.models.length];
        const variant = blueprint.variants[Math.floor(index / blueprint.models.length) % blueprint.variants.length];
        const batchNum = Math.floor(index / (blueprint.models.length * blueprint.variants.length));
        const suffix = batchNum > 0 ? ` V${batchNum + 1}` : "";
        const name = `${model.base} (${variant}${suffix})`;

        if (!existingNames.has(name)) {
          existingNames.add(name);
          const priceOffset = ((index * 150) % 900) - 300;
          const finalPrice = Math.max(499, model.price + priceOffset);
          const stock = index % 17 === 0 ? 3 : index % 23 === 0 ? 0 : 12 + (index % 35);
          const rating = Number((4.1 + ((index * 7) % 9) * 0.1).toFixed(1));
          const numReviews = 4 + ((index * 3) % 28);

          docsToInsert.push({
            name,
            description: model.desc,
            price: finalPrice,
            category,
            stock,
            imageUrl: blueprint.images[index % blueprint.images.length],
            rating,
            numReviews,
          });
        }
        index++;
      }

      if (docsToInsert.length > 0) {
        await Product.insertMany(docsToInsert);
        console.log(`Seeded ${docsToInsert.length} products into ${category} (Total: ${existingCount + docsToInsert.length})`);
      }
    }
  } catch (error) {
    console.error("Error seeding 100 products per category:", error.message);
  }
};

export default seedDatabase;