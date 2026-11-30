/*
 * Amatya Shopping: the built-in list of common items.
 *
 * To add your own item, copy one line and change it:
 *   ['English name', 'नेपाली', 'emoji', 'unit', 'other,spellings', 'storeId']
 *
 * unit    : pc, kg, g, L, ml, pack, bag, box, bottle, can, bunch, dozen
 * storeId : optional. If empty, the category's usual shop is used.
 */
(function () {
  'use strict';

  const CATEGORIES = [
    {
      id: 'fruitveg', name: 'Fruit & Veg', emoji: '🥬', store: 'woolworths',
      items: [
        ['Onions', 'प्याज', '🧅', 'kg', 'pyaj,pyaaj'],
        ['Potatoes', 'आलु', '🥔', 'kg', 'aalu,alu'],
        ['Tomatoes', 'गोलभेडा', '🍅', 'kg', 'golbheda,golveda'],
        ['Garlic', 'लसुन', '🧄', 'pc', 'lasun,lasoon'],
        ['Ginger', 'अदुवा', '🫚', 'pc', 'aduwa,adhuwa'],
        ['Green chilli', 'हरियो खुर्सानी', '🌶️', 'pack', 'khursani,hariyo khursani,green chillies,chilli,chillies'],
        ['Coriander', 'हरियो धनियाँ', '🌿', 'bunch', 'dhaniya,hariyo dhaniya,cilantro'],
        ['Spinach', 'पालुङ्गो', '🥬', 'bunch', 'palungo,saag'],
        ['Mustard greens', 'रायोको साग', '🥬', 'bunch', 'rayo,rayo saag,rayo ko saag'],
        ['Cauliflower', 'काउली', '🥦', 'pc', 'kauli,cauli'],
        ['Broccoli', 'ब्रोकाउली', '🥦', 'pc', ''],
        ['Cabbage', 'बन्दा', '🥬', 'pc', 'banda,bandagobi'],
        ['Carrots', 'गाजर', '🥕', 'kg', 'gajar'],
        ['Cucumber', 'काँक्रो', '🥒', 'pc', 'kakro,kankro'],
        ['Capsicum', 'भेडे खुर्सानी', '🫑', 'pc', 'bhede khursani'],
        ['Eggplant', 'भन्टा', '🍆', 'pc', 'bhanta,vanta'],
        ['Beans', 'सिमी', '🫛', 'g', 'simi,green beans'],
        ['Okra', 'भिन्डी', '🫛', 'g', 'bhindi,ramtoriya'],
        ['Bitter melon', 'करेला', '🥒', 'pc', 'karela,tito karela'],
        ['Chayote', 'इस्कुस', '🍐', 'pc', 'iskus,iskush,choko'],
        ['White radish', 'मूला', '🥕', 'pc', 'mula,mooli,daikon,radish'],
        ['Pumpkin', 'फर्सी', '🎃', 'pc', 'farsi,pharsi'],
        ['Mushrooms', 'च्याउ', '🍄', 'g', 'chyau,chyaau'],
        ['Spring onion', 'हरियो प्याज', '🌱', 'bunch', 'hariyo pyaj'],
        ['Lemons', 'कागती', '🍋', 'pc', 'kagati,lime,limes'],
        ['Bananas', 'केरा', '🍌', 'pc', 'kera'],
        ['Apples', 'स्याउ', '🍎', 'kg', 'syau'],
        ['Oranges', 'सुन्तला', '🍊', 'kg', 'suntala,mandarin,mandarins'],
        ['Mango', 'आँप', '🥭', 'pc', 'aanp,aap,mangoes'],
        ['Grapes', 'अंगुर', '🍇', 'pack', 'angur'],
        ['Strawberries', '', '🍓', 'pack', 'strawberry'],
        ['Avocado', '', '🥑', 'pc', 'avocados']
      ]
    },
    {
      id: 'dairy', name: 'Dairy & Eggs', emoji: '🥛', store: 'woolworths',
      items: [
        ['Milk', 'दूध', '🥛', 'L', 'dudh,doodh'],
        ['Eggs', 'अण्डा', '🥚', 'dozen', 'anda,phul,egg'],
        ['Yoghurt', 'दही', '🥣', 'kg', 'dahi,yogurt,curd'],
        ['Butter', 'नौनी', '🧈', 'pack', 'nauni,makkhan'],
        ['Cheese', 'चिज', '🧀', 'pack', ''],
        ['Paneer', 'पनिर', '🧀', 'pack', 'panir'],
        ['Cream', '', '🥛', 'bottle', '']
      ]
    },
    {
      id: 'meat', name: 'Meat & Fish', emoji: '🍗', store: 'woolworths',
      items: [
        ['Chicken', 'कुखुराको मासु', '🍗', 'kg', 'kukhura,kukhura ko masu'],
        ['Goat meat', 'खसीको मासु', '🍖', 'kg', 'khasi,khasi ko masu,goat', 'nepali'],
        ['Lamb', 'भेडाको मासु', '🍖', 'kg', ''],
        ['Pork', 'बंगुरको मासु', '🥓', 'kg', 'bangur'],
        ['Mince', 'किमा', '🥩', 'kg', 'keema,kima'],
        ['Fish', 'माछा', '🐟', 'kg', 'machha,macha'],
        ['Prawns', '', '🦐', 'kg', 'prawn']
      ]
    },
    {
      id: 'bakery', name: 'Bakery', emoji: '🍞', store: 'woolworths',
      items: [
        ['Bread', 'पाउरोटी', '🍞', 'pc', 'pauroti,pauruti'],
        ['Bread rolls', '', '🥖', 'pack', ''],
        ['Wraps', '', '🫓', 'pack', 'wrap,tortilla'],
        ['Cake', 'केक', '🍰', 'pc', '']
      ]
    },
    {
      id: 'pantry', name: 'Pantry', emoji: '🫙', store: 'woolworths',
      items: [
        ['Basmati rice', 'बासमती चामल', '🍚', 'kg', 'chamal,chaamal,rice', 'nepali'],
        ['Atta flour', 'गहुँको आटा', '🌾', 'kg', 'atta,aata', 'nepali'],
        ['Plain flour', 'मैदा', '🌾', 'kg', 'maida,flour'],
        ['Rice flour', 'चामलको पिठो', '🌾', 'kg', 'pitho,sel roti flour', 'nepali'],
        ['Sugar', 'चिनी', '🍬', 'kg', 'chini'],
        ['Salt', 'नुन', '🧂', 'pack', 'nun,noon'],
        ['Cooking oil', 'खाने तेल', '🫗', 'bottle', 'tel,oil'],
        ['Olive oil', '', '🫒', 'bottle', ''],
        ['Mustard oil', 'तोरीको तेल', '🫗', 'bottle', 'tori ko tel,toriko tel', 'nepali'],
        ['Ghee', 'घ्यू', '🧈', 'bottle', 'ghyu,gheu', 'nepali'],
        ['Honey', 'मह', '🍯', 'bottle', 'maha'],
        ['Vinegar', 'सिर्का', '🫙', 'bottle', 'sirka'],
        ['Soy sauce', '', '🫙', 'bottle', 'soya sauce'],
        ['Tomato sauce', '', '🥫', 'bottle', 'ketchup'],
        ['Coconut milk', '', '🥥', 'can', ''],
        ['Peanut butter', '', '🥜', 'bottle', ''],
        ['Pasta', '', '🍝', 'pack', ''],
        ['Cereal', '', '🥣', 'box', ''],
        ['Oats', '', '🥣', 'pack', '']
      ]
    },
    {
      id: 'dal', name: 'Dal & Beans', emoji: '🫘', store: 'nepali',
      items: [
        ['Masoor dal', 'मुसुरोको दाल', '🫘', 'kg', 'musuro,musurko dal,red lentils,dal,daal'],
        ['Moong dal', 'मुगीको दाल', '🫘', 'kg', 'mung dal,mugi'],
        ['Black lentils', 'मासको दाल', '🫘', 'kg', 'mas ko dal,maas,urad dal'],
        ['Toor dal', 'रहरको दाल', '🫘', 'kg', 'rahar,rahar dal'],
        ['Chickpeas', 'चना', '🫘', 'kg', 'chana'],
        ['Kidney beans', 'राजमा', '🫘', 'kg', 'rajma'],
        ['Mixed beans (Kwati)', 'क्वाँटी', '🫘', 'pack', 'kwati,quati'],
        ['Soybeans', 'भटमास', '🫘', 'pack', 'bhatmas,bhatamas']
      ]
    },
    {
      id: 'spices', name: 'Spices & Masala', emoji: '🌶️', store: 'nepali',
      items: [
        ['Turmeric', 'बेसार', '🟡', 'pack', 'besar,haldi'],
        ['Cumin', 'जिरा', '🌾', 'pack', 'jira,jeera'],
        ['Coriander powder', 'धनियाँको धुलो', '🌿', 'pack', 'dhaniya powder'],
        ['Chilli powder', 'खुर्सानीको धुलो', '🌶️', 'pack', 'khursani powder'],
        ['Timur', 'टिमुर', '🟤', 'pack', 'timmur,sichuan pepper'],
        ['Jimbu', 'जिम्बु', '🌿', 'pack', ''],
        ['Fenugreek seeds', 'मेथी', '🟠', 'pack', 'methi'],
        ['Carom seeds', 'ज्वानो', '🟤', 'pack', 'jwano,ajwain'],
        ['Mustard seeds', 'रायो', '⚫', 'pack', 'rayo seeds'],
        ['Garam masala', 'गरम मसला', '🍛', 'pack', ''],
        ['Momo masala', 'मम मसला', '🥟', 'pack', ''],
        ['Meat masala', 'मासु मसला', '🍛', 'pack', 'masu masala'],
        ['Black pepper', 'मरिच', '⚫', 'pack', 'marich'],
        ['Cardamom', 'सुकुमेल', '🟢', 'pack', 'sukumel,elaichi'],
        ['Cinnamon', 'दालचिनी', '🟤', 'pack', 'dalchini'],
        ['Cloves', 'ल्वाङ', '🟤', 'pack', 'lwang,clove'],
        ['Bay leaves', 'तेजपात', '🍃', 'pack', 'tejpat,tej patta']
      ]
    },
    {
      id: 'nepali', name: 'Nepali Favourites', emoji: '🏔️', store: 'nepali',
      items: [
        ['Chiura', 'चिउरा', '🍚', 'pack', 'chiuraa,beaten rice,chura'],
        ['Gundruk', 'गुन्द्रुक', '🥬', 'pack', ''],
        ['Sinki', 'सिन्की', '🥕', 'pack', ''],
        ['Masyaura', 'मस्यौरा', '🟤', 'pack', 'maseura'],
        ['Wai Wai noodles', 'वाइवाइ', '🍜', 'pack', 'wai wai,waiwai'],
        ['Achar', 'अचार', '🫙', 'bottle', 'aachar,pickle'],
        ['Dalle chilli', 'डल्ले खुर्सानी', '🌶️', 'bottle', 'dalle,dalle khursani'],
        ['Titaura', 'तितौरा', '🍬', 'pack', 'titora'],
        ['Lapsi', 'लप्सी', '🟢', 'pack', ''],
        ['Sukuti', 'सुकुटी', '🥩', 'pack', ''],
        ['Churpi', 'छुर्पी', '🧀', 'pack', 'chhurpi'],
        ['Momo wrappers', '', '🥟', 'pack', 'momo,momo wrapper'],
        ['Dalmoth', 'दालमोठ', '🥜', 'pack', 'dalmot'],
        ['Papad', 'पापड', '🫓', 'pack', '']
      ]
    },
    {
      id: 'snacks', name: 'Snacks', emoji: '🍪', store: 'woolworths',
      items: [
        ['Biscuits', 'बिस्कुट', '🍪', 'pack', 'biscuit'],
        ['Chips', '', '🍟', 'pack', 'crisps'],
        ['Chocolate', 'चकलेट', '🍫', 'pc', ''],
        ['Nuts', '', '🥜', 'pack', ''],
        ['Noodles', 'चाउचाउ', '🍜', 'pack', 'chau chau,chauchau,instant noodles']
      ]
    },
    {
      id: 'drinks', name: 'Drinks', emoji: '🧃', store: 'woolworths',
      items: [
        ['Tea leaves', 'चियापत्ती', '🍵', 'pack', 'chiya,chiyapatti,chiya patti,tea'],
        ['Coffee', 'कफी', '☕', 'pc', ''],
        ['Juice', '', '🧃', 'bottle', ''],
        ['Soft drink', '', '🥤', 'bottle', 'coke'],
        ['Water', 'पानी', '💧', 'pack', 'pani,paani']
      ]
    },
    {
      id: 'frozen', name: 'Frozen', emoji: '🧊', store: 'woolworths',
      items: [
        ['Frozen momo', '', '🥟', 'pack', '', 'nepali'],
        ['Frozen paratha', '', '🫓', 'pack', 'paratha,roti', 'nepali'],
        ['Frozen peas', 'केराउ', '🫛', 'pack', 'kerau,peas'],
        ['Frozen chips', '', '🍟', 'pack', ''],
        ['Ice cream', '', '🍨', 'box', 'icecream']
      ]
    },
    {
      id: 'household', name: 'Household', emoji: '🧽', store: 'woolworths',
      items: [
        ['Toilet paper', '', '🧻', 'pack', 'toilet roll,toilet rolls'],
        ['Paper towel', '', '🧻', 'pack', 'paper towels'],
        ['Tissues', '', '🤧', 'box', 'tissue'],
        ['Dishwashing liquid', '', '🧴', 'bottle', 'dish soap'],
        ['Laundry detergent', '', '🧺', 'pc', 'washing powder'],
        ['Floor cleaner', '', '🧹', 'bottle', ''],
        ['Bin bags', '', '🗑️', 'pack', 'garbage bags'],
        ['Sponges', '', '🧽', 'pack', 'sponge'],
        ['Aluminium foil', '', '📄', 'pc', 'foil'],
        ['Cling wrap', '', '📄', 'pc', '']
      ]
    },
    {
      id: 'care', name: 'Personal & Baby', emoji: '🧴', store: 'woolworths',
      items: [
        ['Shampoo', '', '🧴', 'bottle', ''],
        ['Conditioner', '', '🧴', 'bottle', ''],
        ['Soap', 'साबुन', '🧼', 'pack', 'sabun,saabun'],
        ['Body wash', '', '🧴', 'bottle', ''],
        ['Toothpaste', '', '🪥', 'pc', ''],
        ['Face wash', '', '🧴', 'pc', ''],
        ['Body lotion', '', '🧴', 'bottle', 'lotion'],
        ['Sanitary pads', '', '🌸', 'pack', 'pads'],
        ['Nappies', '', '👶', 'pack', 'diapers'],
        ['Baby wipes', '', '👶', 'pack', 'wipes'],
        ['Medicine', 'औषधि', '💊', 'pc', 'ausadhi,aushadhi', 'chemist'],
        ['Vitamins', '', '💊', 'bottle', 'vitamin', 'chemist']
      ]
    },
    {
      id: 'puja', name: 'Puja & Festival', emoji: '🪔', store: 'nepali',
      items: [
        ['Incense sticks', 'धूप', '🕯️', 'pack', 'dhup,dhoop,agarbatti'],
        ['Cotton wicks', 'बत्ती', '🤍', 'pack', 'batti'],
        ['Diyo', 'दियो', '🪔', 'pack', 'diya'],
        ['Camphor', 'कपुर', '⚪', 'pack', 'kapur'],
        ['Sindoor', 'सिन्दुर', '🔴', 'pack', 'sindur']
      ]
    },
    { id: 'other', name: 'Other', emoji: '🛍️', store: '', items: [] }
  ];

  const ITEMS = [];
  CATEGORIES.forEach((category) => {
    category.items.forEach(([name, ne, emoji, unit, aliases, store]) => {
      ITEMS.push({
        name,
        ne,
        emoji,
        unit,
        cat: category.id,
        store: store || category.store,
        aliases: aliases ? aliases.split(',') : []
      });
    });
  });

  window.SHOP_CATALOG = {
    categories: CATEGORIES.map(({ id, name, emoji, store }) => ({ id, name, emoji, store })),
    items: ITEMS
  };
})();
