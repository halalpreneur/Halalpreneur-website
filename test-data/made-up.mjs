// MADE-UP businesses, only for testing. None of these people or shops are real.
// Load them:   npm run samples
// Remove them: npm run samples:remove
// Nothing in the website itself (src) uses this file, so they can never be on the live website.
//
// All phone numbers start with +44 7700 900: they are kept free for films, so nobody has them.
// example.com is also free and belongs to nobody. The only Instagram link is our own.
// Each founder has a different private number (whatsapp) and public number (orderTo).
// So a test can see at once if a private one is on a page by mistake.

const base = { region: 'Telangana', sellsIn: 'my city', stage: 'Launched', orderBy: 'whatsapp', investors: 'no', seconds: 90, promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes' };
const ourInstagram = 'https://www.instagram.com/halal_preneur1/';

// The 11 businesses on the test website. "day" = when MAS checked it, "supports" = how many people tapped the button.
const live = [
  { day: '2026-12-15', supports: 214, photos: ['sample-cake.jpg'], name: 'Crumbs by Sana', searchWords: 'birthday cake, nikah cake, eggless cake, cake near me', founder: 'Sana Mirza', line: 'Birthday cakes and desserts, baked at home', category: 'Food and drinks', city: 'Hyderabad', since: '2022', investors: 'yes', proof: '1,200+ cakes delivered', offer: '10% off your first cake with code HP10', howToOrder: 'Order 2 days before. Delivery across Hyderabad, from ₹60.', about: 'Cakes for birthdays, weddings and small wins. Real cream, real fruit, and less sugar when you ask.', why: 'I baked my sister’s birthday cake because the shops were closed. Her friends asked who made it, and I never stopped.', products: [['Custom birthday cake, 1 kg', '₹1,200'], ['Pink velvet cake, half kg', '₹650'], ['Dessert box, 6 pieces', '₹480'], ['Wedding cakes', 'Ask for price']] },
  { day: '2026-12-18', supports: 168, featured: true, photos: ['sample-food.jpg', 'biryani-plate.webp'], name: 'Zaytoon Kitchen', searchWords: 'biryani, home food, ghar ka khana, office lunch', founder: 'Arif Siddiqui', line: 'Home-cooked meals for people who work late', category: 'Food and drinks', city: 'Hyderabad', since: '2023', proof: '90 meals every week', howToOrder: 'Order before 5 pm for dinner. Free delivery near HITEC City.', about: 'Biryani, dal and two curries, cooked every evening and at your door while they are hot.', why: 'I cooked for friends who worked late. Then their friends started ordering. Now it is my whole job.', products: [['Chicken biryani, 1 person', '₹220'], ['Daily meal box', '₹180'], ['Biryani handi for 6', '₹1,250']], lookingFor: 'Customers\nPeople to work with' },
  { day: '2026-12-22', supports: 131, photos: ['sample-cloth.jpg'], name: 'Noor Threads', founder: 'Faisal Ansari', line: 'Handwoven stoles and everyday kurtas', category: 'Fashion and clothing', city: 'Mumbai', region: 'Maharashtra', sellsIn: 'across India', since: '2021', investors: 'yes', orderBy: 'instagram', orderTo: ourInstagram, 'link-instagram': ourInstagram, proof: 'Ships across India', offer: 'Free shipping with code HP10', howToOrder: 'Ready pieces ship in 2 days. Stitching takes one week.', about: 'Stoles from two weaver families, and cotton kurtas we stitch in our own shop.', why: 'My father sold cloth from this same table. I started putting our stoles on Instagram, and orders came from cities he had never visited.', products: [['Handwoven stole', '₹1,150'], ['Cotton kurta', '₹1,450'], ['Kurta stitching', '₹700']] },
  { day: '2026-12-20', supports: 97, photos: ['sample-soap.jpg'], name: 'Glow Ritual', founder: 'Zoya Rizvi', line: 'Handmade soaps in small batches', category: 'Beauty and personal care', city: 'Lucknow', region: 'Uttar Pradesh', sellsIn: 'across India', since: '2024', investors: 'yes', proof: '14 soaps, all made by hand', howToOrder: 'Ships across India in 4 days.', about: 'Soap from plant oils, dried for six weeks. No alcohol and no animal fat.', why: 'I made soap for my own dry skin, then for my aunts. Now a small team of three helps me wrap every order.', products: [['Neem and tulsi soap', '₹349'], ['Set of 3 soaps', '₹949'], ['Wedding favours, 25 bars', '₹6,500']], lookingFor: 'Shops to sell in' },
  { day: '2026-12-24', supports: 185, photos: ['sample-wood.jpg'], face: 'sample-wood.jpg', name: 'Lakdi Studio', founder: 'Yusuf Dar', line: 'Walnut boxes and trays, cut by hand', category: 'Gifts and home', city: 'Srinagar', region: 'Jammu and Kashmir', sellsIn: 'across India', since: '2022', investors: 'yes', proof: 'Every box is one of a kind', howToOrder: 'Made in one week. Ships across India.', about: 'Small things from old walnut wood, carved and polished by hand.', why: 'My grandfather carved walnut. I make smaller things, so more homes can have a piece of it.', products: [['Small keepsake box', '₹1,400'], ['Serving tray', '₹2,600'], ['Pen tray', '₹1,650']], 'link-marketplace': 'https://example.com/lakdi' },
  { day: '2026-12-16', supports: 58, photos: ['sample-hills.jpg'], name: 'Safar Trails', founder: 'Nihal K.', line: 'Small group trips to the mountains', category: 'Travel', city: 'Kozhikode', region: 'Kerala', sellsIn: 'across India', since: '2023', orderBy: 'phone', proof: 'Groups of 12 or fewer', howToOrder: 'Trips leave every month. Pay a part first, the rest before you travel.', about: 'Easy treks with a guide, warm food and time for every prayer.', why: 'My first trek was with strangers who became friends. I wanted more people to have that week.', products: [['Kashmir, 5 days', '₹14,500'], ['Munnar weekend', '₹6,500']] },
  { day: '2026-12-12', supports: 76, photos: ['sample-gift.jpg'], name: 'Tohfa Box', searchWords: 'eid gift, nikah gift, gift for friend, gift for wife', founder: 'Mariam Shaikh', line: 'Gift baskets for Eid, weddings and new homes', category: 'Gifts and home', city: 'Bengaluru', region: 'Karnataka', sellsIn: 'across India', since: '2024', investors: 'yes', proof: 'Packed by hand', howToOrder: 'Order 3 days before. Ships across India.', about: 'Tell me who it is for, and I put a basket together that fits them.', why: 'I could never find a gift that felt personal, so I began making my own.', products: [['Small gift basket', '₹899'], ['Eid hamper', '₹1,799'], ['Wedding basket', '₹3,200']] },
  { day: '2026-12-10', supports: 143, photos: ['sample-tutor.jpg'], name: 'Math Mantra', searchWords: 'maths tuition, online tutor, board exam', founder: 'Imran Qureshi', line: 'Live maths classes for classes 8 to 12', category: 'Education', city: 'Aligarh', region: 'Uttar Pradesh', sellsIn: 'online', since: '2023', investors: 'yes', orderBy: 'website', orderTo: 'https://example.com/math', 'link-website': 'https://example.com/math', proof: 'First class is free', offer: 'First class free', howToOrder: 'Online, 3 evenings a week, 10 students in a batch.', about: 'We go slowly, and nobody is laughed at for asking twice.', why: 'I failed maths once. The teacher who fixed that is the reason I teach.', products: [['One month, online', '₹799'], ['Board exam batch', '₹2,400']] },
  { day: '2026-12-08', supports: 39, photos: ['sample-app-founder.jpg'], face: 'sample-app-founder.jpg', name: 'HisaabBox', founder: 'Kabir Mehta', line: 'A phone app for shop accounts', category: 'Tech and apps', city: 'Bengaluru', region: 'Karnataka', sellsIn: 'online', stage: 'Building', since: '2025', investors: 'yes', orderBy: 'app', orderTo: 'https://example.com/hisaab', 'link-app': 'https://example.com/hisaab', proof: 'Testing with 40 shops', howToOrder: 'Free while we are testing. Android only for now.', about: 'Write what you sold and who still has to pay. The app does the adding.', why: 'My uncle keeps his shop accounts in seven notebooks. I am building this for him first.', products: [['Early access', 'Free']], lookingFor: 'Advice\nPartners' },
  { day: '2026-12-05', supports: 22, photos: [], name: 'Dastarkhwan at Home', founder: 'Hina Patel', line: 'Party food cooked by home chefs', category: 'Food and drinks', city: 'Mumbai', region: 'Maharashtra', stage: 'Idea', since: '2026', investors: 'yes', proof: 'Looking for a co-founder', howToOrder: 'Not taking orders yet. Message to join the first tasting.', about: 'Order a whole party table from the best cooks in your building.', why: 'The best cooks I know are in my building, and nobody can order from them. I want to change that.', products: [['First tasting', 'Free']], lookingFor: 'A co-founder' },
  { day: '2026-12-13', supports: 64, photos: [], name: 'Resin Rang', founder: 'Aaliya Mansuri', line: 'Resin gifts with real flowers inside', category: 'Gifts and home', city: 'Indore', region: 'Madhya Pradesh', sellsIn: 'across India', since: '2024', searchWords: 'resin art, epoxy tray, name plate, anniversary gift, gift for wife, phool wala frame', proof: 'Your own flowers, kept for years', howToOrder: 'Send your flowers or choose ours. Ready in 10 days.', about: 'Trays, clocks and name plates from clear resin, poured by hand at home. I can put your nikah flowers inside.', why: 'My sister’s nikah flowers were drying in a corner. I poured them into resin, and she cried when she saw them.', products: [['Flower keychain', '₹249'], ['Resin name plate', '₹1,299'], ['Nikah flower frame', '₹2,200']] },
];
// The buying facts (each one can be empty), and the photo of each product by its place 1 to 4.
// Dastarkhwan and HisaabBox have none of them, so we also see how that looks.
const more = {
  'Crumbs by Sana': { deliversTo: 'All of Hyderabad, from ₹60', readyIn: '2 days', payBy: 'UPI or cash', returns: 'New cake if it breaks on the way', howToOrder: 'Tell me the name for the cake.', productPhotos: { 1: 'sample-cake.jpg', 2: 'hero-cake.webp', 3: 'sample-gift.jpg' } },
  'Zaytoon Kitchen': { deliversTo: 'HITEC City and Gachibowli, free', readyIn: 'Same day, if you order before 5 pm', payBy: 'UPI or cash', howToOrder: '', productPhotos: { 1: 'biryani-plate.webp', 2: 'sample-food.jpg' } },
  'Noor Threads': { deliversTo: 'All of India', readyIn: '2 days, stitching 1 week', payBy: 'UPI or bank transfer', returns: 'Change of size in 7 days', howToOrder: '', productPhotos: { 1: 'sample-cloth.jpg' } },
  'Glow Ritual': { deliversTo: 'All of India', readyIn: '4 days', payBy: 'UPI', returns: 'No returns on soap', howToOrder: '', productPhotos: { 1: 'sample-soap.jpg' } },
  'Lakdi Studio': { deliversTo: 'All of India', readyIn: '1 week', payBy: 'UPI or card', howToOrder: '', productPhotos: { 1: 'sample-wood.jpg' } },
  'Safar Trails': { payBy: 'A part first, the rest before you travel', howToOrder: 'Trips leave every month.' },
  'Tohfa Box': { deliversTo: 'All of India', readyIn: '3 days', howToOrder: '' },
  'Resin Rang': { deliversTo: 'All of India', readyIn: '10 days', payBy: 'UPI', howToOrder: 'Send your flowers or choose ours.' },
};
export const liveBusinesses = live.map(({ products, ...b }, i) => ({
  ...base,
  orderTo: `+44 7700 9002${10 + i}`,
  whatsapp: `+44 7700 9003${10 + i}`,
  email: `private${10 + i}@example.com`,
  revenue: '₹50,000 to ₹1 lakh',
  ...b,
  ...more[b.name],
  ...Object.fromEntries(products.flatMap(([name, price], n) => [[`product${n + 1}`, name], [`price${n + 1}`, price]])),
}));

// 6 founders for the admin page: new ones, one that breaks the rules, a live one and one that needs a fix.
export const waitingFounders = [
  { days: 4, photos: ['sample-food.jpg', 'biryani-plate.webp'], founder: 'Rukhsar Khan', name: 'Rukhsar’s Tiffin', line: 'Fresh lunch boxes for offices and students', category: 'Food and drinks', city: 'Hyderabad', whatsapp: '+44 7700 900101', orderTo: '+44 7700 900111', email: 'rukhsar@example.com', revenue: '₹10,000 to ₹50,000', since: '2023', about: 'I cook lunch every morning and send it to offices near Mehdipatnam. Rice, two curries, salad and something sweet.\n\nEverything is cooked at home on the same day.', why: 'My brother ate outside every day and got sick. I started to pack his lunch. Then his whole office asked for it.', product1: 'Lunch box, 1 day', price1: '120', product2: 'Lunch box, full month', price2: '2800', deliversTo: 'Mehdipatnam, free', readyIn: 'Same day, if you order before 9', payBy: 'UPI or cash', productPhotos: { 1: 'biryani-plate.webp' }, offer: 'First box for ₹60', 'link-website': 'https://example.com/tiffin', lookingFor: 'Customers\nPeople to work with', proof: '60 lunch boxes every day', investors: 'yes' },
  { days: 2, photos: ['sample-cloth.jpg'], founder: 'Imran Sheikh', name: 'Safa Modest Wear', line: 'Abayas and hijabs for every day', category: 'Fashion and clothing', city: 'Mumbai', region: 'Maharashtra', sellsIn: 'across India', whatsapp: '+44 7700 900102', orderBy: 'website', orderTo: 'https://example.com/safa', about: 'We sew abayas and hijabs in light cloth that does not get hot. Sizes from S to 4XL.', product1: 'Everyday abaya', price1: '1450', product2: 'Hijab, 3 pieces', price2: '600', 'link-website': 'https://example.com/safa', lookingFor: 'Customers' },
  { days: 1, photos: [], founder: 'Test Example', name: 'Double Money Club', line: 'Give ₹10,000 and get 12% every month', category: 'Other', city: 'Delhi', region: 'Delhi', sellsIn: 'online', whatsapp: '+44 7700 900103', orderTo: '+44 7700 900113', about: 'Join our plan and get a fixed return every month. This made-up business breaks the rules, so you can practise Reject.', product1: 'Gold plan', price1: '10000' },
  { days: 0, photos: ['sample-soap.jpg', 'sample-gift.jpg'], founder: 'Zoya Ansari', name: 'نور Skin', line: 'Handmade soap with olive oil', category: 'Beauty and personal care', city: 'Lucknow', region: 'Uttar Pradesh', sellsIn: 'across India', whatsapp: '+44 7700 900104', orderTo: '+44 7700 900114', email: 'zoya@example.com', about: 'Soap made by hand in small batches, with olive oil and black seed. No alcohol and no animal fat.', why: 'Shop soap made my skin dry. I read, tried 14 recipes, and number 15 worked.', product1: 'Olive soap', price1: '180', product2: 'Gift box', price2: 'Ask for price', lookingFor: 'Shops to sell in', proof: '15 tries until the soap was right' },
  { days: 6, then: 'approve', investors: 'yes', photos: ['sample-wood.jpg'], founder: 'Bilal Rahman', name: 'Rahman Woodcraft', searchWords: 'rehal, quran stand, wooden shelf', line: 'Quran stands and shelves from old wood', category: 'Gifts and home', city: 'Saharanpur', region: 'Uttar Pradesh', sellsIn: 'across India', whatsapp: '+44 7700 900105', orderTo: '+44 7700 900115', about: 'My father and I cut and polish every piece by hand.', product1: 'Quran stand', price1: '850', proof: 'Three generations of woodwork' },
  { days: 5, then: 'fix', photos: ['sample-tutor.jpg'], founder: 'Ayesha Siddiqa', name: 'Easy Maths with Ayesha', line: 'Online maths classes for class 6 to 10', category: 'Education', city: 'Pune', region: 'Maharashtra', sellsIn: 'online', whatsapp: '+44 7700 900106', orderTo: '+44 7700 900116', about: 'Small classes with 5 students. We start from zero and go slow.', product1: 'Monthly class', price1: 'Ask me' },
].map((b) => ({ ...base, ...b }));

// Ratings that MAS approved already. stars = how many people gave [5, 4, 3, 2, 1] stars. A business that is not here is "New".
// Resin Rang has one single 5-star rating: it must not come before Crumbs by Sana in "Highest rated".
export const ratings = {
  'Crumbs by Sana': { stars: [31, 8, 2, 0, 0], words: [[5, 'The nikah cake looked exactly like the photo'], [5, 'Fresh, and she came on time'], [4, 'Very tasty, a little sweet for us'], [5, 'My kids ask for it every week'], [3, 'Good cake, but one hour late']] },
  'Zaytoon Kitchen': { stars: [19, 11, 3, 1, 0], words: [[5, 'Tastes like home'], [4, 'Big portions, warm when it came'], [2, 'The rice was cold this time'], [5, 'Our office orders every Friday']] },
  'Noor Threads': { stars: [7, 5, 1, 0, 0], words: [[5, 'Soft cloth, the colour stays after washing'], [4, 'Nice kurta, delivery took 9 days']] },
  'Lakdi Studio': { stars: [12, 1, 0, 0, 0], words: [[5, 'You can feel that it is made by hand'], [5, 'Packed with a lot of care']] },
  'Glow Ritual': { stars: [2, 1, 0, 0, 0], words: [[5, 'Gentle on my skin']] },
  'Math Mantra': { stars: [6, 3, 2, 1, 1], words: [[5, 'My son is not afraid of maths any more'], [1, 'Two classes were cancelled without a message']] },
  'Tohfa Box': { stars: [0, 1, 2, 1, 0], words: [[3, 'Pretty basket, but smaller than I thought']] },
  'Resin Rang': { stars: [1, 0, 0, 0, 0], words: [[5, 'So beautiful, thank you']] },
};
// Ratings that wait for MAS in admin, all for Rahman Woodcraft. "order" = tapped order so many hours before.
export const waitingRatings = [
  { stars: 5, words: 'Strong and smooth, my father loves it', order: 118 },
  { stars: 2, words: 'The shelf came with a scratch', order: 210 },
  { stars: 5, words: 'Best best best shop' }, { stars: 5, words: 'Very good' }, { stars: 5, words: '' },
];

// "I know a good shop", for the page Shops in admin. people = how many told us. of = the business that came from it.
export const shopTips = [
  { shop: 'Made-up Mehndi by Hafsa', city: 'Lucknow', instagram: 'made.up.mehndi.example', people: 3 },
  { shop: 'Example Attar House', city: 'Kannauj', instagram: 'example_attar_house_example' },
  { shop: 'Sample Samosa Corner', city: 'Hyderabad', instagram: 'sample.samosa.example', status: 'invited' },
  { shop: 'Rahman Woodcraft', city: 'Saharanpur', instagram: 'rahman.woodcraft.example', status: 'invited', of: 'Rahman Woodcraft' },
];
// Rahman Woodcraft used the link "Add more". MAS sees it in admin.
export const founderAddedMore = {
  answers: { product3: 'Book shelf, small', price3: '2400', returns: 'New one if it breaks on the way', proof: 'Three generations of wood work' },
  photo: 'sample-gift.jpg',
};

// Messages from visitors, for the page Messages in admin.
export const reports = [
  { slug: 'rahman-woodcraft', message: 'The number did not answer for one week. Is this shop still open?' },
];
export const introRequests = [
  { name: 'Haroon Malik', email: 'haroon@example.com', linkedin: 'https://www.linkedin.com/in/example', business: 'rahman-woodcraft', category: 'Gifts and home', note: 'I sell home goods in Dubai. I would like to help a small workshop grow.' },
];

// ---------- MADE-UP NUMBERS for the page Data in admin ----------
// Change a number here, run "npm run samples", and the Data page shows it.
// The loader spreads them over the last 45 days. So "Since the start" shows exactly these numbers.
export const visitors = {
  visits: 1480, // how many people came
  inviteSeen: 412,
  inviteOpened: 96, // how many gave a contact = the list "contacts" below
  cardsShared: 11,
  news: { asked: 176, blocked: 19, on: 148, 'opened-1': 61 }, // notifications

  // business: [opened, order taps, shared]
  businesses: {
    'Zaytoon Kitchen': [318, 47, 12], 'Crumbs by Sana': [276, 39, 21], 'Noor Threads': [204, 18, 9], 'Lakdi Studio': [171, 11, 14], 'Glow Ritual': [122, 9, 3],
    'Math Mantra': [88, 13, 2], 'Safar Trails': [74, 6, 5], 'HisaabBox': [41, 3, 0],
  },
  // "What are you looking for?": [category, city, how many people tapped it]
  wishes: [
    ['Food and drinks', 'Hyderabad', 46], ['Food and drinks', 'Mumbai', 31], ['Food and drinks', 'Bengaluru', 22], ['Food and drinks', '', 19],
    ['Fashion and clothing', 'Hyderabad', 24], ['Fashion and clothing', 'Delhi', 27], ['Fashion and clothing', 'Lucknow', 12],
    ['Health and fitness', 'Hyderabad', 21], ['Health and fitness', 'Mumbai', 17], ['Services', 'Bengaluru', 18], ['Services', 'Hyderabad', 11],
    ['Education', 'Delhi', 14], ['Education', 'Patna', 9], ['Beauty and personal care', 'Mumbai', 13], ['Travel', 'Chennai', 8], ['Gifts and home', 'Pune', 7], ['Other', '', 6],
  ],
  // [what they typed, category, city, how many businesses it found, how many people searched it]
  searches: [
    ['abaya', '', 'Delhi', 0, 23], ['halal gym', '', 'Hyderabad', 0, 17], ['mehndi artist', '', '', 0, 14], ['wedding photographer', '', 'Mumbai', 0, 11],
    ['burger', '', 'Bengaluru', 0, 9], ['', 'Travel', 'Chennai', 0, 6], ['attar', '', '', 0, 6], ['plumber', '', 'Pune', 0, 3],
    ['gift for wife', '', 'Indore', 3, 41], ['cake', '', 'Hyderabad', 1, 38], ['biryani', '', '', 1, 29], ['kurta', '', '', 1, 16], ['soap', '', 'Lucknow', 1, 7],
  ],
  // "Tell us what you need": [what they wrote, city, how many people]
  needs: [['abaya', 'Delhi', 6], ['halal gym', 'Hyderabad', 5], ['name plate for new home', 'Indore', 4], ['mehndi artist', 'Lucknow', 3], ['quran teacher for kids', 'Pune', 2]],
  // People who left a contact. "days" = how many days ago. All numbers and emails belong to nobody.
  contacts: [
    { days: 0, name: 'Ayesha Khan', city: 'Hyderabad', whatsapp: '+447700900501', updates: true },
    { days: 1, name: 'Tariq Naseem', city: 'Delhi', whatsapp: '+447700900502', updates: true },
    { days: 1, name: 'Fatima Sheikh', city: 'Mumbai', email: 'fatima@example.com', updates: true },
    { days: 3, name: 'Yusuf Ali', city: 'Bengaluru', whatsapp: '+447700900503', updates: false },
    { days: 4, name: 'Maryam Siddiqui', city: 'Lucknow', whatsapp: '+447700900504', updates: true },
    { days: 6, name: 'Hamza Patel', city: 'Surat', whatsapp: '+447700900505', updates: true },
    { days: 8, name: 'Khadija Begum', city: 'Hyderabad', whatsapp: '+447700900506', updates: true },
    { days: 9, name: 'Omar Farooq', city: 'Pune', email: 'omar@example.com', updates: true },
    { days: 12, name: 'Ayesha K.', city: 'Hyderabad', whatsapp: '+447700900501', updates: false }, // the same number again
    { days: 15, name: 'Salman Ansari', city: 'Mumbai', whatsapp: '+447700900507', updates: true },
    { days: 17, name: 'Nida Parveen', city: 'Patna', whatsapp: '+447700900508', updates: true },
    { days: 21, name: 'Bilal Hussain', city: 'Kolkata', email: 'bilal@example.com', updates: false },
    { days: 24, name: 'Sumaiya Rahman', city: 'Chennai', whatsapp: '+447700900509', updates: true },
    { days: 28, name: 'Zaid Mirza', city: 'Hyderabad', whatsapp: '+447700900510', updates: true },
    { days: 33, name: 'Hafsa Shaikh', city: 'Aurangabad', whatsapp: '+447700900511', updates: true },
    { days: 36, name: 'Irfan Lone', city: 'Srinagar', email: 'irfan@example.com', updates: true },
    { days: 40, name: 'Rehana Syed', city: 'Bengaluru', whatsapp: '+447700900512', updates: true },
    { days: 44, name: 'Danish Raza', city: 'Meerut', email: 'danish@example.com', updates: true },
  ],
};

// The made-up bazaar: who joined, and with what. "last" = days before Eid ( a big number = the last order day is gone already ).
// "waits" = new words that MAS did not look at yet.
export const bazaarShops = [
  { slug: 'zaytoon-kitchen', aisle: 'iftar', last: 3, offer: 'Iftar boxes for one family, delivered by 5 pm', member: 'One extra sweet in every box' },
  { slug: 'crumbs-by-sana', aisle: 'dates', last: 5, offer: 'Eid cake boxes with dates', member: '' },
  { slug: 'tohfa-box', aisle: 'gifts', last: 9, offer: 'Free name card on every Eid hamper', member: 'A small packet of dates' },
  { slug: 'noor-threads', aisle: 'clothes', last: 12, offer: '', member: 'Free gift wrap' },
  { slug: 'glow-ritual', aisle: 'care', last: 9, offer: 'Eid box of three soaps', member: '' },
  { slug: 'lakdi-studio', aisle: 'home', last: 15, offer: '', member: '', waits: 'Walnut trays for Eid, with your family name' },
  { slug: 'resin-rang', aisle: 'gifts', last: 39, offer: '', member: '' },
];
