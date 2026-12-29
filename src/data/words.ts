// What people type, and what they mean. The search uses this file. It is easy to make better:
// - Words in ONE line mean the same thing. Who types "abaya" also finds a shop that says "burqa".
// - "all" are words for a whole category. Who types "khana" finds every food business.
// - Write everything in small letters, and only the simple form: "cake", not "cakes".
// Spelling mistakes do not have to be here. The search understands most of them by itself.
import type { categories } from './categories';

type Name = (typeof categories)[number]['name'];
export const meanings: Record<string, { all: string; same: string[] }> = {
  'Food and drinks': {
    all: 'food khana khaana cook cooking chef recipe hungry bhookh',
    same: [
      'biryani pulao pulav yakhni बिरयानी بریانی',
      'cake cupcake pastry brownie केक کیک',
      'bakery baker baking bread bun rusk',
      'cookie biscuit nankhatai',
      'dessert sweet mithai mithaai meetha halwa kheer gulabjamun barfi laddu ladoo kunafa baklava pudding',
      'tiffin lunch dinner meal dabba lunchbox mess टिफिन',
      'kebab kabab tikka tandoori shawarma mandi seekh',
      'burger pizza pasta noodle momo fries roll sandwich fastfood snack',
      'samosa pakora namkeen chaat nashta breakfast',
      'catering caterer party dawat walima daawat',
      'chocolate choco truffle',
      'juice shake lassi sharbat mocktail smoothie drink',
      'tea chai coffee kahwa qahwa',
      'dryfruit almond badam cashew kaju pista akhrot raisin kishmish',
      'date khajoor khajur ajwa',
      'honey shahad shehad',
      'pickle achar achaar chutney',
      'spice masala masale haldi mirch',
      'meat chicken mutton beef gosht fish seafood machli',
      'icecream kulfi falooda',
      'icing fondant topper',
      'ghee milk dairy paneer dahi doodh',
      'fruit vegetable sabzi sabji phal grocery kirana ration',
    ],
  },
  'Fashion and clothing': {
    all: 'clothes clothing cloth kapda kapde dress fashion outfit wear garment boutique readymade',
    same: [
      'kurta kurti kurtaa pajama pyjama pathani shalwar salwar कुर्ता کرتا',
      'abaya burqa burka jilbab naqab niqab अबाया عبایہ',
      'hijab scarf stole dupatta shawl shaal pashmina khimar',
      'lehenga saree sari gharara sharara bridal gown',
      'sherwani suit blazer waistcoat',
      'shirt tshirt top hoodie sweatshirt sweater jacket',
      'jeans trouser pant cargo',
      'stitching stitch tailor tailoring darzi silai alteration',
      'shoe footwear sandal chappal jutti mojari sneaker boot heel',
      'jewellery jewelry necklace earring ring bangle bracelet jhumka zewar pendant',
      'bag purse handbag clutch wallet backpack',
      'cap topi hat imama amama',
      'thobe jubba kandura',
      'watch belt sunglasses accessory',
      'embroidery zari zardozi chikan chikankari aari handwork',
      'fabric handloom handwoven weaving khadi',
    ],
  },
  'Beauty and personal care': {
    all: 'beauty cosmetic skincare grooming',
    same: [
      'soap sabun saboon facewash handwash साबुन صابن',
      'mehndi mehendi henna heena मेहंदी مہندی',
      'attar ittar itr perfume fragrance oud oudh scent khushbu bakhoor',
      'makeup lipstick kajal surma foundation mua',
      'cream lotion serum moisturiser moisturizer sunscreen balm ubtan',
      'shampoo hairoil hair conditioner baal',
      'salon parlour parlor facial haircut barber',
    ],
  },
  Education: {
    all: 'tutor tutoring tuition teacher coaching class course study padhai padhna sikhna learn learning lesson academy school institute education',
    same: [
      'math maths mathematics ganit algebra',
      'science physics chemistry biology',
      'english grammar ielts spoken speaking',
      'quran quraan qaida tajweed tajwid hifz nazra',
      'arabic arbi',
      'urdu hindi language',
      'neet jee upsc exam board competitive',
      'computer coding programming excel',
      'calligraphy khattati',
      'book kitab stationery notebook workbook',
    ],
  },
  'Tech and apps': {
    all: 'tech technology software app application it',
    same: [
      'website webdesign webdeveloper developer web',
      'accounting account hisaab hisab khata billing ledger invoice',
      'mobile phone smartphone',
      'laptop pc printer',
      'game gaming',
      'ai chatbot automation',
    ],
  },
  Travel: {
    all: 'travel trip tour tourism safar ghumna yatra holiday vacation',
    same: [
      'trek trekking hike hiking mountain hill pahad camping',
      'umrah umra hajj haj ziyarat',
      'hotel stay homestay room resort',
      'visa passport flight ticket',
      'taxi cab car bike rental driver',
    ],
  },
  'Gifts and home': {
    all: 'gift gifting tohfa tohfe tuhfa hadiya hadiyah present souvenir गिफ्ट तोहफा تحفہ',
    same: [
      'hamper basket giftbox',
      'resin epoxy',
      'wood wooden walnut sheesham teak lakdi lakdee carved carving carpenter woodwork',
      'nameplate keychain keyring customised personalised personalized customized',
      'frame painting art wallart canvas sketch portrait',
      'candle mombatti diffuser',
      'decor decoration showpiece vase homedecor',
      'flower bouquet phool rose',
      'furniture sofa table chair bed shelf almirah',
      'kitchenware crockery tray plate mug cup bottle utensil bartan',
      'bedsheet curtain cushion pillow carpet rug blanket',
      'toy teddy doll khilona',
      'prayermat janamaz musalla tasbih tasbeeh',
      'crochet knitting macrame wool',
      'pottery ceramic clay',
      'clock ghadi',
    ],
  },
  'Health and fitness': {
    all: 'health fitness sehat wellness',
    same: [
      'gym workout trainer exercise bodybuilding',
      'yoga pilates zumba',
      'diet dietician dietitian nutrition nutritionist weightloss',
      'hijama cupping',
      'doctor clinic physiotherapy physio dentist',
      'medicine unani herbal ayurvedic hakeem hakim',
      'protein supplement vitamin',
      'swimming karate martial boxing cricket football coach',
    ],
  },
  Services: {
    all: 'repair repairing kaam',
    same: [
      'plumber plumbing nal',
      'electrician electrical bijli',
      'cleaning cleaner safai',
      'interior architect construction contractor',
      'event planner planning tent',
      'lawyer legal ca tax gst accountant',
      'matrimonial rishta nikahnama',
      'laundry dryclean ironing',
      'courier parcel movers packers',
      'property realestate flat rent',
      'maid nanny babysitter',
      'mechanic garage puncture',
    ],
  },
  'Retail and e-commerce': { all: 'retail wholesale wholesaler supermarket ecommerce', same: ['electronics gadget earphone charger speaker', 'baby kidswear diaper'] },
  'Media and content': {
    all: 'media content marketing advertising',
    same: [
      'photo photography photographer photoshoot camera',
      'video videographer videography reel editing editor',
      'logo branding design designer graphic poster banner',
      'print printing card invitation flex',
      'instagram socialmedia seo',
      'podcast voiceover nasheed',
    ],
  },
  'Social impact': { all: 'charity ngo donation donate sadaqah sadqa zakat welfare foundation', same: ['orphan yateem widow'] },
} satisfies Partial<Record<Name, { all: string; same: string[] }>>;

