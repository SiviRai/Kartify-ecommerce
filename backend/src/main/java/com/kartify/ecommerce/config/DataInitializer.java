package com.kartify.ecommerce.config;

import com.kartify.ecommerce.model.*;
import com.kartify.ecommerce.repository.*;
import com.kartify.ecommerce.security.PasswordUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DeliveryAddressRepository addressRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ProductReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final CouponRepository couponRepository;
    private final CoinTransactionRepository coinTransactionRepository;
    private final JdbcTemplate jdbcTemplate;
    private final String adminUsername;
    private final String adminPassword;
    private final String adminEmail;

    public DataInitializer(
            UserRepository userRepository,
            DeliveryAddressRepository addressRepository,
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            ProductReviewRepository reviewRepository,
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            CouponRepository couponRepository,
            CoinTransactionRepository coinTransactionRepository,
            JdbcTemplate jdbcTemplate,
            @Value("${kartify.admin.username:kartify_admin}") String adminUsername,
            @Value("${kartify.admin.password:admin123}") String adminPassword,
            @Value("${kartify.admin.email:admin@kartify.in}") String adminEmail) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.couponRepository = couponRepository;
        this.coinTransactionRepository = coinTransactionRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.adminEmail = adminEmail;
    }

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("ALTER TABLE payments MODIFY COLUMN order_id VARCHAR(64) NULL");
        } catch (Exception ignored) {
            // Table or column already allows NULL
        }
        try {
            jdbcTemplate.update(
                    "UPDATE product_images SET image_url = ? WHERE image_url LIKE '%1583391733956%'",
                    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=700&q=80");
            jdbcTemplate.update(
                    "UPDATE product_images SET image_url = ? WHERE image_url LIKE '%1614252369475%'",
                    "https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=700&q=80");
            jdbcTemplate.update(
                    "UPDATE product_reviews SET verified_purchase = true WHERE reviewer_name IN ('Riya Verma', 'Aarav Sharma')");
        } catch (Exception ignored) {
            // Safe cleanup if product_images doesn't exist yet
        }
        User customer = userRepository.findByUsernameIgnoreCase("aarav_sharma").orElseGet(() -> {
            User c = new User();
            c.setUsername("aarav_sharma");
            c.setFullName("Aarav Sharma");
            c.setEmail("customer@kartify.in");
            c.setPhone("9876543210");
            c.setPasswordHash(PasswordUtil.hashPassword("customer123"));
            c.setRole(UserRole.CUSTOMER);
            return userRepository.save(c);
        });

        User admin = userRepository.findByUsernameIgnoreCase(adminUsername).orElseGet(() -> {
            if (userRepository.existsByRole(UserRole.ADMIN)) {
                return userRepository.findAll().stream()
                        .filter(u -> u.getRole() == UserRole.ADMIN)
                        .findFirst()
                        .orElse(null);
            }
            User a = new User();
            a.setUsername(adminUsername);
            a.setFullName("Kartify Prime Hub");
            a.setEmail(adminEmail);
            a.setPhone("9811122233");
            a.setPasswordHash(PasswordUtil.hashPassword(adminPassword));
            a.setRole(UserRole.ADMIN);
            return userRepository.save(a);
        });

        if (addressRepository.findByUserUserIdOrderByIsDefaultDescIdDesc(customer.getUserId()).isEmpty()) {
            DeliveryAddress homeAddr = new DeliveryAddress();
            homeAddr.setUser(customer);
            homeAddr.setRecipientName("Aarav Sharma");
            homeAddr.setPhone("9876543210");
            homeAddr.setAddressLine("42, Civil Lines, Near Central Park");
            homeAddr.setLandmark("Opposite Metro Pillar 14");
            homeAddr.setCity("New Delhi");
            homeAddr.setState("Delhi");
            homeAddr.setPincode("110001");
            homeAddr.setAddressType("Home");
            homeAddr.setDefault(true);
            addressRepository.save(homeAddr);
        }

        List<String> catNames = List.of(
                "Electronics",
                "Mobiles & Laptops",
                "Footwear",
                "Fashion",
                "Home & Kitchen",
                "Gifts & Beauty",
                "Grocery & Gourmet",
                "Sports & Fitness",
                "Books & Stationery",
                "Toys & Gaming"
        );
        Map<String, Category> categories = catNames.stream()
                .map(name -> categoryRepository.findByCategoryNameIgnoreCase(name).orElseGet(() -> {
                    Category c = new Category();
                    c.setCategoryName(name);
                    return categoryRepository.save(c);
                }))
                .collect(Collectors.toMap(Category::getCategoryName, c -> c));

        // 50 Flipkart / Amazon style products across 10 everyday & tech categories
        List<Product> desiredCatalog = List.of(
                // Electronics (6)
                createProduct("PulseBuds ANC Wireless Earbuds", "SoundWave", categories.get("Electronics"),
                        "35dB Active Noise Cancellation Bluetooth 5.3 earbuds with 40-hour playback and fast USB-C charging.",
                        "1499.00", "2999.00", 60,
                        List.of("https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=700&q=80",
                                "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=700&q=80"),
                        "35dB Active Noise Cancellation|40H Playtime|IPX5 Water Resistant|Dual Mic ENC",
                        4.4, 245, admin),
                createProduct("ChronoX Smart Watch AMOLED", "FitPulse", categories.get("Electronics"),
                        "1.43-inch AMOLED display smartwatch with Bluetooth calling, SpO2 monitor, and 100+ sports modes.",
                        "2199.00", "4999.00", 40,
                        List.of("https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&q=80",
                                "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=700&q=80"),
                        "1.43\" AMOLED Display|Bluetooth Calling|7-Day Battery|IP68 Waterproof",
                        4.5, 312, admin),
                createProduct("StudioBass Over-Ear Wireless Headphones", "AudioPeak", categories.get("Electronics"),
                        "Deep bass 40mm dynamic drivers with plush memory foam earcups and wired AUX backup support.",
                        "1799.00", "3490.00", 30,
                        List.of("https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=80"),
                        "40mm Bass Drivers|50H Battery|Foldable Design|Dual Device Pairing",
                        4.5, 165, admin),
                createProduct("MechaKey RGB Mechanical Gaming Keyboard", "KeyForge", categories.get("Electronics"),
                        "Hot-swappable Blue tactile switches, 18 RGB backlight modes, and braided detachable Type-C cable.",
                        "2299.00", "3999.00", 38,
                        List.of("https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=700&q=80"),
                        "Tactile Mechanical Switches|Per-Key RGB|Anti-Ghosting N-Key|USB-C Detachable",
                        4.6, 289, admin),
                createProduct("BoomBox 20W Waterproof Bluetooth Speaker", "SoundWave", categories.get("Electronics"),
                        "Stereo dual-driver portable speaker with rich passive bass radiator, 16H battery, and IPX7 rating.",
                        "1999.00", "3499.00", 44,
                        List.of("https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700&q=80"),
                        "20W RMS Stereo Output|IPX7 Waterproof|16H Playtime|Built-in Mic",
                        4.5, 412, admin),
                createProduct("VoltMax 20000mAh 22.5W Fast Power Bank", "ChargePro", categories.get("Electronics"),
                        "Slim lithium-polymer 20000mAh power bank with dual USB-A + USB-C PD two-way fast charging.",
                        "1299.00", "2499.00", 85,
                        List.of("https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=700&q=80"),
                        "20000mAh Capacity|22.5W PD Fast Charge|3 Output Ports|Airline Safe",
                        4.4, 530, admin),

                // Mobiles & Laptops (6)
                createProduct("ProBook Ultra 15.6\" Laptop (16GB/512GB SSD)", "TechNova", categories.get("Mobiles & Laptops"),
                        "Slim metal-body laptop with 13th Gen processor, 16GB RAM, 512GB NVMe SSD, and FHD IPS display.",
                        "48990.00", "64990.00", 14,
                        List.of("https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=700&q=80",
                                "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&q=80"),
                        "16GB DDR4 RAM|512GB NVMe SSD|15.6\" FHD Anti-Glare|10 Hours Battery",
                        4.7, 89, admin),
                createProduct("GalaxyTab Pro 5G Smartphone (8GB/128GB)", "ApexMobile", categories.get("Mobiles & Laptops"),
                        "6.7-inch 120Hz AMOLED display, 50MP OIS triple camera, 5000mAh battery with 67W turbo charging.",
                        "19999.00", "24999.00", 22,
                        List.of("https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700&q=80",
                                "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=700&q=80"),
                        "120Hz FHD+ AMOLED|50MP OIS Camera|67W Fast Charger|1 Year Brand Warranty",
                        4.6, 520, admin),
                createProduct("SwiftPad Pro 11\" Tablet (128GB Wi-Fi)", "TechNova", categories.get("Mobiles & Laptops"),
                        "Crisp 2K 11-inch display tablet with quad speakers, stylus support, and all-day battery life.",
                        "24999.00", "31999.00", 18,
                        List.of("https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=700&q=80"),
                        "11\" 2K Display|Quad Stereo Speakers|8000mAh Battery|USB-C Fast Charge",
                        4.5, 114, admin),
                createProduct("ZenLite 5G Budget Smartphone (6GB/128GB)", "ApexMobile", categories.get("Mobiles & Laptops"),
                        "50MP AI dual camera, 90Hz punch-hole display, 5000mAh battery, and side-mounted fingerprint unlock.",
                        "11999.00", "14999.00", 48,
                        List.of("https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=700&q=80"),
                        "5G Dual SIM|6GB RAM + 128GB Storage|50MP AI Camera|33W Fast Charge",
                        4.3, 640, admin),
                createProduct("NitroPlay RTX Gaming Laptop (16GB/1TB SSD)", "TechNova", categories.get("Mobiles & Laptops"),
                        "144Hz FHD gaming panel, dedicated 6GB graphics, backlit keyboard, and dual-fan cooling architecture.",
                        "69990.00", "89990.00", 10,
                        List.of("https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=700&q=80"),
                        "144Hz IPS Panel|6GB Dedicated GPU|1TB Gen4 SSD|RGB Backlit Keyboard",
                        4.8, 74, admin),
                createProduct("GlideSilent Wireless Ergonomic Mouse", "KeyForge", categories.get("Mobiles & Laptops"),
                        "Dual Bluetooth 5.0 + 2.4GHz USB receiver mouse with silent clicks and 1600 adjustable DPI.",
                        "549.00", "1199.00", 110,
                        List.of("https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=700&q=80"),
                        "Dual Mode BT + 2.4GHz|Whisper-Silent Clicks|Rechargeable Battery|Ergonomic Grip",
                        4.5, 385, admin),

                // Footwear (5)
                createProduct("AeroStride Pro Running Shoes", "NikeStep", categories.get("Footwear"),
                        "Lightweight breathable mesh running shoes with cushioned EVA midsole for daily jogging and gym sessions.",
                        "1899.00", "3499.00", 35,
                        List.of("https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700&q=80",
                                "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=700&q=80"),
                        "Breathable Mesh Upper|Anti-Slip Rubber Sole|Memory Foam Insole|7-Day Returns",
                        4.6, 128, admin),
                createProduct("StreetFlex White Casual Sneakers", "KicksClub", categories.get("Footwear"),
                        "Minimalist synthetic leather sneakers with cushioned heel collar for effortless everyday style.",
                        "999.00", "2199.00", 55,
                        List.of("https://images.unsplash.com/photo-1549298916-b41d501d3772?w=700&q=80"),
                        "Easy-Clean Upper|Featherweight Sole|Cushioned Footbed|Unisex Styling",
                        4.3, 190, admin),
                createProduct("TrailGrip Trekking & Outdoor Boots", "WalkForce", categories.get("Footwear"),
                        "High-traction rugged outsole boots designed for hiking, monsoon roads, and outdoor travel.",
                        "2499.00", "4499.00", 24,
                        List.of("https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=700&q=80"),
                        "Water-Repellent Upper|High-Grip Lug Sole|Ankle Support|Durable Stitching",
                        4.5, 76, admin),
                createProduct("OxfordCraft Classic Leather Formal Shoes", "CraftHide", categories.get("Footwear"),
                        "Hand-finished tan derby formal shoes with cushioned ortholite lining for office and weddings.",
                        "1799.00", "3299.00", 32,
                        List.of("https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=700&q=80"),
                        "Genuine Leather Finish|Cushioned Inner Lining|Anti-Skid Sole|Formal & Festive Wear",
                        4.4, 152, admin),
                createProduct("CloudWalk Soft EVA Mens & Womens Sliders", "KicksClub", categories.get("Footwear"),
                        "Ultra-soft thick-cushioned waterproof sliders ideal for home, beach, and daily casual walks.",
                        "499.00", "999.00", 95,
                        List.of("https://images.unsplash.com/photo-1603487742131-4160ec999306?w=700&q=80"),
                        "Cloud Soft EVA Foam|Waterproof & Washable|Anti-Skid Sole|Ultra Lightweight",
                        4.3, 410, admin),

                // Fashion (6)
                createProduct("Classic Floral Cotton Kurti Set", "DesiVibe", categories.get("Fashion"),
                        "Soft breathable pure cotton printed kurti with matching palazzo pants for festive and daily wear.",
                        "699.00", "1599.00", 75,
                        List.of("https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=700&q=80"),
                        "100% Pure Cotton|Colorfast Print|Comfortable Fit|Value Choice",
                        4.3, 410, admin),
                createProduct("Urban Denim Slim Fit Jacket", "RoadsterCo", categories.get("Fashion"),
                        "All-season washed blue denim jacket with twin chest pockets and durable metal buttons.",
                        "1299.00", "2599.00", 28,
                        List.of("https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&q=80"),
                        "100% Cotton Denim|Reinforced Stitching|Classic Collar|Machine Washable",
                        4.4, 96, admin),
                createProduct("Heritage Genuine Leather Bi-Fold Wallet", "CraftHide", categories.get("Fashion"),
                        "RFID-protected slim leather wallet with 8 card slots and dual currency compartments.",
                        "599.00", "1299.00", 90,
                        List.of("https://images.unsplash.com/photo-1627123424574-724758594e93?w=700&q=80"),
                        "Genuine Leather|RFID Protection|8 Card Slots|Gift Box Included",
                        4.5, 204, admin),
                createProduct("Combed Cotton Mens Polo T-Shirt (Pack of 2)", "RoadsterCo", categories.get("Fashion"),
                        "Breathable pique knit cotton polo tees in Navy Blue and Olive Green with ribbed collar.",
                        "849.00", "1799.00", 80,
                        List.of("https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=80"),
                        "100% Bio-Washed Cotton|Combo Pack of 2|Regular Fit|Zero Shrinkage",
                        4.4, 345, admin),
                createProduct("VogueCarry Womens Structured Tote Handbag", "DesiVibe", categories.get("Fashion"),
                        "Spacious faux-leather office and college handbag with padded laptop sleeve and zipper closure.",
                        "1099.00", "2299.00", 42,
                        List.of("https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=700&q=80"),
                        "Fits 14\" Laptop|Water-Resistant Lining|3 Inner Pockets|Detachable Strap",
                        4.6, 219, admin),
                createProduct("SunShield Polarized UV400 Aviator Sunglasses", "AuraStyle", categories.get("Fashion"),
                        "Metal-frame classic aviator sunglasses with 100% UV400 glare-cutting polarized lenses.",
                        "649.00", "1499.00", 70,
                        List.of("https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700&q=80"),
                        "UV400 Polarized Lens|Lightweight Alloy Frame|Hard Carry Case|Microfiber Cloth",
                        4.4, 178, admin),

                // Home & Kitchen (6)
                createProduct("ChefMaster Non-Stick Cookware Combo (4 Pc)", "HomeAura", categories.get("Home & Kitchen"),
                        "Induction-friendly granite finish frying pan, kadhai with glass lid, and dosa tawa set.",
                        "1399.00", "2799.00", 50,
                        List.of("https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=700&q=80"),
                        "PFOA Free Granite Coating|Gas & Induction Safe|Heat-Resistant Handles|2 Year Warranty",
                        4.4, 218, admin),
                createProduct("ThermoKeep Insulated Steel Water Bottle (1L)", "HydroPure", categories.get("Home & Kitchen"),
                        "Double-wall vacuum insulated 304 stainless steel flask keeps drinks hot 12h or cold 24h.",
                        "649.00", "1199.00", 120,
                        List.of("https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=700&q=80"),
                        "304 Food-Grade Steel|Leak-Proof Cap|24H Cold Retention|BPA Free",
                        4.6, 332, admin),
                createProduct("BrewMaster Electric Kettle (1.5L Stainless Steel)", "HomeAura", categories.get("Home & Kitchen"),
                        "1500W rapid-boil electric kettle with auto shut-off, 360-degree swivel base, and cool-touch handle.",
                        "849.00", "1699.00", 65,
                        List.of("https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=700&q=80"),
                        "1500W Rapid Boil|Auto Shut-Off|1.5L Capacity|Concealed Heating Element",
                        4.3, 184, admin),
                createProduct("CrispAir Digital 4.5L Oil-Free Air Fryer", "HomeAura", categories.get("Home & Kitchen"),
                        "Touch LED presets for fries, samosa, paneer tikka & baking with up to 85% less oil.",
                        "3999.00", "6999.00", 26,
                        List.of("https://images.unsplash.com/photo-1585515320310-259814833e62?w=700&q=80"),
                        "4.5L Non-Stick Basket|8 Cooking Presets|1400W Rapid Air|2 Year Warranty",
                        4.7, 264, admin),
                createProduct("PowerGrind 750W Mixer Grinder (3 Stainless Jars)", "BajajPro", categories.get("Home & Kitchen"),
                        "Heavy-duty copper motor mixer grinder for chutney, masala, dosa batter & smoothies.",
                        "2699.00", "4599.00", 34,
                        List.of("https://images.unsplash.com/photo-1578643463396-0997cb5328c1?w=700&q=80"),
                        "750W Copper Motor|3 SS Jars|Overload Protector|ISI Certified",
                        4.5, 490, admin),
                createProduct("LoomSoft Pure Cotton King Bedsheet + 2 Pillow Covers", "DreamNest", categories.get("Home & Kitchen"),
                        "210 TC breathable geometric print 100% cotton double king-size bedsheet.",
                        "799.00", "1599.00", 72,
                        List.of("https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=700&q=80"),
                        "100% Soft Cotton|King Size 108x108 in|2 Matching Pillow Covers|Colorfast",
                        4.4, 305, admin),

                // Gifts & Beauty (5)
                createProduct("Royal Blossom Gift Hamper Box", "GiftCraft", categories.get("Gifts & Beauty"),
                        "Curated luxury birthday & anniversary gift set with scented soy candle, mug, chocolates, and greeting card.",
                        "899.00", "1499.00", 45,
                        List.of("https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=700&q=80",
                                "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?w=700&q=80"),
                        "Ready-to-Gift Box|Handcrafted Scented Candle|Artisan Truffles|Express Delivery",
                        4.8, 174, admin),
                createProduct("Velvet Glow Skincare Gift Kit", "PureBotanics", categories.get("Gifts & Beauty"),
                        "Vitamin C face serum, hydrating hyaluronic gel, rose mist, and SPF 50 sunscreen combo.",
                        "749.00", "1399.00", 64,
                        List.of("https://images.unsplash.com/photo-1556228720-195a672e8a03?w=700&q=80"),
                        "Dermatologically Tested|Paraben Free|All Skin Types|Travel Friendly",
                        4.6, 142, admin),
                createProduct("Signature Oud Luxury Perfume (100ml)", "AuraScents", categories.get("Gifts & Beauty"),
                        "Long-lasting woody amber Eau De Parfum crafted for evening occasions and festive gifting.",
                        "1199.00", "2499.00", 38,
                        List.of("https://images.unsplash.com/photo-1541643600914-78b084683601?w=700&q=80"),
                        "Long-Lasting 10H Scent|Premium Glass Bottle|Unisex Notes|Gift Ready",
                        4.7, 98, admin),
                createProduct("VelvetMatte Lipsticks & Makeup Brush Trio Set", "PureBotanics", categories.get("Gifts & Beauty"),
                        "Smudge-proof Vitamin E matte lip shade trio paired with ultra-soft cruelty-free blending brushes.",
                        "649.00", "1199.00", 60,
                        List.of("https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=700&q=80"),
                        "Matte Non-Drying Formula|Zero Parabens|Soft Vegan Bristles|Gift Box",
                        4.5, 224, admin),
                createProduct("SalonPro 1800W Ionic Hair Dryer + Straightener Combo", "GlowCare", categories.get("Gifts & Beauty"),
                        "Frizz-control ionic hair dryer with 2 heat settings + ceramic-coated hair straightener combo.",
                        "1349.00", "2499.00", 40,
                        List.of("https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=700&q=80"),
                        "1800W Fast Dry|Ceramic Plates|Overheat Cut-Off|2 Year Warranty",
                        4.4, 198, admin),

                // Grocery & Gourmet (Food & Daily Essentials) (6)
                createProduct("Royal Harvest Extra Long Basmati Rice (5 kg Bag)", "DesiFarms", categories.get("Grocery & Gourmet"),
                        "2-year aged aromatic slender-grain Himalayan Basmati rice ideal for biryani, pulao, and daily meals.",
                        "549.00", "799.00", 140,
                        List.of("https://images.unsplash.com/photo-1586201375761-83865001e31c?w=700&q=80"),
                        "Aged 24 Months|Non-Sticky Extra Long Grain|Zero Adulteration|Hygienic Zipper Pack",
                        4.7, 680, admin),
                createProduct("NutriCrunch Premium California Almonds (500g)", "NutriValley", categories.get("Grocery & Gourmet"),
                        "100% natural, crunchy, protein-rich vacuum-sealed Badam almonds — ideal for daily snacking & sweets.",
                        "469.00", "699.00", 95,
                        List.of("https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=700&q=80"),
                        "Whole California Almonds|Rich in Vitamin E|Resealable Pouch|Fresh Harvest",
                        4.6, 512, admin),
                createProduct("ChaiBrew Assam Gold Masala Tea + Roasted Coffee Combo", "ChaiCraft", categories.get("Grocery & Gourmet"),
                        "Strong CTC Assam tea leaves (500g) paired with 100% pure instant Arabica coffee jar (100g).",
                        "399.00", "599.00", 110,
                        List.of("https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=700&q=80",
                                "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=700&q=80"),
                        "Upper Assam Tea Leaves|Pure Arabica Instant Coffee|Rich Aroma|Value Family Combo",
                        4.6, 390, admin),
                createProduct("Belgian Cocoa 70% Dark Chocolate Gift Box (200g)", "ChocoBliss", categories.get("Grocery & Gourmet"),
                        "Velvety single-origin roasted hazelnut & 70% dark chocolate truffles curated for snacking & gifting.",
                        "349.00", "499.00", 88,
                        List.of("https://images.unsplash.com/photo-1511381939415-e44015466834?w=700&q=80"),
                        "70% Pure Cocoa|Zero Trans Fat|Eggless Vegetarian|Freshly Packed",
                        4.8, 430, admin),
                createProduct("SpicyWok Instant Masala Noodles Super Saver Pack (12x70g)", "TastyBite", categories.get("Grocery & Gourmet"),
                        "Ready in 2 minutes! Classic Indian masala flavour family saver bundle for hostel, office & late-night cravings.",
                        "165.00", "210.00", 180,
                        List.of("https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=700&q=80"),
                        "12 Individual Packs|Authentic Masala Taste|Ready in 2 Mins|Long Shelf Life",
                        4.5, 890, admin),
                createProduct("PureWild Multiflora Organic Honey (500g Glass Jar)", "DesiFarms", categories.get("Grocery & Gourmet"),
                        "NMR-tested unprocessed forest honey with zero added sugar — great for warm lemon water, toast & desserts.",
                        "299.00", "449.00", 105,
                        List.of("https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=700&q=80"),
                        "100% Pure Raw Honey|Zero Added Sugar|Rich Antioxidants|Reusable Glass Jar",
                        4.6, 340, admin),

                // Sports & Fitness (4)
                createProduct("FlexGrip 6mm Anti-Slip TPE Yoga & Exercise Mat", "FitPulse", categories.get("Sports & Fitness"),
                        "Cushioned waterproof 6mm yoga mat with free carry strap for home workouts, stretching, and meditation.",
                        "599.00", "1199.00", 65,
                        List.of("https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=700&q=80"),
                        "6mm High-Density TPE|Dual-Side Anti-Slip|Washable & Sweatproof|Free Carry Bag",
                        4.5, 290, admin),
                createProduct("IronCore 10 kg Adjustable Dumbbell & Rod Gym Kit", "ProFit", categories.get("Sports & Fitness"),
                        "Complete home strength kit with rubberized weight plates (2kg x 4, 1kg x 2) and spin-lock chrome rods.",
                        "1199.00", "2199.00", 35,
                        List.of("https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=700&q=80"),
                        "Total 10 kg Kit|Non-Slip Knurled Grip|Floor-Safe Rubber Plates|2 Chrome Rods",
                        4.4, 215, admin),
                createProduct("MasterStroke Kashmir Willow Full-Size Cricket Bat", "StrikeZone", categories.get("Sports & Fitness"),
                        "Seasoned Grade-A Kashmir Willow cricket bat with thick sweet spot and extra padded grip for tennis/leather ball.",
                        "1499.00", "2599.00", 40,
                        List.of("https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=700&q=80"),
                        "Full Size SH Bat|Kashmir Willow Wood|Heavy Sweet Spot|Free Bat Cover",
                        4.5, 168, admin),
                createProduct("SmashPro Graphite Badminton Racket Set (2 Rackets + 3 Shuttles)", "StrikeZone", categories.get("Sports & Fitness"),
                        "Lightweight isometric frame badminton combo with 3 nylon shuttlecocks and full zipped carry cover.",
                        "799.00", "1499.00", 52,
                        List.of("https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=700&q=80"),
                        "Pair of 2 Rackets|Pre-Strung High Tension|3 Nylon Shuttles Included|Carry Bag",
                        4.3, 275, admin),

                // Books & Stationery (4)
                createProduct("Atomic Habits: Tiny Changes, Remarkable Results (Paperback)", "PageTurner", categories.get("Books & Stationery"),
                        "Global #1 bestselling self-improvement book by James Clear on building good habits & breaking bad ones.",
                        "399.00", "799.00", 120,
                        List.of("https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=700&q=80"),
                        "Original Paperback|Crisp Natural Paper|International Bestseller|Gift Ready",
                        4.9, 1240, admin),
                createProduct("CraftNote Hardcover A5 Dot-Grid Journal + Metal Pen", "PaperMint", categories.get("Books & Stationery"),
                        "120 GSM bleed-proof ivory pages leatherette notebook with ribbon bookmark and smooth black roller pen.",
                        "349.00", "699.00", 90,
                        List.of("https://images.unsplash.com/photo-1517842645767-c639042777db?w=700&q=80"),
                        "192 Pages 120GSM|Lay-Flat Binding|Includes Metal Pen|Back Expandable Pocket",
                        4.6, 310, admin),
                createProduct("HaloGlow Rechargeable LED Study Desk Lamp (3 Color Modes)", "LumiDesk", categories.get("Books & Stationery"),
                        "Eye-care flicker-free flexible gooseneck desk lamp with touch brightness dimmer & phone holder base.",
                        "649.00", "1299.00", 58,
                        List.of("https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700&q=80"),
                        "Warm/Cool/Natural Modes|Rechargeable Battery|Eye Protection LED|Pen Stand Base",
                        4.5, 240, admin),
                createProduct("CampusPro 32L Water-Resistant Laptop Backpack (15.6\")", "GearCraft", categories.get("Books & Stationery"),
                        "3 spacious compartments with padded laptop sleeve, USB charging pass-through, and side bottle mesh.",
                        "949.00", "1999.00", 64,
                        List.of("https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700&q=80"),
                        "32L Capacity|Water-Resistant Polyester|Fits 15.6\" Laptop|1 Year Warranty",
                        4.5, 455, admin),

                // Toys & Gaming (3)
                createProduct("ProGamepad Wireless Dual-Vibration Gaming Controller (PC/Mobile)", "KeyForge", categories.get("Toys & Gaming"),
                        "Ergonomic wireless controller with dual rumble motors, turbo button, and 15-hour USB-C battery.",
                        "1599.00", "2999.00", 42,
                        List.of("https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=700&q=80"),
                        "Bluetooth + USB Dongle|Dual Vibration Feedback|PC & Android Support|15H Battery",
                        4.6, 185, admin),
                createProduct("MindMaster Speed Cube 3x3 + Magnetic Wooden Chess Set", "PlayBox", categories.get("Toys & Gaming"),
                        "Smooth corner-cutting stickerless speed cube paired with a foldable travel wooden chess board.",
                        "549.00", "999.00", 70,
                        List.of("https://images.unsplash.com/photo-1586165368502-1bad197a6461?w=700&q=80"),
                        "Brain Teaser Combo|Anti-Pop Speed Cube|Foldable Wooden Chess|Ages 6+ & Adults",
                        4.7, 230, admin),
                createProduct("TurboDrift 4WD Remote Control Stunt Car (Rechargeable)", "PlayBox", categories.get("Toys & Gaming"),
                        "360-degree spin RC racing car with LED headlights, all-terrain rubber tyres, and 2 rechargeable batteries.",
                        "1149.00", "2199.00", 48,
                        List.of("https://images.unsplash.com/photo-1594787318286-3d835c1d207f?w=700&q=80"),
                        "360 Stunt Flips|2.4GHz Anti-Interference|Dual Batteries Included|LED Lights",
                        4.5, 196, admin)
        );

        Set<String> existingProductNames = productRepository.findAll().stream()
                .map(p -> p.getName() != null ? p.getName().trim().toLowerCase() : "")
                .collect(Collectors.toSet());

        List<Product> toInsert = new ArrayList<>();
        for (Product candidate : desiredCatalog) {
            String key = candidate.getName().trim().toLowerCase();
            if (!existingProductNames.contains(key)) {
                toInsert.add(candidate);
                existingProductNames.add(key);
            }
        }

        List<Product> savedProducts = toInsert.isEmpty()
                ? productRepository.findAll()
                : productRepository.saveAll(toInsert);

        if (reviewRepository.count() == 0 && !savedProducts.isEmpty()) {
            Product shoes = savedProducts.stream()
                    .filter(p -> p.getName().contains("AeroStride"))
                    .findFirst()
                    .orElse(savedProducts.get(0));
            Product laptop = savedProducts.stream()
                    .filter(p -> p.getName().contains("ProBook"))
                    .findFirst()
                    .orElse(savedProducts.get(Math.min(1, savedProducts.size() - 1)));

            ProductReview r1 = new ProductReview();
            r1.setProduct(shoes);
            r1.setUserId(customer.getUserId());
            r1.setReviewerName("Riya Verma");
            r1.setRating(5);
            r1.setVerifiedPurchase(true);
            r1.setComment("Super comfortable for morning runs! Cushioning is genuinely worth the price.");
            reviewRepository.save(r1);

            ProductReview r2 = new ProductReview();
            r2.setProduct(laptop);
            r2.setUserId(customer.getUserId());
            r2.setReviewerName("Aarav Sharma");
            r2.setRating(5);
            r2.setVerifiedPurchase(true);
            r2.setComment("Boots in 6 seconds and battery easily lasts my whole college day. Great value!");
            reviewRepository.save(r2);
        }

        if (orderRepository.count() == 0) {
            Product shoes = savedProducts.stream()
                    .filter(p -> p.getName().contains("AeroStride"))
                    .findFirst()
                    .orElse(savedProducts.get(0));
            DeliveryAddress addr = addressRepository.findByUserUserIdOrderByIsDefaultDescIdDesc(customer.getUserId()).get(0);
            Order sampleOrder = new Order();
            sampleOrder.setOrderId("ORD20261125001");
            sampleOrder.setUser(customer);
            sampleOrder.setSubtotal(shoes.getPrice());
            sampleOrder.setDiscountAmount(shoes.getMrp().subtract(shoes.getPrice()));
            sampleOrder.setDeliveryFee(BigDecimal.ZERO);
            sampleOrder.setTotalAmount(shoes.getPrice());
            sampleOrder.setStatus(OrderTransactionStatus.SUCCESS);
            sampleOrder.setPaymentMethod(PaymentMethod.UPI);
            sampleOrder.setPaymentStatus(PaymentStatus.PAID);
            sampleOrder.setPaymentId("PAY20261125DEMO01");
            sampleOrder.setTransactionId("TXNDEMO998122");
            sampleOrder.setOrderStatus(OrderStatus.SHIPPED);
            sampleOrder.setDeliveryName(addr.getRecipientName());
            sampleOrder.setDeliveryPhone(addr.getPhone());
            sampleOrder.setDeliveryAddressText(addr.formatFullAddress());

            OrderItem oi = new OrderItem();
            oi.setOrder(sampleOrder);
            oi.setProductId(shoes.getProductId());
            oi.setProductName(shoes.getName());
            oi.setProductImage(shoes.getImageUrl());
            oi.setPricePerUnit(shoes.getPrice());
            oi.setQuantity(1);
            oi.setTotalPrice(shoes.getPrice());
            sampleOrder.getItems().add(oi);

            OrderTrackingEvent e1 = new OrderTrackingEvent();
            e1.setOrder(sampleOrder);
            e1.setStatus(OrderStatus.ORDER_CONFIRMED);
            e1.setTitle(OrderStatus.ORDER_CONFIRMED.getLabel());
            e1.setDescription("Order confirmed via UPI payment.");
            e1.setEventTime(LocalDateTime.now().minusDays(2));

            OrderTrackingEvent e2 = new OrderTrackingEvent();
            e2.setOrder(sampleOrder);
            e2.setStatus(OrderStatus.PRODUCT_PACKED);
            e2.setTitle(OrderStatus.PRODUCT_PACKED.getLabel());
            e2.setDescription("Seller packed your shoes securely.");
            e2.setEventTime(LocalDateTime.now().minusDays(1));

            OrderTrackingEvent e3 = new OrderTrackingEvent();
            e3.setOrder(sampleOrder);
            e3.setStatus(OrderStatus.SHIPPED);
            e3.setTitle(OrderStatus.SHIPPED.getLabel());
            e3.setDescription("Arrived at Delhi North Sorting Hub.");
            e3.setEventTime(LocalDateTime.now().minusHours(5));

            sampleOrder.getTrackingEvents().addAll(List.of(e1, e2, e3));
            Order savedOrder = orderRepository.save(sampleOrder);

            Payment payment = new Payment();
            payment.setOrder(savedOrder);
            payment.setUserId(customer.getUserId());
            payment.setPaymentMethod(PaymentMethod.UPI);
            payment.setPaymentDetailsMasked("aarav@okicici");
            payment.setTransactionId("TXN-DEMO998122");
            payment.setAmount(shoes.getPrice());
            payment.setStatus(PaymentStatus.PAID);
            paymentRepository.save(payment);
        }

        seedDefaultCoupons();
        seedWelcomeWalletBonuses();
    }

    private void seedDefaultCoupons() {
        List<Coupon> defaults = List.of(
                createCoupon("WELCOME100", "Welcome Offer — Flat ₹100 Off", "Flat ₹100 instant discount on orders ₹499+",
                        CouponDiscountType.FLAT, "100", "499", "100"),
                createCoupon("KARTIFY10", "Save 10% (Up to ₹500)", "Extra 10% off on orders above ₹999",
                        CouponDiscountType.PERCENT, "10", "999", "500"),
                createCoupon("FESTIVE20", "Mega Festive 20% Off", "20% off up to ₹1,500 on orders ₹2,999+",
                        CouponDiscountType.PERCENT, "20", "2999", "1500"),
                createCoupon("FOODIE15", "Grocery & Snacks 15% Off", "15% off up to ₹250 on daily essentials ₹299+",
                        CouponDiscountType.PERCENT, "15", "299", "250")
        );
        for (Coupon c : defaults) {
            if (couponRepository.findByCodeIgnoreCase(c.getCode()).isEmpty()) {
                couponRepository.save(c);
            }
        }
    }

    private Coupon createCoupon(
            String code,
            String title,
            String desc,
            CouponDiscountType type,
            String value,
            String minOrder,
            String maxCap) {
        Coupon c = new Coupon();
        c.setCode(code);
        c.setTitle(title);
        c.setDescription(desc);
        c.setDiscountType(type);
        c.setDiscountValue(new BigDecimal(value));
        c.setMinOrderAmount(new BigDecimal(minOrder));
        c.setMaxDiscountAmount(new BigDecimal(maxCap));
        c.setUsageLimit(1000);
        c.setExpiresAt(LocalDateTime.now().plusDays(180));
        c.setActive(true);
        return c;
    }

    private void seedWelcomeWalletBonuses() {
        for (User u : userRepository.findAll()) {
            if (u.getRole() == UserRole.CUSTOMER && coinTransactionRepository.findByUserUserIdOrderByCreatedAtDesc(u.getUserId()).isEmpty()) {
                int bonus = Math.max(100, u.getSuperCoins());
                u.setSuperCoins(bonus);
                userRepository.save(u);
                CoinTransaction tx = new CoinTransaction();
                tx.setUser(u);
                tx.setType("BONUS");
                tx.setCoins(bonus);
                tx.setDescription("Welcome Bonus: " + bonus + " Kartify SuperCoins added to your wallet!");
                coinTransactionRepository.save(tx);
            }
        }
    }

    private Product createProduct(
            String name, String brand, Category category, String description,
            String price, String mrp, int stock, List<String> imageUrls, String highlights,
            double rating, int reviewCount, User admin) {
        Product p = new Product();
        p.setName(name);
        p.setBrand(brand);
        p.setCategoryEntity(category);
        p.setDescription(description);
        p.setPrice(new BigDecimal(price));
        p.setMrp(new BigDecimal(mrp));
        p.setStock(stock);
        p.setHighlights(highlights);
        p.setRating(rating);
        p.setReviewCount(reviewCount);
        p.setSellerName(admin.getFullName());

        for (String url : imageUrls) {
            ProductImage pi = new ProductImage();
            pi.setProduct(p);
            pi.setImageUrl(url);
            p.getImages().add(pi);
        }
        return p;
    }
}
