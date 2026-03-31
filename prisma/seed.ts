/**
 * Seed script — creates a demo user with a sample restaurant menu.
 * Run: npm run db:seed
 *
 * Demo credentials:
 *   Email:    demo@airmenu.com
 *   Password: demo1234
 *
 * Admin credentials:
 *   Email:    admin@airmenu.com
 *   Password: admin1234
 */
import { PrismaClient, SectionType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ─── Super Admin ──────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('admin1234', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@airmenu.com' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@airmenu.com',
      passwordHash: adminHash,
      businessName: 'AirMenu Admin',
      slug: 'admin',
      role: 'SUPER_ADMIN',
      themeColor: '#1e40af',
    },
  })
  console.log(`✅ Admin user: ${admin.email}`)

  // ─── Demo User ─────────────────────────────────────────────────────────────
  const demoHash = await bcrypt.hash('demo1234', 12)
  const demo = await prisma.user.upsert({
    where: { email: 'demo@airmenu.com' },
    update: {},
    create: {
      name: 'Sofia Giannopoulos',
      email: 'demo@airmenu.com',
      passwordHash: demoHash,
      businessName: 'The Blue Café',
      slug: 'blue-cafe',
      bio: 'A cozy café in the heart of the city. ☕',
      themeColor: '#2563eb',
      phone: '+1 (555) 123-4567',
      address: '42 Main Street, Springfield',
    },
  })
  console.log(`✅ Demo user: ${demo.email}`)

  // ─── Demo Page ─────────────────────────────────────────────────────────────
  const existingPage = await prisma.page.findFirst({ where: { userId: demo.id, slug: 'full-menu' } })

  if (!existingPage) {
    const page = await prisma.page.create({
      data: {
        userId: demo.id,
        title: 'Full Menu',
        slug: 'full-menu',
        description: 'Our complete food and drinks menu',
        isPublic: true,
      },
    })

    // Section 1: Starters
    const starters = await prisma.section.create({
      data: {
        pageId: page.id,
        type: SectionType.CATEGORY,
        title: '🥗 Starters',
        order: 0,
      },
    })

    await prisma.item.createMany({
      data: [
        {
          sectionId: starters.id,
          name: 'Greek Salad',
          description: 'Fresh tomatoes, cucumber, feta cheese, olives, and oregano.',
          price: 8.5,
          tags: ['veg', 'popular'],
          isAvailable: true,
          order: 0,
        },
        {
          sectionId: starters.id,
          name: 'Garlic Bread',
          description: 'Toasted sourdough with garlic butter and fresh herbs.',
          price: 5.0,
          tags: ['veg'],
          isAvailable: true,
          order: 1,
        },
        {
          sectionId: starters.id,
          name: 'Spicy Wings',
          description: 'Crispy chicken wings with house hot sauce.',
          price: 10.99,
          tags: ['spicy', 'popular'],
          isAvailable: true,
          order: 2,
        },
      ],
    })

    // Section 2: Mains
    const mains = await prisma.section.create({
      data: {
        pageId: page.id,
        type: SectionType.CATEGORY,
        title: '🍽️ Main Course',
        order: 1,
      },
    })

    await prisma.item.createMany({
      data: [
        {
          sectionId: mains.id,
          name: 'Classic Burger',
          description: 'Beef patty, cheddar, lettuce, tomato, pickles, and special sauce.',
          price: 14.5,
          tags: ['popular'],
          isAvailable: true,
          order: 0,
        },
        {
          sectionId: mains.id,
          name: 'Veggie Pasta',
          description: 'Penne with roasted vegetables in a rich tomato sauce.',
          price: 12.0,
          tags: ['veg', 'vegan'],
          isAvailable: true,
          order: 1,
        },
        {
          sectionId: mains.id,
          name: 'Grilled Salmon',
          description: 'Atlantic salmon with lemon butter sauce and seasonal vegetables.',
          price: 19.99,
          tags: ['gluten-free', 'popular'],
          isAvailable: true,
          order: 2,
        },
        {
          sectionId: mains.id,
          name: 'Chicken Tikka',
          description: 'Tender chicken marinated in yogurt spices, served with naan bread.',
          price: 16.5,
          tags: ['spicy', 'popular', 'halal'],
          isAvailable: true,
          order: 3,
        },
      ],
    })

    // Section 3: Desserts
    const desserts = await prisma.section.create({
      data: {
        pageId: page.id,
        type: SectionType.CATEGORY,
        title: '🍰 Desserts',
        order: 2,
      },
    })

    await prisma.item.createMany({
      data: [
        {
          sectionId: desserts.id,
          name: 'Chocolate Lava Cake',
          description: 'Warm chocolate cake with a gooey centre, served with vanilla ice cream.',
          price: 7.5,
          tags: ['popular'],
          isAvailable: true,
          order: 0,
        },
        {
          sectionId: desserts.id,
          name: 'Baklava',
          description: 'Crispy layers of filo pastry with honey and mixed nuts.',
          price: 5.0,
          tags: ['veg'],
          isAvailable: true,
          order: 1,
        },
      ],
    })

    // Section 4: Contact
    await prisma.section.create({
      data: {
        pageId: page.id,
        type: SectionType.CONTACT,
        title: 'Find Us',
        content: '📍 42 Main Street, Springfield\n📞 +1 (555) 123-4567\n⏰ Mon–Sun: 8am – 10pm',
        order: 3,
      },
    })

    console.log(`✅ Demo page created: /m/blue-cafe/full-menu`)
  }

  // ─── Templates ─────────────────────────────────────────────────────────────
  const templateCount = await prisma.template.count()
  if (templateCount === 0) {
    await prisma.template.createMany({
      data: [
        {
          name: 'Indian Restaurant Starter Pack',
          description: 'Starters, mains, and desserts perfect for an Indian restaurant.',
          category: 'restaurant',
          isPublic: true,
          sectionData: [
            {
              type: 'BANNER',
              title: 'Welcome to Our Restaurant',
              content: 'Authentic flavours from the heart of India',
            },
            {
              type: 'CATEGORY',
              title: '🥗 Starters',
              items: [
                { name: 'Samosa (2 pcs)', description: 'Crispy pastry filled with spiced potato', price: 5.99, tags: ['veg'] },
                { name: 'Chicken Tikka', description: 'Tender marinated chicken skewers', price: 8.99, tags: ['halal'] },
                { name: 'Paneer Tikka', description: 'Grilled cottage cheese with peppers', price: 7.99, tags: ['veg'] },
              ],
            },
            {
              type: 'CATEGORY',
              title: '🍛 Mains',
              items: [
                { name: 'Butter Chicken', description: 'Classic creamy tomato-based chicken curry', price: 15.99, tags: ['popular', 'halal'] },
                { name: 'Dal Makhani', description: 'Slow-cooked black lentils in butter and cream', price: 12.99, tags: ['veg'] },
                { name: 'Biryani', description: 'Fragrant basmati rice with spiced lamb', price: 17.99, tags: ['popular', 'halal', 'spicy'] },
              ],
            },
            {
              type: 'CATEGORY',
              title: '🍮 Desserts',
              items: [
                { name: 'Gulab Jamun', description: 'Soft milk dumplings in rose syrup', price: 4.99, tags: ['veg'] },
                { name: 'Mango Lassi', description: 'Refreshing yogurt drink with fresh mango', price: 3.99, tags: ['veg'] },
              ],
            },
          ],
        },
        {
          name: 'Café Menu',
          description: 'Perfect for cafés with beverages, snacks, and light bites.',
          category: 'cafe',
          isPublic: true,
          sectionData: [
            {
              type: 'BANNER',
              title: 'Good Coffee. Good Vibes.',
              content: 'Made with love, served with a smile',
            },
            {
              type: 'CATEGORY',
              title: '☕ Hot Drinks',
              items: [
                { name: 'Espresso', description: 'Double shot of our house blend', price: 2.5, tags: ['popular'] },
                { name: 'Flat White', description: 'Velvety steamed milk over espresso', price: 3.5, tags: [] },
                { name: 'Matcha Latte', description: 'Ceremonial grade matcha with oat milk', price: 4.0, tags: ['vegan', 'popular'] },
              ],
            },
            {
              type: 'CATEGORY',
              title: '🥐 Food',
              items: [
                { name: 'Avocado Toast', description: 'Sourdough with smashed avo and chilli flakes', price: 8.5, tags: ['vegan', 'popular'] },
                { name: 'Banana Bread', description: 'House-made with walnuts and honey', price: 5.0, tags: ['veg'] },
              ],
            },
          ],
        },
        {
          name: 'Services Menu',
          description: 'For service businesses: salons, spas, freelancers.',
          category: 'services',
          isPublic: true,
          sectionData: [
            {
              type: 'BANNER',
              title: 'Our Services',
              content: 'Professional, high-quality services tailored to you',
            },
            {
              type: 'CATEGORY',
              title: '💇 Hair Services',
              items: [
                { name: "Women's Cut & Style", description: 'Includes wash, cut and blow dry', price: 65, tags: [] },
                { name: "Men's Haircut", description: 'Classic cut with hot towel finish', price: 35, tags: ['popular'] },
                { name: 'Colour & Highlights', description: 'Full colour or partial highlights', price: 90, tags: [] },
              ],
            },
            {
              type: 'CONTACT',
              title: 'Book an Appointment',
              content: '📞 Call us: +1 (555) 000-0000\n📧 Email: hello@business.com\n⏰ Open daily 9am – 7pm',
            },
          ],
        },
      ],
    })
    console.log('✅ 3 templates created')
  }

  console.log('\n🎉 Seed complete!')
  console.log('   Demo login: demo@airmenu.com / demo1234')
  console.log('   Admin login: admin@airmenu.com / admin1234')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
