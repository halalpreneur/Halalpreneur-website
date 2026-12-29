// Cities of India, by state. The City box suggests them, also when we have no business there yet.
// A place that is not in this list still works: people can type any name.
const byState: Record<string, string> = {
  'Andhra Pradesh': 'Visakhapatnam, Vijayawada, Guntur, Nellore, Kurnool, Rajahmundry, Tirupati, Kadapa, Kakinada, Anantapur, Eluru, Ongole, Vizianagaram, Srikakulam, Machilipatnam, Adoni, Tenali, Proddatur, Chittoor, Hindupur, Bhimavaram, Madanapalle, Guntakal, Dharmavaram, Gudivada, Narasaraopet, Tadipatri, Nandyal, Chilakaluripet, Kavali, Amaravati, Rayachoti, Kadiri, Tadepalligudem, Puttaparthi',
  'Arunachal Pradesh': 'Itanagar, Naharlagun, Pasighat, Tawang, Ziro, Bomdila, Tezu',
  Assam: 'Guwahati, Silchar, Dibrugarh, Jorhat, Nagaon, Tinsukia, Tezpur, Bongaigaon, Dhubri, Goalpara, Barpeta, Karimganj, Hailakandi, Hojai, Sivasagar, Diphu, North Lakhimpur, Golaghat, Nalbari, Mangaldoi, Kokrajhar, Morigaon, Lanka',
  Bihar: 'Patna, Gaya, Bhagalpur, Muzaffarpur, Purnia, Darbhanga, Bihar Sharif, Arrah, Begusarai, Katihar, Munger, Chhapra, Saharsa, Sasaram, Hajipur, Dehri, Siwan, Motihari, Nawada, Bagaha, Buxar, Kishanganj, Sitamarhi, Jamalpur, Jehanabad, Araria, Forbesganj, Bettiah, Madhubani, Samastipur, Gopalganj, Supaul, Madhepura, Lakhisarai, Sheikhpura, Jamui, Khagaria, Banka, Phulwari Sharif, Danapur, Raxaul, Mokama',
  Chhattisgarh: 'Raipur, Bhilai, Bilaspur, Korba, Durg, Rajnandgaon, Raigarh, Jagdalpur, Ambikapur, Dhamtari, Mahasamund, Kanker, Kawardha, Janjgir, Champa, Chirmiri',
  Goa: 'Panaji, Margao, Vasco da Gama, Mapusa, Ponda, Bicholim, Calangute',
  Gujarat: 'Ahmedabad, Surat, Vadodara, Rajkot, Bhavnagar, Jamnagar, Junagadh, Gandhinagar, Gandhidham, Anand, Navsari, Morbi, Nadiad, Surendranagar, Bharuch, Mehsana, Bhuj, Porbandar, Palanpur, Valsad, Vapi, Gondal, Veraval, Godhra, Patan, Kalol, Dahod, Botad, Amreli, Deesa, Jetpur, Ankleshwar, Himatnagar, Modasa, Siddhpur, Mandvi, Mundra, Anjar, Dholka, Dhoraji, Upleta, Mahuva, Viramgam, Khambhat, Visnagar, Bardoli, Rajpipla',
  Haryana: 'Faridabad, Gurugram, Panipat, Ambala, Yamunanagar, Rohtak, Hisar, Karnal, Sonipat, Panchkula, Bhiwani, Sirsa, Bahadurgarh, Jind, Thanesar, Kurukshetra, Kaithal, Rewari, Palwal, Nuh, Ferozepur Jhirka, Fatehabad, Narnaul, Jhajjar, Hansi, Manesar, Sohna, Punhana',
  'Himachal Pradesh': 'Shimla, Solan, Dharamshala, Mandi, Palampur, Baddi, Nahan, Paonta Sahib, Sundarnagar, Chamba, Una, Kullu, Manali, Kangra',
  Jharkhand: 'Ranchi, Jamshedpur, Dhanbad, Bokaro, Deoghar, Hazaribagh, Giridih, Ramgarh, Medininagar, Chirkunda, Phusro, Sahibganj, Pakur, Dumka, Godda, Koderma, Chaibasa, Gumla, Lohardaga, Garhwa, Chatra, Jamtara, Madhupur',
  Karnataka: 'Bengaluru, Mysuru, Hubballi, Dharwad, Mangaluru, Belagavi, Kalaburagi, Davanagere, Ballari, Vijayapura, Shivamogga, Tumakuru, Raichur, Bidar, Hosapete, Hassan, Gadag, Udupi, Robertsonpet, Bhadravati, Chitradurga, Kolar, Mandya, Chikkamagaluru, Gangavathi, Bagalkot, Ranebennur, Ramanagara, Karwar, Bhatkal, Sirsi, Puttur, Madikeri, Koppal, Yadgir, Haveri, Chikkaballapur, Channapatna, Doddaballapur, Harihar, Basavakalyan, Shahabad, Nipani, Gokak, Kundapura, Ankola, Honnavar, Chamarajanagar, Bantwal, Ullal',
  Kerala: 'Kochi, Thiruvananthapuram, Calicut, Thrissur, Kollam, Kannur, Alappuzha, Kottayam, Palakkad, Malappuram, Manjeri, Thalassery, Ponnani, Vatakara, Kanhangad, Kasaragod, Payyanur, Koyilandy, Tirur, Perinthalmanna, Kottakkal, Nilambur, Kondotty, Tirurangadi, Guruvayur, Aluva, Perumbavoor, Muvattupuzha, Kothamangalam, Thodupuzha, Pathanamthitta, Tiruvalla, Changanassery, Kayamkulam, Attingal, Varkala, Neyyattinkara, Sulthan Bathery, Kalpetta, Mananthavady, Ottappalam, Taliparamba, Mattannur, Ernakulam, Feroke, Edappal, Munnar',
  'Madhya Pradesh': 'Indore, Bhopal, Jabalpur, Gwalior, Ujjain, Sagar, Dewas, Satna, Ratlam, Rewa, Katni, Singrauli, Burhanpur, Khandwa, Bhind, Chhindwara, Guna, Shivpuri, Vidisha, Chhatarpur, Damoh, Mandsaur, Khargone, Neemuch, Pithampur, Narmadapuram, Itarsi, Sehore, Morena, Betul, Seoni, Datia, Nagda, Dhar, Mhow, Barwani, Sendhwa, Shajapur, Ashoknagar, Tikamgarh, Balaghat, Shahdol, Harda, Raisen, Jaora, Ashta, Maheshwar, Khajuraho, Panna, Jhabua, Sidhi, Mandla, Narsinghpur, Rajgarh, Sironj',
  Maharashtra: 'Mumbai, Pune, Nagpur, Thane, Nashik, Aurangabad, Solapur, Navi Mumbai, Kalyan, Dombivli, Vasai, Virar, Pimpri-Chinchwad, Amravati, Kolhapur, Akola, Malegaon, Bhiwandi, Nanded, Ulhasnagar, Sangli, Miraj, Jalgaon, Latur, Dhule, Ahilyanagar, Chandrapur, Parbhani, Jalna, Ichalkaranji, Bhusawal, Ambernath, Badlapur, Mira Bhayandar, Mumbra, Panvel, Beed, Gondia, Satara, Barshi, Yavatmal, Achalpur, Dharashiv, Nandurbar, Wardha, Udgir, Hinganghat, Washim, Buldhana, Khamgaon, Ratnagiri, Chiplun, Mahad, Alibag, Lonavala, Baramati, Karad, Manmad, Pusad, Hingoli, Palghar, Kudal, Sawantwadi, Khopoli, Pandharpur, Akot, Malkapur, Parli, Ambajogai, Shirdi, Bhandara, Gadchiroli, Raver, Chopda, Khed, Khuldabad',
  Manipur: 'Imphal, Thoubal, Lilong, Churachandpur, Kakching, Ukhrul',
  Meghalaya: 'Shillong, Tura, Jowai, Nongpoh, Phulbari',
  Mizoram: 'Aizawl, Lunglei, Champhai, Kolasib',
  Nagaland: 'Dimapur, Kohima, Mokokchung, Tuensang, Wokha',
  Odisha: 'Bhubaneswar, Cuttack, Rourkela, Berhampur, Sambalpur, Puri, Balasore, Bhadrak, Baripada, Jharsuguda, Jeypore, Kendrapara, Angul, Dhenkanal, Paradip, Barbil, Rayagada, Bargarh, Bhawanipatna, Balangir, Koraput, Sundargarh, Jajpur, Jagatsinghpur, Keonjhar, Khordha',
  Punjab: 'Ludhiana, Amritsar, Jalandhar, Patiala, Bathinda, Mohali, Hoshiarpur, Malerkotla, Batala, Pathankot, Moga, Abohar, Khanna, Phagwara, Muktsar, Barnala, Rajpura, Firozpur, Kapurthala, Sangrur, Faridkot, Fazilka, Gurdaspur, Mansa, Rupnagar, Zirakpur, Sirhind, Qadian, Nabha, Kharar',
  Rajasthan: 'Jaipur, Jodhpur, Kota, Bikaner, Ajmer, Udaipur, Bhilwara, Alwar, Bharatpur, Sikar, Pali, Sri Ganganagar, Tonk, Kishangarh, Beawar, Hanumangarh, Dhaulpur, Sawai Madhopur, Churu, Jhunjhunu, Baran, Chittorgarh, Makrana, Nagaur, Fatehpur Shekhawati, Bundi, Banswara, Dungarpur, Jaisalmer, Barmer, Jalore, Sirohi, Mount Abu, Karauli, Dausa, Jhalawar, Ladnun, Didwana, Kuchaman, Sujangarh, Laxmangarh, Nawalgarh, Phalodi, Pushkar, Rajsamand, Nathdwara, Gangapur City, Neemrana, Bhiwadi, Sardarshahar, Balotra, Merta, Tijara',
  Sikkim: 'Gangtok, Namchi, Gyalshing, Rangpo',
  'Tamil Nadu': 'Chennai, Coimbatore, Madurai, Tiruchirappalli, Salem, Tirunelveli, Tiruppur, Vellore, Erode, Thoothukudi, Dindigul, Thanjavur, Ranipet, Sivakasi, Karur, Ooty, Hosur, Nagercoil, Kanchipuram, Kumbakonam, Karaikudi, Neyveli, Cuddalore, Tiruvannamalai, Pollachi, Rajapalayam, Pudukkottai, Vaniyambadi, Ambur, Nagapattinam, Ramanathapuram, Keelakarai, Kayalpattinam, Virudhunagar, Tenkasi, Kadayanallur, Melapalayam, Krishnagiri, Dharmapuri, Namakkal, Tiruvallur, Avadi, Tambaram, Chengalpattu, Tindivanam, Viluppuram, Arakkonam, Gudiyatham, Pernambut, Arcot, Mayiladuthurai, Theni, Bodinayakanur, Cumbum, Kodaikanal, Tiruvarur, Adirampattinam, Aranthangi, Perambalur, Ariyalur, Kallakurichi, Mettupalayam, Rameswaram, Tiruchendur, Melvisharam',
  Telangana: 'Hyderabad, Secunderabad, Warangal, Nizamabad, Karimnagar, Khammam, Ramagundam, Mahbubnagar, Nalgonda, Adilabad, Suryapet, Miryalaguda, Siddipet, Jagtial, Mancherial, Nirmal, Kamareddy, Bodhan, Sangareddy, Zaheerabad, Medak, Vikarabad, Tandur, Kothagudem, Bhongir, Jangaon, Wanaparthy, Gadwal, Narayanpet, Koratla, Metpally, Shamshabad, Medchal, Bhainsa, Shadnagar, Sircilla, Bellampalli, Kagaznagar',
  Tripura: 'Agartala, Dharmanagar, Kailasahar, Belonia, Sonamura, Ambassa',
  'Uttar Pradesh': 'Lucknow, Kanpur, Ghaziabad, Agra, Varanasi, Meerut, Prayagraj, Bareilly, Aligarh, Moradabad, Saharanpur, Gorakhpur, Noida, Greater Noida, Firozabad, Jhansi, Muzaffarnagar, Mathura, Ayodhya, Faizabad, Rampur, Shahjahanpur, Farrukhabad, Mau, Hapur, Etawah, Mirzapur, Bulandshahr, Sambhal, Amroha, Hardoi, Fatehpur, Raebareli, Orai, Sitapur, Bahraich, Modinagar, Unnao, Jaunpur, Lakhimpur, Hathras, Banda, Pilibhit, Barabanki, Khurja, Gonda, Mainpuri, Lalitpur, Etah, Deoria, Ujhani, Ghazipur, Sultanpur, Azamgarh, Bijnor, Sahaswan, Basti, Chandausi, Akbarpur, Ballia, Tanda, Shikohabad, Shamli, Kairana, Deoband, Kasganj, Budaun, Nagina, Najibabad, Kiratpur, Dhampur, Bhadohi, Pratapgarh, Balrampur, Siddharthnagar, Maharajganj, Kushinagar, Sant Kabir Nagar, Mubarakpur, Kannauj, Auraiya, Mahoba, Hamirpur, Chitrakoot, Sonbhadra, Chandauli, Loni, Sardhana, Baghpat, Baraut, Gangoh, Kandhla, Thana Bhawan, Swar, Hasanpur, Dibai, Sikandrabad, Dadri, Malihabad, Kakori, Mahmudabad, Khatauli, Mawana, Shahganj, Jalaun, Kalpi, Bilgram, Nanpara, Rudauli, Vrindavan',
  Uttarakhand: 'Dehradun, Haridwar, Roorkee, Haldwani, Rudrapur, Kashipur, Rishikesh, Kotdwar, Ramnagar, Pithoragarh, Nainital, Almora, Mussoorie, Jaspur, Kichha, Manglaur, Vikasnagar, Sitarganj, Khatima, Bazpur, Tehri',
  'West Bengal': 'Kolkata, Howrah, Asansol, Siliguri, Durgapur, Bardhaman, Malda, Baharampur, Habra, Kharagpur, Shantipur, Darjeeling, Haldia, Raiganj, Krishnanagar, Nabadwip, Medinipur, Jalpaiguri, Balurghat, Basirhat, Bankura, Chakdaha, Alipurduar, Purulia, Jangipur, Bangaon, Cooch Behar, Barasat, Barrackpore, Kalyani, Serampore, Chandannagar, Hooghly, Uluberia, Islampur, Bolpur, Suri, Rampurhat, Murshidabad, Domkal, Dhulian, Diamond Harbour, Baruipur, Kalimpong, Arambagh, Ranaghat, Katwa, Dinhata, Contai, Salt Lake, New Town',
  Delhi: 'Delhi, Dwarka, Okhla, Jamia Nagar, Rohini, Najafgarh',
  'Jammu and Kashmir': 'Srinagar, Jammu, Anantnag, Baramulla, Sopore, Pulwama, Kupwara, Budgam, Ganderbal, Bandipora, Kulgam, Shopian, Poonch, Rajouri, Doda, Kishtwar, Udhampur, Kathua, Banihal, Ramban, Handwara, Bijbehara, Pahalgam, Gulmarg, Reasi, Samba, Bhaderwah, Tral, Pampore',
  Ladakh: 'Leh, Kargil, Drass',
  Chandigarh: 'Chandigarh',
  Puducherry: 'Puducherry, Karaikal, Mahe, Yanam',
  Lakshadweep: 'Kavaratti, Andrott, Minicoy, Agatti, Amini',
  'Andaman and Nicobar Islands': 'Port Blair, Diglipur, Mayabunder',
  'Dadra and Nagar Haveli and Daman and Diu': 'Daman, Diu, Silvassa',
};