// Who or what it is for. Nice to match, but a business that fits everything else stays in the list.
// Is there nothing else, like "for wife", then these people look for a gift.
export const forWhom = [
  'wife biwi bivi begum husband shohar',
  'mother mom mummy ammi maa father dad papa abbu',
  'sister behen behan brother friend dost',
  'kid child children bachcha bachche bacche boy girl ladka ladki',
  'men man women woman ladies gents mard aurat unisex',
  'birthday bday janamdin saalgirah anniversary',
  'wedding shaadi shadi nikah marriage bride groom dulhan dulha',
  'eid ramzan ramadan ramadhan iftar',
  'homemade handmade handcrafted ghar home',
];
// These also do not have to match: "red kurta" shows every kurta.
export const extras =
  'box dabba set pack packet combo piece pc small big large mini kg gram custom special fresh new latest design pure organic simple office hours urgent today same day red black white blue green pink yellow golden gold silver lal kala safed neela hara gulabi size plus party wear full half one two three best premium luxury';

// Words that say nothing about the thing. The search forgets them.
export const fillers = `a an the for of in on at to and or with without my me i we us you your is are am be any some all it this that who what where which how can do does have has get got give show tell send
need needs want wants wanted looking look find finding search searching buy buying purchase order ordering please pls plz help best good nice top cheap cheapest affordable budget low price prices cost rate rates
service services near nearby nearest around here local area city based related type types kind make makes made maker makers making sell sells seller sellers selling shop shops store stores dukaan dukan business businesses brand brands company
delivery deliver available product products item items thing things stuff something muslim muslims halal islamic owned
chahiye chaiye chahie chahye chaheye chahta chahti mujhe mujhko muje humko hume mere mera meri mai mein main me mai paas pas ke ki ka ko kaa liye lie liya lena leni kharidna khareedna mangwana koi kuch kuchh accha acha achha acchi achi ache
sasta saste sasti wala wale wali walla vala dikhao batao bataiye milega milegi milta mil jaye karna karo hai hain h ho hu hoon kahan kaha se aur ya ek yahan aas bhai bhaiya salam assalamualaikum assalamu alaikum
के लिए चाहिए मुझे में की का को है`;