export interface Town { name: string; state: string }
export const towns: Town[] = Object.entries(byState).flatMap(([state, names]) =>
  names.split(', ').map((name) => ({ name, state })));
const stateOf = new Map(towns.map((t) => [t.name.toLowerCase(), t.state]));

// Shown first, and understood anywhere in a sentence: "biryani hyderabad"
export const bigCities = [
  'Hyderabad', 'Mumbai', 'Delhi', 'Bengaluru', 'Lucknow', 'Chennai', 'Kolkata', 'Pune', // these 8 are buttons on Home
  'Ahmedabad', 'Aligarh', 'Aurangabad', 'Bhopal', 'Bhiwandi', 'Calicut', 'Coimbatore', 'Dehradun', 'Guwahati', 'Indore',
  'Jaipur', 'Kanpur', 'Kochi', 'Malegaon', 'Mangaluru', 'Meerut', 'Moradabad', 'Mysuru', 'Nagpur', 'Patna', 'Ranchi',
  'Saharanpur', 'Srinagar', 'Surat', 'Vadodara', 'Varanasi', 'Vijayawada', 'Visakhapatnam',
];

// Other names and short names of the same city. Without this, one city would be counted as two.
const sameCity: Record<string, string> = {
  bangalore: 'Bengaluru', bengalore: 'Bengaluru', blr: 'Bengaluru', bombay: 'Mumbai', calcutta: 'Kolkata', madras: 'Chennai', 'new delhi': 'Delhi', dilli: 'Delhi',
  hyd: 'Hyderabad', mysore: 'Mysuru', mangalore: 'Mangaluru', kozhikode: 'Calicut', cochin: 'Kochi', vizag: 'Visakhapatnam', baroda: 'Vadodara',
  allahabad: 'Prayagraj', gurgaon: 'Gurugram', banaras: 'Varanasi', benares: 'Varanasi', trivandrum: 'Thiruvananthapuram', trichur: 'Thrissur', trichy: 'Tiruchirappalli',
  hubli: 'Hubballi', belgaum: 'Belagavi', gulbarga: 'Kalaburagi', bellary: 'Ballari', bijapur: 'Vijayapura', shimoga: 'Shivamogga', tumkur: 'Tumakuru', hospet: 'Hosapete',
  pondicherry: 'Puducherry', tuticorin: 'Thoothukudi', tanjore: 'Thanjavur', cannanore: 'Kannur', quilon: 'Kollam', alleppey: 'Alappuzha', palghat: 'Palakkad', calicat: 'Calicut',
  'sambhaji nagar': 'Aurangabad', 'chhatrapati sambhajinagar': 'Aurangabad', ahmednagar: 'Ahilyanagar', osmanabad: 'Dharashiv', hoshangabad: 'Narmadapuram', nasik: 'Nashik', poona: 'Pune',
  burdwan: 'Bardhaman', berhampore: 'Baharampur', midnapore: 'Medinipur', cuddapah: 'Kadapa', badaun: 'Budaun', ootacamund: 'Ooty', udhagamandalam: 'Ooty', simla: 'Shimla', panjim: 'Panaji',
  jullundur: 'Jalandhar', chittaurgarh: 'Chittorgarh', cawnpore: 'Kanpur', bezawada: 'Vijayawada', chikmagalur: 'Chikkamagaluru', davangere: 'Davanagere', phulwarisharif: 'Phulwari Sharif',
};

// Where many Indian families live abroad. "Delivers across India" does not reach them.
const abroad = 'dubai, abu dhabi, sharjah, ajman, al ain, ras al khaimah, riyadh, jeddah, dammam, makkah, mecca, madinah, medina, doha, kuwait, kuwait city, muscat, salalah, manama, bahrain, qatar, oman, uae, saudi arabia, london, birmingham, manchester, leicester, bradford, toronto, mississauga, new york, chicago, houston, singapore, kuala lumpur, sydney, melbourne, istanbul, dhaka, colombo, kathmandu'.split(', ');
export const isAbroad = (city: string) => abroad.includes(city.trim().toLowerCase());

export const isTown = (name: string) => stateOf.has(name.toLowerCase());
export const stateFor = (name: string) => stateOf.get(name.toLowerCase()) ?? '';

const capitals = (text: string) => text.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (letter) => letter.toUpperCase());

/** "  bangalore " and "Bengaluru, Karnataka" are both "Bengaluru". A name we do not know stays as it is typed. */
export function cityName(typed: string): string {
  const whole = typed.replace(/\s+/g, ' ').trim().toLowerCase();
  const start = whole.split(/\s*[,(/]/)[0]; // founders write "Hyderabad, Mehdipatnam" too
  for (const text of [whole, start]) {
    const name = sameCity[text] ?? text;
    const town = towns.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (town) return town.name;
  }
  return capitals(whole);
}
export const otherNames = Object.entries(sameCity);
