// mobil/src içinden derlenmiştir; elle değiştirmeyiniz. Güncellemek için: cd mobil && npm run ortak

// src/konum/iller.ts
var MERKEZ = {
  Adana: [37, 35.32],
  Adıyaman: [37.76, 38.28],
  Afyonkarahisar: [38.76, 30.54],
  Ağrı: [39.72, 43.05],
  Aksaray: [38.37, 34.03],
  Amasya: [40.65, 35.83],
  Ankara: [39.93, 32.86],
  Antalya: [36.89, 30.7],
  Ardahan: [41.11, 42.7],
  Artvin: [41.18, 41.82],
  Aydın: [37.85, 27.85],
  Balıkesir: [39.65, 27.88],
  Bartın: [41.64, 32.34],
  Batman: [37.88, 41.13],
  Bayburt: [40.26, 40.23],
  Bilecik: [40.14, 29.98],
  Bingöl: [38.88, 40.5],
  Bitlis: [38.4, 42.11],
  Bolu: [40.74, 31.61],
  Burdur: [37.72, 30.29],
  Bursa: [40.19, 29.06],
  Çanakkale: [40.15, 26.41],
  Çankırı: [40.6, 33.61],
  Çorum: [40.55, 34.95],
  Denizli: [37.77, 29.09],
  Diyarbakır: [37.91, 40.24],
  Düzce: [40.84, 31.16],
  Edirne: [41.68, 26.56],
  Elazığ: [38.67, 39.22],
  Erzincan: [39.75, 39.5],
  Erzurum: [39.9, 41.27],
  Eskişehir: [39.78, 30.52],
  Gaziantep: [37.07, 37.38],
  Giresun: [40.91, 38.39],
  Gümüşhane: [40.46, 39.48],
  Hakkâri: [37.57, 43.74],
  Hatay: [36.2, 36.16],
  Iğdır: [39.92, 44.05],
  Isparta: [37.76, 30.55],
  İstanbul: [41.01, 28.98],
  İzmir: [38.42, 27.14],
  Kahramanmaraş: [37.58, 36.93],
  Karabük: [41.2, 32.63],
  Karaman: [37.18, 33.22],
  Kars: [40.6, 43.1],
  Kastamonu: [41.39, 33.78],
  Kayseri: [38.72, 35.49],
  Kilis: [36.72, 37.12],
  Kırıkkale: [39.85, 33.52],
  Kırklareli: [41.74, 27.23],
  Kırşehir: [39.15, 34.16],
  Kocaeli: [40.77, 29.94],
  Konya: [37.87, 32.48],
  Kütahya: [39.42, 29.98],
  Malatya: [38.35, 38.31],
  Manisa: [38.61, 27.43],
  Mardin: [37.31, 40.74],
  Mersin: [36.8, 34.63],
  Muğla: [37.22, 28.36],
  Muş: [38.73, 41.49],
  Nevşehir: [38.62, 34.71],
  Niğde: [37.97, 34.68],
  Ordu: [40.98, 37.88],
  Osmaniye: [37.07, 36.25],
  Rize: [41.02, 40.52],
  Sakarya: [40.76, 30.4],
  Samsun: [41.29, 36.33],
  Siirt: [37.93, 41.94],
  Sinop: [42.03, 35.15],
  Sivas: [39.75, 37.02],
  Şanlıurfa: [37.16, 38.79],
  Şırnak: [37.52, 42.46],
  Tekirdağ: [40.98, 27.51],
  Tokat: [40.31, 36.55],
  Trabzon: [41, 39.72],
  Tunceli: [39.11, 39.55],
  Uşak: [38.68, 29.41],
  Van: [38.5, 43.38],
  Yalova: [40.65, 29.27],
  Yozgat: [39.82, 34.81],
  Zonguldak: [41.45, 31.79]
};
var ILLER = Object.keys(MERKEZ).sort((a, b) => a.localeCompare(b, "tr"));
var ilMerkezi = (il) => MERKEZ[il] ? { enlem: MERKEZ[il][0], boylam: MERKEZ[il][1] } : null;
var sade = (yazi) => yazi.replace(/[İIı]/g, "i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
function ilBul(ad) {
  const aranan = sade(ad ?? "").replace(/\s+(ili?|province)$/, "");
  return ILLER.find((il) => sade(il) === aranan) ?? null;
}
var ayniIl = (a, b) => sade(a) === sade(b);
function uzaklikKm(a, b) {
  const r = Math.PI / 180;
  const x = Math.sin((b.enlem - a.enlem) * r / 2) ** 2 + Math.cos(a.enlem * r) * Math.cos(b.enlem * r) * Math.sin((b.boylam - a.boylam) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

// src/konum/ilceler.ts
var ILCELER = {
  Adana: "Aladağ,Ceyhan,Çukurova,Feke,İmamoğlu,Karaisalı,Karataş,Kozan,Pozantı,Saimbeyli,Sarıçam,Seyhan,Tufanbeyli,Yumurtalık,Yüreğir",
  Adıyaman: "Merkez,Besni,Çelikhan,Gerger,Gölbaşı,Kahta,Samsat,Sincik,Tut",
  Afyonkarahisar: "Merkez,Başmakçı,Bayat,Bolvadin,Çay,Çobanlar,Dazkırı,Dinar,Emirdağ,Evciler,Hocalar,İhsaniye,İscehisar,Kızılören,Sandıklı,Sinanpaşa,Sultandağı,Şuhut",
  Ağrı: "Merkez,Diyadin,Doğubayazıt,Eleşkirt,Hamur,Patnos,Taşlıçay,Tutak",
  Aksaray: "Merkez,Ağaçören,Eskil,Gülağaç,Güzelyurt,Ortaköy,Sarıyahşi,Sultanhanı",
  Amasya: "Merkez,Göynücek,Gümüşhacıköy,Hamamözü,Merzifon,Suluova,Taşova",
  Ankara: "Akyurt,Altındağ,Ayaş,Bala,Beypazarı,Çamlıdere,Çankaya,Çubuk,Elmadağ,Etimesgut,Evren,Gölbaşı,Güdül,Haymana,Kahramankazan,Kalecik,Keçiören,Kızılcahamam,Mamak,Nallıhan,Polatlı,Pursaklar,Sincan,Şereflikoçhisar,Yenimahalle",
  Antalya: "Akseki,Aksu,Alanya,Demre,Döşemealtı,Elmalı,Finike,Gazipaşa,Gündoğmuş,İbradı,Kaş,Kemer,Kepez,Konyaaltı,Korkuteli,Kumluca,Manavgat,Muratpaşa,Serik",
  Ardahan: "Merkez,Çıldır,Damal,Göle,Hanak,Posof",
  Artvin: "Merkez,Ardanuç,Arhavi,Borçka,Hopa,Kemalpaşa,Murgul,Şavşat,Yusufeli",
  Aydın: "Bozdoğan,Buharkent,Çine,Didim,Efeler,Germencik,İncirliova,Karacasu,Karpuzlu,Koçarlı,Köşk,Kuşadası,Kuyucak,Nazilli,Söke,Sultanhisar,Yenipazar",
  Balıkesir: "Altıeylül,Ayvalık,Balya,Bandırma,Bigadiç,Burhaniye,Dursunbey,Edremit,Erdek,Gömeç,Gönen,Havran,İvrindi,Karesi,Kepsut,Manyas,Marmara,Savaştepe,Sındırgı,Susurluk",
  Bartın: "Merkez,Amasra,Kurucaşile,Ulus",
  Batman: "Merkez,Beşiri,Gercüş,Hasankeyf,Kozluk,Sason",
  Bayburt: "Merkez,Aydıntepe,Demirözü",
  Bilecik: "Merkez,Bozüyük,Gölpazarı,İnhisar,Osmaneli,Pazaryeri,Söğüt,Yenipazar",
  Bingöl: "Merkez,Adaklı,Genç,Karlıova,Kiğı,Solhan,Yayladere,Yedisu",
  Bitlis: "Merkez,Adilcevaz,Ahlat,Güroymak,Hizan,Mutki,Tatvan",
  Bolu: "Merkez,Dörtdivan,Gerede,Göynük,Kıbrıscık,Mengen,Mudurnu,Seben,Yeniçağa",
  Burdur: "Merkez,Ağlasun,Altınyayla,Bucak,Çavdır,Çeltikçi,Gölhisar,Karamanlı,Kemer,Tefenni,Yeşilova",
  Bursa: "Büyükorhan,Gemlik,Gürsu,Harmancık,İnegöl,İznik,Karacabey,Keles,Kestel,Mudanya,Mustafakemalpaşa,Nilüfer,Orhaneli,Orhangazi,Osmangazi,Yenişehir,Yıldırım",
  Çanakkale: "Merkez,Ayvacık,Bayramiç,Biga,Bozcaada,Çan,Eceabat,Ezine,Gelibolu,Gökçeada,Lapseki,Yenice",
  Çankırı: "Merkez,Atkaracalar,Bayramören,Çerkeş,Eldivan,Ilgaz,Kızılırmak,Korgun,Kurşunlu,Orta,Şabanözü,Yapraklı",
  Çorum: "Merkez,Alaca,Bayat,Boğazkale,Dodurga,İskilip,Kargı,Laçin,Mecitözü,Oğuzlar,Ortaköy,Osmancık,Sungurlu,Uğurludağ",
  Denizli: "Acıpayam,Babadağ,Baklan,Bekilli,Beyağaç,Bozkurt,Buldan,Çal,Çameli,Çardak,Çivril,Güney,Honaz,Kale,Merkezefendi,Pamukkale,Sarayköy,Serinhisar,Tavas",
  Diyarbakır: "Bağlar,Bismil,Çermik,Çınar,Çüngüş,Dicle,Eğil,Ergani,Hani,Hazro,Kayapınar,Kocaköy,Kulp,Lice,Silvan,Sur,Yenişehir",
  Düzce: "Merkez,Akçakoca,Cumayeri,Çilimli,Gölyaka,Gümüşova,Kaynaşlı,Yığılca",
  Edirne: "Merkez,Enez,Havsa,İpsala,Keşan,Lalapaşa,Meriç,Süloğlu,Uzunköprü",
  Elazığ: "Merkez,Ağın,Alacakaya,Arıcak,Baskil,Karakoçan,Keban,Kovancılar,Maden,Palu,Sivrice",
  Erzincan: "Merkez,Çayırlı,İliç,Kemah,Kemaliye,Otlukbeli,Refahiye,Tercan,Üzümlü",
  Erzurum: "Aşkale,Aziziye,Çat,Hınıs,Horasan,İspir,Karaçoban,Karayazı,Köprüköy,Narman,Oltu,Olur,Palandöken,Pasinler,Pazaryolu,Şenkaya,Tekman,Tortum,Uzundere,Yakutiye",
  Eskişehir: "Alpu,Beylikova,Çifteler,Günyüzü,Han,İnönü,Mahmudiye,Mihalgazi,Mihalıççık,Odunpazarı,Sarıcakaya,Seyitgazi,Sivrihisar,Tepebaşı",
  Gaziantep: "Araban,İslahiye,Karkamış,Nizip,Nurdağı,Oğuzeli,Şahinbey,Şehitkamil,Yavuzeli",
  Giresun: "Merkez,Alucra,Bulancak,Çamoluk,Çanakçı,Dereli,Doğankent,Espiye,Eynesil,Görele,Güce,Keşap,Piraziz,Şebinkarahisar,Tirebolu,Yağlıdere",
  Gümüşhane: "Merkez,Kelkit,Köse,Kürtün,Şiran,Torul",
  Hakkâri: "Merkez,Çukurca,Derecik,Şemdinli,Yüksekova",
  Hatay: "Altınözü,Antakya,Arsuz,Belen,Defne,Dörtyol,Erzin,Hassa,İskenderun,Kırıkhan,Kumlu,Payas,Reyhanlı,Samandağ,Yayladağı",
  Iğdır: "Merkez,Aralık,Karakoyunlu,Tuzluca",
  Isparta: "Merkez,Aksu,Atabey,Eğirdir,Gelendost,Gönen,Keçiborlu,Senirkent,Sütçüler,Şarkikaraağaç,Uluborlu,Yalvaç,Yenişarbademli",
  İstanbul: "Adalar,Arnavutköy,Ataşehir,Avcılar,Bağcılar,Bahçelievler,Bakırköy,Başakşehir,Bayrampaşa,Beşiktaş,Beykoz,Beylikdüzü,Beyoğlu,Büyükçekmece,Çatalca,Çekmeköy,Esenler,Esenyurt,Eyüpsultan,Fatih,Gaziosmanpaşa,Güngören,Kadıköy,Kağıthane,Kartal,Küçükçekmece,Maltepe,Pendik,Sancaktepe,Sarıyer,Silivri,Sultanbeyli,Sultangazi,Şile,Şişli,Tuzla,Ümraniye,Üsküdar,Zeytinburnu",
  İzmir: "Aliağa,Balçova,Bayındır,Bayraklı,Bergama,Beydağ,Bornova,Buca,Çeşme,Çiğli,Dikili,Foça,Gaziemir,Güzelbahçe,Karabağlar,Karaburun,Karşıyaka,Kemalpaşa,Kınık,Kiraz,Konak,Menderes,Menemen,Narlıdere,Ödemiş,Seferihisar,Selçuk,Tire,Torbalı,Urla",
  Kahramanmaraş: "Afşin,Andırın,Çağlayancerit,Dulkadiroğlu,Ekinözü,Elbistan,Göksun,Nurhak,Onikişubat,Pazarcık,Türkoğlu",
  Karabük: "Merkez,Eflani,Eskipazar,Ovacık,Safranbolu,Yenice",
  Karaman: "Merkez,Ayrancı,Başyayla,Ermenek,Kazımkarabekir,Sarıveliler",
  Kars: "Merkez,Akyaka,Arpaçay,Digor,Kağızman,Sarıkamış,Selim,Susuz",
  Kastamonu: "Merkez,Abana,Ağlı,Araç,Azdavay,Bozkurt,Cide,Çatalzeytin,Daday,Devrekani,Doğanyurt,Hanönü,İhsangazi,İnebolu,Küre,Pınarbaşı,Seydiler,Şenpazar,Taşköprü,Tosya",
  Kayseri: "Akkışla,Bünyan,Develi,Felahiye,Hacılar,İncesu,Kocasinan,Melikgazi,Özvatan,Pınarbaşı,Sarıoğlan,Sarız,Talas,Tomarza,Yahyalı,Yeşilhisar",
  Kırıkkale: "Merkez,Bahşılı,Balışeyh,Çelebi,Delice,Karakeçili,Keskin,Sulakyurt,Yahşihan",
  Kırklareli: "Merkez,Babaeski,Demirköy,Kofçaz,Lüleburgaz,Pehlivanköy,Pınarhisar,Vize",
  Kırşehir: "Merkez,Akçakent,Akpınar,Boztepe,Çiçekdağı,Kaman,Mucur",
  Kilis: "Merkez,Elbeyli,Musabeyli,Polateli",
  Kocaeli: "Başiskele,Çayırova,Darıca,Derince,Dilovası,Gebze,Gölcük,İzmit,Kandıra,Karamürsel,Kartepe,Körfez",
  Konya: "Ahırlı,Akören,Akşehir,Altınekin,Beyşehir,Bozkır,Cihanbeyli,Çeltik,Çumra,Derbent,Derebucak,Doğanhisar,Emirgazi,Ereğli,Güneysınır,Hadim,Halkapınar,Hüyük,Ilgın,Kadınhanı,Karapınar,Karatay,Kulu,Meram,Sarayönü,Selçuklu,Seydişehir,Taşkent,Tuzlukçu,Yalıhüyük,Yunak",
  Kütahya: "Merkez,Altıntaş,Aslanapa,Çavdarhisar,Domaniç,Dumlupınar,Emet,Gediz,Hisarcık,Pazarlar,Simav,Şaphane,Tavşanlı",
  Malatya: "Akçadağ,Arapgir,Arguvan,Battalgazi,Darende,Doğanşehir,Doğanyol,Hekimhan,Kale,Kuluncak,Pütürge,Yazıhan,Yeşilyurt",
  Manisa: "Ahmetli,Akhisar,Alaşehir,Demirci,Gölmarmara,Gördes,Kırkağaç,Köprübaşı,Kula,Salihli,Sarıgöl,Saruhanlı,Selendi,Soma,Şehzadeler,Turgutlu,Yunusemre",
  Mardin: "Artuklu,Dargeçit,Derik,Kızıltepe,Mazıdağı,Midyat,Nusaybin,Ömerli,Savur,Yeşilli",
  Mersin: "Akdeniz,Anamur,Aydıncık,Bozyazı,Çamlıyayla,Erdemli,Gülnar,Mezitli,Mut,Silifke,Tarsus,Toroslar,Yenişehir",
  Muğla: "Bodrum,Dalaman,Datça,Fethiye,Kavaklıdere,Köyceğiz,Marmaris,Menteşe,Milas,Ortaca,Seydikemer,Ula,Yatağan",
  Muş: "Merkez,Bulanık,Hasköy,Korkut,Malazgirt,Varto",
  Nevşehir: "Merkez,Acıgöl,Avanos,Derinkuyu,Gülşehir,Hacıbektaş,Kozaklı,Ürgüp",
  Niğde: "Merkez,Altunhisar,Bor,Çamardı,Çiftlik,Ulukışla",
  Ordu: "Akkuş,Altınordu,Aybastı,Çamaş,Çatalpınar,Çaybaşı,Fatsa,Gölköy,Gülyalı,Gürgentepe,İkizce,Kabadüz,Kabataş,Korgan,Kumru,Mesudiye,Perşembe,Ulubey,Ünye",
  Osmaniye: "Merkez,Bahçe,Düziçi,Hasanbeyli,Kadirli,Sumbas,Toprakkale",
  Rize: "Merkez,Ardeşen,Çamlıhemşin,Çayeli,Derepazarı,Fındıklı,Güneysu,Hemşin,İkizdere,İyidere,Kalkandere,Pazar",
  Sakarya: "Adapazarı,Akyazı,Arifiye,Erenler,Ferizli,Geyve,Hendek,Karapürçek,Karasu,Kaynarca,Kocaali,Pamukova,Sapanca,Serdivan,Söğütlü,Taraklı",
  Samsun: "19 Mayıs,Alaçam,Asarcık,Atakum,Ayvacık,Bafra,Canik,Çarşamba,Havza,İlkadım,Kavak,Ladik,Salıpazarı,Tekkeköy,Terme,Vezirköprü,Yakakent",
  Siirt: "Merkez,Baykan,Eruh,Kurtalan,Pervari,Şirvan,Tillo",
  Sinop: "Merkez,Ayancık,Boyabat,Dikmen,Durağan,Erfelek,Gerze,Saraydüzü,Türkeli",
  Sivas: "Merkez,Akıncılar,Altınyayla,Divriği,Doğanşar,Gemerek,Gölova,Gürün,Hafik,İmranlı,Kangal,Koyulhisar,Suşehri,Şarkışla,Ulaş,Yıldızeli,Zara",
  Şanlıurfa: "Akçakale,Birecik,Bozova,Ceylanpınar,Eyyübiye,Halfeti,Haliliye,Harran,Hilvan,Karaköprü,Siverek,Suruç,Viranşehir",
  Şırnak: "Merkez,Beytüşşebap,Cizre,Güçlükonak,İdil,Silopi,Uludere",
  Tekirdağ: "Çerkezköy,Çorlu,Ergene,Hayrabolu,Kapaklı,Malkara,Marmaraereğlisi,Muratlı,Saray,Süleymanpaşa,Şarköy",
  Tokat: "Merkez,Almus,Artova,Başçiftlik,Erbaa,Niksar,Pazar,Reşadiye,Sulusaray,Turhal,Yeşilyurt,Zile",
  Trabzon: "Akçaabat,Araklı,Arsin,Beşikdüzü,Çarşıbaşı,Çaykara,Dernekpazarı,Düzköy,Hayrat,Köprübaşı,Maçka,Of,Ortahisar,Sürmene,Şalpazarı,Tonya,Vakfıkebir,Yomra",
  Tunceli: "Merkez,Çemişgezek,Hozat,Mazgirt,Nazımiye,Ovacık,Pertek,Pülümür",
  Uşak: "Merkez,Banaz,Eşme,Karahallı,Sivaslı,Ulubey",
  Van: "Bahçesaray,Başkale,Çaldıran,Çatak,Edremit,Erciş,Gevaş,Gürpınar,İpekyolu,Muradiye,Özalp,Saray,Tuşba",
  Yalova: "Merkez,Altınova,Armutlu,Çınarcık,Çiftlikköy,Termal",
  Yozgat: "Merkez,Akdağmadeni,Aydıncık,Boğazlıyan,Çandır,Çayıralan,Çekerek,Kadışehri,Saraykent,Sarıkaya,Sorgun,Şefaatli,Yenifakılı,Yerköy",
  Zonguldak: "Merkez,Alaplı,Çaycuma,Devrek,Ereğli,Gökçebey,Kilimli,Kozlu"
};
var ilceleri = (il) => Object.entries(ILCELER).find(([ad]) => ayniIl(ad, il))?.[1].split(",") ?? [];
var ilceBul = (il, ad) => ilceleri(il).find((x) => sade(x) === sade(ad)) ?? null;

// src/giris/ad.ts
function adSade(yazi) {
  return yazi.trim().replace(/\s+/g, " ");
}
function adGecerli(yazi) {
  const parcalar = adSade(yazi).split(" ");
  return parcalar.length >= 2 && parcalar.every((p) => /^[\p{L}\p{M}'’.-]+$/u.test(p)) && adSade(yazi).length <= 60;
}

// src/giris/telefon.ts
function telefonGecerli(sade3) {
  return /^5\d{9}$/.test(sade3);
}
var tesisTelefonuGecerli = (sade3) => /^(?:[2-58]\d{9}|444\d{4})$/.test(sade3);

// src/tesis/saat.ts
var GUN_MS = 864e5;
var TR_FARK_MS = 3 * 36e5;
var GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
var KISA = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
var AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
function trSimdi(ms) {
  const d = new Date(ms + TR_FARK_MS);
  return { gun: d.toISOString().slice(0, 10), saat: d.getUTCHours() };
}
function gunListesi(ms, adet = 14) {
  return Array.from({ length: adet }, (_, i) => trSimdi(ms + i * GUN_MS).gun);
}
var gunEkle = (gun, adet) => new Date(Date.parse(`${gun}T00:00:00Z`) + adet * GUN_MS).toISOString().slice(0, 10);
function gunParcala(gun) {
  const d = /* @__PURE__ */ new Date(`${gun}T00:00:00Z`);
  return { sayi: d.getUTCDate(), kisaTarih: `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]}`, kisa: KISA[d.getUTCDay()], uzun: `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${GUNLER[d.getUTCDay()]}` };
}
var saatYaz = (saat) => `${String(saat % 24).padStart(2, "0")}:00`;
var aralikYaz = (bas, bit) => `${saatYaz(bas)} - ${bit === 24 ? "24:00" : saatYaz(bit)}`;
var saatDakika = (an) => new Date(an + TR_FARK_MS).toISOString().slice(11, 16);
var tl = (tutar) => `${String(tutar).replace(/\B(?=(\d{3})+$)/g, ".")} TL`;
var fiyat = (t2, k, saat) => saat >= t2.aksam ? k.aksamFiyat : k.gunduzFiyat;
var saatUcretleri = (t2, k, saat, sure) => Array.from({ length: sure }, (_, i) => fiyat(t2, k, saat + i));
var topla = (l) => l.reduce((a, b) => a + b, 0);
var onayGerekir = (t2, saat) => t2.onay === "onayli" || t2.onay === "karisik" && saat >= t2.aksam;
function dilimler(t2, kortId, gun, dolu, ms) {
  const simdi = trSimdi(ms);
  const kort = t2.kortlar.find((k) => k.id === kortId);
  if (!kort) return [];
  const doluKume = new Set(dolu[kortId] ?? []);
  const saatler = Array.from({ length: t2.kapanis - t2.acilis }, (_, i) => t2.acilis + i).filter((s) => gun > simdi.gun || gun === simdi.gun && s > simdi.saat).map((saat) => ({ saat, dolu: doluKume.has(saat) }));
  return [
    { ad: "Gündüz", fiyat: kort.gunduzFiyat, saatler: saatler.filter((s) => s.saat < t2.aksam) },
    { ad: "Akşam", fiyat: kort.aksamFiyat, saatler: saatler.filter((s) => s.saat >= t2.aksam) }
  ].filter((d) => d.saatler.length > 0);
}
function bosSaatler(t2, kortId, gun, dolu, ms) {
  return dilimler(t2, kortId, gun, dolu, ms).flatMap((d) => d.saatler.filter((s) => !s.dolu).map((s) => s.saat));
}
function kiralanabilir(bos, enAz) {
  const kume = new Set(bos);
  return bos.filter((x) => {
    let [bas, son] = [x, x];
    while (kume.has(bas - 1)) bas -= 1;
    while (kume.has(son + 1)) son += 1;
    return son - bas + 1 >= enAz;
  });
}
async function enYakinBos(t2, dolu, ms, enErken) {
  for (const gun of gunListesi(ms)) {
    const saatler = await dolu(gun);
    const bos = t2.kortlar.flatMap((k) => kiralanabilir(bosSaatler(t2, k.id, gun, saatler, enErken > 0 ? ms + enErken * 36e5 - 1 : ms), t2.enAzSure));
    if (bos.length > 0) return { gun, saat: Math.min(...bos) };
  }
  return null;
}

// src/rezervasyon/kurallar.ts
function kapatmaAraliklari({ bas, bit, kortIdler }, onceki) {
  const sonuc = [];
  for (const kort of kortIdler) {
    const acik2 = (x) => !onceki.some((k) => k.kortIdler.includes(kort) && x >= k.bas && x < k.bit);
    for (let x = bas; x < bit; x++) {
      if (!acik2(x)) continue;
      const ilk = x;
      while (x + 1 < bit && acik2(x + 1)) x++;
      const ayni = sonuc.find((y) => y.bas === ilk && y.bit === x + 1);
      if (ayni) ayni.kortIdler.push(kort);
      else sonuc.push({ bas: ilk, bit: x + 1, kortIdler: [kort] });
    }
  }
  return sonuc;
}
var NEDENIYLE = { yagmur: "yağmur nedeniyle", bakim: "bakım nedeniyle", diger: "tesis kaynaklı bir nedenle" };
var EN_COK_SURE = 3;
var suresi = (r) => r.sure ?? 1;
var bitisi = (r) => r.saat + suresi(r);
var saatleri = (r) => Array.from({ length: suresi(r) }, (_, i) => r.saat + i);
var sureGecerli = (sure) => Number.isInteger(sure) && sure >= 1 && sure <= EN_COK_SURE;
var aralikUygun = (s, bos) => sureGecerli(suresi(s)) && saatleri(s).every((x) => bos.includes(x));
var RezervasyonHatasi = class extends Error {
  constructor(tur, mesaj) {
    super(mesaj);
    this.tur = tur;
  }
  tur;
};
var baslangicMs = (gun, saat) => Date.parse(`${gun}T00:00:00+03:00`) + saat * 36e5;
function sureninSonu(t2, ms, sure = t2.yanitDakika * 6e4) {
  let kalan = sure;
  for (let g = trSimdi(ms).gun; ; g = gunEkle(g, 1)) {
    const bas = Math.max(ms, baslangicMs(g, t2.acilis));
    const acikSure = Math.max(0, baslangicMs(g, t2.kapanis) - bas);
    if (acikSure >= kalan) return bas + kalan;
    kalan -= acikSure;
  }
}
var sonYanitMs = (t2, gun, saat, ms) => Math.min(sureninSonu(t2, ms), baslangicMs(gun, saat));
function yanitYarisi(t2, sonYanit, ms) {
  let acikSure = 0;
  for (let g = trSimdi(ms).gun; baslangicMs(g, t2.acilis) < sonYanit; g = gunEkle(g, 1)) {
    acikSure += Math.max(0, Math.min(sonYanit, baslangicMs(g, t2.kapanis)) - Math.max(ms, baslangicMs(g, t2.acilis)));
  }
  return sureninSonu(t2, ms, acikSure / 2);
}
var yanitYetismez = (t2, gun, saat, ms) => ms < baslangicMs(gun, t2.acilis) && sureninSonu(t2, ms) > baslangicMs(gun, saat);
var onayBekler = (t2, gun, saat, ms, sure = 1) => onayGerekir(t2, saat + sure - 1) && !(t2.yetismeyen === "onayla" && yanitYetismez(t2, gun, saat, ms));
function durumu(r, ms) {
  if (r.kayit === "bekliyor" && r.sonYanit !== null && ms >= r.sonYanit) return "suresi-doldu";
  if (r.kayit === "onayli" && ms >= baslangicMs(r.gun, bitisi(r))) return "tamamlandi";
  return r.kayit;
}
function acik(r, ms) {
  const d = durumu(r, ms);
  return d === "bekliyor" || d === "onayli";
}
var iptalEdilebilir = (r, ms) => acik(r, ms) && ms < baslangicMs(r.gun, r.saat);
function musteriIptali(r, ms) {
  if (!iptalEdilebilir(r, ms)) return "kapali";
  if (r.kayit === "bekliyor" || r.tasima || ms <= baslangicMs(r.gun, r.saat) - (r.iptalSaat ?? 0) * 36e5) return "serbest";
  return r.ders ? "ders-duser" : "kapali";
}
var ayrilanSaat = (kisininkiler, tesisId, gun, ms) => kisininkiler.filter((r) => r.tesisId === tesisId && r.gun === gun && r.kaynak === "uygulama" && !r.ders && (acik(r, ms) || durumu(r, ms) === "tamamlandi")).reduce((n, r) => n + suresi(r), 0);
var EN_AZ_DERS_IPTAL = 6;
function ayarHatasi(a) {
  if (a.acilis >= a.kapanis) return "Kapanış saati açılış saatinden sonra olmalıdır.";
  if (a.aksam < a.acilis || a.aksam > a.kapanis) return "Akşam tarifesi çalışma saatleri içinde başlamalıdır.";
  if (!sureGecerli(a.enAzSure)) return `En az kiralama süresi 1 ile ${EN_COK_SURE} saat arasında olmalıdır.`;
  if (!Number.isInteger(a.gunlukSinir) || a.gunlukSinir < a.enAzSure) return "Günlük saat sınırı, en az kiralama süresinden kısa olamaz.";
  if (a.dersIptalSaat < EN_AZ_DERS_IPTAL) return `Ders iptal süresi en az ${EN_AZ_DERS_IPTAL} saat olmalıdır.`;
  const ucret = (n) => Number.isInteger(n) && n > 0 && n <= 1e6;
  if (a.kortlar.length === 0) return "Tesiste en az bir kort bulunmalıdır.";
  if (a.kortlar.some((k) => k.ad.trim().length < 2)) return "Her kort için ad belirtilmelidir.";
  if (new Set(a.kortlar.map((k) => k.ad.trim().toLocaleLowerCase("tr"))).size < a.kortlar.length) return "Aynı ada sahip birden fazla kort tanımlanamaz.";
  if (!a.kortlar.every((k) => ucret(k.gunduzFiyat) && ucret(k.aksamFiyat))) return "Her kort için gündüz ve akşam ücreti sıfırdan büyük bir tutar olmalıdır.";
  if (!a.paketler.every((p) => ucret(p.fiyat) && Number.isInteger(p.ders) && p.ders > 0 && p.ders <= 100)) return "Her paket için ders sayısı ve ücret belirtilmelidir.";
  if (new Set(a.paketler.map((p) => p.ders)).size < a.paketler.length) return "Aynı ders sayısına sahip birden fazla paket tanımlanamaz.";
  if (a.paketler.length > 0 && a.antrenorler.length === 0) return "Ders paketi sunabilmek için en az bir antrenör tanımlanmalıdır.";
  return null;
}
function bilgiHatasi(b) {
  if (b.ad.trim().length < 3) return "Tesis adı en az 3 karakter olmalıdır.";
  if (b.sehir.trim().length < 2 || b.semt.trim().length < 2) return "İl ve ilçe seçilmelidir.";
  if (!ilBul(b.sehir)) return "Lütfen geçerli bir il seçiniz.";
  if (!ilceBul(b.sehir, b.semt)) return "Lütfen ilçenizi listeden seçiniz.";
  const merkez = ilMerkezi(ilBul(b.sehir));
  if (b.nokta && merkez && !(uzaklikKm(b.nokta, merkez) < 250)) return "Haritada belirlediğiniz yer, seçtiğiniz ilde görünmemektedir.";
  if (b.adres.trim().length < 10) return "Açık adres belirtilmelidir.";
  if (b.iletisimAd?.trim() && b.iletisimAd.trim().length < 3) return "Yetkili adı en az 3 karakter olmalıdır.";
  if (b.iletisimTelefon && !tesisTelefonuGecerli(b.iletisimTelefon)) return "İletişim telefonu alan koduyla birlikte, geçerli bir numara olmalıdır.";
  return null;
}
function antrenorHatasi(liste) {
  if (!liste.every((a) => adGecerli(a.ad))) return "Antrenörün adı ve soyadı birlikte belirtilmelidir.";
  if (!liste.every((a) => telefonGecerli(a.telefon))) return "Antrenör için geçerli bir cep telefonu numarası girilmelidir.";
  if (new Set(liste.map((a) => a.telefon)).size < liste.length) return "Bu cep telefonu numarası başka bir antrenöre tanımlıdır.";
  return null;
}
var kayitAcilabilir = (t2, gun, saat, ms) => saat >= t2.acilis && saat < t2.kapanis && ms < baslangicMs(gun, saat + 1);
var kayitSaatleri = (t2, kortId, gun, dolu, ms) => Array.from({ length: t2.kapanis - t2.acilis }, (_, i) => t2.acilis + i).filter((x) => kayitAcilabilir(t2, gun, x, ms) && !dolu[kortId]?.includes(x));

// src/bildirim/kurallar.ts
var anYaz = (gun, saat) => `${gunParcala(gun).uzun} ${saatYaz(saat)}`;
var ek = (nedeniyle) => nedeniyle ? `${nedeniyle} ` : "";
var t = (simge, yaz, grup) => ({ simge, yaz, grup });
var BILDIRIM = {
  // Oyuncu: kort rezervasyonu
  rezOnay: t("onay", (p) => ["Rezervasyonunuz onaylandı", `${p.tesis}, ${p.kort}, ${p.an}. Giriş kodunuz rezervasyon ayrıntısında yer almaktadır.`]),
  rezRet: t("kapali", (p) => ["Rezervasyon talebiniz onaylanmadı", `${p.tesis}, ${p.an} talebinizi onaylamamıştır. Farklı bir saat seçebilirsiniz.`]),
  rezSure: t("gecmis", (p) => ["Talebinizin yanıt süresi doldu", `${p.tesis}, ${p.an} talebinizi süresi içinde yanıtlamamıştır. Farklı bir saat seçebilirsiniz.`]),
  rezIptal: t("kapali", (p) => ["Rezervasyonunuz iptal edildi", `${p.an} rezervasyonunuz tesis tarafından ${ek(p.nedeniyle)}iptal edilmiştir. Ücret alınmaz.`]),
  rezKort: t("kort", (p) => ["Kortunuz değişti", `${p.an} ${p.ders ? "dersinizin" : "rezervasyonunuzun"} kortu ${p.nedeniyle} değiştirilmiştir. Yeni kortunuz: ${p.kort}. Saatiniz aynıdır.`]),
  rezKisa: t("gecmis", (p) => ["Rezervasyonunuz kısaltıldı", `${p.kort}, ${p.nedeniyle} kapatılmıştır. Yeni saat aralığınız: ${p.aralik}. Ücret yalnızca kullanılan süre için alınır.`]),
  rezAdiniza: t("takvim", (p) => ["Adınıza rezervasyon oluşturuldu", `${p.tesis}, ${p.kort}, ${p.an}.`]),
  rezHatirlat: t("takvim", (p) => [p.yarin ? "Yarın rezervasyonunuz var" : "Rezervasyonunuza 2 saat kaldı", `${p.tesis}, ${p.kort}, saat ${p.saat}.`], "hatirlatma"),
  saatBosaldi: t("zil", (p) => ["Takip ettiğiniz saat boşaldı", `${p.tesis}, ${p.kort}, ${p.an}. Saat, rezervasyonu ilk oluşturan oyuncuya ayrılır.`]),
  // Oyuncu: davet ve maç
  davetKabul: t("kisiler", (p) => [`${p.ad} davetinizi kabul etti`, `${p.an} rezervasyonunuzun oyuncularına eklenmiştir.`], "davet"),
  davetAyrildi: t("kisiler", (p) => [`${p.ad} rezervasyondan ayrıldı`, `${p.tesis}, ${p.an}.`], "davet"),
  davetCikarildi: t("kapali", (p) => ["Rezervasyondan çıkarıldınız", `${p.ad}, sizi ${p.an} rezervasyonunun oyuncularından çıkarmıştır.`], "davet"),
  davetIptal: t("kapali", (p) => ["Rezervasyon iptal edildi", `${p.ad}, davetli olduğunuz ${p.an} rezervasyonunu iptal etmiştir.`]),
  davetOnay: t("onay", (p) => ["Davetli olduğunuz rezervasyon onaylandı", `${p.tesis}, ${p.kort}, ${p.an}. Giriş kodunuz rezervasyon ayrıntısında yer almaktadır.`]),
  davetRet: t("kapali", (p) => ["Davetli olduğunuz rezervasyon onaylanmadı", `${p.tesis}, ${p.an} talebini onaylamamıştır. Bu saat için kort ayrılmamıştır.`]),
  macYetki: t("top", (p) => ["Skoru siz giriyorsunuz", `${p.oyuncular} maçında skor girme yetkisi size verilmiştir.`], "mac"),
  macOnayBekler: t("soru", (p) => ["Maç sonucu onayınızı bekliyor", `${p.oyuncular}: ${p.skor}. Sonucu onaylayabilir veya itiraz edebilirsiniz.`], "mac"),
  macOnaylandi: t("onay", (p) => ["Maç sonucu onaylandı", `${p.skor} sonucu ${p.ad} tarafından onaylanmıştır.`], "mac"),
  macItiraz: t("uyari", (p) => ["Maç sonucuna itiraz edildi", `${p.skor} sonucunun doğru olmadığı ${p.ad} tarafından bildirilmiştir.`], "mac"),
  macSon12: t("gecmis", (p) => ["Maç sonucu için son 12 saat", `${p.oyuncular} maçının sonucu yanıtlanmazsa onaysız olarak kaydedilecektir.`], "hatirlatma"),
  // Oyuncu: maç teklifi
  teklifGeldi: t("top", (p) => [p.karsi ? `${p.ad} farklı bir saat önerdi` : `${p.ad} size maç teklif etti`, `${p.tesis}, ${p.an}. Yanıt için son zaman: ${p.son}.`], "teklif"),
  teklifKabul: t("onay", (p) => [`${p.ad} maç teklifinizi kabul etti`, `${p.tesis}, ${p.kort}, ${p.an}. ${p.onay ? "Kort talebiniz tesisin onayına sunulmuştur." : "Kort adınıza ayrılmıştır."}`]),
  teklifRet: t("kapali", (p) => ["Maç teklifiniz kabul edilmedi", `${p.ad}, ${p.an} teklifinizi kabul etmemiştir. Farklı bir saat veya oyuncu seçebilirsiniz.`], "teklif"),
  teklifGeri: t("geri", (p) => ["Maç teklifi geri çekildi", `${p.ad} ile ${p.an} maçı için gönderilen teklif geçerliliğini yitirmiştir.`], "teklif"),
  teklifDolu: t("uyari", (p) => ["Maçınız için kort ayrılamadı", `${p.ad} teklifinizi kabul etmiştir; ancak ${p.tesis}, ${p.an} için kort ayrılamamıştır. ${p.neden ? `${p.neden} ` : ""}Farklı bir saat önerebilirsiniz.`]),
  teklifSure: t("gecmis", (p) => ["Maç teklifinizin süresi doldu", `${p.ad}, ${p.an} teklifinizi süresi içinde yanıtlamamıştır.`], "teklif"),
  // Oyuncu: şikâyet ve oyuncu profili
  sikayetSonuc: t("onay", (p) => ["Şikâyetiniz sonuçlandırıldı", `${p.ad} hakkındaki şikâyetiniz platform yönetimi tarafından incelenmiştir.`]),
  oyuncuUyari: t("uyari", () => ["Oyuncu profilinizle ilgili uyarı", "Platform yönetiminin açıklamasını oyuncu profilinizden inceleyebilirsiniz."]),
  profilKapandi: t("kapali", () => ["Oyuncu profiliniz kapatıldı", "Platform yönetiminin açıklamasını oyuncu profilinizden inceleyebilirsiniz."]),
  profilAcildi: t("onay", () => ["Oyuncu profiliniz yeniden açıldı", "Rakip arayabilir ve maç teklifi gönderebilirsiniz."]),
  // Oyuncu: ders ve paket
  paketOnay: t("dersler", (p) => ["Ders paketiniz tanımlandı", `${p.ders} derslik paketiniz ${p.antrenor} ile kullanıma açılmıştır. Ders saatinizi seçebilirsiniz.`]),
  paketRet: t("kapali", (p) => ["Paket talebiniz onaylanmadı", `${p.tesis}, ${p.ders} derslik paket talebinizi onaylamamıştır.`]),
  dersDustu: t("dersler", (p) => ["Paketinizden 1 ders düşüldü", `${p.an} dersi için katılımınız işlenmiştir. Kalan ders hakkınız: ${p.kalan}.`]),
  dersGelmedi: t("uyari", (p) => ["Derse katılmadığınız kaydedildi", `${p.an} dersi için paketinizden 1 ders düşülmüştür. Kalan ders hakkınız: ${p.kalan}.`]),
  dersIade: t("geri", (p) => ["Ders hakkınız iade edildi", `${p.an} dersinin hakkı paketinize iade edilmiştir. Kalan ders hakkınız: ${p.kalan}.`]),
  dersIptal: t("kapali", (p) => ["Dersiniz iptal edildi", `${p.an} dersiniz tesis tarafından iptal edilmiştir. Ders hakkınız paketinize iade edilmiştir.`]),
  dersNot: t("belge", (p) => ["Antrenörünüz bir not paylaştı", `${p.antrenor}, ${p.gun} dersinizle ilgili not eklemiştir.`], "not"),
  dersHatirlat: t("dersler", (p) => ["Dersiniz yaklaşıyor", `${p.an}, ${p.antrenor}. Ders hakkınız düşülmeden iptal için son zaman: ${p.son}.`], "hatirlatma"),
  paketHatirlat: t("gecmis", (p) => ["Paketinizin süresi yaklaşıyor", `${p.kalan} ders hakkınız için son kullanım tarihi ${p.tarih}. Tesisten ek süre isteyebilirsiniz.`], "hatirlatma"),
  paketHoca: t("dersler", (p) => ["Antrenörünüz değişti", `Ders paketiniz ${p.antrenor} ile devam edecektir. Ayrılmış derslerinizi paket sayfasından inceleyebilirsiniz.`]),
  paketIptal: t("kapali", (p) => ["Ders paketiniz iptal edildi", `${p.tesis}, ${p.ders} derslik paketinizi ve ayrılmış derslerinizi iptal etmiştir.`]),
  paketUzadi: t("onay", (p) => ["Paketinizin süresi uzatıldı", `Yeni son kullanım tarihi: ${p.tarih}.`]),
  paketUzamadi: t("kapali", (p) => ["Ek süre isteğiniz onaylanmadı", `Paketinizin son kullanım tarihi ${p.tarih} olarak geçerlidir.`]),
  // Oyuncu: turnuva
  kayitOnay: t("kupa", (p) => ["Turnuva kaydınız onaylandı", `${p.turnuva}, ${p.kategori} kategorisi.`]),
  kayitYedek: t("gecmis", (p) => ["Yedek listeye alındınız", `${p.turnuva}, ${p.kategori} kontenjanı dolmuştur. Yer açılırsa tesis kaydınızı onaylayabilir.`]),
  kayitRet: t("kapali", (p) => ["Turnuva kaydınız onaylanmadı", `${p.turnuva} kaydınızla ilgili tesisin açıklamasını inceleyebilirsiniz.`]),
  kayitSon: t("kapali", (p) => ["Turnuva kaydınız sonlandırıldı", `${p.turnuva} kaydınız tesis tarafından sonlandırılmıştır.`]),
  programYayin: t("kupa", (p) => ["Maç programı yayımlandı", `${p.turnuva}. ${p.mac ? `İlk maçınız: ${p.mac.an}, rakibiniz ${p.mac.rakip}.` : "Maçlarınızı programdan inceleyebilirsiniz."}`]),
  macBelirlendi: t("takvim", (p) => ["Maç saatiniz belirlendi", `${p.rakip} ile maçınız: ${p.an}, ${p.kort}.`]),
  macSaati: t("takvim", (p) => ["Maç saatiniz değişti", `${p.rakip} ile maçınızın yeni saati: ${p.an}, ${p.kort}.`]),
  macSaatsiz: t("uyari", (p) => ["Maçınızın saati yeniden belirlenecek", `${p.rakip} ile maçınız ${ek(p.nedeniyle)}ertelenmiştir. Erteleme hakkınız kullanılmamıştır.`]),
  rakipDegisti: t("degistir", (p) => ["Rakibiniz değişti", `${p.turnuva}, yeni rakibiniz ${p.rakip}. ${p.an ? `Maç saatiniz: ${p.an}.` : "Maç saatiniz ayrıca bildirilecektir."}`]),
  macYarin: t("kupa", (p) => ["Yarın turnuva maçınız var", `${p.an}, ${p.kort}, rakibiniz ${p.rakip}. En geç ${p.gelis} itibarıyla tesiste bulunmanız gerekmektedir.`], "hatirlatma"),
  macHatirlat: t("kupa", (p) => ["Turnuva maçınıza 2 saat kaldı", `${p.rakip} ile maçınız saat ${p.saat} itibarıyla ${p.kort} üzerinde başlayacaktır.`], "hatirlatma"),
  eleme: t("kupa", (p) => ["Elemelere kaldınız", `${p.turnuva}, ${p.tur}. ${!p.rakip ? "Rakibiniz, önceki tur tamamlandığında belli olacaktır." : p.an ? `Rakibiniz ${p.rakip}, maç saatiniz ${p.an}.` : `Rakibiniz ${p.rakip}. Maç saatiniz ayrıca bildirilecektir.`}`]),
  macSonuc: t("kupa", (p) => ["Maç sonucunuz kaydedildi", `${p.oyuncular}: ${p.skor}.`]),
  turnuvaIptal: t("kapali", (p) => ["Turnuva iptal edildi", `${p.turnuva}, ${p.tesis} tarafından iptal edilmiştir.`]),
  turnuvaUzadi: t("takvim", (p) => ["Turnuvanın bitiş tarihi değişti", `${p.turnuva}, yeni bitiş tarihi: ${p.tarih}.`]),
  // Tesis yetkilisi
  talep: t("talepler", (p) => ["Yeni rezervasyon talebi", `${p.ad}, ${p.kort}, ${p.an}. Yanıt için son zaman: ${p.son}.`]),
  talepSure: t("gecmis", (p) => ["Talebin yanıt süresi doluyor", `${p.ad}, ${p.an} talebi ${p.son} itibarıyla kapanacaktır.`]),
  oyuncuIptal: t("kapali", (p) => ["Rezervasyon iptal edildi", `${p.ad}, ${p.kort}, ${p.an} rezervasyonunu iptal etmiştir. Saat yeniden açılmıştır.`]),
  paketTalep: t("dersler", (p) => ["Yeni ders paketi talebi", `${p.ad}, ${p.antrenor} için ${p.ders} derslik paket talep etmiştir.`]),
  uzatmaTalep: t("gecmis", (p) => ["Paket için ek süre isteği", `${p.ad}, ${p.kalan} ders hakkı için ek süre istemektedir.`]),
  katilimlar: t("uyari", (p) => ["Katılımı işlenmemiş dersler var", `${p.sayi} dersin katılım bilgisi beklenmektedir.`]),
  turnuvaKaydi: t("kupa", (p) => ["Yeni turnuva kaydı", `${p.ad}, ${p.turnuva}, ${p.kategori} kategorisi.`]),
  turnuvaCekildi: t("kapali", (p) => ["Bir oyuncu turnuvadan çekildi", `${p.ad}, ${p.turnuva}. Maç programını kontrol etmeniz gerekebilir.`]),
  macErtelendi: t("takvim", (p) => ["Turnuva maçı ertelendi", `${p.oyuncular}. Yeni saat: ${p.an}, ${p.kort}.`]),
  tesisYayin: t("onay", (p) => ["Tesisiniz yayımlandı", `${p.tesis} artık oyuncuların tesis listesinde yer almaktadır.`]),
  tesisDuzeltme: t("uyari", (p) => ["Tesis bilgileriniz için düzeltme gerekiyor", `${p.tesis} ile ilgili açıklamayı inceleyerek bilgilerinizi yeniden gönderebilirsiniz.`]),
  // Antrenör
  hocaEklendi: t("bina", (p) => ["Antrenör olarak eklendiniz", `${p.tesis} sizi antrenör olarak eklemiştir. Çalışma saatlerinizi belirtmediğiniz sürece tesisin açık olduğu bütün saatlere ders ayrılabilir.`]),
  hocaDers: t("dersler", (p) => ["Yeni ders", `${p.ad}, ${p.an}, ${p.tesis}, ${p.kort}.`]),
  hocaIptal: t("kapali", (p) => ["Ders iptal edildi", `${p.ad}, ${p.an}. Bu saat yeniden uygun duruma gelmiştir.`]),
  hocaAktarildi: t("degistir", (p) => ["Ders başka bir antrenöre aktarıldı", `${p.ad}, ${p.an} dersi programınızdan çıkarılmıştır.`]),
  hocaKort: t("kort", (p) => ["Dersinizin kortu değişti", `${p.ad}, ${p.an} dersi ${p.kort} üzerinde yapılacaktır.`]),
  hocaGun: t("takvim", (p) => [`Yarın ${p.sayi} dersiniz var`, `İlk ders saat ${p.saat}, ${p.ad}, ${p.kort}.`], "hatirlatma"),
  hocaKatilim: t("uyari", (p) => ["Katılım bilgisi bekleniyor", `${p.ad}, ${p.saat} dersi için katılım bilgisini işleyebilirsiniz.`], "hatirlatma"),
  // Platform yönetimi
  incele: t("bina", (p) => ["İncelenecek yeni tesis", `${p.tesis}, ${p.semt}. Bilgileri inceleyerek onaylayabilirsiniz.`]),
  sikayetGeldi: t("kisiler", (p) => ["İncelenecek yeni şikâyet", `${p.ad} hakkında bir oyuncu şikâyeti iletilmiştir.`]),
  yenidenIncele: t("bina", (p) => ["Tesis yeniden incelemeye gönderildi", `${p.tesis} istenen düzeltmeleri tamamlamıştır.`])
};
var SAKLAMA_GUN = 30;
var PAKET_HATIRLATMA_GUN = [30, 7];
var HATIRLATMA = (not) => ({ grup: "hatirlatma", ad: "Hatırlatmalar", not });
var AYARLAR = {
  oyuncu: {
    kapatilabilen: [
      HATIRLATMA("Yaklaşan rezervasyon, ders ve turnuva maçları ile süresi dolacak paketler"),
      { grup: "davet", ad: "Davetler", not: "Davetinizi kabul eden veya rezervasyondan ayrılan oyuncular" },
      { grup: "teklif", ad: "Maç teklifleri", not: "Diğer oyunculardan gelen teklifler ve tekliflerinizin yanıtları" },
      { grup: "mac", ad: "Maçlar", not: "Skor girme yetkisi ve maç sonucu onayları" },
      { grup: "not", ad: "Antrenör notları", not: "Antrenörünüzün sizinle paylaştığı ders notları" }
    ],
    herZaman: [
      { simge: "takvim", ad: "Rezervasyonlar", not: "Onay, iptal, kort ve saat değişiklikleri ile takip ettiğiniz saatler" },
      { simge: "dersler", ad: "Dersler ve paketler", not: "Paket talebi, ders hakkı ve iptaller" },
      { simge: "kupa", ad: "Turnuvalar", not: "Kayıt sonucu, maç programı ve maç saatleri" },
      { simge: "kisiler", ad: "Oyuncu profili", not: "Şikâyet sonuçları ve platform yönetiminin kararları" }
    ]
  },
  antrenor: {
    kapatilabilen: [HATIRLATMA("Ertesi günün dersleri ve katılım bilgisi bekleyen dersler")],
    herZaman: [{ simge: "dersler", ad: "Dersler", not: "Yeni ders, iptal ve kort değişiklikleri" }]
  },
  tesis: {
    kapatilabilen: [],
    herZaman: [
      { simge: "talepler", ad: "Talepler", not: "Rezervasyon, ders paketi ve ek süre talepleri" },
      { simge: "takvim", ad: "Takvim", not: "Oyuncuların iptalleri ve katılım bilgileri" },
      { simge: "kupa", ad: "Turnuvalar", not: "Yeni kayıtlar, çekilmeler ve maç ertelemeleri" },
      { simge: "bina", ad: "Tesis incelemesi", not: "Yayımlanma ve düzeltme talepleri" }
    ]
  },
  yonetim: { kapatilabilen: [], herZaman: [{ simge: "bina", ad: "Tesis incelemeleri", not: "Yeni ve yeniden gönderilen tesisler" }, { simge: "kisiler", ad: "Oyuncu şikâyetleri", not: "İnceleme bekleyen yeni şikâyetler" }] }
};
var SAAT_MS = 36e5;
var SESSIZ = { bas: 22, bit: 8 };
var AKSAM = 21;
function hatirlatmaZamani(ms) {
  const { gun, saat } = trSimdi(ms);
  if (saat >= SESSIZ.bas) return baslangicMs(gun, AKSAM);
  return saat < SESSIZ.bit ? baslangicMs(gunEkle(gun, -1), AKSAM) : ms;
}
var oncekiAksam = (gun) => baslangicMs(gunEkle(gun, -1), AKSAM);
function birGunOnce(bas) {
  const { gun, saat } = trSimdi(bas - 24 * SAAT_MS);
  return saat >= SESSIZ.bas ? baslangicMs(gun, AKSAM) : saat < SESSIZ.bit ? baslangicMs(gun, SESSIZ.bit) : bas - 24 * SAAT_MS;
}
var sonYaz = (ms) => `${gunParcala(trSimdi(ms).gun).kisaTarih} ${saatDakika(ms)}`;

// src/bildirim/degisiklikMetni.ts
function paketIptalMetni(p) {
  const metin = BILDIRIM.paketIptal.yaz({ tesis: p.tesisAd, ders: p.ders })[1];
  return metin.startsWith(p.tesisAd) ? metin : `${p.tesisAd}: ${metin}`;
}
function degisiklikMetni(eski, yeni) {
  const an = anYaz(yeni.gun, yeni.saat);
  const metin = yeni.kayit === "iptal" && eski.kayit !== "iptal" && yeni.iptalEden === "tesis" ? yeni.ders && !yeni.iptalNedeni ? BILDIRIM.dersIptal.yaz({ an })[1] : BILDIRIM.rezIptal.yaz({ an, nedeniyle: yeni.iptalNedeni && NEDENIYLE[yeni.iptalNedeni] })[1] : yeni.tasima && eski.kortId !== yeni.kortId ? BILDIRIM.rezKort.yaz({ an, nedeniyle: NEDENIYLE[yeni.tasima.neden], kort: yeni.kortAd, ders: Boolean(yeni.ders) })[1] : yeni.kisaltma && !eski.kisaltma ? BILDIRIM.rezKisa.yaz({ kort: yeni.kortAd, nedeniyle: NEDENIYLE[yeni.kisaltma.neden], aralik: aralikYaz(yeni.saat, bitisi(yeni)) })[1] : null;
  return metin && (metin.startsWith(yeni.tesisAd) ? metin : `${yeni.tesisAd}: ${metin}`);
}

// src/panel/ozet.ts
var GUN_SAYISI = { gecen7: 7, gecen30: 30, gelecek7: 7 };
function donemGunleri(donem, ms) {
  const bugun = trSimdi(ms).gun;
  const n = GUN_SAYISI[donem];
  return donem === "gelecek7" ? { bas: bugun, bit: gunEkle(bugun, n - 1), oncekiBas: null } : { bas: gunEkle(bugun, 1 - n), bit: bugun, oncekiBas: gunEkle(bugun, 1 - 2 * n) };
}
function ozetHesapla({ tesis, rezervasyonlar, kapatmalar, maclar, paketler, kayitGunu }, donem, ms) {
  const { bas, bit, oncekiBas } = donemGunleri(donem, ms);
  const gelecek = donem === "gelecek7";
  const sayilir = (gun, saat) => ms < baslangicMs(gun, saat) === gelecek;
  const anahtar2 = (x) => `${x.gun}|${x.kortId}|${x.saat}`;
  const kapali = new Set(kapatmalar.filter((k) => !k.acildi).flatMap((k) => k.kortIdler.flatMap((kortId) => Array.from({ length: k.bit - k.bas }, (_, i) => anahtar2({ gun: k.gun, kortId, saat: k.bas + i })))));
  function topla2(ilk, son) {
    const icinde = (x) => x.gun >= ilk && x.gun <= son && sayilir(x.gun, x.saat);
    const dolu2 = /* @__PURE__ */ new Map();
    for (const m of maclar) if (icinde(m)) dolu2.set(anahtar2(m), { ...m, tur: "turnuva", tutar: 0 });
    for (const r of rezervasyonlar) {
      if (r.kayit !== "onayli") continue;
      saatleri(r).forEach((saat, i) => {
        const x = { gun: r.gun, kortId: r.kortId, kortAd: r.kortAd, saat, tur: r.ders ? "ders" : "kiralama", tutar: r.ucretler?.[i] ?? r.tutar / suresi(r) };
        if (icinde(x)) dolu2.set(anahtar2(x), x);
      });
    }
    const yerler2 = new Map([...dolu2].map(([a, x]) => [a, x]));
    for (let gun = kayitGunu && kayitGunu > ilk ? kayitGunu : ilk; gun <= son; gun = gunEkle(gun, 1)) {
      for (const k of tesis.kortlar) for (let saat = tesis.acilis; saat < tesis.kapanis; saat++) {
        const x = { gun, kortId: k.id, saat };
        if (sayilir(gun, saat) && !kapali.has(anahtar2(x))) yerler2.set(anahtar2(x), x);
      }
    }
    return { dolu: dolu2, yerler: yerler2 };
  }
  const { dolu, yerler } = topla2(bas, bit);
  const say2 = (uyar) => ({ dolu: [...dolu.values()].filter(uyar).length, kapasite: [...yerler.values()].filter(uyar).length });
  const doluListe = [...dolu.values()];
  const tutar = (l) => Math.round(l.reduce((n, x) => n + x.tutar, 0));
  const turSay = (tur) => doluListe.filter((x) => x.tur === tur).length;
  const kendi = rezervasyonlar.filter((r) => r.gun >= bas && r.gun <= bit && sayilir(r.gun, r.saat));
  const satilan = gelecek ? [] : paketler.filter((p) => p.kayit === "aktif" && p.satis !== void 0 && p.satis >= bas && p.satis <= bit);
  const kaldirilan = new Map(doluListe.filter((x) => !tesis.kortlar.some((k) => k.id === x.kortId)).map((x) => [x.kortId, x.kortAd ?? "Kaldırılan kort"]));
  const onceki = oncekiBas && !(kayitGunu && kayitGunu > oncekiBas) ? topla2(oncekiBas, gunEkle(bas, -1)) : null;
  return {
    bas,
    bit,
    toplam: { dolu: dolu.size, kapasite: yerler.size },
    onceki: onceki && { dolu: onceki.dolu.size, kapasite: onceki.yerler.size },
    kullanim: { kiralama: turSay("kiralama"), ders: turSay("ders"), turnuva: turSay("turnuva") },
    rezervasyon: kendi.filter((r) => r.kayit === "onayli" && !r.ders).length,
    iptal: kendi.filter((r) => r.kayit === "iptal").length,
    yanitsiz: kendi.filter((r) => durumu(r, ms) === "suresi-doldu").length,
    kortTutari: tutar(doluListe),
    paketTutari: satilan.reduce((n, p) => n + p.fiyat, 0),
    paketAdet: satilan.length,
    odenmeyen: paketler.filter((p) => p.kayit === "aktif" && p.odeme === null).reduce((n, p) => n + p.fiyat, 0),
    saatler: [...new Set([...yerler.values()].map((x) => x.saat))].sort((a, b) => a - b).map((saat) => ({ saat, ...say2((x) => x.saat === saat) })),
    gunler: Array.from({ length: 7 }, (_, i) => say2((x) => ((/* @__PURE__ */ new Date(`${x.gun}T00:00:00Z`)).getUTCDay() + 6) % 7 === i)),
    kortlar: [...tesis.kortlar, ...[...kaldirilan].map(([id, ad]) => ({ id, ad }))].map(({ id, ad }) => ({ id, ad, ...say2((x) => x.kortId === id), tutar: tutar(doluListe.filter((x) => x.kortId === id)) }))
  };
}

// src/rezervasyon/cekirdek.ts
function doluluk(kayitlar, kapatmalar, ms, sonuc = {}) {
  for (const r of kayitlar) if (acik(r, ms)) (sonuc[r.kortId] ??= []).push(...saatleri(r));
  for (const k of kapatmalar) for (const kortId of k.kortIdler) for (let x = k.bas; x < k.bit; x++) (sonuc[kortId] ??= []).push(x);
  return sonuc;
}
function rezervasyonCekirdegi(v) {
  const { simdi, turnuva } = v;
  const dolu = () => new RezervasyonHatasi("dolu", "Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.");
  async function ekle(tesis, kort, kisi, { gun, saat, sure = 1 }, ek2) {
    const ucretler = saatUcretleri(tesis, kort, saat, sure);
    const kod = await v.kodUret(tesis.id);
    return v.ekle((id) => ({
      id,
      telefon: kisi.telefon,
      ad: kisi.ad,
      tesisId: tesis.id,
      tesisAd: tesis.ad,
      semt: tesis.semt,
      kortId: kort.id,
      kortAd: kort.ad,
      zemin: kort.zemin,
      kapali: kort.kapali,
      gun,
      saat,
      sure,
      ...ek2.ders ? { tutar: 0 } : { tutar: topla(ucretler), ucretler },
      kod,
      ...ek2
    }));
  }
  async function iptalEt(r, iptalEden) {
    const sonuc = !r ? "kapali" : iptalEden === "musteri" ? musteriIptali(r, simdi()) : iptalEdilebilir(r, simdi()) ? "serbest" : "kapali";
    if (!r || sonuc === "kapali") {
      throw new RezervasyonHatasi(
        "degistirilemez",
        iptalEden === "musteri" ? "Bu rezervasyon artık iptal edilememektedir. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz." : "Bu rezervasyon artık iptal edilememektedir."
      );
    }
    const yeni = { ...r, kayit: "iptal", iptalEden, ...r.ders && sonuc === "ders-duser" ? { ders: { ...r.ders, gecIptal: true } } : {} };
    await v.yaz(yeni, r);
    return yeni;
  }
  async function kortDenetle(kisi, secim) {
    const { tesisId, kortId, gun, saat, sure = 1 } = secim;
    const [tesis, doluSaatler, kisininkiler] = await Promise.all([v.tesis(tesisId), v.doluSaatler(tesisId, gun), v.kisinin(kisi.telefon)]);
    const kort = tesis?.kortlar.find((k) => k.id === kortId);
    const ms = simdi();
    if (tesis?.yayinda === false) throw new RezervasyonHatasi("gecersiz", "Bu tesis şu anda rezervasyon almamaktadır.");
    if (!tesis || !kort || !aralikUygun(secim, bosSaatler(tesis, kortId, gun, doluSaatler, ms))) throw dolu();
    if (sure < tesis.enAzSure) throw new RezervasyonHatasi("gecersiz", `Bu tesiste en az ${tesis.enAzSure} saat kiralama yapılabilir.`);
    if (kisininkiler.filter((r) => r.tesisId === tesisId && r.kaynak === "uygulama" && !r.ders && acik(r, ms)).length >= tesis.acikSinir) {
      throw new RezervasyonHatasi("sinir", `Aynı tesiste en fazla ${tesis.acikSinir} açık rezervasyonunuz bulunabilir. Yeni rezervasyon için mevcut rezervasyonlarınızdan birini iptal edebilirsiniz.`);
    }
    const kalan = tesis.gunlukSinir - ayrilanSaat(kisininkiler, tesisId, gun, ms);
    if (sure > kalan) {
      throw new RezervasyonHatasi("sinir", `Bu tesiste aynı gün için en fazla ${tesis.gunlukSinir} saat ayırabilirsiniz.${kalan > 0 ? ` Seçtiğiniz gün için kalan süreniz ${kalan} saattir.` : ""}`);
    }
    const tutar = topla(saatUcretleri(tesis, kort, saat, sure));
    if (secim.tutar !== void 0 && secim.tutar !== tutar) throw new RezervasyonHatasi("ucret-degisti", `Tesis ücretini güncellemiştir. Yeni ücret ${tl(tutar)}. Onaylıyorsanız işleme devam ediniz.`);
    return { tesis, kort, tutar };
  }
  async function kortAyir(kisi, secim) {
    const { tesis, kort } = await kortDenetle(kisi, secim);
    const { gun, saat, sure = 1 } = secim;
    const ms = simdi();
    const onay = onayBekler(tesis, gun, saat, ms, sure);
    return ekle(tesis, kort, kisi, secim, { kaynak: "uygulama", kayit: onay ? "bekliyor" : "onayli", sonYanit: onay ? sonYanitMs(tesis, gun, saat, ms) : null, iptalSaat: tesis.iptalSaat });
  }
  const oyuncununki = async (telefon, id) => {
    const r = await v.oku(id);
    return r?.telefon === telefon ? r : null;
  };
  const tesisinki = async (tesisId, id) => {
    const r = await v.oku(id);
    return r?.tesisId === tesisId ? r : null;
  };
  async function planla({ tesisId, gun, bas, bit, kortIdler, neden }) {
    const [tesis, doluSaatler, kayitlar] = await Promise.all([v.tesis(tesisId), v.doluSaatler(tesisId, gun), v.tesisin(tesisId, gun)]);
    const ms = simdi();
    if (!tesis || kortIdler.length === 0 || bas >= bit || bas < 0 || bit > 24 || ms >= baslangicMs(gun, bas)) {
      throw new RezervasyonHatasi("gecersiz", "Kapatılacak kortları ve başlamamış bir saat aralığını seçiniz.");
    }
    const alinmis = new Set(Object.entries(doluSaatler).flatMap(([k, saatler]) => saatler.map((x) => `${k}|${x}`)));
    const hedefler = tesis.kortlar.filter((k) => !kortIdler.includes(k.id) && (neden !== "yagmur" || k.kapali));
    const yeniKort = (saatler) => {
      const kort = hedefler.find((k) => saatler.every((x) => !alinmis.has(`${k.id}|${x}`)));
      if (kort) for (const x of saatler) alinmis.add(`${kort.id}|${x}`);
      return kort ? { id: kort.id, ad: kort.ad } : null;
    };
    const rezervasyonlar = kayitlar.filter((r) => r.tesisId === tesisId && r.gun === gun && kortIdler.includes(r.kortId) && r.saat < bit && bitisi(r) > bas && acik(r, ms)).sort((a, b) => a.saat - b.saat || a.id.localeCompare(b.id, "tr", { numeric: true })).map((r) => {
      const kisalir = ms >= baslangicMs(gun, r.saat);
      return { id: r.id, ad: r.ad, saat: r.saat, bit: bitisi(r), kortAd: r.kortAd, ders: Boolean(r.ders), kisalir, yeniKort: kisalir ? null : yeniKort(saatleri(r)) };
    });
    const maclar = (await turnuva?.etkilenen(tesisId, gun, kortIdler, bas, bit) ?? []).map((m) => ({ id: m.id, ad: m.ad, saat: m.saatler[0], bit: m.saatler.at(-1) + 1, kortAd: m.kortAd, ders: false, kisalir: false, turnuva: true, yeniKort: m.basladi ? null : yeniKort(m.saatler) }));
    return [...rezervasyonlar, ...maclar];
  }
  async function uydurulanlar(tesis, kendi, maclar, bas, bit) {
    const gunler = [];
    for (let g = bas; g <= bit; g = gunEkle(g, 1)) gunler.push(g);
    const alinmis = /* @__PURE__ */ new Set([...kendi.filter((r) => r.kayit === "onayli" || r.kayit === "bekliyor").flatMap((r) => saatleri(r).map((x) => `${r.gun}|${r.kortId}|${x}`)), ...maclar.map((m) => `${m.gun}|${m.kortId}|${m.saat}`)]);
    return (await Promise.all(gunler.map(async (gun) => {
      const [doluSaatler, kapali] = await Promise.all([v.doluSaatler(tesis.id, gun), v.kapatmalar.gunun(tesis.id, gun)]);
      return tesis.kortlar.flatMap((k) => [...new Set(doluSaatler[k.id] ?? [])].filter((saat) => !alinmis.has(`${gun}|${k.id}|${saat}`) && !kapali.some((x) => x.kortIdler.includes(k.id) && saat >= x.bas && saat < x.bit)).map((saat) => ({ id: `ornek-${gun}-${k.id}-${saat}`, telefon: "", ad: "", kaynak: "uygulama", tesisId: tesis.id, tesisAd: tesis.ad, semt: tesis.semt, kortId: k.id, kortAd: k.ad, zemin: k.zemin, kapali: k.kapali, gun, saat, tutar: fiyat(tesis, k, saat), kayit: "onayli", sonYanit: null, kod: "" })));
    }))).flat();
  }
  const oyuncu = {
    olustur: (kisi, secim) => v.sirayla(secim.tesisId, () => kortAyir(kisi, secim)),
    listele: v.kisinin,
    getir: oyuncununki,
    iptal: async (telefon, id) => {
      const tesisId = (await oyuncununki(telefon, id))?.tesisId ?? "";
      return v.sirayla(tesisId, async () => iptalEt(await oyuncununki(telefon, id), "musteri"));
    }
  };
  const panel = {
    async takvim(tesisId, gun) {
      const ms = simdi();
      const kendi = (await v.tesisin(tesisId, gun)).filter((r) => r.gun === gun).flatMap((r) => saatleri(r).map((saat) => ({ id: r.id, kortId: r.kortId, saat, ad: r.ad, durum: durumu(r, ms), kaynak: r.kaynak, ders: Boolean(r.ders), tasindi: Boolean(r.tasima) }))).filter((k) => k.durum === "bekliyor" || k.durum === "onayli" || k.durum === "tamamlandi");
      const maclar = (await turnuva?.takvim(tesisId, gun) ?? []).map((m) => ({ id: null, kortId: m.kortId, saat: m.saat, ad: m.ad, durum: m.bitti || ms >= baslangicMs(gun, m.saat + 1) ? "tamamlandi" : "onayli", kaynak: "uygulama", turnuvaMac: m.macId }));
      const { uydurmaAd } = v;
      if (!uydurmaAd) return [...kendi, ...maclar];
      const alinmis = new Set([...kendi, ...maclar].map((k) => `${k.kortId}|${k.saat}`));
      for (const k of await v.kapatmalar.gunun(tesisId, gun)) for (const kortId of k.kortIdler) for (let x = k.bas; x < k.bit; x++) alinmis.add(`${kortId}|${x}`);
      const ornek = Object.entries(await v.doluSaatler(tesisId, gun)).flatMap(
        ([kortId, saatler]) => saatler.filter((saat) => !alinmis.has(`${kortId}|${saat}`)).map((saat) => ({
          id: null,
          kortId,
          saat,
          ad: uydurmaAd(kortId, gun, saat),
          kaynak: "uygulama",
          durum: ms >= baslangicMs(gun, saat + 1) ? "tamamlandi" : "onayli"
        }))
      );
      return [...kendi, ...maclar, ...ornek];
    },
    async ozet(tesisId, donem) {
      const ms = simdi();
      const { bas, bit, oncekiBas } = donemGunleri(donem, ms);
      const ilk = oncekiBas ?? bas;
      const [tesis, rezervasyonlar, kapatmalar, maclar, paketler, kayitGunu] = await Promise.all([
        v.tesis(tesisId),
        v.ozet.rezervasyonlar(tesisId, ilk, bit),
        v.ozet.kapatmalar(tesisId, ilk, bit),
        turnuva?.araliktaki(tesisId, ilk, bit) ?? [],
        v.ozet.paketler(tesisId),
        v.ozet.kayitGunu(tesisId)
      ]);
      if (!tesis) throw new RezervasyonHatasi("gecersiz", "Tesis bulunamadı.");
      return ozetHesapla({ tesis, rezervasyonlar: v.uydurmaAd ? [...rezervasyonlar, ...await uydurulanlar(tesis, rezervasyonlar, maclar, ilk, bit)] : rezervasyonlar, kapatmalar, maclar, paketler, kayitGunu }, donem, ms);
    },
    talepler: async (tesisId) => (await v.tesisin(tesisId)).filter((r) => durumu(r, simdi()) === "bekliyor").sort((a, b) => (a.sonYanit ?? 0) - (b.sonYanit ?? 0)),
    getir: tesisinki,
    yanitla: (tesisId, id, yanit) => v.sirayla(tesisId, async () => {
      const r = await tesisinki(tesisId, id);
      if (!r || durumu(r, simdi()) !== "bekliyor") {
        throw new RezervasyonHatasi("degistirilemez", "Bu talep geri çekilmiş veya yanıt süresi dolmuştur.");
      }
      await v.yaz({ ...r, kayit: yanit }, r);
    }),
    // Tesisin kendi kaydı onay ve kişi sınırına takılmaz; başlamış saate de kayıt açılabilir.
    kaydet: (kisi, secim) => v.sirayla(secim.tesisId, async () => {
      const { tesisId, kortId, gun } = secim;
      const [tesis, doluSaatler] = await Promise.all([v.tesis(tesisId), v.doluSaatler(tesisId, gun)]);
      const kort = tesis?.kortlar.find((k) => k.id === kortId);
      if (!tesis || !kort || !aralikUygun(secim, kayitSaatleri(tesis, kortId, gun, doluSaatler, simdi()))) throw dolu();
      return ekle(tesis, kort, kisi, secim, { kaynak: "telefon", kayit: "onayli", sonYanit: null, iptalSaat: tesis.iptalSaat });
    }),
    iptal: (tesisId, id) => v.sirayla(tesisId, async () => void await iptalEt(await tesisinki(tesisId, id), "tesis")),
    kapatmalar: v.kapatmalar.gunun,
    kapatmaPlani: planla,
    async saatDisi(tesisId, acilis, kapanis) {
      const [tesis, kayitlar, maclar] = await Promise.all([v.tesis(tesisId), v.tesisin(tesisId), turnuva?.yaklasan(tesisId)]);
      if (!tesis) return [];
      const disinda = (x, bas, bit) => x.saat < bas || bitisi(x) > bit;
      return [...kayitlar.filter((r) => acik(r, simdi())), ...maclar ?? []].filter((x) => disinda(x, acilis, kapanis) && !disinda(x, tesis.acilis, tesis.kapanis)).map((x) => ({ ad: x.ad, kortAd: x.kortAd, gun: x.gun, saat: x.saat, sure: suresi(x) })).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat));
    },
    kapat: (istek, gorulen) => v.sirayla(istek.tesisId, async () => {
      const plan = await planla(istek);
      if (JSON.stringify(plan) !== JSON.stringify(gorulen)) {
        throw new RezervasyonHatasi("plan-degisti", "Etkilenen rezervasyonlar değişmiştir. Lütfen güncel listeyi kontrol ederek yeniden onaylayınız.");
      }
      const [tesis, onceki] = await Promise.all([v.tesis(istek.tesisId), v.kapatmalar.gunun(istek.tesisId, istek.gun)]);
      const yeniler = kapatmaAraliklari(istek, onceki);
      if (yeniler.length === 0) throw new RezervasyonHatasi("gecersiz", "Seçtiğiniz kortlar bu saatlerde zaten kapalıdır.");
      for (const satir of plan) {
        if (satir.turnuva) {
          await turnuva?.kortDegistir(satir.id, satir.yeniKort, istek.neden);
          continue;
        }
        const r = await v.oku(satir.id);
        const kort = tesis?.kortlar.find((k) => k.id === satir.yeniKort?.id);
        if (!r) continue;
        const { ucretler } = r;
        await v.yaz(
          satir.kisalir ? { ...r, sure: istek.bas - r.saat, kisaltma: { eskiBitis: bitisi(r), neden: istek.neden }, ...ucretler ? { ucretler: ucretler.slice(0, istek.bas - r.saat), tutar: topla(ucretler.slice(0, istek.bas - r.saat)) } : {} } : kort ? { ...r, kortId: kort.id, kortAd: kort.ad, zemin: kort.zemin, kapali: kort.kapali, tasima: { eskiKortAd: r.kortAd, neden: istek.neden } } : { ...r, kayit: "iptal", iptalEden: "tesis", iptalNedeni: istek.neden },
          r
        );
      }
      for (const y of yeniler) await v.kapatmalar.ekle((id) => ({ id, ...istek, ...y }));
    }),
    kortAc: (tesisId, id) => v.sirayla(tesisId, async () => {
      const k = await v.kapatmalar.oku(id);
      if (k?.tesisId === tesisId) await v.kapatmalar.yaz({ ...k, acildi: true });
    })
  };
  return {
    oyuncu,
    panel,
    kortDenetle,
    kortAyir,
    ekle,
    /** Tesisin yeni ayarlarını denetler; kaydedilecek tesisi döner. Sıradaki bir işin içinden çağrılır. */
    async ayarDenetle(tesisId, degisen) {
      const tesis = await v.tesis(tesisId);
      if (!tesis) throw new RezervasyonHatasi("gecersiz", "Tesis bulunamadı.");
      const yeni = { ...tesis, ...degisen };
      const sorun = ayarHatasi(yeni);
      if (sorun) throw new RezervasyonHatasi("gecersiz", sorun);
      const kortVar = new Set(yeni.kortlar.map((k) => k.id));
      const engel = (await v.tesisin(tesisId)).find((r) => !kortVar.has(r.kortId) && acik(r, simdi()));
      if (engel) throw new RezervasyonHatasi("gecersiz", `${engel.kortAd} için yaklaşan rezervasyon bulunduğundan bu kort kaldırılamaz.`);
      const macKortu = await turnuva?.bekleyenMacKortu(tesisId, kortVar);
      if (macKortu) throw new RezervasyonHatasi("gecersiz", `${macKortu} için yaklaşan turnuva maçı bulunduğundan bu kort kaldırılamaz.`);
      return yeni;
    },
    async doluSaatler(tesisId, gun) {
      const [maclar, kayitlar, kapatmalar] = await Promise.all([turnuva?.doluSaatler(tesisId, gun), v.tesisin(tesisId, gun), v.kapatmalar.gunun(tesisId, gun)]);
      return doluluk(kayitlar.filter((r) => r.gun === gun), kapatmalar, simdi(), maclar);
    }
  };
}

// src/tesis/varsayilan.ts
var ORTAK = { yanitDakika: 30, acikSinir: 2, enAzSure: 1, gunlukSinir: 3, iptalSaat: 0, dersIptalSaat: 6, paketGun: 90 };

// src/yonetim/kurallar.ts
var NEDEN_SINIRI = 300;

// src/davet/kurallar.ts
var EN_COK_DAVETLI = 3;

// src/davet/ornekServis.ts
var anahtar = (rezId) => `davet_${rezId}`;
var hata = (metin) => new RezervasyonHatasi("degistirilemez", metin);
var davetliler = (depo) => async (rezId) => JSON.parse(await depo.oku(anahtar(rezId)) ?? "null")?.oyuncular ?? [];
function ornekDavet({ depo, simdi, rastgele, sirayla, rezler }) {
  const oku = async (rezId) => JSON.parse(await depo.oku(anahtar(rezId)) ?? "null");
  const yaz = (rezId, d) => depo.yaz(anahtar(rezId), JSON.stringify(d));
  const bul = async (ipucu) => (await Promise.all((await rezler.hepsi(ipucu)).map(async (r) => ({ r, d: await oku(r.id) })))).filter((x) => x.d !== null);
  const gorunen = ({ telefon: _telefon, kod, tutar: _tutar, ucretler: _ucretler, ...r }, d, kabul) => ({
    ...r,
    davetli: true,
    girisKodu: kabul && r.kayit === "onayli" ? kod : null,
    oyuncular: d.oyuncular.map((o) => o.ad)
  });
  const yeniKod = async () => {
    let no = Math.floor(rastgele() * 1e6);
    const kod = () => String(no % 1e6).padStart(6, "0");
    while ((await bul({ kod: kod() })).some((x) => x.d.kod === kod())) no += 1;
    return kod();
  };
  const sahibininki = async (telefon, rezId) => {
    const r = await rezler.oku(rezId);
    if (!r || r.telefon !== telefon) throw hata("Bu işlemi yalnızca rezervasyonun sahibi yapabilir.");
    if (r.ders) throw hata("Özel derslere oyuncu davet edilemez.");
    if (!acik(r, simdi())) throw hata("Bu rezervasyon için oyuncu işlemi artık yapılamaz.");
    return r;
  };
  const kodla = async (kod) => {
    const x = (await bul({ kod })).find((y) => y.d.kod === kod && acik(y.r, simdi()));
    if (!x) throw new RezervasyonHatasi("gecersiz", "Bu koda ait geçerli bir davet bulunamadı. Lütfen kodu kontrol ediniz.");
    return x;
  };
  return {
    rakipEkle: async (rezId, { telefon, ad }) => yaz(rezId, { kod: await yeniKod(), oyuncular: [{ no: 1, telefon, ad }] }),
    async durum(telefon, rezId) {
      const r = await rezler.oku(rezId);
      if (!r || r.telefon !== telefon || r.ders) return null;
      const d = await oku(rezId);
      return { kod: d?.kod ?? null, oyuncular: (d?.oyuncular ?? []).map(({ no, ad }) => ({ no, ad })) };
    },
    olustur: (telefon, rezId) => sirayla(async () => {
      await sahibininki(telefon, rezId);
      const d = await oku(rezId) ?? { kod: await yeniKod(), oyuncular: [] };
      await yaz(rezId, d);
      return d.kod;
    }),
    cikar: (telefon, rezId, no) => sirayla(async () => {
      await sahibininki(telefon, rezId);
      const d = await oku(rezId);
      if (d?.oyuncular.some((o) => o.no === no)) await yaz(rezId, { kod: await yeniKod(), oyuncular: d.oyuncular.filter((o) => o.no !== no) });
    }),
    async bul(kod) {
      const { r, d } = await kodla(kod);
      return gorunen(r, d, false);
    },
    kabulEt: ({ telefon, ad }, kod) => sirayla(async () => {
      const { r, d } = await kodla(kod);
      if (r.telefon === telefon) throw hata("Bu rezervasyon size aittir. Kodu davet etmek istediğiniz kişiyle paylaşabilirsiniz.");
      if (!d.oyuncular.some((o) => o.telefon === telefon)) {
        if (d.oyuncular.length >= EN_COK_DAVETLI) throw new RezervasyonHatasi("sinir", "Bu rezervasyon için oyuncu sınırına ulaşılmıştır.");
        await yaz(r.id, { ...d, oyuncular: [...d.oyuncular, { no: Math.max(0, ...d.oyuncular.map((o) => o.no)) + 1, telefon, ad }] });
      }
      return r.id;
    }),
    ayril: (telefon, rezId) => sirayla(async () => {
      const [r, d] = await Promise.all([rezler.oku(rezId), oku(rezId)]);
      if (!r || !d || !acik(r, simdi())) throw hata("Bu rezervasyondan artık ayrılamazsınız.");
      await yaz(rezId, { ...d, oyuncular: d.oyuncular.filter((o) => o.telefon !== telefon) });
    }),
    listele: async (telefon) => (await bul({ kisi: telefon })).filter(({ d }) => d.oyuncular.some((o) => o.telefon === telefon)).map(({ r, d }) => gorunen(r, d, true)),
    async getir(telefon, rezId) {
      const [r, d] = await Promise.all([rezler.oku(rezId), oku(rezId)]);
      return r && d?.oyuncular.some((o) => o.telefon === telefon) ? gorunen(r, d, true) : null;
    }
  };
}

// src/ders/kurallar.ts
var NOT_SINIRI = 500;
var dersDustu = (r) => Boolean(r.ders && !r.ders.iade && (r.ders.katilim || r.ders.gecIptal));
var katilimBekler = (r, ms) => Boolean(r.ders && !r.ders.katilim && r.kayit === "onayli" && ms >= baslangicMs(r.gun, r.saat));
function say(p, dersler) {
  const kendi = dersler.filter((r) => r.ders?.paketId === p.id);
  const kullanilan = kendi.filter(dersDustu).length;
  const ayrilan = kendi.filter((r) => r.kayit === "onayli" && !r.ders?.katilim).length;
  const kalan = p.ders - kullanilan;
  return { kullanilan, ayrilan, kalan, bos: Math.max(0, kalan - ayrilan) };
}
function paketDurumu({ paket, sayim }, ms) {
  if (paket.kayit !== "aktif") return paket.kayit;
  if (sayim.kalan === 0) return "tamamlandi";
  return paket.sonGun !== null && trSimdi(ms).gun > paket.sonGun ? "suresi-doldu" : "aktif";
}

// src/mac/kurallar.ts
var FORMATLAR = [
  { deger: "dokuz", ad: "9'luk set", not: "9 oyuna 2 farkla ulaşan kazanır. 8-8'de tie-break oynanır." },
  { deger: "kisa", ad: "Kısa set", not: "4 oyuna 2 farkla ulaşan kazanır. 4-4'te tie-break oynanır." },
  { deger: "tek-set", ad: "Tek set", not: "6 oyuna 2 farkla ulaşan kazanır. 6-6'da tie-break oynanır." },
  { deger: "uc-set", ad: "2 set", not: "İki set kazanan maçı kazanır. Setlerde 1-1 eşitlikte üçüncü set oynanır." },
  { deger: "serbest", ad: "Serbest", not: "Oyunlar siz maçı bitirene kadar sayılır." }
];
var formatAdi = (f) => FORMATLAR.find((x) => x.deger === f).ad;
var KURAL = {
  kisa: { hedef: 4, esit: 4, set: 1 },
  dokuz: { hedef: 9, esit: 8, set: 1 },
  "tek-set": { hedef: 6, esit: 6, set: 1 },
  "uc-set": { hedef: 6, esit: 6, set: 2 },
  serbest: { hedef: Infinity, esit: Infinity, set: 1 }
};
function skorHesapla(format, ilkServis, sayilar) {
  const { hedef, esit, set } = KURAL[format];
  const setler = [];
  const alinan = [0, 0];
  let oyun = [0, 0];
  let puan = [0, 0];
  let oynanan = 0;
  let kazanan = null;
  const esitlik = () => oyun[0] === esit && oyun[1] === esit;
  for (const c of sayilar) {
    if (kazanan !== null) break;
    const t2 = c === "0" ? 0 : 1;
    const d = 1 - t2;
    const tb = esitlik();
    puan[t2] += 1;
    if (puan[t2] < (tb ? 7 : 4) || puan[t2] - puan[d] < 2) continue;
    oyun[t2] += 1;
    oynanan += 1;
    puan = [0, 0];
    if (!tb && (oyun[t2] < hedef || oyun[t2] - oyun[d] < 2)) continue;
    setler.push(oyun);
    oyun = [0, 0];
    alinan[t2] += 1;
    if (alinan[t2] === set) kazanan = t2;
  }
  const tiebreak = esitlik();
  const degisim = oynanan + (tiebreak ? Math.floor((puan[0] + puan[1] + 1) / 2) : 0);
  const yaz = (t2) => {
    if (tiebreak) return String(puan[t2]);
    if (puan[0] >= 3 && puan[1] >= 3) return puan[t2] > puan[1 - t2] ? "Av." : "40";
    return ["0", "15", "30", "40"][puan[t2]];
  };
  return { setler, oyun, puan: [yaz(0), yaz(1)], tiebreak, servis: (ilkServis + degisim) % 2, kazanan };
}
var acikSetler = ({ setler, oyun, kazanan }) => kazanan === null && (oyun[0] + oyun[1] > 0 || setler.length === 0) ? [...setler, oyun] : setler;
function skorYazisi(skor) {
  return acikSetler(skor).map(([a, b]) => `${a}-${b}`).join(", ");
}
var UNUTULAN_MS = 3 * 36e5;
var SERBEST_MS = 3 * 36e5;
var YER_YOK = "Yer belirtilmedi";
var macSaati = (m) => m.basladi === void 0 ? saatYaz(m.yer.saat) : saatDakika(m.basladi);
var sureBasi = (m) => Math.max(m.sureSonu, m.acildi ?? 0);
function macDurumu(m, ms) {
  if (skorHesapla(m.format, m.ilkServis, m.sayilar).kazanan !== null) return "tamamlandi";
  return m.bitirildi || ms >= sureBasi(m) + UNUTULAN_MS ? "bitirildi" : "devam";
}
var ONAY_SURESI_SAAT = 48;
function sonucDurumu(m, ms) {
  if (m.sayilar === "" || macDurumu(m, ms) === "devam") return null;
  return m.sonuc ?? (ms < sureBasi(m) + ONAY_SURESI_SAAT * 36e5 ? "bekliyor" : "onaysiz");
}
var macBaslatilabilir = (r, ms) => !r.ders && r.kayit === "onayli" && ms >= baslangicMs(r.gun, r.saat) && ms < baslangicMs(r.gun, bitisi(r));
var SURE_UYARISI_MS = 10 * 6e4;

// src/rezervasyon/koleksiyon.ts
function koleksiyon(depo, ad) {
  if (depo.koleksiyon) return depo.koleksiyon(ad);
  const DIZIN = `${ad}_dizin`;
  const dizin = async () => JSON.parse(await depo.oku(DIZIN) ?? "[]");
  const oku = async (id) => {
    const kayit = await depo.oku(`${ad}_${id}`);
    return kayit ? JSON.parse(kayit) : null;
  };
  const yaz = (k) => depo.yaz(`${ad}_${k.id}`, JSON.stringify(k));
  return {
    oku,
    yaz,
    hepsi: async () => (await Promise.all((await dizin()).map(oku))).filter((k) => k !== null),
    async ekle(kur) {
      const idler = await dizin();
      const k = kur(String(idler.length + 1));
      await yaz(k);
      await depo.yaz(DIZIN, JSON.stringify([...idler, k.id]));
      return k;
    },
    // Numara dizinde kalır; silinen kaydın numarası yeniden kullanılmaz.
    sil: (id) => depo.yaz(`${ad}_${id}`, "null")
  };
}

// src/rakip/kurallar.ts
var SEVIYELER = [
  { deger: 1, ad: "Başlangıç", not: "Temel vuruşları ve kuralları öğreniyorum" },
  { deger: 2, ad: "Gelişen", not: "Sayı oynayabiliyorum" },
  { deger: 3, ad: "Orta", not: "Düzenli olarak maç yapıyorum" },
  { deger: 4, ad: "İleri", not: "Turnuva düzeyinde oynuyorum" },
  { deger: 5, ad: "Lisanslı", not: "Lisanslıyım veya lisanslı oynadım" }
];
var seviyeAdi = (s) => SEVIYELER[s - 1].ad;
var profilAcik = (p) => p.gorunur && p.yonetim?.tur !== "kapali";
var EN_UZUN_TANITIM = 160;
var EN_UZUN_MESAJ = 120;
var profilIli = (p) => p.sehir ?? "İstanbul";
function profilHatasi(p) {
  if (!SEVIYELER.some((s) => s.deger === p.seviye)) return "Oyun seviyenizi seçiniz.";
  if (!ilBul(profilIli(p))) return "Lütfen geçerli bir il adı giriniz.";
  if (p.semtler.length === 0) return "Oynayabileceğiniz en az bir ilçe seçiniz.";
  if (p.vakitler.length === 0) return "Uygun olduğunuz en az bir zaman seçiniz.";
  if (p.tanitim.trim().length > EN_UZUN_TANITIM) return `Tanıtım yazısı en fazla ${EN_UZUN_TANITIM} karakter olabilir.`;
  return null;
}
function kisaAd(ad) {
  const k = ad.trim().split(/\s+/);
  return k.length < 2 ? ad : `${k.slice(0, -1).join(" ")} ${k.at(-1)[0].toLocaleUpperCase("tr")}.`;
}
var SAAT_MS2 = 36e5;
var EN_ERKEN_SAAT = 3;
var SON_YANIT_SAAT = 2;
var YANIT_SURESI_SAAT = 24;
var EN_COK_TEKLIF = 3;
var teklifSonu = (gun, saat, ms) => Math.min(ms + YANIT_SURESI_SAAT * SAAT_MS2, baslangicMs(gun, saat) - SON_YANIT_SAAT * SAAT_MS2);
var teklifEdilebilir = (gun, saat, ms) => ms <= baslangicMs(gun, saat) - EN_ERKEN_SAAT * SAAT_MS2;
var teklifDurumu = (t2, ms) => t2.durum === "bekliyor" && ms >= t2.sonYanit ? "suresi-doldu" : t2.durum;
var GIDEN = "Rakibiniz teklifi kabul etmiştir; ancak";
var DOLU_METNI = {
  dolu: { gelen: "Teklif edilen saat, siz kabul etmeden önce dolmuştur.", giden: `${GIDEN} seçilen saat bu sırada dolmuştur.`, bildirim: "Seçilen saat bu sırada dolmuştur." },
  sinir: { gelen: "Rakibiniz bu tesisteki rezervasyon sınırına ulaşmıştır.", giden: `${GIDEN} bu tesisteki rezervasyon sınırınıza ulaştığınız için kort ayrılamamıştır.`, bildirim: "Bu tesisteki rezervasyon sınırınıza ulaşmış bulunmaktasınız." },
  ucret: { gelen: "Tesis, teklif gönderildikten sonra ücretini değiştirmiştir.", giden: `${GIDEN} tesis bu sırada ücretini değiştirmiştir.`, bildirim: "Tesis bu sırada ücretini değiştirmiştir." },
  kural: { gelen: "Tesisin rezervasyon koşulları, teklif gönderildikten sonra değişmiştir.", giden: `${GIDEN} tesisin rezervasyon koşulları bu sırada değişmiştir.`, bildirim: "Tesisin rezervasyon koşulları bu sırada değişmiştir." },
  cakisma: { gelen: "Rakibinizin aynı saatte başka bir kaydı bulunmaktadır.", giden: `${GIDEN} aynı saatte başka bir kaydınız bulunduğu için kort ayrılmamıştır.`, bildirim: "Aynı saatte başka bir kaydınız bulunmaktadır." }
};

// src/ders/saatler.ts
var HAFTA = [1, 2, 3, 4, 5, 6, 0];
var GUN_ADI = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
function saatHatasi(h) {
  const tam = (n) => Number.isInteger(n) && n >= 0 && n <= 24;
  if (h.length !== 7 || !h.every((a) => a === null || tam(a.bas) && tam(a.bit))) return "Çalışma saatleri geçersizdir.";
  const ters = HAFTA.find((g) => h[g] && h[g].bas >= h[g].bit);
  return ters === void 0 ? null : `${GUN_ADI[ters]} günü için bitiş saati başlangıç saatinden sonra olmalıdır.`;
}
function calisiyor(h, gun, saat) {
  if (!h) return true;
  const a = h[(/* @__PURE__ */ new Date(`${gun}T00:00:00Z`)).getUTCDay()];
  return Boolean(a && saat >= a.bas && saat < a.bit);
}

// src/turnuva/kurallar.ts
var SECENEK = {
  grup: [1, 2, 4, 8],
  grupKisi: [3, 4, 5],
  cikan: [1, 2],
  erteleme: [0, 1, 2, 3],
  ertelemeSaat: [2, 6, 12, 24, 48],
  varisDakika: [0, 5, 10, 15, 20, 30],
  beklemeDakika: [0, 5, 10, 15, 20, 30]
};
var EN_COK_GUN = 60;
var EN_COK_KATEGORI = 8;
var EK_KURAL_SINIRI = 450;
var kontenjan = (t2, k) => k.grup * t2.grupKisi;
var macSaati2 = (f) => f === "uc-set" ? 2 : 1;
function turnuvaDurumu(t2, ms, maclar = []) {
  const { gun } = trSimdi(ms);
  if (t2.iptal) return "iptal";
  if (gun <= t2.sonKayit && !t2.program) return "kayit";
  if (gun < t2.bas) return "hazirlik";
  return gun <= t2.bit || t2.program === "yayinda" && !oynandi(t2, maclar) ? "devam" : "bitti";
}
var oynandi = (t2, maclar) => maclar.every((m) => m.sonuc) && t2.kategoriler.every((k) => {
  const l = maclar.filter((m) => m.kategoriId === k.id);
  return l.length === 0 || l.some((m) => m.tur > 0);
});
var sonlandirilabilir = (t2, ms, maclar) => !t2.iptal && (t2.program !== "yayinda" || turnuvaDurumu(t2, ms, maclar) !== "bitti");
var TURNUVA_DURUM_ADI = { kayit: "Kayıtlar açık", hazirlik: "Kayıtlar kapandı", devam: "Devam ediyor", bitti: "Sona erdi", iptal: "İptal edildi" };
var baslamadi = (t2, ms) => ["kayit", "hazirlik"].includes(turnuvaDurumu(t2, ms));
var kayitlarAcik = (t2, ms) => !t2.program && !["bitti", "iptal"].includes(turnuvaDurumu(t2, ms));
var kategoriEtiketi = (ad) => ad.length <= 2 ? `${ad} kategorisi` : ad;
var tarihYaz = (t2) => t2.bas === t2.bit ? gunParcala(t2.bas).kisaTarih : `${gunParcala(t2.bas).kisaTarih} - ${gunParcala(t2.bit).kisaTarih}`;
var musait = (m, gun, saat) => !m.kapaliGunler.includes(gun) && calisiyor(m.hafta, gun, saat);
var turnuvaGunleri = (t2) => {
  const gunler = [];
  for (let g = t2.bas; g <= t2.bit && gunler.length <= EN_COK_GUN; g = gunEkle(g, 1)) gunler.push(g);
  return gunler;
};
function musaitSaat(t2, m) {
  return turnuvaGunleri(t2).reduce((n, g) => n + Array.from({ length: 24 }, (_, s) => s).filter((s) => musait(m, g, s)).length, 0);
}
function musaitlikHatasi(t2, m) {
  if (saatHatasi(m.hafta)) return saatHatasi(m.hafta);
  const enAz = t2.grupKisi - 1;
  return musaitSaat(t2, m) < enAz ? `Turnuva tarihlerinde en az ${enAz} uygun saat belirtilmelidir.` : null;
}
var etkin = (b) => b.durum === "bekliyor" || b.durum === "onayli" || b.durum === "yedek";
var tamsayi = (n, enAz, enCok) => Number.isInteger(n) && n >= enAz && n <= enCok;
function turnuvaHatasi(t2, ms, eski) {
  const bugun = trSimdi(ms).gun;
  if (t2.ad.trim().length < 3 || t2.ad.trim().length > 60) return "Turnuva adı 3 ile 60 karakter arasında olmalıdır.";
  if (t2.bit < t2.bas) return "Bitiş tarihi başlangıç tarihinden önce olamaz.";
  if (t2.bas <= bugun) return "Turnuva en erken yarın başlayabilir.";
  if (t2.bit > gunEkle(t2.bas, EN_COK_GUN - 1)) return `Turnuva en fazla ${EN_COK_GUN} gün sürebilir.`;
  if (t2.sonKayit >= t2.bas) return "Son kayıt günü, turnuvanın başlangıcından önce olmalıdır.";
  if (t2.sonKayit < bugun && t2.sonKayit !== eski?.sonKayit) return "Son kayıt günü geçmiş bir tarih olamaz.";
  if (t2.kategoriler.length === 0) return "En az bir kategori belirlenmelidir.";
  if (t2.kategoriler.length > EN_COK_KATEGORI) return `En fazla ${EN_COK_KATEGORI} kategori belirlenebilir.`;
  if (t2.kategoriler.some((k) => k.ad.trim() === "" || k.ad.length > 30)) return "Kategori adı 1 ile 30 karakter arasında olmalıdır.";
  if (new Set(t2.kategoriler.map((k) => k.ad.trim().toLocaleLowerCase("tr"))).size < t2.kategoriler.length) return "Aynı ada sahip birden fazla kategori belirlenemez.";
  if (!t2.kategoriler.every((k) => SECENEK.grup.includes(k.grup)) || !SECENEK.grupKisi.includes(t2.grupKisi) || !SECENEK.cikan.includes(t2.cikan)) return "Grup bilgileri geçersizdir.";
  if (t2.kategoriler.some((k) => k.grup * t2.cikan < 2)) return "Tek gruplu kategoride elemelere en az 2 oyuncu kalmalıdır.";
  if (![t2.grupErteleme, t2.elemeErteleme].every((n) => tamsayi(n, 0, 3)) || ![t2.ertelemeSaat, t2.varisDakika, t2.beklemeDakika].every((n) => tamsayi(n, 0, 60))) return "Erteleme ve geliş kuralları geçersizdir.";
  if (!tamsayi(t2.ucret, 0, 1e6)) return "Katılım ücreti geçerli bir tutar olmalıdır.";
  if (t2.ekKural.length > EK_KURAL_SINIRI) return `Ek kurallar en fazla ${EK_KURAL_SINIRI} karakter olabilir.`;
  return null;
}
var KILITLI = ["kategoriler", "grupKisi", "cikan", "grupBicimi", "elemeBicimi", "grupErteleme", "elemeErteleme", "ertelemeSaat", "varisDakika", "beklemeDakika", "ucret"];
var kilitliDegisti = (eski, yeni) => KILITLI.some((a) => JSON.stringify(eski[a]) !== JSON.stringify(yeni[a])) || Boolean(yeni.webde && !eski.webde);
function oyuncuHatasi(k) {
  if (!adGecerli(k.ad)) return "Oyuncunun adı ve soyadı birlikte belirtilmelidir.";
  return k.telefon === "" || telefonGecerli(k.telefon) ? null : "Geçerli bir cep telefonu numarası girilmelidir.";
}

// src/giris/hesap.ts
var SILINEN_AD = "Silinmiş hesap";
var hata2 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
function ornekHesap({ depo, simdi, sirayla, roller, oyuncu, ders, davet, rakip, turnuva, takip, dosyaSil }) {
  const rezler = koleksiyon(depo, "rez2");
  const paketler = koleksiyon(depo, "paket");
  const basvurular = koleksiyon(depo, "turnuvakayit");
  const maclar = koleksiyon(depo, "mac");
  const profiller = koleksiyon(depo, "profil");
  const teklifler = koleksiyon(depo, "teklif");
  const sikayetler = koleksiyon(depo, "sikayet");
  const json = async (anahtar2) => JSON.parse(await depo.oku(anahtar2) || "null");
  const yaz = (anahtar2, deger) => depo.yaz(anahtar2, JSON.stringify(deger));
  async function isle(telefon, yeni, hepsi) {
    const ms = simdi();
    const degis = (k) => k.telefon === telefon ? { ...k, ...yeni } : k;
    for (const r of await rezler.hepsi({ kisi: telefon })) {
      if (!hepsi && !acik(r, ms)) continue;
      if (r.telefon === telefon) await rezler.yaz({ ...r, ...yeni });
      if (hepsi && r.ders && r.telefon === telefon) await depo.yaz(`dersnotu_${r.id}`, "null");
      const d = await json(`davet_${r.id}`);
      if (d?.oyuncular.some((o) => o.telefon === telefon)) await yaz(`davet_${r.id}`, { ...d, oyuncular: d.oyuncular.map(degis) });
      const s = await json(`sirali_${r.id}`);
      if (s?.oyuncular.some((o) => o.telefon === telefon)) await yaz(`sirali_${r.id}`, { ...s, oyuncular: s.oyuncular.map(degis) });
    }
    for (const p of await paketler.hepsi({ kisi: telefon })) if (p.telefon === telefon && (hepsi || p.kayit === "aktif" || p.kayit === "talep")) await paketler.yaz({ ...p, ...yeni, ...hepsi && p.kayit === "aktif" ? { kayit: "iptal" } : {} });
    for (const b of await basvurular.hepsi({ kisi: telefon })) if (b.telefon === telefon && (hepsi || etkin(b))) await basvurular.yaz({ ...b, ...yeni });
    for (const t2 of await teklifler.hepsi({ kisi: telefon })) if ((t2.gonderen.telefon === telefon || t2.alan.telefon === telefon) && (hepsi || teklifDurumu(t2, ms) === "bekliyor")) await teklifler.yaz({ ...t2, gonderen: degis(t2.gonderen), alan: degis(t2.alan), ...hepsi ? { mesaj: "" } : {} });
    for (const s of await sikayetler.hepsi({ kisi: telefon })) if ((s.sikayetci.telefon === telefon || s.edilen.telefon === telefon) && (hepsi || !s.karar)) await sikayetler.yaz({ ...s, sikayetci: degis(s.sikayetci), edilen: degis(s.edilen), ...hepsi && s.edilen.telefon === telefon ? { tanitim: "" } : {} });
    for (const p of await profiller.hepsi({ kisi: telefon })) {
      if (p.telefon !== telefon) continue;
      if (!hepsi) await profiller.yaz({ ...p, ...yeni });
      else if (p.yonetim?.tur === "kapali") await profiller.yaz({ id: p.id, telefon, ad: yeni.ad, seviye: p.seviye, semtler: [], vakitler: [], tanitim: "", gorunur: false, yonetim: p.yonetim });
      else await profiller.sil(p.id);
    }
    if (!hepsi) return;
    const no = (t2) => t2 === telefon ? void 0 : t2;
    for (const m of await maclar.hepsi({ kisi: telefon })) {
      const katilan = await json(`mackatilan_${m.id}`) ?? [];
      if (katilan.some((k) => k.telefon === telefon)) await yaz(`mackatilan_${m.id}`, katilan.map(degis));
      const rakip2 = m.rakipTelefon === telefon || m.taraflar?.[1].telefon === telefon ? yeni.ad : m.rakip;
      await maclar.yaz({ ...m, sahip: degis(m.sahip), rakip: rakip2, ...m.rakipTelefon === telefon ? { rakipYazilan: void 0 } : {}, ...m.taraflar ? { taraflar: [degis(m.taraflar[0]), degis(m.taraflar[1])] } : {}, rakipTelefon: no(m.rakipTelefon) ?? void 0, yetkili: no(m.yetkili) ?? null, baslatan: no(m.baslatan) ?? void 0, ...m.yayin ? { yayin: m.yayin.filter((t2) => t2 !== telefon) } : {} });
    }
    const anilar = koleksiyon(depo, "ani");
    for (const a of await anilar.hepsi({ kisi: telefon })) {
      if (a.ceken.telefon !== telefon) continue;
      await anilar.sil(a.id);
      dosyaSil(a.dosya);
    }
    const takipler = koleksiyon(depo, "takip");
    for (const t2 of await takipler.hepsi({ kisi: telefon })) if (t2.telefon === telefon) await takipler.sil(t2.id);
    for (const g of ["o", "a"]) {
      const kutu = koleksiyon(depo, `bil_${g}_${telefon}`);
      for (const b of await kutu.hepsi()) await kutu.sil(b.id);
    }
    await depo.yaz(`bilayar_${telefon}`, "null");
  }
  return {
    adDegistir: (telefon, ad) => sirayla(async () => {
      if (!adGecerli(ad)) throw new RezervasyonHatasi("gecersiz", "Adınızı ve soyadınızı birlikte belirtiniz.");
      await isle(telefon, { telefon, ad: adSade(ad) }, false);
    }),
    async sil(telefon) {
      const rol = await roller(telefon);
      if (rol.tesisId) throw hata2("Tesis yetkilisi olarak tanımlısınız. Hesabınızın silinebilmesi için tesis yetkisinin platform yönetimi tarafından kaldırılması gerekmektedir.");
      if (rol.antrenor) throw hata2("Antrenörlük kaydınız kullanımda olduğu için hesabınız silinememektedir. Hesabınızı, tesisiniz ders paketlerinizi başka bir antrenöre aktarıp sizi listeden çıkardıktan sonra silebilirsiniz.");
      if (rol.yonetici) throw hata2("Platform yöneticisi hesabı uygulamadan silinemez.");
      const ms = simdi();
      const kayitlar = (await oyuncu.listele(telefon)).filter((r) => acik(r, ms));
      if (kayitlar.some((r) => musteriIptali(r, ms) === "kapali")) throw hata2("İptal süresi geçmiş bir rezervasyonunuz bulunmaktadır. Hesabınızı bu rezervasyon tamamlandıktan sonra silebilirsiniz.");
      const turnuvalar = (await turnuva.listele(telefon)).filter((x) => x.kendi && etkin(x.kendi) && !["bitti", "iptal"].includes(turnuvaDurumu(x.turnuva, ms, x.maclar)));
      if (turnuvalar.some(({ turnuva: t2 }) => t2.program === "taslak" || !t2.program && !baslamadi(t2, ms))) throw hata2("Kayıtlı olduğunuz turnuvanın maç programı hazırlanmaktadır. Hesabınızı program yayımlandıktan sonra silebilirsiniz.");
      for (const x of turnuvalar) await turnuva.cekil(telefon, x.turnuva.id);
      for (const r of kayitlar) await oyuncu.iptal(telefon, r.id);
      for (const { paket } of await ders.paketler(telefon)) if (paket.kayit === "talep") await ders.talebiGeriCek(telefon, paket.id);
      for (const r of await davet.listele(telefon)) if (acik(r, ms)) await davet.ayril(telefon, r.id);
      for (const t2 of await rakip.teklifler(telefon)) if (teklifDurumu(t2, ms) === "bekliyor") await (t2.gelen ? rakip.yanitla(telefon, t2.id, "ret") : rakip.geriCek(telefon, t2.id));
      for (const t2 of await takip.listele(telefon)) await takip.birak(telefon, t2.id);
      await sirayla(() => isle(telefon, { telefon: "", ad: SILINEN_AD }, true));
    }
  };
}

// src/mac/sirali.ts
var EN_AZ_OYUNCU = 3;
function galip(m) {
  const { kazanan, setler, oyun } = skorHesapla(m.format, m.ilkServis, m.sayilar);
  if (kazanan !== null) return kazanan;
  const setFarki = setler.reduce((n, [a, b]) => n + Math.sign(a - b), 0);
  const fark = setFarki || oyun[0] - oyun[1];
  return fark === 0 ? null : fark > 0 ? 0 : 1;
}
var ESLESMELER = {
  2: [[0, 1]],
  3: [[0, 1], [1, 2], [2, 0]],
  4: [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]
};
function siradaki(yontem, oyuncular, gecmis) {
  if (oyuncular.length < 2) return null;
  const son = gecmis.at(-1);
  if (yontem === "herkes") {
    const puan = ([a, b]) => {
      const oynadi = gecmis.filter((g) => g.taraflar.includes(a) && g.taraflar.includes(b)).length;
      const yorgun = [a, b].filter((x) => son?.taraflar.includes(x)).length;
      return oynadi * 10 + yorgun;
    };
    const ciftler = ESLESMELER[oyuncular.length].map(([i, j]) => [oyuncular[i], oyuncular[j]]);
    return ciftler.reduce((iyi, x) => puan(x) < puan(iyi) ? x : iyi);
  }
  const sira = bekleyenler(oyuncular, gecmis);
  if (!son) return [sira[0], sira[1]];
  const onceki = gecmis.at(-2)?.taraflar ?? [];
  const kalanTaraf = son.galip ?? (onceki.includes(son.taraflar[0]) ? 1 : 0);
  const kalan = son.taraflar[kalanTaraf];
  if (!oyuncular.includes(kalan)) return [sira[0], sira[1]];
  const rakip = sira.find((x) => !son.taraflar.includes(x)) ?? sira.find((x) => x !== kalan);
  return [kalan, rakip];
}
function bekleyenler(oyuncular, gecmis) {
  const sonMac = (x) => gecmis.findLastIndex((g) => g.taraflar.includes(x));
  return [...oyuncular].sort((a, b) => sonMac(a) - sonMac(b));
}
function tablo(oyuncular, maclar) {
  return oyuncular.map(({ telefon, ad }) => {
    const satir = { ad, oynanan: 0, galibiyet: 0, oyunFarki: 0 };
    for (const m of maclar) {
      const t2 = m.taraflar?.findIndex((k) => k.telefon === telefon) ?? -1;
      if (t2 < 0) continue;
      const { setler, oyun, kazanan } = skorHesapla(m.format, m.ilkServis, m.sayilar);
      satir.oynanan += 1;
      if (galip(m) === t2) satir.galibiyet += 1;
      for (const x of kazanan === null ? [...setler, oyun] : setler) satir.oyunFarki += x[t2] - x[1 - t2];
    }
    return satir;
  }).sort((a, b) => b.galibiyet - a.galibiyet || b.oyunFarki - a.oyunFarki);
}

// src/turnuva/maclar.ts
var GRUP_HARFI = "ABCDEFGH";
var TUR = { 16: "Son 16 turu", 8: "Çeyrek final", 4: "Yarı final", 2: "Final" };
var macBicimi = (t2, m) => m.tur === 0 ? t2.grupBicimi : t2.elemeBicimi;
var macSuresi = (t2, m) => macSaati2(macBicimi(t2, m));
var macAdi = (m) => m.tur === 0 ? `${GRUP_HARFI[m.grup]} grubu` : m.tur === 2 ? TUR[2] : `${TUR[m.tur]} ${m.sira + 1}`;
var turAdi = (tur) => TUR[tur];
var macBasi = (m) => m.yer ? baslangicMs(m.yer.gun, m.yer.saat) : null;
var macSaatleri = (t2, m) => m.yer ? Array.from({ length: macSuresi(t2, m) }, (_, i) => m.yer.saat + i) : [];
var kortuTutar = (m, ms) => m.yer !== null && m.sonuc?.hukmen !== "cekildi" && !(m.sonuc && ms < macBasi(m));
var saatBekler = (m) => !m.sonuc && !m.yer && m.oyuncular[0] !== null && m.oyuncular[1] !== null;
var yani = (m, id) => m.oyuncular[0] === id ? 0 : m.oyuncular[1] === id ? 1 : null;
var grupSayisi = (k, oyuncu) => Math.max(1, Math.min(k.grup, Math.floor(oyuncu / 3)));
var cikanSayisi = (t2, grup) => grup === 1 ? Math.max(2, t2.cikan) : t2.cikan;
var EN_AZ_OYUNCU2 = 3;
var karistir = (l, rastgele) => {
  const s = [...l];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
};
function kuraCek(oyuncular, seriler, grup, rastgele) {
  const gruplar = Array.from({ length: grup }, () => []);
  const kalan = karistir(oyuncular.filter((o) => !seriler.includes(o)), rastgele);
  for (const o of [...seriler.filter((x) => oyuncular.includes(x)), ...kalan]) gruplar.reduce((a, b) => b.length < a.length ? b : a).push(o);
  return gruplar;
}
function grupTurlari(oyuncular) {
  const l = oyuncular.length % 2 ? [...oyuncular, null] : [...oyuncular];
  const n = l.length;
  return Array.from({ length: n - 1 }, () => {
    const tur = Array.from({ length: n / 2 }, (_, i) => [l[i], l[n - 1 - i]]).filter((x) => x[0] !== null && x[1] !== null);
    l.splice(1, 0, l.pop());
    return tur;
  });
}
function grupTablosu(maclar, cekilen = []) {
  const satir = /* @__PURE__ */ new Map();
  for (const m of maclar) {
    m.oyuncular.forEach((id, i) => {
      if (id === null) return;
      const x = satir.get(id) ?? { id, oynanan: 0, galibiyet: 0, oyunFarki: 0, oyun: 0 };
      satir.set(id, x);
      if (!m.sonuc) return;
      const [o, r] = m.sonuc.setler.reduce(([a, b], set) => [a + set[i], b + set[1 - i]], [0, 0]);
      x.oynanan += 1;
      x.galibiyet += Number(m.sonuc.kazanan === i);
      x.oyunFarki += o - r;
      x.oyun += o;
    });
  }
  const liste = [...satir.values()];
  const aradaki = (a) => {
    const esitler = liste.filter((x) => x.galibiyet === a.galibiyet).map((x) => x.id);
    return maclar.filter((m) => m.sonuc && m.sonuc.kazanan !== null && m.oyuncular[m.sonuc.kazanan] === a.id && m.oyuncular.every((o) => o !== null && esitler.includes(o))).length;
  };
  const ara = new Map(liste.map((x) => [x.id, aradaki(x)]));
  return liste.sort((a, b) => Number(cekilen.includes(a.id)) - Number(cekilen.includes(b.id)) || b.galibiyet - a.galibiyet || ara.get(b.id) - ara.get(a.id) || b.oyunFarki - a.oyunFarki || b.oyun - a.oyun || a.id.length - b.id.length || (a.id < b.id ? -1 : 1));
}
var tablo2 = (n) => n === 1 ? [1] : tablo2(n / 2).flatMap((x) => [x, n + 1 - x]);
function elemeYerleri(cikanlar) {
  const adet = cikanlar.reduce((n, g) => n + g.length, 0);
  let boy = 2;
  while (boy < adet) boy *= 2;
  const sira = tablo2(boy);
  const yerler = sira.map(() => null);
  const birinciler = cikanlar.map((g) => g[0]).filter(Boolean);
  birinciler.forEach((id, i) => yerler[sira.indexOf(i + 1)] = id);
  const yari = (yer) => yer < boy / 2 ? 0 : 1;
  const bos = sira.map((no, yer) => ({ no, yer })).filter((x) => x.no > birinciler.length && x.no <= adet).sort((a, b) => a.no - b.no);
  const ikinciler = cikanlar.flatMap((g) => g.slice(1).map((id) => ({ id, birinci: g[0] })));
  const uygun = (x, yer) => yari(yer) !== yari(yerler.indexOf(x.birinci));
  const dene = (i, kalan) => {
    if (i === ikinciler.length) return [];
    for (const y of [...kalan].reverse()) {
      if (!uygun(ikinciler[i], y.yer)) continue;
      const devam = dene(i + 1, kalan.filter((k) => k !== y));
      if (devam) return [y.yer, ...devam];
    }
    return null;
  };
  const secim = dene(0, bos) ?? bos.map((x) => x.yer);
  ikinciler.forEach((x, i) => yerler[secim[i]] = x.id);
  return yerler;
}
function elemeMaclari(yerler) {
  const maclar = [];
  let tur = yerler.length;
  for (let boy = tur; boy >= 2; boy /= 2) for (let sira = 0; sira < boy / 2; sira++) maclar.push({ tur: boy, sira, oyuncular: boy === tur ? [yerler[sira * 2], yerler[sira * 2 + 1]] : [null, null] });
  if (tur === 2) return maclar;
  return maclar.filter((m) => {
    if (m.tur !== tur || m.oyuncular[0] !== null && m.oyuncular[1] !== null) return true;
    const hedef = maclar.find((x) => x.tur === tur / 2 && x.sira === m.sira >> 1);
    hedef.oyuncular[m.sira % 2] = m.oyuncular[0] ?? m.oyuncular[1];
    return false;
  });
}
function setSkorlari(f) {
  const { hedef, esit } = KURAL[f];
  const duz = Array.from({ length: hedef - 1 }, (_, k) => [hedef, k]);
  return esit === hedef ? [...duz, [hedef + 1, hedef - 1], [hedef + 1, hedef]] : [...duz, [hedef, esit]];
}
var setKazanani = ([a, b]) => a > b ? 0 : 1;
function skorKazanani(f, setler) {
  const { set: gereken } = KURAL[f];
  const kazanilan = [0, 0];
  for (const s of setler) {
    if (Math.max(...kazanilan) === gereken) return null;
    const [w, l] = s[0] > s[1] ? s : [s[1], s[0]];
    if (!setSkorlari(f).some((x) => x[0] === w && x[1] === l)) return null;
    kazanilan[setKazanani(s)] += 1;
  }
  return kazanilan[0] === gereken ? 0 : kazanilan[1] === gereken ? 1 : null;
}
var hukmenSkoru = (f, kazanan) => Array.from({ length: kazanan === null ? 0 : KURAL[f].set }, () => kazanan === 0 ? [KURAL[f].hedef, 0] : [0, KURAL[f].hedef]);
var skorYazisi2 = (s) => s.setler.length === 0 ? "İki oyuncu da gelmedi" : `${s.setler.map((x) => x.join("-")).join(", ")}${s.hukmen ? ", hükmen" : ""}`;
function kalanErteleme(t2, maclar, id, tur) {
  const kullanilan = maclar.filter((m) => m.tur === 0 === (tur === 0)).reduce((n, m) => n + (m.erteleyen ?? []).filter((x) => x === id).length, 0);
  return Math.max(0, (tur === 0 ? t2.grupErteleme : t2.elemeErteleme) - kullanilan);
}
function ertelemeEngeli(t2, maclar, m, id, ms) {
  if (m.sonuc || !m.yer) return "Bu maç ertelenemez.";
  if (kalanErteleme(t2, maclar, id, m.tur) === 0) return m.tur === 0 ? "Grup maçları için erteleme hakkınız bulunmamaktadır." : "Elemeler için erteleme hakkınız bulunmamaktadır.";
  if (ms > macBasi(m) - t2.ertelemeSaat * 36e5) return `Erteleme talebi, maç saatinden en az ${t2.ertelemeSaat} saat önce iletilmelidir.`;
  return null;
}
function sonGun(t2, m, elemeKisi) {
  const kalanTur = m.tur === 0 ? Math.ceil(Math.log2(Math.max(2, elemeKisi))) : Math.log2(m.tur) - 1;
  const gun = gunEkle(t2.bit, -kalanTur);
  return gun < t2.bas ? t2.bas : gun;
}
var gunFarki = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
function dinlenmis(oyuncular, gun, saat, sure, mevcut, gevsek) {
  return oyuncular.every((id) => {
    const o = mevcut.filter((x) => x.gun === gun && x.oyuncular.includes(id));
    return o.length === 0 || gevsek && o.length === 1 && (saat >= o[0].saat + o[0].sure + 1 || saat + sure + 1 <= o[0].saat);
  });
}
var kortBul = (bos, saat, sure) => bos.filter((k) => Array.from({ length: sure }, (_, i) => saat + i).every((x) => k.saatler.has(x)));
function yerlestir(isler, { gunler, bos, musait: musait2, mevcut }) {
  const sonuc = /* @__PURE__ */ new Map();
  const oynanan = [...mevcut];
  const secenekler = (is, gevsek, son2) => gunler.filter((g) => g <= son2).flatMap((gun) => Array.from({ length: 25 - is.sure }, (_, saat) => saat).filter((saat) => baslangicMs(gun, saat) >= is.enErken && Array.from({ length: is.sure }, (_, i) => saat + i).every((x) => is.oyuncular.every((o) => musait2(o, gun, x))) && dinlenmis(is.oyuncular, gun, saat, is.sure, oynanan, gevsek)).map((saat) => ({ gun, saat, kortlar: kortBul(bos[gun] ?? [], saat, is.sure) })).filter((x) => x.kortlar.length > 0));
  const turla = (liste, gevsek, sonu) => {
    const sirali = liste.map((is) => ({ is, n: secenekler(is, gevsek, sonu(is)).length })).sort((a, b) => a.n - b.n);
    return sirali.map((x) => x.is).filter((is) => {
      const gundeki = (g) => oynanan.filter((x) => x.gun === g).length;
      const puan = (x) => gunFarki(x.gun, is.hedef) * 10 + gundeki(x.gun) * 3 - x.kortlar.length;
      const [ilk, ...diger] = secenekler(is, gevsek, sonu(is));
      if (!ilk) return true;
      const y = diger.reduce((a, b) => puan(b) < puan(a) ? b : a, ilk);
      const kort = y.kortlar[0];
      for (let i = 0; i < is.sure; i++) kort.saatler.delete(y.saat + i);
      oynanan.push({ oyuncular: is.oyuncular, gun: y.gun, saat: y.saat, sure: is.sure });
      sonuc.set(is.id, { kortId: kort.id, kortAd: kort.ad, gun: y.gun, saat: y.saat });
      return false;
    });
  };
  const son = gunler.at(-1) ?? "";
  const kalan = turla(turla(isler, false, (is) => is.enGec), true, (is) => is.enGec);
  turla(kalan, true, () => son);
  return sonuc;
}
function hedefGun(bas, son, tur, turSayisi) {
  return gunEkle(bas, Math.floor(gunFarki(bas, son) * tur / Math.max(1, turSayisi - 1)));
}
var bugunden = (gun, ms) => gun < trSimdi(ms).gun ? trSimdi(ms).gun : gun;
var yedekGecebilir = (liste, cekilenId) => {
  const maclar = liste.filter((m) => yani(m, cekilenId) !== null);
  return maclar.length > 0 && maclar.every((m) => m.tur === 0 && (!m.sonuc || m.sonuc.hukmen === "cekildi")) && !liste.some((m) => m.kategoriId === maclar[0].kategoriId && m.tur > 0);
};
var EK_GUN = 14;

// src/rakip/paylasim.ts
var EN_COK_PAYLASIM = 50;
var RAKIP_GIZLI = "Rakip oyuncu";
function macOzeti(m, telefon, ms) {
  const taraflar = m.taraflar ?? [m.sahip, { telefon: m.rakipTelefon, ad: m.rakip }];
  const ben = taraflar.findIndex((k) => k.telefon === telefon);
  const durum = sonucDurumu(m, ms);
  if (ben < 0 || durum === null || durum === "itiraz") return null;
  const skor = skorHesapla(m.format, m.ilkServis, m.sayilar);
  const kazanan = galip(m);
  return {
    ozet: {
      id: m.id,
      gun: m.yer.gun,
      saat: m.yer.saat,
      tesisAd: m.yer.tesisAd,
      format: m.format,
      setler: acikSetler(skor).map((x) => [x[ben], x[1 - ben]]),
      sonuc: kazanan === null ? "berabere" : kazanan === ben ? "galibiyet" : "maglubiyet",
      onayli: durum === "onaylandi"
    },
    rakip: taraflar[1 - ben]
  };
}
function turnuvaMaciOzeti({ mac: m, turnuva: t2, tesisAd, taraflar }, telefon) {
  const ben = taraflar.findIndex((k) => k.telefon === telefon);
  if (ben < 0 || !m.sonuc || m.sonuc.hukmen || m.sonuc.kazanan === null || !m.yer) return null;
  return {
    ozet: {
      id: m.id,
      gun: m.yer.gun,
      saat: m.yer.saat,
      tesisAd,
      format: macBicimi(t2, m),
      setler: m.sonuc.setler.map((x) => [x[ben], x[1 - ben]]),
      sonuc: m.sonuc.kazanan === ben ? "galibiyet" : "maglubiyet",
      onayli: true,
      turnuva: { id: t2.id, ad: t2.ad, asama: m.tur === 0 ? macAdi(m) : turAdi(m.tur) }
    },
    rakip: taraflar[1 - ben]
  };
}
function dereceBul(m, kayitId) {
  const ben = m.oyuncular.indexOf(kayitId);
  if (ben < 0 || !m.sonuc || m.sonuc.kazanan === null) return null;
  if (m.tur === 2) return m.sonuc.kazanan === ben ? "sampiyon" : "finalist";
  return m.tur === 4 && m.sonuc.kazanan !== ben ? "yari-finalist" : null;
}

// src/yayin/kurallar.ts
var SAAT_MS3 = 36e5;
var YAYIN_GUN = 7;
var TURNUVA_YAYIN_GUN = 30;
var EN_COK_YAYIN = 60;
var yayinAdi = (ad) => ad === SILINEN_AD ? "Oyuncu" : kisaAd(ad);
var oynayanlar = (m) => m.taraflar ? [m.taraflar[0].telefon, m.taraflar[1].telefon] : [m.sahip.telefon, m.rakipTelefon];
function yayinMaci(m, ms, profilNo = () => null) {
  const numaralar = oynayanlar(m);
  const izin = numaralar.map((t2) => Boolean(t2 && m.yayin?.includes(t2)));
  if (!izin.some(Boolean)) return null;
  const durum = macDurumu(m, ms);
  const sonuc = sonucDurumu(m, ms);
  if (sonuc === "itiraz" || durum !== "devam" && m.sayilar === "") return null;
  if (durum !== "devam" && ms > m.sureSonu + YAYIN_GUN * 24 * SAAT_MS3) return null;
  const skor = skorHesapla(m.format, m.ilkServis, m.sayilar);
  const adlar = m.taraflar ? m.taraflar.map((k) => k.ad) : [m.sahip.ad, m.rakip];
  const devam = durum === "devam";
  const profiller = numaralar.map((t2, i) => t2 && izin[i] ? profilNo(t2) : null);
  return {
    id: m.id,
    durum: devam ? "devam" : "bitti",
    oyuncular: adlar.map((ad, i) => izin[i] ? yayinAdi(ad) : RAKIP_GIZLI),
    ...profiller.some(Boolean) ? { profiller } : {},
    setler: acikSetler(skor),
    puan: devam ? skor.puan : null,
    servis: devam ? skor.servis : null,
    kazanan: devam ? null : galip(m),
    bicim: formatAdi(m.format),
    // Serbest maçın yerini oyuncu kendisi yazar; ev adresi olabileceği için yayınlanmaz.
    yer: m.basladi === void 0 ? [m.yer.tesisAd, m.yer.kortAd].filter(Boolean).join(", ") : "Serbest maç",
    gun: m.yer.gun,
    tarih: gunParcala(m.yer.gun).kisaTarih,
    saat: macSaati(m),
    not: devam ? "" : sonuc === "onaylandi" ? "Rakip onayladı" : "Rakip onayı yok"
  };
}
var yayinProfili = (p) => profilAcik(p) ? { no: p.id, ad: yayinAdi(p.ad), seviye: seviyeAdi(p.seviye), sehir: profilIli(p), tanitim: p.tanitim } : null;
var turnuvaYayinda = (t2, tesis) => Boolean(t2.webde && !t2.iptal && tesis && tesis.yayinda !== false);
function yayinTurnuvasi(t2, tesis, maclar, ms) {
  const durum = turnuvaDurumu(t2, ms, maclar);
  return { id: t2.id, ad: t2.ad, tesisAd: tesis.ad, sehir: tesis.sehir, tarih: tarihYaz(t2), durum, durumAd: TURNUVA_DURUM_ADI[durum], kategoriler: t2.kategoriler.map((k) => k.ad) };
}
var HUKMEN = "Hükmen";
function yayinTurnuvaMaci(t2, tesis, m, kayitlar, ms) {
  const bas = macBasi(m);
  const durum = m.sonuc ? "bitti" : bas === null || ms < bas ? "sirada" : ms < bas + macSuresi(t2, m) * SAAT_MS3 ? "devam" : "bekliyor";
  const kategori = t2.kategoriler.find((k) => k.id === m.kategoriId)?.ad ?? "";
  return {
    id: m.id,
    durum,
    oyuncular: m.oyuncular.map((id) => {
      const b = kayitlar.find((k) => k.id === id);
      return b ? yayinAdi(b.ad) : "Belirlenecek";
    }),
    setler: m.sonuc?.setler ?? [],
    puan: null,
    servis: null,
    kazanan: m.sonuc?.kazanan ?? null,
    bicim: `${kategoriEtiketi(kategori)}, ${m.tur === 0 ? macAdi(m) : turAdi(m.tur)}`,
    yer: [tesis.ad, m.yer?.kortAd].filter(Boolean).join(", "),
    gun: m.yer?.gun ?? t2.bas,
    tarih: m.yer ? gunParcala(m.yer.gun).kisaTarih : "Tarih belirlenecek",
    saat: m.yer ? saatYaz(m.yer.saat) : "",
    not: m.sonuc?.hukmen ? HUKMEN : "",
    turnuva: { id: t2.id, ad: t2.ad }
  };
}
function yayinAyrintisi(t2, tesis, maclar, kayitlar, ms) {
  const acik2 = t2.program === "yayinda" ? maclar : [];
  const cekilen = kayitlar.filter((b) => b.durum === "cekildi").map((b) => b.id);
  const goster = (liste) => [...liste].sort((a, b) => (macBasi(a) ?? Infinity) - (macBasi(b) ?? Infinity) || a.sira - b.sira).map((m) => yayinTurnuvaMaci(t2, tesis, m, kayitlar, ms));
  return {
    ...yayinTurnuvasi(t2, tesis, acik2, ms),
    kategoriSonuclari: t2.kategoriler.map((k) => {
      const kendi = acik2.filter((m) => m.kategoriId === k.id);
      const grupMaclari = kendi.filter((m) => m.tur === 0);
      const grup = Math.max(-1, ...grupMaclari.map((m) => m.grup)) + 1;
      return {
        ad: kategoriEtiketi(k.ad),
        gruplar: Array.from({ length: grup }, (_, g) => {
          const buGrup = grupMaclari.filter((m) => m.grup === g);
          return {
            ad: `${GRUP_HARFI[g]} grubu`,
            tablo: grupTablosu(buGrup, cekilen).map((x, i) => ({ ad: yayinAdi(kayitlar.find((b) => b.id === x.id)?.ad ?? SILINEN_AD), oynanan: x.oynanan, galibiyet: x.galibiyet, oyunFarki: x.oyunFarki, cikar: i < cikanSayisi(t2, grup) && !cekilen.includes(x.id) })),
            maclar: goster(buGrup)
          };
        }),
        eleme: [16, 8, 4, 2].filter((tur) => kendi.some((m) => m.tur === tur)).map((tur) => ({ ad: turAdi(tur), maclar: goster(kendi.filter((m) => m.tur === tur)) }))
      };
    }).filter((k) => k.gruplar.length + k.eleme.length > 0)
  };
}
function yayinSirala(maclar, ms) {
  const bugun = trSimdi(ms).gun;
  const sira = { devam: 0, bekliyor: 1, sirada: 2, bitti: 3 };
  const an = (m) => `${m.gun} ${m.saat}`;
  return maclar.filter((m) => m.durum === "devam" || m.durum === "bitti" || m.gun === bugun).sort((a, b) => sira[a.durum] - sira[b.durum] || (a.durum === "sirada" ? 1 : -1) * an(a).localeCompare(an(b))).slice(0, EN_COK_YAYIN);
}

// src/mac/ornekServis.ts
var EN_COK_KATILAN = 20;
var EN_COK_SAYI = 1e3;
var SAAT_HATASI = "Maç, yalnızca onaylanmış kort rezervasyonunuzun saatinde başlatılabilir.";
var hata3 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
var ayniAd = (a, b) => a.toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr");
var CIFT = /[/,&+]|\s(ve|ile)\s/i;
var rakipli = (m, kisi) => {
  const yazilan = m.rakipYazilan ?? m.rakip;
  return { ...m, rakipTelefon: kisi?.telefon, rakip: kisi && !CIFT.test(yazilan) ? kisi.ad : yazilan, rakipYazilan: kisi ? yazilan : void 0 };
};
var rakipAdi = (rakip) => {
  const ad = rakip.trim().replace(/\s+/g, " ");
  if (ad.length < 2 || ad.length > 40) throw new RezervasyonHatasi("gecersiz", "Rakibin adı belirtilmelidir.");
  return ad;
};
var katilinabilir = (m, ms) => macDurumu(m, ms) === "devam" || sonucDurumu(m, ms) === "bekliyor";
var onaylayan = (m) => m.taraflar ? m.taraflar[galip(m) === 1 ? 0 : 1].telefon : m.rakipTelefon;
function ornekMac({ depo, simdi, rastgele, sirayla, rezler }) {
  const maclar = koleksiyon(depo, "mac");
  const katilanAnahtari = (id) => `mackatilan_${id}`;
  const katilanlar = async (id) => JSON.parse(await depo.oku(katilanAnahtari(id)) ?? "[]");
  const gorunen = async (m, telefon) => {
    const liste = await katilanlar(m.id);
    const sahibi = m.sahip.telefon === telefon;
    if (!sahibi && !liste.some((k) => k.telefon === telefon)) return null;
    const girenNo = liste.findIndex((k) => k.telefon === m.yetkili);
    const { id, format, ilkServis, sayilar, bitirildi, acildi, sonuc, yer, sureSonu, basladi } = m;
    const onay = onaylayan(m);
    const rakipNo = m.rakipTelefon ? liste.findIndex((k) => k.telefon === m.rakipTelefon) : -1;
    const oyuncu = [m.sahip.telefon, m.rakipTelefon, ...(m.taraflar ?? []).map((k) => k.telefon)].includes(telefon) || !m.basladi && (await davetliler(depo)(m.rezId)).some((k) => k.telefon === telefon);
    return {
      id,
      format,
      ilkServis,
      sayilar,
      bitirildi,
      acildi,
      sonuc,
      yer,
      sureSonu,
      basladi,
      sahibi,
      oyuncu,
      rakibi: onay === telefon,
      rakipBelirli: Boolean(onay),
      sirali: m.taraflar ? m.rezId : null,
      onaylayanAd: m.taraflar?.find((k) => k.telefon === onay)?.ad ?? null,
      oyuncular: m.taraflar ? [m.taraflar[0].ad, m.taraflar[1].ad] : [m.sahip.ad, m.rakip],
      giriyor: (m.yetkili ?? m.sahip.telefon) === telefon,
      girenAd: liste[girenNo]?.ad ?? m.sahip.ad,
      yayin: oynayanlar(m).includes(telefon) ? { ben: Boolean(m.yayin?.includes(telefon)), diger: oynayanlar(m).some((t2) => t2 && t2 !== telefon && m.yayin?.includes(t2)) } : null,
      yonetim: sahibi ? { kod: m.kod, katilanlar: liste.map((k, no) => ({ no, ad: k.ad })), girenNo: girenNo < 0 ? null : girenNo, rakipNo: rakipNo < 0 ? null : rakipNo } : null
    };
  };
  const sahibininki = async (telefon, id) => {
    const m = await maclar.oku(id);
    if (m?.sahip.telefon !== telefon) throw hata3("Bu işlemi yalnızca maçı başlatan kişi yapabilir.");
    if (macDurumu(m, simdi()) !== "devam") throw hata3("Bu maç sona ermiştir.");
    return m;
  };
  const yeniKod = async (ms) => {
    let no = Math.floor(rastgele() * 1e6);
    const kod = () => String(no % 1e6).padStart(6, "0");
    while ((await maclar.hepsi({ kod: kod() })).some((m) => m.kod === kod() && katilinabilir(m, ms))) no += 1;
    return kod();
  };
  const macEkle = async (r, alanlar) => {
    const [hepsi, kayitlar] = await Promise.all([maclar.hepsi({ rezId: r.id }), rezler.hepsi({ kisi: r.telefon })]);
    const ms = simdi();
    if (!macBaslatilabilir(r, ms)) throw hata3(SAAT_HATASI);
    if (hepsi.some((m2) => m2.rezId === r.id && macDurumu(m2, ms) === "devam")) throw hata3("Bu rezervasyon için devam eden bir maç bulunmaktadır.");
    let son = bitisi(r);
    const devami = () => kayitlar.find((x) => x.telefon === r.telefon && x.tesisId === r.tesisId && x.kortId === r.kortId && x.gun === r.gun && x.saat === son && x.kayit === "onayli" && !x.ders);
    for (let x = devami(); x; x = devami()) son = bitisi(x);
    const kod = await yeniKod(ms);
    const m = await maclar.ekle((id) => ({
      id,
      rezId: r.id,
      ...alanlar,
      sayilar: "",
      kod,
      yer: { tesisAd: r.tesisAd, kortAd: r.kortAd, gun: r.gun, saat: r.saat },
      sureSonu: baslangicMs(r.gun, son)
    }));
    return m.id;
  };
  const siraliAnahtari = (rezId) => `sirali_${rezId}`;
  const siraliMaclar = async (rezId) => (await maclar.hepsi({ rezId })).filter((m) => m.rezId === rezId && m.taraflar);
  const siraliOku = async (rezId) => {
    const [r, metin, davetli, hepsi] = await Promise.all([rezler.oku(rezId), depo.oku(siraliAnahtari(rezId)), davetliler(depo)(rezId), siraliMaclar(rezId)]);
    if (!r || !metin) return null;
    const s = JSON.parse(metin);
    const etkin2 = s.oyuncular.filter((k) => k.telefon === r.telefon || davetli.some((d) => d.telefon === k.telefon));
    const bitenler = hepsi.filter((m) => m.sayilar !== "" && macDurumu(m, simdi()) !== "devam");
    const gecmis = bitenler.map((m) => ({ taraflar: m.taraflar.map((k) => k.telefon), galip: galip(m) }));
    const nolar = etkin2.map((k) => k.telefon);
    const kisi = (telefon) => etkin2.find((k) => k.telefon === telefon);
    const cift = siradaki(s.yontem, nolar, gecmis);
    const sira = cift && {
      taraflar: [kisi(cift[0]), kisi(cift[1])],
      bekleyen: bekleyenler(nolar, gecmis).filter((x) => !cift.includes(x)).map(kisi)
    };
    return { r, s, davetli, etkin: etkin2, bitenler, sira };
  };
  return {
    baslat: (kisi, rezId, { rakip, format, ilkServis }) => sirayla(async () => {
      const r = await rezler.oku(rezId);
      if (r?.telefon !== kisi.telefon) throw hata3(SAAT_HATASI);
      const ad = rakipAdi(rakip);
      const id = await macEkle(r, { sahip: { telefon: kisi.telefon, ad: kisi.ad }, rakip: ad, format, ilkServis, yetkili: null });
      const eslesen = (await davetliler(depo)(rezId)).filter((k) => k.ad === ad);
      if (eslesen.length === 1) {
        await depo.yaz(katilanAnahtari(id), JSON.stringify([{ telefon: eslesen[0].telefon, ad }]));
        await maclar.yaz({ ...await maclar.oku(id), rakipTelefon: eslesen[0].telefon });
      }
      return id;
    }),
    serbestBaslat: (kisi, { rakip, format, ilkServis, yer }) => sirayla(async () => {
      const [ad, tesisAd, hepsi, ms] = [rakipAdi(rakip), yer.trim().replace(/\s+/g, " "), await maclar.hepsi({ kisi: kisi.telefon }), simdi()];
      if (tesisAd.length > 40) throw new RezervasyonHatasi("gecersiz", "Yer bilgisi en fazla 40 karakter olabilir.");
      if (hepsi.some((m2) => m2.basladi && m2.sahip.telefon === kisi.telefon && macDurumu(m2, ms) === "devam")) throw hata3("Devam eden bir maçınız bulunmaktadır. Yeni bir maç başlatmak için önce o maçı bitiriniz.");
      const kod = await yeniKod(ms);
      const m = await maclar.ekle((id) => ({
        id,
        rezId: `serbest-${id}`,
        sahip: { telefon: kisi.telefon, ad: kisi.ad },
        rakip: ad,
        format,
        ilkServis,
        yetkili: null,
        sayilar: "",
        kod,
        yer: { tesisAd: tesisAd || YER_YOK, kortAd: "", ...trSimdi(ms) },
        sureSonu: ms + SERBEST_MS,
        basladi: ms
      }));
      return m.id;
    }),
    katil: (kisi, kod) => sirayla(async () => {
      const m = (await maclar.hepsi({ kod })).find((x) => x.kod === kod && katilinabilir(x, simdi()));
      if (!m) throw new RezervasyonHatasi("gecersiz", "Bu koda ait bir maç bulunamadı. Lütfen kodu kontrol ediniz.");
      const liste = await katilanlar(m.id);
      if (m.sahip.telefon !== kisi.telefon && !liste.some((k) => k.telefon === kisi.telefon)) {
        if (liste.length >= EN_COK_KATILAN) throw new RezervasyonHatasi("sinir", "Bu maç için katılımcı sınırına ulaşılmıştır.");
        await depo.yaz(katilanAnahtari(m.id), JSON.stringify([...liste, { telefon: kisi.telefon, ad: kisi.ad }]));
        if (m.basladi && !m.rakipTelefon && !m.sonuc && ayniAd(m.rakip, kisi.ad)) await maclar.yaz(rakipli(m, kisi));
      }
      return m.id;
    }),
    async mac(telefon, id) {
      const m = await maclar.oku(id);
      return m && gorunen(m, telefon);
    },
    maclar: async (telefon) => (await Promise.all((await maclar.hepsi({ kisi: telefon })).reverse().map((m) => gorunen(m, telefon)))).filter((m) => m !== null),
    async rezervasyonMaci(telefon, rezId) {
      const liste = await Promise.all((await maclar.hepsi({ rezId })).filter((x) => x.rezId === rezId).map((x) => gorunen(x, telefon)));
      return liste.findLast((x) => x !== null) ?? null;
    },
    skorYaz: (telefon, id, onceki, yeni) => sirayla(async () => {
      const m = await maclar.oku(id);
      if (!m || (m.yetkili ?? m.sahip.telefon) !== telefon) throw hata3("Skor girme yetkiniz bulunmamaktadır.");
      const ekleme = yeni.length === onceki.length + 1 && yeni.startsWith(onceki) && /[01]$/.test(yeni);
      const silme = onceki.length > 0 && yeni === onceki.slice(0, -1);
      if (m.sayilar !== onceki || !(ekleme || silme)) throw hata3("Skor bu sırada güncellenmiştir. Lütfen güncel skoru kontrol ediniz.");
      const durum = macDurumu(m, simdi());
      if (durum !== "devam" && !(silme && durum === "tamamlandi")) throw hata3("Bu maç sona ermiştir.");
      if (durum !== "devam" && sonucDurumu(m, simdi()) === "onaysiz") throw hata3("Bu maç sona ermiştir.");
      if (m.sonuc === "onaylandi") throw hata3("Rakibin onayladığı sonuç değiştirilemez.");
      if (yeni.length > EN_COK_SAYI) throw hata3("Bu maç için girilebilecek sayı sınırına ulaşılmıştır.");
      if (durum !== "devam" && m.taraflar && (await siraliMaclar(m.rezId)).at(-1)?.id !== id) throw hata3("Sonraki maç başlatıldığı için bu sonuç değiştirilemez.");
      await maclar.yaz({ ...m, sayilar: yeni, sonuc: void 0, ...durum !== "devam" && { acildi: simdi() } });
    }),
    yetkiVer: (telefon, id, no) => sirayla(async () => {
      const m = await sahibininki(telefon, id);
      const kisi = no === null ? null : (await katilanlar(id))[no];
      if (kisi === void 0) throw new RezervasyonHatasi("gecersiz", "Yetki verilecek kişi bulunamadı.");
      await maclar.yaz({ ...m, yetkili: kisi?.telefon ?? null });
    }),
    rakipBelirle: (telefon, id, no) => sirayla(async () => {
      const m = await maclar.oku(id);
      if (m?.sahip.telefon !== telefon) throw hata3("Bu işlemi yalnızca maçı başlatan kişi yapabilir.");
      if (m.taraflar || m.sonuc || !katilinabilir(m, simdi())) throw hata3("Bu maç için rakip bilgisi artık değiştirilemez.");
      const kisi = no === null ? null : (await katilanlar(id))[no];
      if (kisi === void 0) throw new RezervasyonHatasi("gecersiz", "Rakip olarak belirlenecek kişi bulunamadı.");
      await maclar.yaz(rakipli(m, kisi));
    }),
    sonucYanitla: (telefon, id, gorulen, yanit) => sirayla(async () => {
      const m = await maclar.oku(id);
      if (!m || onaylayan(m) !== telefon) throw hata3(m?.taraflar ? "Sonucu yalnızca onayı beklenen oyuncu yanıtlayabilir." : "Sonucu yalnızca rakip olarak belirlenen kişi yanıtlayabilir.");
      const durum = sonucDurumu(m, simdi());
      if (m.sayilar !== gorulen) throw hata3("Sonuç bu sırada güncellenmiştir. Lütfen güncel sonucu kontrol ediniz.");
      if (durum !== "bekliyor" && !(durum === "itiraz" && yanit === "onaylandi")) throw hata3("Bu maçın sonucu artık yanıtlanamaz.");
      await maclar.yaz({ ...m, sonuc: yanit });
    }),
    bitir: (telefon, id) => sirayla(async () => {
      const m = await maclar.oku(id);
      const giren = m?.taraflar && m.yetkili === telefon;
      await maclar.yaz({ ...await sahibininki(giren ? m.sahip.telefon : telefon, id), bitirildi: true });
    }),
    yayinla: (telefon, id, acik2) => sirayla(async () => {
      const m = await maclar.oku(id);
      if (!m || !oynayanlar(m).includes(telefon)) throw hata3("Skoru yalnızca maçta oynayan kişiler yayınlayabilir.");
      const diger = (m.yayin ?? []).filter((t2) => t2 !== telefon);
      await maclar.yaz({ ...m, yayin: acik2 ? [...diger, telefon] : diger });
    }),
    yenidenAc: (telefon, id) => sirayla(async () => {
      const [m, ms] = [await maclar.oku(id), simdi()];
      if (!m || m.sahip.telefon !== telefon && !(m.taraflar && m.yetkili === telefon)) throw hata3("Bu işlemi yalnızca maçı başlatan kişi yapabilir.");
      if (!["bekliyor", "itiraz"].includes(sonucDurumu(m, ms) ?? "")) throw hata3("Bu maçın skoru artık düzeltilemez.");
      if (m.taraflar && (await siraliMaclar(m.rezId)).at(-1)?.id !== id) throw hata3("Sonraki maç başlatıldığı için bu sonuç değiştirilemez.");
      if ((await maclar.hepsi(m.basladi ? { kisi: m.sahip.telefon } : { rezId: m.rezId })).some((x) => (m.basladi ? x.basladi && x.sahip.telefon === m.sahip.telefon : x.rezId === m.rezId) && macDurumu(x, ms) === "devam")) throw hata3(`${m.basladi ? "Devam eden başka bir maçınız" : "Bu rezervasyon için devam eden bir maç"} bulunmaktadır. Önce o maçı bitiriniz.`);
      await maclar.yaz({ ...m, sayilar: macDurumu(m, ms) === "tamamlandi" ? m.sayilar.slice(0, -1) : m.sayilar, bitirildi: void 0, sonuc: void 0, acildi: ms });
    }),
    siraliKaydet: (telefon, rezId, { yontem, format, oyuncular }) => sirayla(async () => {
      const r = await rezler.oku(rezId);
      if (r?.telefon !== telefon) throw hata3("Sıralamayı yalnızca rezervasyonun sahibi düzenleyebilir.");
      if (r.ders || !acik(r, simdi())) throw hata3("Bu rezervasyon için sıralama artık düzenlenemez.");
      const secilen = (await davetliler(depo)(rezId)).filter((k) => oyuncular.includes(k.no));
      if (secilen.length + 1 < EN_AZ_OYUNCU) throw new RezervasyonHatasi("gecersiz", `Sıralı maç için sizinle birlikte en az ${EN_AZ_OYUNCU} oyuncu gerekmektedir.`);
      const s = { yontem, format, oyuncular: [{ telefon, ad: r.ad }, ...secilen.map((k) => ({ telefon: k.telefon, ad: k.ad }))] };
      await depo.yaz(siraliAnahtari(rezId), JSON.stringify(s));
    }),
    async sirali(telefon, rezId) {
      const x = await siraliOku(rezId);
      if (!x) return null;
      const { r, s, davetli, etkin: etkin2, bitenler, sira } = x;
      const sahibi = r.telefon === telefon;
      if (!sahibi && !davetli.some((k) => k.telefon === telefon)) return null;
      const acikMac = (await siraliMaclar(rezId)).find((m) => macDurumu(m, simdi()) === "devam");
      const kisiler = new Map([...s.oyuncular, ...bitenler.flatMap((m) => m.taraflar)].map((k) => [k.telefon, k]));
      const oynayan = [...kisiler.values()].filter((k) => etkin2.some((e) => e.telefon === k.telefon) || bitenler.some((m) => m.taraflar.some((t2) => t2.telefon === k.telefon)));
      const gor = async (liste) => (await Promise.all(liste.map((m) => gorunen(m, telefon)))).filter((m) => m !== null);
      return {
        yontem: s.yontem,
        format: s.format,
        oyuncular: davetli.filter((k) => s.oyuncular.some((o) => o.telefon === k.telefon)).map((k) => k.no),
        sahibi,
        baslatabilir: sahibi || etkin2.some((k) => k.telefon === telefon),
        aralik: r.kayit === "onayli" ? [baslangicMs(r.gun, r.saat), baslangicMs(r.gun, bitisi(r))] : null,
        acikMac: acikMac ? await gorunen(acikMac, telefon) : null,
        siradaki: acikMac || !sira ? null : { taraflar: [sira.taraflar[0].ad, sira.taraflar[1].ad], bekleyenler: sira.bekleyen.map((k) => k.ad), girenAd: (sira.bekleyen[0] ?? { ad: r.ad }).ad },
        tablo: tablo(oynayan, bitenler.filter((m) => m.sonuc !== "itiraz")),
        maclar: await gor([...bitenler].reverse())
      };
    },
    siradakiniBaslat: (telefon, rezId, gorulen, ilkServis) => sirayla(async () => {
      const x = await siraliOku(rezId);
      if (!x || x.r.telefon !== telefon && !x.etkin.some((k) => k.telefon === telefon)) throw hata3("Maçı yalnızca sıralamadaki oyuncular başlatabilir.");
      const { r, s, sira, davetli } = x;
      if (!sira) throw hata3("Sıradaki maç için yeterli oyuncu bulunmamaktadır.");
      const { taraflar, bekleyen } = sira;
      if (taraflar.some((k, i) => k.ad !== gorulen[i])) throw hata3("Sıradaki maç bu sırada değişmiştir. Lütfen güncel sıralamayı kontrol ediniz.");
      const giren = bekleyen[0]?.telefon;
      const id = await macEkle(r, { sahip: { telefon: r.telefon, ad: r.ad }, rakip: taraflar[1].ad, taraflar, format: s.format, ilkServis, yetkili: giren && giren !== r.telefon ? giren : null, baslatan: telefon });
      await depo.yaz(katilanAnahtari(id), JSON.stringify(davetli.map((k) => ({ telefon: k.telefon, ad: k.ad }))));
      return id;
    })
  };
}

// src/sunucu/kimlik.ts
var sunucuda = (id) => Boolean(id?.startsWith("s-"));

// src/tesis/ornekServis.ts
var ORNEK_TESISLER = [
  {
    id: "cinaralti",
    ad: "Çınaraltı Tenis",
    semt: "Ataşehir",
    sehir: "İstanbul",
    adres: "Barbaros Mahallesi, Çınar Sokak No: 4",
    nokta: { enlem: 40.992, boylam: 29.124 },
    iletisimAd: "Selin Kaya",
    iletisimTelefon: "2160000001",
    acilis: 8,
    kapanis: 24,
    aksam: 18,
    onay: "karisik",
    ...ORTAK,
    yetkili: { telefon: "5550000001", ad: "Selin Kaya" },
    antrenorler: [{ id: "a1", ad: "Kerem Aslan", telefon: "5550000011" }, { id: "a2", ad: "Naz Ergin", telefon: "5550000012" }, { id: "a3", ad: "Ozan Tekin", telefon: "5550000013" }],
    paketler: [{ ders: 5, fiyat: 6500 }, { ders: 10, fiyat: 12e3 }, { ders: 20, fiyat: 22e3 }],
    kortlar: [
      { id: "c1", ad: "Kort 1", zemin: "toprak", kapali: false, gunduzFiyat: 600, aksamFiyat: 800 },
      { id: "c2", ad: "Kort 2", zemin: "sert", kapali: true, gunduzFiyat: 500, aksamFiyat: 700 },
      { id: "c3", ad: "Kort 3", zemin: "toprak", kapali: false, gunduzFiyat: 600, aksamFiyat: 800 },
      { id: "c4", ad: "Kort 4", zemin: "cim", kapali: false, gunduzFiyat: 900, aksamFiyat: 1200 }
    ]
  },
  {
    id: "sahil",
    ad: "Sahil Kort",
    semt: "Maltepe",
    sehir: "İstanbul",
    adres: "Yalı Mahallesi, Sahil Yolu No: 18",
    nokta: { enlem: 40.921, boylam: 29.131 },
    iletisimTelefon: "2160000002",
    acilis: 7,
    kapanis: 23,
    aksam: 18,
    onay: "otomatik",
    ...ORTAK,
    antrenorler: [],
    paketler: [],
    kortlar: [
      { id: "s1", ad: "Kort 1", zemin: "sert", kapali: false, gunduzFiyat: 450, aksamFiyat: 650 },
      { id: "s2", ad: "Kort 2", zemin: "sert", kapali: false, gunduzFiyat: 450, aksamFiyat: 650 }
    ]
  },
  {
    id: "koru",
    ad: "Koru Spor Kompleksi",
    semt: "Beykoz",
    sehir: "İstanbul",
    adres: "Kavacık Mahallesi, Koru Caddesi No: 7",
    nokta: { enlem: 41.09, boylam: 29.092 },
    iletisimAd: "Murat Şen",
    iletisimTelefon: "2160000003",
    acilis: 9,
    kapanis: 22,
    aksam: 17,
    onay: "onayli",
    ...ORTAK,
    antrenorler: [{ id: "a1", ad: "Defne Uçar", telefon: "5550000021" }],
    paketler: [{ ders: 10, fiyat: 18e3 }],
    kortlar: [
      { id: "k1", ad: "Merkez", zemin: "cim", kapali: false, gunduzFiyat: 1100, aksamFiyat: 1500 },
      { id: "k2", ad: "Kort 2", zemin: "cim", kapali: false, gunduzFiyat: 1e3, aksamFiyat: 1400 },
      { id: "k3", ad: "Kort 3", zemin: "toprak", kapali: false, gunduzFiyat: 900, aksamFiyat: 1200 },
      { id: "k4", ad: "Kort 4", zemin: "sert", kapali: true, gunduzFiyat: 950, aksamFiyat: 1250 }
    ]
  },
  {
    id: "seyhan",
    ad: "Turunç Tenis",
    semt: "Çukurova",
    sehir: "Adana",
    adres: "Göl Mahallesi, Turunç Caddesi No: 9",
    nokta: { enlem: 37.052, boylam: 35.283 },
    iletisimTelefon: "3220000001",
    acilis: 7,
    kapanis: 24,
    aksam: 18,
    onay: "otomatik",
    ...ORTAK,
    antrenorler: [],
    paketler: [],
    kortlar: [
      { id: "t1", ad: "Kort 1", zemin: "toprak", kapali: false, gunduzFiyat: 400, aksamFiyat: 550 },
      { id: "t2", ad: "Kort 2", zemin: "sert", kapali: false, gunduzFiyat: 350, aksamFiyat: 500 }
    ]
  }
];

// src/bildirim/ornekServis.ts
var SAAT_MS4 = 36e5;
var DAKIKA_MS = 6e4;
function ornekBildirim({ depo, simdi, sirayla, tesisler, hocalar, hocaDersleri, bosalanlar, sms }) {
  const rezler = koleksiyon(depo, "rez2");
  const paketler = koleksiyon(depo, "paket");
  const maclar = koleksiyon(depo, "mac");
  const teklifler = koleksiyon(depo, "teklif");
  const turnuvalar = koleksiyon(depo, "turnuva");
  const basvurular = koleksiyon(depo, "turnuvakayit");
  const kutu = (hedef) => koleksiyon(depo, `bil_${hedef}`);
  const json = async (anahtar2) => JSON.parse(await depo.oku(anahtar2) ?? "null");
  const oyuncu = (telefon) => telefon ? `o_${telefon}` : null;
  const tesisAdi = async (id) => (await tesisler().tesis(id))?.ad ?? "";
  async function ekle(hedef, kod, p, yol, zaman, tekil) {
    if (!hedef) return;
    if (tekil && (await kutu(hedef).hepsi({ tekil })).some((b) => b.tekil === tekil)) return;
    const [baslik, metin] = BILDIRIM[kod].yaz(p);
    await kutu(hedef).ekle((id) => ({ id, kod, baslik, metin, yol, zaman, okundu: false, ...tekil ? { tekil } : {} }));
  }
  async function tesisDegistirdi(telefon, tesisAd, kod, p, yol, ms) {
    await ekle(oyuncu(telefon), kod, p, yol, ms);
    if (!sms || sunucuda(yol.split("/").at(-1)) || !telefonGecerli(telefon) || (await ayar(telefon)).izin === "verildi") return;
    const metin = BILDIRIM[kod].yaz(p)[1];
    void sms(telefon, metin.startsWith(tesisAd) ? metin : `${tesisAd}: ${metin}`).catch(() => {
    });
  }
  const planYaz = (anahtar2, ms) => depo.yaz(`bilplan_${anahtar2}`, String(ms));
  const planOku = async (anahtar2) => Number(await depo.oku(`bilplan_${anahtar2}`) ?? 0);
  const kalanDers = async (paketId) => {
    const p = await paketler.oku(paketId);
    return p ? say(p, await rezler.hepsi({ paketId })).kalan : 0;
  };
  const hocaHedefi = async (tesisId, antrenorId) => {
    const hoca = (await hocalar(tesisId)).find((h) => h.id === antrenorId);
    return hoca ? `a_${hoca.telefon}` : null;
  };
  async function rezervasyon(e, r, ms) {
    const an = anYaz(r.gun, r.saat);
    const yol = `/rezervasyon/${r.id}`;
    const tesis2 = `t_${r.tesisId}`;
    const panelYolu = `/panel/rezervasyon/${r.id}`;
    const sahip = oyuncu(r.telefon);
    const hoca = r.ders ? await hocaHedefi(r.tesisId, r.ders.antrenorId) : null;
    const davetli = await davetliler(depo)(r.id);
    const oyuncular = [{ telefon: r.telefon, yol }, ...davetli.map((d) => ({ telefon: d.telefon, yol: `/davet/${r.id}` }))];
    if (r.kayit === "onayli" && e?.kayit !== "onayli") await planYaz(`rez2_${r.id}`, ms);
    if (!e) {
      if (r.kayit === "bekliyor") {
        const t2 = await tesisler().tesis(r.tesisId);
        if (t2 && r.sonYanit) await planYaz(`talepuyari_${r.id}`, yanitYarisi(t2, r.sonYanit, ms));
        await ekle(tesis2, "talep", { ad: r.ad, kort: r.kortAd, an, son: sonYaz(r.sonYanit ?? ms) }, panelYolu, ms);
      } else if (r.kaynak === "telefon") await ekle(sahip, "rezAdiniza", { tesis: r.tesisAd, kort: r.kortAd, an }, yol, ms);
      if (r.ders) await ekle(hoca, "hocaDers", { ad: r.ad, an, tesis: r.tesisAd, kort: r.kortAd }, `/antrenor/ders/${r.id}`, ms);
      return;
    }
    if (e.kayit !== r.kayit) {
      if (r.kayit === "onayli") await ekle(sahip, "rezOnay", { tesis: r.tesisAd, kort: r.kortAd, an }, yol, ms);
      if (r.kayit === "reddedildi") await ekle(sahip, "rezRet", { tesis: r.tesisAd, an }, yol, ms);
      if (r.kayit === "onayli") for (const d of davetli) await ekle(oyuncu(d.telefon), "davetOnay", { tesis: r.tesisAd, kort: r.kortAd, an }, `/davet/${r.id}`, ms);
      if (r.kayit === "reddedildi") for (const d of davetli) await ekle(oyuncu(d.telefon), "davetRet", { tesis: r.tesisAd, an }, `/davet/${r.id}`, ms);
      if (r.kayit === "iptal") {
        if (r.iptalEden === "tesis") {
          if (r.ders) {
            if ((await paketler.oku(r.ders.paketId))?.kayit !== "iptal") await tesisDegistirdi(r.telefon, r.tesisAd, "dersIptal", { an }, yol, ms);
          } else for (const o of oyuncular) await tesisDegistirdi(o.telefon, r.tesisAd, "rezIptal", { an, nedeniyle: r.iptalNedeni && NEDENIYLE[r.iptalNedeni] }, o.yol, ms);
        } else {
          for (const d of davetli) await ekle(oyuncu(d.telefon), "davetIptal", { ad: r.ad, an }, "/rezervasyonlar", ms);
          if (e.kayit === "onayli") await ekle(tesis2, "oyuncuIptal", { ad: r.ad, kort: r.kortAd, an }, panelYolu, ms);
        }
        if (r.ders) await ekle(hoca, "hocaIptal", { ad: r.ad, an }, "/antrenor", ms);
      }
      return;
    }
    if (r.ders && e.ders && r.ders.antrenorId !== e.ders.antrenorId) {
      await ekle(hoca, "hocaDers", { ad: r.ad, an, tesis: r.tesisAd, kort: r.kortAd }, `/antrenor/ders/${r.id}`, ms);
      await ekle(await hocaHedefi(r.tesisId, e.ders.antrenorId), "hocaAktarildi", { ad: r.ad, an }, "/antrenor", ms);
    }
    if (r.tasima && e.kortId !== r.kortId) {
      for (const o of oyuncular) await tesisDegistirdi(o.telefon, r.tesisAd, "rezKort", { an, nedeniyle: NEDENIYLE[r.tasima.neden], kort: r.kortAd, ders: Boolean(r.ders) }, o.yol, ms);
      if (r.ders) await ekle(hoca, "hocaKort", { ad: r.ad, an, kort: r.kortAd }, `/antrenor/ders/${r.id}`, ms);
    }
    if (r.kisaltma && !e.kisaltma) for (const o of oyuncular) await tesisDegistirdi(o.telefon, r.tesisAd, "rezKisa", { kort: r.kortAd, nedeniyle: NEDENIYLE[r.kisaltma.neden], aralik: aralikYaz(r.saat, bitisi(r)) }, o.yol, ms);
    if (r.ders?.katilim && !e.ders?.katilim) await ekle(sahip, r.ders.katilim === "geldi" ? "dersDustu" : "dersGelmedi", { an, kalan: await kalanDers(r.ders.paketId) }, yol, ms);
    if (r.ders?.iade && !e.ders?.iade) await ekle(sahip, "dersIade", { an, kalan: await kalanDers(r.ders.paketId) }, `/paket/${r.ders.paketId}`, ms);
  }
  async function paket(e, p, ms) {
    const sahip = oyuncu(p.telefon);
    const tesis2 = `t_${p.tesisId}`;
    const yol = `/paket/${p.id}`;
    const tarih = p.sonGun ? gunParcala(p.sonGun).kisaTarih : "";
    if (p.sonGun && p.sonGun !== e?.sonGun) await planYaz(`paket_${p.id}`, ms);
    if (e?.kayit !== p.kayit) {
      if (p.kayit === "talep") await ekle(tesis2, "paketTalep", { ad: p.ad, antrenor: p.antrenorAd, ders: p.ders }, `/panel${yol}`, ms);
      if (p.kayit === "aktif") await ekle(sahip, "paketOnay", { ders: p.ders, antrenor: p.antrenorAd }, yol, ms);
      if (p.kayit === "iptal") await tesisDegistirdi(p.telefon, p.tesisAd, "paketIptal", { tesis: p.tesisAd, ders: p.ders }, yol, ms);
      if (p.kayit === "reddedildi") await ekle(sahip, "paketRet", { tesis: p.tesisAd, ders: p.ders }, "/dersler", ms);
      return;
    }
    if (p.antrenorId !== e.antrenorId) await ekle(sahip, "paketHoca", { antrenor: p.antrenorAd }, yol, ms);
    if (p.uzatma === "istendi" && !e.uzatma) await ekle(tesis2, "uzatmaTalep", { ad: p.ad, kalan: await kalanDers(p.id) }, `/panel${yol}`, ms);
    if (p.uzatma === "reddedildi" && e.uzatma !== "reddedildi") await ekle(sahip, "paketUzamadi", { tarih }, yol, ms);
    if (e.sonGun !== p.sonGun) await ekle(sahip, "paketUzadi", { tarih }, yol, ms);
  }
  async function davet(rezId, e, d, ms) {
    for (const o of d.oyuncular) if (!e?.oyuncular.some((x) => x.telefon === o.telefon)) await planYaz(`davetli_${rezId}_${o.telefon}`, ms);
    const r = await rezler.oku(rezId);
    if (!r || !e) return;
    const an = anYaz(r.gun, r.saat);
    const yol = `/davet-yonet/${rezId}`;
    const var_ = (x, telefon) => x.oyuncular.some((o) => o.telefon === telefon);
    for (const o of d.oyuncular.filter((x) => !var_(e, x.telefon))) await ekle(oyuncu(r.telefon), "davetKabul", { ad: o.ad, an }, yol, ms);
    for (const o of e.oyuncular.filter((x) => !var_(d, x.telefon))) {
      if (e.kod !== d.kod) await ekle(oyuncu(o.telefon), "davetCikarildi", { ad: r.ad, an }, "/rezervasyonlar", ms);
      else await ekle(oyuncu(r.telefon), "davetAyrildi", { ad: o.ad, tesis: r.tesisAd, an }, yol, ms);
    }
  }
  async function teklif(e, t2, ms) {
    if (e?.durum === t2.durum) return;
    const an = anYaz(t2.gun, t2.saat);
    const yol = `/teklif/${t2.id}`;
    const [gonderen, alan] = [oyuncu(t2.gonderen.telefon), oyuncu(t2.alan.telefon)];
    if (t2.durum === "bekliyor") await ekle(alan, "teklifGeldi", { ad: kisaAd(t2.gonderen.ad), tesis: t2.tesisAd, an, son: sonYaz(t2.sonYanit), karsi: t2.karsiTeklif }, yol, ms);
    if (t2.durum === "kabul") await ekle(gonderen, "teklifKabul", { ad: t2.alan.ad, tesis: t2.tesisAd, kort: t2.kortAd, an, onay: (await rezler.oku(t2.rezId))?.kayit === "bekliyor" }, `/rezervasyon/${t2.rezId}`, ms);
    if (t2.durum === "ret") await ekle(gonderen, "teklifRet", { ad: kisaAd(t2.alan.ad), an }, yol, ms);
    if (t2.durum === "geri") await ekle(alan, "teklifGeri", { ad: kisaAd(t2.gonderen.ad), an }, yol, ms);
    if (t2.durum === "dolu") await ekle(gonderen, "teklifDolu", { ad: kisaAd(t2.alan.ad), tesis: t2.tesisAd, an, neden: t2.doluNedeni && DOLU_METNI[t2.doluNedeni].bildirim }, yol, ms);
  }
  async function sikayet(e, s, ms) {
    if (!e) await ekle("y", "sikayetGeldi", { ad: s.edilen.ad }, `/yonetim/sikayet/${s.id}`, ms);
    const edilen = oyuncu(s.edilen.telefon);
    if (s.karar && !e?.karar) {
      await ekle(oyuncu(s.sikayetci.telefon), "sikayetSonuc", { ad: kisaAd(s.edilen.ad) }, "/rakip-bul", ms);
      if (s.karar.tur !== "gecersiz") await ekle(edilen, s.karar.tur === "uyari" ? "oyuncuUyari" : "profilKapandi", {}, "/oyuncu-profili", ms);
    }
    if (s.acildi && s.acildi !== e?.acildi) await ekle(edilen, "profilAcildi", {}, "/rakip-bul", ms);
  }
  const macOyunculari = (m) => (m.taraflar ? m.taraflar.map((k) => k.ad) : [m.sahip.ad, m.rakip]).join(" - ");
  const onayBekleyen = (m, ms) => m && sonucDurumu(m, ms) === "bekliyor" ? onaylayan(m) ?? null : null;
  async function mac(e, m, ms) {
    const yol = `/mac/${m.id}`;
    const oyuncular = macOyunculari(m);
    const skor = skorYazisi(skorHesapla(m.format, m.ilkServis, m.sayilar));
    if (m.yetkili && m.yetkili !== e?.yetkili && m.yetkili !== m.baslatan) await ekle(oyuncu(m.yetkili), "macYetki", { oyuncular }, yol, ms);
    const bekleyen = onayBekleyen(m, ms);
    const kendiGirdi = m.yetkili === bekleyen && e?.sayilar !== m.sayilar;
    if (bekleyen && bekleyen !== onayBekleyen(e, ms) && !kendiGirdi) await ekle(oyuncu(bekleyen), "macOnayBekler", { oyuncular, skor }, yol, ms, `sonuc:${m.id}:${m.sayilar}`);
    if (m.sonuc && m.sonuc !== e?.sonuc) {
      const yanitlayan = onaylayan(m);
      const digeri = m.taraflar?.find((k) => k.telefon !== yanitlayan)?.telefon ?? m.sahip.telefon;
      const ad = m.taraflar?.find((k) => k.telefon === yanitlayan)?.ad ?? m.rakip;
      await ekle(oyuncu(digeri), m.sonuc === "onaylandi" ? "macOnaylandi" : "macItiraz", { skor, ad }, yol, ms);
    }
  }
  const kayitlari = async (turnuvaId) => (await basvurular.hepsi({ turnuvaId })).filter((b) => b.turnuvaId === turnuvaId);
  const turnuvaMaclari = async (id) => {
    if (depo.turnuvaMaclari) return depo.turnuvaMaclari(id);
    const adet = Number(await depo.oku(`tmac_${id}_adet`) ?? 0);
    return (await Promise.all(Array.from({ length: adet }, (_, i) => json(`tmac_${id}-${i + 1}`)))).filter((m) => m !== null);
  };
  const macAni = (m) => m.yer ? anYaz(m.yer.gun, m.yer.saat) : void 0;
  const sirali = (l) => l.filter((m) => m.yer && !m.sonuc).sort((a, b) => macBasi(a) - macBasi(b));
  async function turnuva(e, t2, ms) {
    const yayimlandi = t2.program === "yayinda" && e?.program !== "yayinda";
    const iptal = t2.iptal && !e?.iptal;
    const uzadi = !yayimlandi && !iptal && e?.program === "yayinda" && e.bit !== t2.bit;
    if (!yayimlandi && !iptal && !uzadi) return;
    const kayitlar = await kayitlari(t2.id);
    if (uzadi) {
      for (const b of kayitlar.filter((x) => x.durum === "onayli")) await ekle(oyuncu(b.telefon), "turnuvaUzadi", { turnuva: t2.ad, tarih: gunParcala(t2.bit).kisaTarih }, `/turnuva/${t2.id}`, ms);
      return;
    }
    if (iptal) {
      const tesis2 = await tesisAdi(t2.tesisId);
      for (const b of kayitlar.filter(etkin)) await ekle(oyuncu(b.telefon), "turnuvaIptal", { turnuva: t2.ad, tesis: tesis2 }, `/turnuva/${t2.id}`, ms);
      return;
    }
    const liste = await turnuvaMaclari(t2.id);
    await planYaz(`turnuva_${t2.id}`, ms);
    for (const b of kayitlar.filter((x) => x.durum === "onayli")) {
      const ilk = sirali(liste.filter((m) => yani(m, b.id) !== null))[0];
      const rakip = ilk && kayitlar.find((x) => x.id === ilk.oyuncular[1 - yani(ilk, b.id)])?.ad;
      await ekle(oyuncu(b.telefon), "programYayin", { turnuva: t2.ad, ...rakip ? { mac: { an: macAni(ilk), rakip } } : {} }, rakip ? `/turnuva-maci/${ilk.id}` : `/turnuva-program/${t2.id}`, ms);
    }
  }
  async function basvuru(e, b, ms) {
    const t2 = await turnuvalar.oku(b.turnuvaId);
    if (!t2 || e?.durum === b.durum && e.kategoriId === b.kategoriId) return;
    const p = { turnuva: t2.ad, kategori: t2.kategoriler.find((k) => k.id === b.kategoriId)?.ad ?? "" };
    const yol = `/turnuva/${t2.id}`;
    const sahip = oyuncu(b.telefon);
    if (b.durum === "bekliyor") await ekle(`t_${t2.tesisId}`, "turnuvaKaydi", { ad: b.ad, ...p }, `/panel/turnuva/basvuru/${b.id}?turnuva=${t2.id}`, ms);
    if (b.durum === "onayli") await ekle(sahip, "kayitOnay", p, yol, ms);
    if (b.durum === "yedek") await ekle(sahip, "kayitYedek", p, yol, ms);
    if (b.durum === "reddedildi") await ekle(sahip, "kayitRet", p, yol, ms);
    if (b.durum === "cekildi") {
      if (b.cikaran === "tesis") await ekle(sahip, "kayitSon", p, yol, ms);
      else await ekle(`t_${t2.tesisId}`, "turnuvaCekildi", { ad: b.ad, turnuva: t2.ad }, `/panel/turnuva${t2.program ? "/program" : ""}/${t2.id}`, ms);
    }
  }
  async function turnuvaMaci(turnuvaId, degisen, ms) {
    const t2 = await turnuvalar.oku(turnuvaId);
    for (const { e, m } of degisen) if (m.yer && (e?.yer?.gun !== m.yer.gun || e.yer.saat !== m.yer.saat)) await planYaz(`tmac_${m.id}`, ms);
    if (t2?.program !== "yayinda" || t2.iptal) return;
    const kayitlar = await kayitlari(turnuvaId);
    const kisi = (id) => kayitlar.find((b) => b.id === id);
    const elemede = /* @__PURE__ */ new Set();
    for (const { e, m } of degisen) {
      const yol = `/turnuva-maci/${m.id}`;
      const an = macAni(m);
      const oyuncular = m.oyuncular.map((o) => kisi(o)?.ad ?? "").join(" - ");
      if (m.yer && m.degisiklik?.kendisi && JSON.stringify(m.degisiklik) !== JSON.stringify(e?.degisiklik)) await ekle(`t_${t2.tesisId}`, "macErtelendi", { oyuncular, an, kort: m.yer.kortAd }, `/panel/turnuva/mac/${m.id}`, ms);
      for (const yan of [0, 1]) {
        const b = kisi(m.oyuncular[yan]);
        const digeri = kisi(m.oyuncular[1 - yan]);
        if (!b || b.durum === "cekildi") continue;
        const hedef = oyuncu(b.telefon);
        if (!e) {
          if (elemede.has(b.id)) continue;
          elemede.add(b.id);
          await ekle(hedef, "eleme", { turnuva: t2.ad, tur: turAdi(m.tur), rakip: digeri?.ad, an }, yol, ms);
          continue;
        }
        if (m.sonuc) {
          if (JSON.stringify(m.sonuc) !== JSON.stringify(e.sonuc)) await ekle(hedef, "macSonuc", { oyuncular, skor: skorYazisi2(m.sonuc) }, yol, ms);
          continue;
        }
        if (!digeri || m.tur === 0 && e.oyuncular[yan] !== b.id) continue;
        const onceki = e.oyuncular[1 - yan];
        const yeriDegisti = JSON.stringify(e.yer) !== JSON.stringify(m.yer);
        if (e.oyuncular[yan] === b.id && onceki && onceki !== digeri.id) await ekle(hedef, "rakipDegisti", { turnuva: t2.ad, rakip: digeri.ad, an }, yol, ms);
        else if (m.yer && (!e.yer || e.oyuncular[yan] !== b.id)) await ekle(hedef, "macBelirlendi", { rakip: digeri.ad, an, kort: m.yer.kortAd }, yol, ms);
        else if (m.yer && yeriDegisti) {
          if (!(m.degisiklik?.kendisi && m.degisiklik.kim === b.id)) await ekle(hedef, "macSaati", { rakip: digeri.ad, an, kort: m.yer.kortAd }, yol, ms);
        } else if (!m.yer && yeriDegisti) {
          await ekle(hedef, "macSaatsiz", { rakip: digeri.ad, nedeniyle: Object.values(NEDENIYLE).find((n) => m.degisiklik?.aciklama?.includes(n)) }, yol, ms);
        }
      }
    }
  }
  async function tesis(e, k, ms) {
    const [onceki, durum] = [e?.dogrulama?.durum, k.dogrulama?.durum];
    if (onceki === durum) return;
    const t2 = await tesisler().tesis(k.id);
    if (!t2) return;
    const yol = `/yonetim/tesis/${k.id}`;
    if (durum === "bekliyor") await (e ? ekle("y", "yenidenIncele", { tesis: t2.ad }, yol, ms) : ekle("y", "incele", { tesis: t2.ad, semt: t2.semt }, yol, ms));
    if (durum === "onayli") await ekle(`t_${k.id}`, "tesisYayin", { tesis: t2.ad }, "/panel", ms);
    if (durum === "duzeltme") await ekle(`t_${k.id}`, "tesisDuzeltme", { tesis: t2.ad }, "/panel", ms);
  }
  async function bosalaniBildir(ms) {
    for (const t2 of await bosalanlar()) {
      const yol = `/tesis/${t2.tesisId}?kort=${t2.kortId}&gun=${t2.gun}&saat=${t2.saat}`;
      await ekle(oyuncu(t2.telefon), "saatBosaldi", { tesis: t2.tesisAd, kort: t2.kortAd, an: anYaz(t2.gun, t2.saat) }, yol, ms);
    }
  }
  async function uret(degisenler, ms) {
    const tmaclar = /* @__PURE__ */ new Map();
    for (const [anahtar2, { eski, yeni }] of degisenler) {
      if (eski === yeni) continue;
      const [tur, no] = [anahtar2.slice(0, anahtar2.indexOf("_")), anahtar2.slice(anahtar2.indexOf("_") + 1)];
      const [e, y] = [JSON.parse(eski ?? "null"), JSON.parse(yeni)];
      if (tur === "rez2") await rezervasyon(e, y, ms);
      if (tur === "paket") await paket(e, y, ms);
      if (tur === "davet") await davet(no, e, y, ms);
      if (tur === "teklif") await teklif(e, y, ms);
      if (tur === "sikayet") await sikayet(e, y, ms);
      if (tur === "mac") await mac(e, y, ms);
      if (tur === "turnuva") await turnuva(e, y, ms);
      if (tur === "turnuvakayit") await basvuru(e, y, ms);
      if (tur === "tesis") await tesis(e, y, ms);
      if (tur === "tmac") {
        const ayni = e && ["kategoriId", "tur", "grup", "sira"].every((a) => e[a] === y[a]);
        tmaclar.set(y.turnuvaId, [...tmaclar.get(y.turnuvaId) ?? [], { e: ayni ? e : null, m: y }]);
      }
      if (tur === "dersnotu" && y.paylasildi && !e?.paylasildi) {
        const r = await rezler.oku(no);
        if (r?.ders) await ekle(oyuncu(r.telefon), "dersNot", { antrenor: r.ders.antrenorAd, gun: gunParcala(r.gun).uzun }, `/rezervasyon/${no}`, ms);
      }
      if (tur === "hocalar") {
        const onceki = e ?? ORNEK_TESISLER.find((x) => x.id === no)?.antrenorler ?? [];
        const yeniler = y.filter((h) => !onceki.some((o) => o.telefon === h.telefon));
        if (yeniler.length > 0) for (const h of yeniler) await ekle(`a_${h.telefon}`, "hocaEklendi", { tesis: await tesisAdi(no) }, `/antrenor/saatler/${no}`, ms);
      }
    }
    for (const [id, liste] of tmaclar) await turnuvaMaci(id, liste, ms);
    if ([...degisenler.keys()].some((k) => !/^(mac|davet|teklif|sikayet)_/.test(k))) await bosalaniBildir(ms);
  }
  async function hatirlat(hedef) {
    const ms = simdi();
    const [tur, no] = [hedef[0], hedef.slice(2)];
    const geldi = (zaman, plan = 0) => zaman <= ms && zaman > plan && ms - zaman < SAKLAMA_GUN * 24 * SAAT_MS4;
    const kayitlar = tur === "o" ? await rezler.hepsi({ kisi: no }) : tur === "t" ? await rezler.hepsi({ tesisId: no }) : [];
    if (tur === "o") {
      await bosalaniBildir(ms);
      for (const r of kayitlar.filter((x) => x.telefon === no)) {
        const bas = baslangicMs(r.gun, r.saat);
        const yol = `/rezervasyon/${r.id}`;
        if (durumu(r, ms) === "suresi-doldu" && geldi(r.sonYanit)) await ekle(hedef, "rezSure", { tesis: r.tesisAd, an: anYaz(r.gun, r.saat) }, yol, r.sonYanit, `sure:${r.id}`);
        if (r.kayit !== "onayli") continue;
        const plan = await planOku(`rez2_${r.id}`);
        const son = bas - (r.iptalSaat ?? 0) * SAAT_MS4;
        const zaman = hatirlatmaZamani(r.ders ? son - 3 * SAAT_MS4 : bas - 2 * SAAT_MS4);
        if (!geldi(zaman, plan)) continue;
        if (r.ders) await ekle(hedef, "dersHatirlat", { an: anYaz(r.gun, r.saat), antrenor: r.ders.antrenorAd, son: sonYaz(son) }, yol, zaman, `rez:${r.id}`);
        else await ekle(hedef, "rezHatirlat", { tesis: r.tesisAd, kort: r.kortAd, saat: saatYaz(r.saat), yarin: zaman < baslangicMs(r.gun, 0) }, yol, zaman, `rez:${r.id}`);
      }
      for (const r of kayitlar.filter((x) => x.telefon !== no && (x.kayit === "onayli" || durumu(x, ms) === "suresi-doldu"))) {
        if (!(await davetliler(depo)(r.id)).some((d) => d.telefon === no)) continue;
        const yol = `/davet/${r.id}`;
        if (r.kayit !== "onayli") {
          if (geldi(r.sonYanit)) await ekle(hedef, "davetRet", { tesis: r.tesisAd, an: anYaz(r.gun, r.saat) }, yol, r.sonYanit, `sure:${r.id}`);
          continue;
        }
        const zaman = hatirlatmaZamani(baslangicMs(r.gun, r.saat) - 2 * SAAT_MS4);
        const plan = Math.max(await planOku(`rez2_${r.id}`), await planOku(`davetli_${r.id}_${no}`));
        if (geldi(zaman, plan)) await ekle(hedef, "rezHatirlat", { tesis: r.tesisAd, kort: r.kortAd, saat: saatYaz(r.saat), yarin: zaman < baslangicMs(r.gun, 0) }, yol, zaman, `rez:${r.id}`);
      }
      for (const t2 of (await teklifler.hepsi({ kisi: no })).filter((x) => x.gonderen.telefon === no && teklifDurumu(x, ms) === "suresi-doldu")) {
        if (geldi(t2.sonYanit)) await ekle(hedef, "teklifSure", { ad: kisaAd(t2.alan.ad), an: anYaz(t2.gun, t2.saat) }, `/teklif/${t2.id}`, t2.sonYanit, `teklif:${t2.id}`);
      }
      for (const p of (await paketler.hepsi({ kisi: no })).filter((x) => x.telefon === no && x.sonGun)) {
        const ozet = { paket: p, sayim: say(p, kayitlar) };
        if (paketDurumu(ozet, ms) !== "aktif") continue;
        const plan = await planOku(`paket_${p.id}`);
        for (const once of PAKET_HATIRLATMA_GUN) {
          const zaman = baslangicMs(gunEkle(p.sonGun, -once), 10);
          if (geldi(zaman, plan)) await ekle(hedef, "paketHatirlat", { kalan: ozet.sayim.kalan, tarih: gunParcala(p.sonGun).kisaTarih }, `/paket/${p.id}`, zaman, `paket:${p.id}:${p.sonGun}:${once}`);
        }
      }
      for (const m of (await maclar.hepsi({ kisi: no })).filter((x) => onayBekleyen(x, ms) === no)) {
        const zaman = hatirlatmaZamani(m.sureSonu + (ONAY_SURESI_SAAT - 12) * SAAT_MS4);
        if (geldi(zaman)) await ekle(hedef, "macSon12", { oyuncular: macOyunculari(m) }, `/mac/${m.id}`, zaman, `son12:${m.id}`);
      }
      for (const b of (await basvurular.hepsi({ kisi: no })).filter((x) => x.telefon === no && x.durum === "onayli")) {
        const t2 = await turnuvalar.oku(b.turnuvaId);
        if (t2?.program !== "yayinda" || t2.iptal) continue;
        const kisiler = await kayitlari(t2.id);
        for (const m of sirali(await turnuvaMaclari(t2.id)).filter((x) => yani(x, b.id) !== null)) {
          const bas = macBasi(m);
          const rakip = kisiler.find((x) => x.id === m.oyuncular[1 - yani(m, b.id)])?.ad;
          if (!rakip) continue;
          const plan = Math.max(await planOku(`tmac_${m.id}`), await planOku(`turnuva_${t2.id}`));
          const yol = `/turnuva-maci/${m.id}`;
          const yarin = birGunOnce(bas);
          const yakin = hatirlatmaZamani(bas - 2 * SAAT_MS4);
          const ayniGun = yakin >= baslangicMs(m.yer.gun, 0);
          const p = { an: macAni(m), kort: m.yer.kortAd, rakip, gelis: saatDakika(bas - t2.varisDakika * DAKIKA_MS) };
          const aksam = geldi(yarin, plan) ? yarin : !ayniGun && geldi(yakin, plan) ? yakin : null;
          if (aksam !== null) await ekle(hedef, "macYarin", p, yol, aksam, `yarin:${m.id}:${bas}`);
          if (ayniGun && geldi(yakin, plan)) await ekle(hedef, "macHatirlat", { rakip, saat: saatYaz(m.yer.saat), kort: m.yer.kortAd }, yol, yakin, `yakin:${m.id}:${bas}`);
        }
      }
    }
    if (tur === "t") {
      const kendi = kayitlar.filter((r) => r.tesisId === no);
      for (const r of kendi.filter((x) => x.kayit === "bekliyor" && x.sonYanit)) {
        const zaman = await planOku(`talepuyari_${r.id}`);
        if (geldi(zaman)) await ekle(hedef, "talepSure", { ad: r.ad, an: anYaz(r.gun, r.saat), son: sonYaz(r.sonYanit) }, `/panel/rezervasyon/${r.id}`, zaman, `sure:${r.id}`);
      }
      const bekleyen = kendi.filter((r) => katilimBekler(r, ms));
      const kapanis = bekleyen.length > 0 ? (await tesisler().tesis(no))?.kapanis : void 0;
      for (const gun of kapanis ? new Set(bekleyen.map((r) => r.gun)) : []) {
        const zaman = baslangicMs(gun, kapanis);
        if (geldi(zaman)) await ekle(hedef, "katilimlar", { sayi: bekleyen.filter((r) => r.gun === gun).length }, "/panel/dersler", zaman, `katilim:${gun}`);
      }
    }
    if (tur === "a") {
      const gunler = /* @__PURE__ */ new Map();
      for (const r of (await hocaDersleri(no)).filter((x) => x.kayit === "onayli").sort((a, b) => a.saat - b.saat)) {
        const bitis = baslangicMs(r.gun, bitisi(r));
        if (katilimBekler(r, ms) && geldi(bitis)) await ekle(hedef, "hocaKatilim", { ad: r.ad, saat: saatYaz(r.saat) }, `/antrenor/ders/${r.id}`, bitis, `katilim:${r.id}`);
        gunler.set(r.gun, [...gunler.get(r.gun) ?? [], r]);
      }
      for (const [gun, liste] of gunler) {
        const zaman = oncekiAksam(gun);
        const bilinen = [];
        for (const r of liste) if (geldi(zaman, await planOku(`rez2_${r.id}`))) bilinen.push(r);
        if (bilinen.length > 0) await ekle(hedef, "hocaGun", { sayi: bilinen.length, saat: saatYaz(bilinen[0].saat), ad: bilinen[0].ad, kort: bilinen[0].kortAd }, "/antrenor", zaman, `gun:${gun}`);
      }
    }
  }
  const ayarAnahtari = (telefon) => `bilayar_${telefon}`;
  const ayar = async (telefon) => await json(ayarAnahtari(telefon)) ?? { izin: null, kapali: [] };
  const ayarYaz = (telefon, degisen) => sirayla(async () => {
    const a = await ayar(telefon);
    await depo.yaz(ayarAnahtari(telefon), JSON.stringify({ ...a, ...degisen(a) }));
  });
  const servis = {
    liste: (hedef) => sirayla(async () => {
      await hatirlat(hedef);
      const ms = simdi();
      return (await kutu(hedef).hepsi()).filter((b) => b.zaman <= ms && ms - b.zaman < SAKLAMA_GUN * 24 * SAAT_MS4).reverse().sort((a, b) => b.zaman - a.zaman).map(({ tekil: _, ...b }) => b);
    }),
    okundu: (hedef, id) => sirayla(async () => {
      const b = await kutu(hedef).oku(id);
      if (b && !b.okundu) await kutu(hedef).yaz({ ...b, okundu: true });
    }),
    hepsiOkundu: (hedef) => sirayla(async () => {
      for (const b of await kutu(hedef).hepsi()) if (!b.okundu) await kutu(hedef).yaz({ ...b, okundu: true });
    }),
    ayar,
    izinYaz: (telefon, izin) => ayarYaz(telefon, () => ({ izin })),
    iletisimYaz: (telefon, onay) => ayarYaz(telefon, () => ({ iletisim: { onay, zaman: simdi() } })),
    grupYaz: (telefon, grup, acik2) => ayarYaz(telefon, ({ kapali }) => ({ kapali: acik2 ? kapali.filter((g) => g !== grup) : [.../* @__PURE__ */ new Set([...kapali, grup])] }))
  };
  return {
    servis,
    uret,
    hatirlat,
    bosalaniBildir,
    /** Bildirimler, işlem tamamlandıktan sonra sıradaki iş olarak üretilir. */
    islendi(degisenler, bitti) {
      const ms = simdi();
      sirayla(async () => {
        bitti();
        await uret(degisenler, ms);
      }).catch(() => {
      });
    }
  };
}

// src/rakip/ornekServis.ts
var hata4 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
var NEDEN = { dolu: "dolu", sinir: "sinir", "ucret-degisti": "ucret" };
var ULASILAMAZ = "Bu oyuncu şu anda maç teklifi almamaktadır.";
function ornekRakip({ depo, simdi, sirayla, kortDenetle, kortAyir, rakipEkle, cakisir, turnuvaMaclari, turnuvaDereceleri }) {
  const profiller = koleksiyon(depo, "profil");
  const teklifler = koleksiyon(depo, "teklif");
  const maclar = koleksiyon(depo, "mac");
  const kendi = async (telefon) => (await profiller.hepsi({ kisi: telefon })).find((p) => p.telefon === telefon) ?? null;
  const engelVar = (a, b) => Boolean(a.engelli?.includes(b.id) || b.engelli?.includes(a.id));
  const bekliyor = (t2) => teklifDurumu(t2, simdi()) === "bekliyor";
  const arasinda = (t2, a, b) => t2.gonderen.no === a && t2.alan.no === b || t2.gonderen.no === b && t2.alan.no === a;
  const kesisir = (a, b) => a.gun === b.gun && a.saat < bitisi(b) && b.saat < bitisi(a);
  const macSayilari = async (kisi) => {
    const [sayi, ms] = [/* @__PURE__ */ new Map(), simdi()];
    for (const m of await maclar.hepsi({ kisi })) {
      if (sonucDurumu(m, ms) !== "onaylandi") continue;
      for (const tel of m.taraflar ? m.taraflar.map((k) => k.telefon) : [m.sahip.telefon, m.rakipTelefon]) if (tel) sayi.set(tel, (sayi.get(tel) ?? 0) + 1);
    }
    for (const { taraflar } of await turnuvaMaclari(kisi)) for (const { telefon } of taraflar) if (telefon) sayi.set(telefon, (sayi.get(telefon) ?? 0) + 1);
    return sayi;
  };
  const ozetler = async (telefon) => {
    const [kort, turnuva] = await Promise.all([maclar.hepsi({ kisi: telefon }), turnuvaMaclari(telefon)]);
    return [...kort.map((m) => macOzeti(m, telefon, simdi())), ...turnuva.map((m) => turnuvaMaciOzeti(m, telefon))].filter((x) => x !== null);
  };
  const gorunenProfil = async (telefon, no) => {
    const [ben, p] = await Promise.all([kendi(telefon), profiller.oku(no)]);
    return ben && p && (p.id === ben.id || profilAcik(p) && !engelVar(ben, p)) ? { ben, p } : null;
  };
  const adlandir = async (liste, ben) => {
    const kisiler = await profiller.hepsi({ kisi: liste.flatMap((x) => x.rakip.telefon ?? []) });
    return liste.map((x) => {
      const r = x.rakip.telefon ? kisiler.find((k) => k.telefon === x.rakip.telefon) : void 0;
      return { ...x.ozet, rakip: r && profilAcik(r) && !(ben && engelVar(ben, r)) ? kisaAd(r.ad) : null };
    });
  };
  const kart = (p, sayilar) => ({ no: p.id, ad: kisaAd(p.ad), seviye: p.seviye, sehir: profilIli(p), semtler: p.semtler, vakitler: p.vakitler, tanitim: p.tanitim, mac: sayilar.get(p.telefon) ?? 0 });
  const gorunen = (t2, telefon) => {
    const { gonderen, alan, karsiTeklif: _, rezId, ...ortak } = t2;
    if (gonderen.telefon !== telefon && alan.telefon !== telefon) return null;
    const gelen = alan.telefon === telefon;
    const rakip = gelen ? gonderen : alan;
    return { ...ortak, gelen, rakip: { no: rakip.no, ad: t2.durum === "kabul" ? rakip.ad : kisaAd(rakip.ad) }, rezId: rezId ?? null };
  };
  const kapat = async (no, digeri) => {
    for (const t2 of await teklifler.hepsi({ no })) if (bekliyor(t2) && (digeri ? arasinda(t2, no, digeri) : [t2.gonderen.no, t2.alan.no].includes(no))) await teklifler.yaz({ ...t2, durum: t2.gonderen.no === no ? "geri" : "ret" });
  };
  const servis = {
    async profil(telefon) {
      const p = await kendi(telefon);
      return p && { no: p.id, seviye: p.seviye, sehir: profilIli(p), semtler: p.semtler, vakitler: p.vakitler, tanitim: p.tanitim, gorunur: p.gorunur, yonetim: p.yonetim ?? null };
    },
    profilKaydet: ({ telefon, ad }, b) => sirayla(async () => {
      const sorun = profilHatasi(b);
      if (sorun) throw new RezervasyonHatasi("gecersiz", sorun);
      const bilgi = { telefon, ad, seviye: b.seviye, sehir: ilBul(profilIli(b)), semtler: b.semtler, vakitler: b.vakitler, tanitim: b.tanitim.trim().replace(/\s+/g, " "), gorunur: b.gorunur };
      const eski = await kendi(telefon);
      if (eski) await profiller.yaz({ ...eski, ...bilgi });
      else await profiller.ekle((id) => ({ id, ...bilgi }));
    }),
    async oyuncular(telefon) {
      const ben = await kendi(telefon);
      if (!ben || ben.yonetim?.tur === "kapali") return [];
      const liste = (await profiller.hepsi({ il: profilIli(ben) })).filter((p) => p.id !== ben.id && ayniIl(profilIli(p), profilIli(ben)) && profilAcik(p) && !engelVar(ben, p));
      const sayilar = await macSayilari(liste.map((p) => p.telefon));
      return liste.map((p) => kart(p, sayilar));
    },
    async oyuncu(telefon, no) {
      const [ben, p] = await Promise.all([kendi(telefon), profiller.oku(no)]);
      return ben && p && p.id !== ben.id && profilAcik(p) && !engelVar(ben, p) ? kart(p, await macSayilari([p.telefon])) : null;
    },
    async paylasilanMaclar(telefon, no) {
      const g = await gorunenProfil(telefon, no);
      return g ? adlandir((await ozetler(g.p.telefon)).filter((x) => g.p.paylasilan?.includes(x.ozet.id)), g.ben) : [];
    },
    async aradakiMaclar(telefon, no) {
      const g = await gorunenProfil(telefon, no);
      if (!g || g.p.id === g.ben.id) return [];
      return (await ozetler(telefon)).filter((x) => x.ozet.onayli && x.rakip.telefon === g.p.telefon).map((x) => ({ ...x.ozet, rakip: kisaAd(g.p.ad) }));
    },
    async dereceler(telefon, no) {
      const g = await gorunenProfil(telefon, no);
      return g ? (await turnuvaDereceleri(g.p.telefon)).filter((d) => g.p.paylasilan?.includes(d.id)) : [];
    },
    async paylasilabilirDereceler(telefon) {
      const [ben, liste] = await Promise.all([kendi(telefon), turnuvaDereceleri(telefon)]);
      return liste.map((d) => ({ ...d, paylasildi: Boolean(ben?.paylasilan?.includes(d.id)) }));
    },
    sonucOzetleri: async (telefon, idler) => adlandir((await ozetler(telefon)).filter((x) => idler.includes(x.ozet.id)), await kendi(telefon)),
    async paylasilabilirMaclar(telefon) {
      const [ben, hepsi] = await Promise.all([kendi(telefon), ozetler(telefon)]);
      return hepsi.map((x) => ({ ...x.ozet, rakip: x.rakip.ad, paylasildi: Boolean(ben?.paylasilan?.includes(x.ozet.id)) }));
    },
    paylasimDegistir: (telefon, { ekle = [], cikar = [] }) => sirayla(async () => {
      const [ben, hepsi, dereceler] = await Promise.all([kendi(telefon), ozetler(telefon), turnuvaDereceleri(telefon)]);
      if (!ben) throw hata4("Maç paylaşabilmek için oyuncu profili oluşturmanız gerekmektedir.");
      if (!ekle.every((id) => hepsi.some((x) => x.ozet.id === id) || dereceler.some((x) => x.id === id))) throw hata4("Seçtiğiniz maçlardan biri artık paylaşılamamaktadır. Lütfen listeyi kontrol ediniz.");
      const paylasilan = [.../* @__PURE__ */ new Set([...ben.paylasilan ?? [], ...ekle])].filter((id) => !cikar.includes(id));
      if (paylasilan.length > EN_COK_PAYLASIM && ekle.length > 0) throw new RezervasyonHatasi("sinir", `Profilinizde en fazla ${EN_COK_PAYLASIM} maç ve derece paylaşabilirsiniz.`);
      await profiller.yaz({ ...ben, paylasilan });
    }),
    engelle: (telefon, no) => sirayla(async () => {
      const [ben, p] = await Promise.all([kendi(telefon), profiller.oku(no)]);
      if (!ben || !p || p.id === ben.id) throw hata4("Bu oyuncu bulunamadı.");
      await profiller.yaz({ ...ben, engelli: [.../* @__PURE__ */ new Set([...ben.engelli ?? [], no])] });
      await kapat(ben.id, no);
    }),
    engelKaldir: (telefon, no) => sirayla(async () => {
      const ben = await kendi(telefon);
      if (ben) await profiller.yaz({ ...ben, engelli: ben.engelli?.filter((x) => x !== no) });
    }),
    async engelliler(telefon) {
      const ben = await kendi(telefon);
      return (await Promise.all((ben?.engelli ?? []).map((no) => profiller.oku(no)))).filter((p) => p !== null).map((p) => ({ no: p.id, ad: kisaAd(p.ad) }));
    },
    teklifEt: (kisi, { rakipNo, secim, paylasim, mesaj }) => sirayla(async () => {
      const [ben, rakip, hepsi] = await Promise.all([kendi(kisi.telefon), profiller.oku(rakipNo), teklifler.hepsi({ kisi: kisi.telefon })]);
      const ms = simdi();
      if (!ben) throw hata4("Maç teklif edebilmek için oyuncu profili oluşturmanız gerekmektedir.");
      if (ben.yonetim?.tur === "kapali") throw hata4("Oyuncu profiliniz platform yönetimi tarafından kapatıldığı için maç teklif edemezsiniz.");
      if (!ben.gorunur) throw hata4("Maç teklif edebilmek için profilinizin diğer oyunculara açık olması gerekmektedir.");
      if (!rakip || rakip.id === ben.id || !profilAcik(rakip) || engelVar(ben, rakip)) throw hata4(ULASILAMAZ);
      if (!teklifEdilebilir(secim.gun, secim.saat, ms)) throw new RezervasyonHatasi("gecersiz", `Maç, en erken ${EN_ERKEN_SAAT} saat sonrası için teklif edilebilir.`);
      const acik2 = hepsi.filter(bekliyor);
      if (acik2.some((t2) => t2.gonderen.no === ben.id && t2.alan.no === rakipNo)) throw hata4("Bu oyuncuya gönderdiğiniz bir teklif yanıt beklemektedir.");
      if (acik2.filter((t2) => t2.gonderen.no === ben.id).length >= EN_COK_TEKLIF) throw new RezervasyonHatasi("sinir", `Aynı anda en fazla ${EN_COK_TEKLIF} teklifiniz yanıt bekleyebilir. Yeni teklif için bekleyen tekliflerinizden birini geri çekebilirsiniz.`);
      const { tesis, kort, tutar } = await kortDenetle(kisi, secim);
      const yanitlanan = acik2.filter((t2) => t2.gonderen.no === rakipNo && t2.alan.no === ben.id);
      for (const t2 of yanitlanan) await teklifler.yaz({ ...t2, durum: "karsi" });
      const { id } = await teklifler.ekle((no) => ({
        id: no,
        gonderen: { no: ben.id, telefon: kisi.telefon, ad: kisi.ad },
        alan: { no: rakip.id, telefon: rakip.telefon, ad: rakip.ad },
        tesisId: tesis.id,
        tesisAd: tesis.ad,
        semt: tesis.semt,
        kortId: kort.id,
        kortAd: kort.ad,
        zemin: kort.zemin,
        kapali: kort.kapali,
        gun: secim.gun,
        saat: secim.saat,
        sure: secim.sure,
        tutar,
        paylasim,
        mesaj: mesaj.trim().replace(/\s+/g, " ").slice(0, EN_UZUN_MESAJ),
        ...yanitlanan.length > 0 && { karsiTeklif: true },
        durum: "bekliyor",
        sonYanit: teklifSonu(secim.gun, secim.saat, ms)
      }));
      return id;
    }),
    teklifler: async (telefon) => (await teklifler.hepsi({ kisi: telefon })).reverse().map((t2) => gorunen(t2, telefon)).filter((t2) => t2 !== null),
    async teklif(telefon, id) {
      const t2 = await teklifler.oku(id);
      return t2 && gorunen(t2, telefon);
    },
    geriCek: (telefon, id) => sirayla(async () => {
      const t2 = await teklifler.oku(id);
      if (t2?.gonderen.telefon !== telefon || !bekliyor(t2)) throw hata4("Bu teklif yanıtlanmış veya süresi dolmuştur.");
      await teklifler.yaz({ ...t2, durum: "geri" });
    }),
    yanitla: (telefon, id, yanit) => sirayla(async () => {
      const t2 = await teklifler.oku(id);
      if (t2?.alan.telefon !== telefon || !bekliyor(t2)) throw hata4("Bu teklif geri çekilmiş veya yanıt süresi dolmuştur.");
      if (yanit === "ret") return teklifler.yaz({ ...t2, durum: "ret" });
      const { tesisId, kortId, gun, saat, sure, tutar, gonderen, alan } = t2;
      const ayrilamadi = async (doluNedeni) => {
        await teklifler.yaz({ ...t2, durum: "dolu", doluNedeni });
        throw hata4(`${DOLU_METNI[doluNedeni].gelen} Rakibinize farklı bir saat önerebilirsiniz.`);
      };
      if (await cakisir(gonderen.telefon, t2)) return ayrilamadi("cakisma");
      let r;
      try {
        r = await kortAyir({ telefon: gonderen.telefon, ad: gonderen.ad }, { tesisId, kortId, gun, saat, sure, tutar });
      } catch (e) {
        if (!(e instanceof RezervasyonHatasi)) throw e;
        return ayrilamadi(NEDEN[e.tur] ?? "kural");
      }
      await rakipEkle(r.id, { telefon: alan.telefon, ad: alan.ad });
      await teklifler.yaz({ ...t2, durum: "kabul", rezId: r.id });
      for (const x of await teklifler.hepsi({ no: [gonderen.no, alan.no] })) if (x.id !== id && bekliyor(x) && [gonderen.no, alan.no].includes(x.gonderen.no) && kesisir(x, t2)) await teklifler.yaz({ ...x, durum: "geri" });
    })
  };
  return { servis, teklifleriKapat: (no) => kapat(no) };
}

// src/yonetim/ornekServis.ts
var YONETICI = { telefon: "5550000099", ad: "Ece Duman" };
function yoneticiDenetle(telefon) {
  if (telefon !== YONETICI.telefon) throw new RezervasyonHatasi("degistirilemez", "Bu işlem için platform yöneticisi yetkisi gerekmektedir.");
}

// src/sikayet/kurallar.ts
var NEDENLER = [
  { deger: "davranis", ad: "Rahatsız edici davranış", not: "Hakaret, tehdit veya ısrarlı rahatsızlık" },
  { deger: "gelmedi", ad: "Maça gelmedi", not: "Kesinleşen maça haber vermeden katılmadı" },
  { deger: "profil", ad: "Yanıltıcı profil", not: "Seviye veya kişi bilgisi gerçeği yansıtmıyor" },
  { deger: "icerik", ad: "Uygunsuz içerik", not: "Tanıtım yazısı veya teklif notu" },
  { deger: "diger", ad: "Diğer neden", not: "Açıklama yazmanız gerekmektedir" }
];
var EN_UZUN_ACIKLAMA = 300;
var EN_KISA_ACIKLAMA = 10;
var EN_COK_SIKAYET = 5;
function sikayetHatasi({ neden, aciklama }) {
  if (!NEDENLER.some((n) => n.deger === neden)) return "Şikâyet nedenini seçiniz.";
  const uzunluk = aciklama.trim().length;
  if (neden === "diger" && uzunluk < EN_KISA_ACIKLAMA) return `Açıklama en az ${EN_KISA_ACIKLAMA} karakter olmalıdır.`;
  if (uzunluk > EN_UZUN_ACIKLAMA) return `Açıklama en fazla ${EN_UZUN_ACIKLAMA} karakter olabilir.`;
  return null;
}

// src/sikayet/ornekServis.ts
var hata5 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
var gecersiz = (metin) => new RezervasyonHatasi("gecersiz", metin);
var sade2 = (metin) => metin.trim().replace(/\s+/g, " ");
function ornekSikayet({ depo, simdi, sirayla, engelle, teklifleriKapat, yetki = yoneticiDenetle }) {
  const sikayetler = koleksiyon(depo, "sikayet");
  const profiller = koleksiyon(depo, "profil");
  const teklifler = koleksiyon(depo, "teklif");
  const rezler = koleksiyon(depo, "rez2");
  const aradakiler = async (a, b) => (await teklifler.hepsi({ no: a })).filter((t2) => t2.gonderen.no === a && t2.alan.no === b || t2.gonderen.no === b && t2.alan.no === a);
  const sonMac = async (liste, a, b) => {
    const teklifle = new Set(liste.map((t2) => t2.rezId));
    const oynanan = [];
    for (const r2 of await rezler.hepsi({ kisi: [a, b].filter(Boolean) })) {
      if (r2.kayit !== "onayli" || r2.ders || baslangicMs(r2.gun, r2.saat) > simdi()) continue;
      const oyuncular = [r2.telefon, ...(await davetliler(depo)(r2.id)).map((k) => k.telefon)];
      if (teklifle.has(r2.id) || [a, b].every((telefon) => telefon && oyuncular.includes(telefon))) oynanan.push(r2);
    }
    const r = oynanan.sort((x, y) => baslangicMs(y.gun, y.saat) - baslangicMs(x.gun, x.saat))[0];
    return r ? { tesisAd: r.tesisAd, gun: r.gun, saat: r.saat } : null;
  };
  const bul = async (telefon, no) => {
    const [ben, p, hepsi] = await Promise.all([profiller.hepsi({ kisi: telefon }).then((l) => l.find((x) => x.telefon === telefon)), profiller.oku(no), sikayetler.hepsi({ kisi: telefon })]);
    if (!ben || !p || p.id === ben.id) return null;
    const ortak = await aradakiler(ben.id, no);
    if (!profilAcik(p) && ortak.length === 0) return null;
    const acik2 = hepsi.filter((s) => s.sikayetci.no === ben.id && !s.karar);
    return { ben, p, acik: acik2, bekleyen: acik2.some((s) => s.edilen.no === no), macVar: await sonMac(ortak, telefon, p.telefon) !== null };
  };
  const ozet = ({ id, neden, sikayetci, edilen, zaman, karar }) => ({ id, neden, sikayetci: sikayetci.ad, edilen: edilen.ad, zaman, karar: karar ?? null });
  return {
    oyuncu: {
      async hedef(telefon, no) {
        const b = await bul(telefon, no);
        return b && { ad: kisaAd(b.p.ad), bekleyen: b.bekleyen, macVar: b.macVar, engelli: b.ben.engelli?.includes(no) ?? false };
      },
      async gonder(telefon, no, istek) {
        await sirayla(async () => {
          const sorun = sikayetHatasi(istek);
          if (sorun) throw gecersiz(sorun);
          const b = await bul(telefon, no);
          if (!b) throw hata5("Bu oyuncu bulunamadı.");
          if (b.bekleyen) throw hata5("Bu oyuncu hakkındaki şikâyetiniz incelenmektedir.");
          if (istek.neden === "gelmedi" && !b.macVar) throw gecersiz("Bu neden, yalnızca saati geçmiş ortak bir maçınız varsa seçilebilir.");
          if (b.acik.length >= EN_COK_SIKAYET) throw new RezervasyonHatasi("sinir", `Aynı anda en fazla ${EN_COK_SIKAYET} şikâyetiniz inceleme bekleyebilir.`);
          const taraf = (p) => ({ no: p.id, telefon: p.telefon, ad: p.ad });
          await sikayetler.ekle((id) => ({ id, sikayetci: taraf(b.ben), edilen: taraf(b.p), neden: istek.neden, aciklama: sade2(istek.aciklama), tanitim: b.p.tanitim, zaman: simdi() }));
        });
        if (istek.engelle) await engelle(telefon, no);
      }
    },
    panel: {
      async listele(telefon) {
        yetki(telefon);
        return (await sikayetler.hepsi()).map(ozet).sort((a, b) => b.zaman - a.zaman);
      },
      async getir(telefon, id) {
        yetki(telefon);
        const s = await sikayetler.oku(id);
        if (!s) return null;
        const [ortak, p, hepsi] = await Promise.all([aradakiler(s.sikayetci.no, s.edilen.no), profiller.oku(s.edilen.no), sikayetler.hepsi({ no: s.edilen.no })]);
        const diger = hepsi.filter((x) => x.id !== id && x.edilen.no === s.edilen.no);
        return {
          ...ozet(s),
          aciklama: s.aciklama,
          tanitim: s.tanitim,
          notlar: ortak.filter((t2) => t2.gonderen.no === s.edilen.no && t2.mesaj).map((t2) => t2.mesaj),
          sonMac: await sonMac(ortak, s.sikayetci.telefon, s.edilen.telefon),
          gecmis: { sikayet: diger.length, uyari: diger.filter((x) => x.karar?.tur === "uyari").length },
          profil: !p ? "yok" : p.yonetim?.tur === "kapali" ? "kapali" : "acik"
        };
      },
      sonuclandir: (telefon, id, tur, aciklama) => sirayla(async () => {
        yetki(telefon);
        const s = await sikayetler.oku(id);
        if (!s || s.karar) throw hata5("Bu şikâyet daha önce sonuçlandırılmıştır.");
        const metin = tur === "gecersiz" ? "" : sade2(aciklama);
        const zaman = simdi();
        if (tur !== "gecersiz") {
          if (metin.length < EN_KISA_ACIKLAMA || metin.length > EN_UZUN_ACIKLAMA) throw gecersiz("Oyuncuya iletilecek açıklama belirtilmelidir.");
          const p = await profiller.oku(s.edilen.no);
          if (!p) throw hata5("Oyuncunun hesabı silindiği için bu karar uygulanamaz.");
          if (tur === "uyari" && p.yonetim?.tur === "kapali") throw hata5("Profili kapalı olan oyuncuya uyarı gönderilemez.");
          await profiller.yaz({ ...p, yonetim: { tur: tur === "kapat" ? "kapali" : "uyari", aciklama: metin, zaman } });
          if (tur === "kapat") await teklifleriKapat(p.id);
        }
        await sikayetler.yaz({ ...s, karar: { tur, aciklama: metin, zaman } });
      }),
      profilAc: (telefon, id) => sirayla(async () => {
        yetki(telefon);
        const s = await sikayetler.oku(id);
        const p = s && await profiller.oku(s.edilen.no);
        if (!p || p.yonetim?.tur !== "kapali") throw hata5("Bu oyuncunun profili kapalı değildir.");
        if (p.vakitler.length === 0) await profiller.sil(p.id);
        else await profiller.yaz({ ...p, yonetim: void 0 });
        await sikayetler.yaz({ ...s, acildi: simdi() });
      })
    }
  };
}

// src/rezervasyon/takip.ts
var EN_COK_TAKIP = 5;
var takipte = (t2, ms) => !t2.bitti && ms < baslangicMs(t2.gun, t2.saat);
var ayniSaat = (a, b) => a.tesisId === b.tesisId && a.kortId === b.kortId && a.gun === b.gun && a.saat === b.saat;
var kendiSaati = (kendi, s, ms) => kendi.some((r) => r.tesisId === s.tesisId && r.kortId === s.kortId && r.gun === s.gun && saatleri(r).includes(s.saat) && acik(r, ms));
function ornekTakip({ depo, simdi, sirayla, tesisler, rezler }) {
  const kayitlar = koleksiyon(depo, "takip");
  const surenler = async (kisi) => (await kayitlar.hepsi({ suren: true, ...kisi ? { kisi } : {} })).filter((t2) => takipte(t2, simdi()));
  const kiralanir = async (s) => {
    const [tesis, dolu] = await Promise.all([tesisler().tesis(s.tesisId), tesisler().doluSaatler(s.tesisId, s.gun)]);
    return tesis !== null && tesis.yayinda !== false && kiralanabilir(bosSaatler(tesis, s.kortId, s.gun, dolu, simdi()), tesis.enAzSure).includes(s.saat);
  };
  const servis = {
    listele: async (telefon) => (await surenler(telefon)).filter((t2) => t2.telefon === telefon).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)),
    ekle: (telefon, { tesisId, kortId, gun, saat }) => sirayla(async () => {
      const secim = { tesisId, kortId, gun, saat };
      const [tesis, suren, rez] = await Promise.all([tesisler().tesis(tesisId), servis.listele(telefon), rezler.hepsi({ kisi: telefon })]);
      const kort = tesis?.kortlar.find((k) => k.id === kortId);
      const mevcut = suren.find((t2) => ayniSaat(t2, secim));
      if (mevcut) return mevcut;
      if (!tesis || !kort || saat < tesis.acilis || saat >= tesis.kapanis || simdi() >= baslangicMs(gun, saat)) throw new RezervasyonHatasi("gecersiz", "Bu saat artık takip edilememektedir.");
      if (kendiSaati(rez.filter((r) => r.telefon === telefon), secim, simdi())) throw new RezervasyonHatasi("gecersiz", "Bu saat sizin rezervasyonunuza aittir.");
      if (await kiralanir(secim)) throw new RezervasyonHatasi("gecersiz", "Bu saat az önce boşalmıştır. Hemen rezervasyon oluşturabilirsiniz.");
      if (suren.length >= EN_COK_TAKIP) throw new RezervasyonHatasi("sinir", `Aynı anda en fazla ${EN_COK_TAKIP} saati takip edebilirsiniz. Yeni bir saat için mevcut takiplerinizden birini bırakabilirsiniz.`);
      return kayitlar.ekle((id) => ({ id, telefon, ...secim, tesisAd: tesis.ad, kortAd: kort.ad }));
    }),
    birak: (telefon, id) => sirayla(async () => {
      const t2 = await kayitlar.oku(id);
      if (t2?.telefon === telefon) await kayitlar.yaz({ ...t2, bitti: true });
    })
  };
  return {
    servis,
    /** Boşalan saatlerin takibini bitirir ve bildirilecekleri verir; sıradaki bir işin içinden çağrılır. */
    async bosalanlar() {
      const suren = await surenler();
      if (suren.length === 0) return [];
      const sonuc = [];
      for (const t2 of suren) {
        const aldi = kendiSaati((await rezler.hepsi({ kisi: t2.telefon })).filter((r) => r.telefon === t2.telefon), t2, simdi());
        if (!aldi && !await kiralanir(t2).catch(() => false)) continue;
        await kayitlar.yaz({ ...t2, bitti: true });
        if (!aldi) sonuc.push(t2);
      }
      return sonuc;
    }
  };
}

// src/ani/kurallar.ts
var EN_COK_ANI = 20;
var EN_UZUN_VIDEO_SN = 30;

// src/ani/ornekServis.ts
var hata6 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
var cekilebilir = (m, ms) => macDurumu(m, ms) === "devam" || ms < m.sureSonu + UNUTULAN_MS;
function ornekAni({ depo, simdi, sirayla, dosyaSil, maclar }) {
  const anilar = koleksiyon(depo, "ani");
  const gorunen = (m, telefon, hepsi) => {
    const buMac = hepsi.filter((a) => a.macId === m.id);
    const { oyuncu } = m;
    return {
      macId: m.id,
      gun: m.yer.gun,
      saat: m.yer.saat,
      tesisAd: m.yer.tesisAd,
      oyuncular: m.oyuncular,
      skor: m.sayilar === "" ? "" : skorYazisi(skorHesapla(m.format, m.ilkServis, m.sayilar)),
      anilar: buMac.filter((a) => oyuncu || a.ceken.telefon === telefon).map(({ id, tur, dosya, sure, zaman, ceken }) => ({ id, tur, dosya, sure, zaman, cekenAd: ceken.ad })),
      oyuncu,
      kalan: cekilebilir(m, simdi()) ? Math.max(0, EN_COK_ANI - buMac.length) : 0
    };
  };
  return {
    async mac(telefon, macId) {
      const m = await maclar().mac(telefon, macId);
      return m && gorunen(m, telefon, await anilar.hepsi({ macId }));
    },
    async liste(telefon) {
      const kendi = await maclar().maclar(telefon);
      if (kendi.length === 0) return [];
      const hepsi = await anilar.hepsi({ macId: kendi.map((m) => m.id) });
      const olan = new Set(hepsi.map((a) => a.macId));
      return kendi.filter((m) => olan.has(m.id)).map((m) => gorunen(m, telefon, hepsi)).filter((x) => x.anilar.length > 0);
    },
    ekle: (kisi, macId, { tur, dosya, sure }) => sirayla(async () => {
      const m = await maclar().mac(kisi.telefon, macId);
      if (!m) throw hata6("Anı ekleyebilmek için maça katılmanız gerekmektedir.");
      if (!cekilebilir(m, simdi())) throw hata6("Bu maç için çekim süresi sona ermiştir.");
      if ((await anilar.hepsi({ macId })).filter((a2) => a2.macId === macId).length >= EN_COK_ANI) throw new RezervasyonHatasi("sinir", `Bir maça en fazla ${EN_COK_ANI} fotoğraf ve video eklenebilir.`);
      const a = await anilar.ekle((id) => ({
        id,
        macId,
        ceken: { telefon: kisi.telefon, ad: kisi.ad },
        tur,
        dosya,
        zaman: simdi(),
        ...tur === "video" && { sure: Math.min(EN_UZUN_VIDEO_SN, Math.max(1, Math.round(sure ?? 1))) }
      }));
      return a.id;
    }),
    sil: (telefon, id) => sirayla(async () => {
      const a = await anilar.oku(id);
      const m = a && await maclar().mac(telefon, a.macId);
      if (!a || !m || a.ceken.telefon !== telefon && !m.oyuncu) throw hata6("Bu çekimi yalnızca çeken kişi veya maçın oyuncuları kaldırabilir.");
      await anilar.sil(id);
      dosyaSil(a.dosya);
    })
  };
}

// src/ders/izinler.ts
var IZIN_UFKU = 365;
var EN_COK_IZIN = 20;
var izinli = (izinler, gun) => izinler.some((i) => gun >= i.bas && gun <= i.bit);
function izinHatasi({ bas, bit }, mevcut, ms) {
  const bugun = trSimdi(ms).gun;
  if (bas > bit || bas < bugun || bit > gunEkle(bugun, IZIN_UFKU)) return "İzin tarihleri bugünden itibaren bir yıl içinde olmalıdır.";
  if (mevcut.some((i) => bas <= i.bit && bit >= i.bas)) return "Seçtiğiniz tarihler mevcut bir izninizle çakışmaktadır.";
  return mevcut.length >= EN_COK_IZIN ? `En fazla ${EN_COK_IZIN} izin kaydı eklenebilir.` : null;
}

// src/ders/antrenorServis.ts
function ornekAntrenor({ simdi, sirayla, rezler, paketler, hocaliklar, notOku, notYaz, calisma, calismaYaz, izinOku, izinYaz }) {
  const kendi = async (telefon) => {
    const yerler = await hocaliklar(telefon);
    return yerler.length === 0 ? [] : (await rezler.hepsi({ hoca: yerler })).filter((r) => yerler.some((y) => y.tesisId === r.tesisId && y.antrenorId === r.ders?.antrenorId));
  };
  const gorunen = async (antrenor, { telefon: _t, kod: _k, tutar: _u, ...r }) => {
    const not = await notOku(r.id);
    const gorur = not && (not.paylasildi || !not.yazan || not.yazan === antrenor);
    return { ...r, not: gorur ? { metin: not.metin, paylasildi: not.paylasildi } : null };
  };
  const bul = async (telefon, id) => {
    const r = (await kendi(telefon)).find((x) => x.id === id);
    if (!r?.ders) throw new RezervasyonHatasi("degistirilemez", "Bu ders programınızda bulunmamaktadır.");
    return { r, ders: r.ders };
  };
  return {
    tesisler: hocaliklar,
    program: async (telefon) => Promise.all((await kendi(telefon)).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)).map((r) => gorunen(telefon, r))),
    async ders(telefon, id) {
      const hepsi = await kendi(telefon);
      const r = hepsi.find((x) => x.id === id);
      if (!r?.ders) return null;
      const bas = baslangicMs(r.gun, r.saat);
      const onceki = hepsi.filter((x) => x.telefon === r.telefon && x.kayit === "onayli" && baslangicMs(x.gun, x.saat) < bas).sort((a, b) => baslangicMs(b.gun, b.saat) - baslangicMs(a.gun, a.saat)).slice(0, 20);
      const paket = await paketler.oku(r.ders.paketId);
      return {
        ders: await gorunen(telefon, r),
        paket: paket ? { ders: paket.ders, kalan: say(paket, await rezler.hepsi({ paketId: paket.id })).kalan } : null,
        onceki: await Promise.all(onceki.map((x) => gorunen(telefon, x)))
      };
    },
    katilim: (telefon, id, katilim) => sirayla(async () => {
      const { r, ders } = await bul(telefon, id);
      if (!katilimBekler(r, simdi())) throw new RezervasyonHatasi("degistirilemez", "Katılım bilgisi yalnızca başlamış ve işlenmemiş derslere girilebilir.");
      await rezler.yaz({ ...r, ders: { ...ders, katilim } });
    }),
    saatler: async (telefon) => Promise.all((await hocaliklar(telefon)).map(async (yer) => ({ yer, saatler: await calisma(yer.tesisId, yer.antrenorId) }))),
    saatKaydet: (telefon, tesisId, h) => sirayla(async () => {
      const yer = (await hocaliklar(telefon)).find((y) => y.tesisId === tesisId);
      if (!yer) throw new RezervasyonHatasi("degistirilemez", "Bu tesiste antrenör olarak tanımlı değilsiniz.");
      const sorun = saatHatasi(h);
      if (sorun) throw new RezervasyonHatasi("gecersiz", sorun);
      await calismaYaz(tesisId, yer.antrenorId, h);
    }),
    izinler: izinOku,
    izinEkle: (telefon, { bas, bit }) => sirayla(async () => {
      if ((await hocaliklar(telefon)).length === 0) throw new RezervasyonHatasi("degistirilemez", "Antrenör olarak tanımlı değilsiniz.");
      const mevcut = await izinOku(telefon);
      const sorun = izinHatasi({ bas, bit }, mevcut, simdi());
      if (sorun) throw new RezervasyonHatasi("gecersiz", sorun);
      await izinYaz(telefon, [...mevcut, { bas, bit }].sort((a, b) => a.bas < b.bas ? -1 : 1));
    }),
    izinKaldir: (telefon, bas) => sirayla(async () => izinYaz(telefon, (await izinOku(telefon)).filter((i) => i.bas !== bas))),
    notKaydet: (telefon, id, not) => sirayla(async () => {
      const { r } = await bul(telefon, id);
      const metin = not.metin.trim();
      if (metin.length > NOT_SINIRI) throw new RezervasyonHatasi("gecersiz", `Not en fazla ${NOT_SINIRI} karakter olabilir.`);
      if (metin && r.kayit !== "onayli") throw new RezervasyonHatasi("degistirilemez", "İptal edilen derslere not eklenemez.");
      await notYaz(id, { metin, paylasildi: metin !== "" && not.paylasildi, yazan: telefon });
    })
  };
}

// src/ders/ornekServis.ts
var hata7 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
function ornekDers({ tesisler, simdi, sirayla, rezler, paketler, notOku, ayniHoca, hocaTelefonu, mesgulSaatler: mesgulSaatler2, calisma, antrenorIzinleri, ekle }) {
  const ozetle = async (ipucu, uygun) => {
    const liste = (await paketler.hepsi(ipucu)).filter(uygun);
    const dersler = liste.length > 0 ? await rezler.hepsi({ paketId: liste.map((p) => p.id) }) : [];
    return liste.reverse().map((paket) => ({ paket, sayim: say(paket, dersler) }));
  };
  const ayrinti = async (paket, uygun) => {
    if (!paket || !uygun) return null;
    const dersler = (await rezler.hepsi({ paketId: paket.id })).filter((r) => r.ders?.paketId === paket.id).sort((a, b) => baslangicMs(b.gun, b.saat) - baslangicMs(a.gun, a.saat));
    return { paket, dersler, sayim: say(paket, dersler) };
  };
  const oyuncununki = async (telefon, id) => {
    const p = await paketler.oku(id);
    return ayrinti(p, p?.telefon === telefon);
  };
  const tesisinki = async (tesisId, id) => {
    const p = await paketler.oku(id);
    return ayrinti(p, p?.tesisId === tesisId);
  };
  const tesisPaketi = async (tesisId, id, kayit) => {
    const a = await tesisinki(tesisId, id);
    if (a?.paket.kayit !== kayit) throw hata7("Bu paketin durumu değişmiştir. Lütfen sayfayı yenileyiniz.");
    return a.paket;
  };
  const tesisDersi = async (tesisId, id) => {
    const r = await rezler.oku(id);
    return r?.tesisId === tesisId && r.ders ? { r, ders: r.ders } : null;
  };
  const kendisiOlmasin = async (telefon, tesisId, antrenorId) => {
    if (telefon && telefon === await hocaTelefonu(tesisId, antrenorId)) throw hata7("Öğrenci ve antrenör aynı kişi olamaz. Lütfen farklı bir antrenör seçiniz.");
  };
  const hocaMesgul = async (tesisId, antrenorId, gun) => {
    const telefon = await hocaTelefonu(tesisId, antrenorId);
    return telefon ? mesgulSaatler2(telefon, gun) : /* @__PURE__ */ new Set();
  };
  async function secimiBul({ tesisId, ders, antrenorId }) {
    const tesis = await tesisler().tesis(tesisId);
    const secenek = tesis?.paketler.find((x) => x.ders === ders);
    const antrenor = tesis?.antrenorler.find((x) => x.id === antrenorId);
    if (!tesis || !secenek || !antrenor) throw hata7("Seçtiğiniz paket veya antrenör artık sunulmamaktadır.");
    return { tesis, bilgi: { tesisId, tesisAd: tesis.ad, ders, fiyat: secenek.fiyat, antrenorId, antrenorAd: antrenor.ad } };
  }
  async function uygunlar(p, gun) {
    const hoca = await ayniHoca(p.tesisId, p.antrenorId);
    const [tesis, dolu, kayitlar, hafta, izinler] = await Promise.all([tesisler().tesis(p.tesisId), tesisler().doluSaatler(p.tesisId, gun), rezler.hepsi({ hoca, gun }), calisma(p.tesisId, p.antrenorId), antrenorIzinleri(p.tesisId, p.antrenorId)]);
    if (!tesis) throw hata7("Tesis bulunamadı.");
    if (hoca.length === 0 || p.sonGun === null || gun > p.sonGun || izinli(izinler, gun)) return { tesis, saatler: [] };
    const ms = simdi();
    const baska = await hocaMesgul(p.tesisId, p.antrenorId, gun);
    const mesgul = new Set(kayitlar.filter((r) => r.gun === gun && acik(r, ms) && hoca.some((h) => h.tesisId === r.tesisId && h.antrenorId === r.ders?.antrenorId)).map((r) => r.saat));
    const bul = /* @__PURE__ */ new Map();
    for (const k of tesis.kortlar)
      for (const saat of bosSaatler(tesis, k.id, gun, dolu, ms)) if (!mesgul.has(saat) && !baska.has(saat) && !bul.has(saat) && calisiyor(hafta, gun, saat)) bul.set(saat, { saat, kortId: k.id, kortAd: k.ad });
    return { tesis, saatler: [...bul.values()].sort((a, b) => a.saat - b.saat) };
  }
  const baslamayanlar = async (paketId) => (await rezler.hepsi({ paketId })).filter((r) => r.ders?.paketId === paketId && r.kayit === "onayli" && simdi() < baslangicMs(r.gun, r.saat));
  async function aktarma(tesisId, id, antrenorId) {
    const paket = await tesisPaketi(tesisId, id, "aktif");
    const antrenor = (await tesisler().tesis(tesisId))?.antrenorler.find((x) => x.id === antrenorId);
    if (!antrenor || antrenorId === paket.antrenorId) throw hata7("Paketin aktarılacağı antrenör seçilmelidir.");
    await kendisiOlmasin(paket.telefon, tesisId, antrenorId);
    const hoca = await ayniHoca(tesisId, antrenorId);
    const [dersler, hafta, izinler, hepsi] = await Promise.all([baslamayanlar(id), calisma(tesisId, antrenorId), antrenorIzinleri(tesisId, antrenorId), rezler.hepsi({ hoca })]);
    const dolu = (r) => hepsi.some((x) => x.gun === r.gun && x.saat === r.saat && acik(x, simdi()) && hoca.some((h) => h.tesisId === x.tesisId && h.antrenorId === x.ders?.antrenorId));
    const baska = /* @__PURE__ */ new Map();
    for (const { gun } of dersler) if (!baska.has(gun)) baska.set(gun, await hocaMesgul(tesisId, antrenorId, gun));
    const uygun = (r) => !dolu(r) && !baska.get(r.gun)?.has(r.saat) && !izinli(izinler, r.gun) && calisiyor(hafta, r.gun, r.saat);
    const plan = { aktarilan: dersler.filter(uygun).map((r) => r.id), iptal: dersler.filter((r) => !uygun(r)).map((r) => r.id) };
    return { paket, antrenor, dersler, plan };
  }
  return {
    oyuncu: {
      paketler: (telefon) => ozetle({ kisi: telefon }, (p) => p.telefon === telefon && p.kayit !== "geri-cekildi"),
      paket: oyuncununki,
      talepEt: (kisi, secim) => sirayla(async () => {
        const { tesis, bilgi } = await secimiBul(secim);
        await kendisiOlmasin(kisi.telefon, secim.tesisId, secim.antrenorId);
        if (tesis.yayinda === false) throw hata7("Bu tesis şu anda paket talebi almamaktadır.");
        if ((await paketler.hepsi({ kisi: kisi.telefon })).some((p) => p.telefon === kisi.telefon && p.tesisId === secim.tesisId && p.kayit === "talep")) {
          throw new RezervasyonHatasi("sinir", "Bu tesiste yanıt bekleyen bir paket talebiniz bulunmaktadır.");
        }
        return paketler.ekle((id) => ({ id, telefon: kisi.telefon, ad: kisi.ad, ...bilgi, kayit: "talep", sonGun: null, odeme: null }));
      }),
      talebiGeriCek: (telefon, id) => sirayla(async () => {
        const a = await oyuncununki(telefon, id);
        if (a?.paket.kayit !== "talep") throw hata7("Bu talep tesis tarafından yanıtlanmıştır.");
        await paketler.yaz({ ...a.paket, kayit: "geri-cekildi" });
      }),
      async uygunSaatler(telefon, paketId, gun) {
        const a = await oyuncununki(telefon, paketId);
        return a?.paket.kayit === "aktif" ? (await uygunlar(a.paket, gun)).saatler : [];
      },
      dersAyir: (telefon, paketId, gun, saat) => sirayla(async () => {
        const a = await oyuncununki(telefon, paketId);
        if (!a || paketDurumu(a, simdi()) !== "aktif" || a.sayim.bos < 1) throw hata7("Paketinizde ayrılabilecek ders hakkı bulunmamaktadır.");
        const { paket } = a;
        const { tesis, saatler } = await uygunlar(paket, gun);
        const yer = saatler.find((x) => x.saat === saat);
        const kort = tesis.kortlar.find((k) => k.id === yer?.kortId);
        if (!kort) throw new RezervasyonHatasi("dolu", "Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.");
        return ekle(tesis, kort, { telefon, ad: paket.ad }, { gun, saat }, {
          kaynak: "uygulama",
          kayit: "onayli",
          sonYanit: null,
          iptalSaat: tesis.dersIptalSaat,
          ders: { paketId, antrenorId: paket.antrenorId, antrenorAd: paket.antrenorAd }
        });
      }),
      uzatmaIste: (telefon, id) => sirayla(async () => {
        const a = await oyuncununki(telefon, id);
        if (!a || paketDurumu(a, simdi()) !== "suresi-doldu" || a.paket.uzatma) throw hata7("Bu paket için süre uzatma talebi oluşturulamamaktadır.");
        await paketler.yaz({ ...a.paket, uzatma: "istendi" });
      }),
      async antrenorNotu(telefon, dersId) {
        const r = await rezler.oku(dersId);
        const not = r?.ders && r.telefon === telefon ? await notOku(dersId) : null;
        return not?.paylasildi ? not.metin : null;
      }
    },
    panel: {
      paketler: (tesisId) => ozetle({ tesisId }, (p) => p.tesisId === tesisId && (p.kayit === "talep" || p.kayit === "aktif")),
      paket: tesisinki,
      tanimla: (tesisId, id, antrenorId, odeme) => sirayla(async () => {
        const p = await tesisPaketi(tesisId, id, "talep");
        const tesis = await tesisler().tesis(tesisId);
        const antrenor = tesis?.antrenorler.find((x) => x.id === antrenorId);
        if (!tesis || !antrenor) throw hata7("Seçtiğiniz antrenör artık tanımlı değildir.");
        await kendisiOlmasin(p.telefon, tesisId, antrenorId);
        await paketler.yaz({ ...p, antrenorId, antrenorAd: antrenor.ad, kayit: "aktif", odeme, satis: trSimdi(simdi()).gun, sonGun: gunEkle(trSimdi(simdi()).gun, tesis.paketGun) });
      }),
      dogrudanTanimla: (kisi, secim, odeme) => sirayla(async () => {
        const { tesis, bilgi } = await secimiBul(secim);
        await kendisiOlmasin(kisi.telefon, secim.tesisId, secim.antrenorId);
        return paketler.ekle((id) => ({ id, telefon: kisi.telefon, ad: kisi.ad, ...bilgi, kayit: "aktif", odeme, satis: trSimdi(simdi()).gun, sonGun: gunEkle(trSimdi(simdi()).gun, tesis.paketGun) }));
      }),
      reddet: (tesisId, id) => sirayla(async () => paketler.yaz({ ...await tesisPaketi(tesisId, id, "talep"), kayit: "reddedildi" })),
      odemeAl: (tesisId, id, odeme) => sirayla(async () => paketler.yaz({ ...await tesisPaketi(tesisId, id, "aktif"), odeme })),
      uzat: (tesisId, id, gun) => sirayla(async () => {
        const { uzatma: _, ...p } = await tesisPaketi(tesisId, id, "aktif");
        const bugun = trSimdi(simdi()).gun;
        await paketler.yaz({ ...p, sonGun: gunEkle(p.sonGun && p.sonGun > bugun ? p.sonGun : bugun, gun) });
      }),
      uzatmayiReddet: (tesisId, id) => sirayla(async () => paketler.yaz({ ...await tesisPaketi(tesisId, id, "aktif"), uzatma: "reddedildi" })),
      aktarmaPlani: async (tesisId, id, antrenorId) => (await aktarma(tesisId, id, antrenorId)).plan,
      antrenorDegistir: (tesisId, id, antrenorId, gorulen) => sirayla(async () => {
        const { paket, antrenor, dersler, plan } = await aktarma(tesisId, id, antrenorId);
        if (JSON.stringify(plan) !== JSON.stringify(gorulen)) throw new RezervasyonHatasi("plan-degisti", "Paketin dersleri bu sırada değişmiştir. Lütfen antrenörü yeniden seçiniz.");
        await paketler.yaz({ ...paket, antrenorId, antrenorAd: antrenor.ad });
        for (const r of dersler) await rezler.yaz(plan.aktarilan.includes(r.id) ? { ...r, ders: { ...r.ders, antrenorId, antrenorAd: antrenor.ad } } : { ...r, kayit: "iptal", iptalEden: "tesis" });
      }),
      iptal: (tesisId, id) => sirayla(async () => {
        const a = await tesisinki(tesisId, id);
        if (a?.paket.kayit !== "aktif" || paketDurumu(a, simdi()) === "tamamlandi") throw hata7("Bu paket iptal edilememektedir.");
        const { uzatma: _, ...p } = a.paket;
        await paketler.yaz({ ...p, kayit: "iptal" });
        for (const r of await baslamayanlar(id)) await rezler.yaz({ ...r, kayit: "iptal", iptalEden: "tesis" });
      }),
      isaretlenecek: async (tesisId) => (await rezler.hepsi({ tesisId, ders: true })).filter((r) => r.tesisId === tesisId && katilimBekler(r, simdi())).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)),
      katilim: (tesisId, dersId, katilim) => sirayla(async () => {
        const d = await tesisDersi(tesisId, dersId);
        if (!d || !katilimBekler(d.r, simdi())) throw hata7("Katılım bilgisi yalnızca başlamış ve işlenmemiş derslere girilebilir.");
        await rezler.yaz({ ...d.r, ders: { ...d.ders, katilim } });
      }),
      iade: (tesisId, dersId) => sirayla(async () => {
        const d = await tesisDersi(tesisId, dersId);
        if (!d || !dersDustu(d.r)) throw hata7("Bu ders paketten düşülmemiştir.");
        await rezler.yaz({ ...d.r, ders: { ...d.ders, iade: true } });
      })
    }
  };
}

// src/turnuva/macServisi.ts
var SAAT_MS5 = 36e5;
var HABER_MS = 12 * SAAT_MS5;
var hata8 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
function macServisi({ depo, simdi, rastgele, tesisler, turnuvaOku, turnuvaYaz, turnuvalar, kayitlari, basvuruYaz, mesgulSaatler: mesgulSaatler2 }) {
  const bellek = /* @__PURE__ */ new Map();
  const adetAnahtari = (id) => `tmac_${id}_adet`;
  const maclari = async (id) => {
    if (depo.turnuvaMaclari) return depo.turnuvaMaclari(id);
    const hazir = bellek.get(id);
    if (hazir) return hazir;
    const adet = Number(await depo.oku(adetAnahtari(id)) ?? 0);
    const liste = await Promise.all(Array.from({ length: adet }, async (_, i) => JSON.parse(await depo.oku(`tmac_${id}-${i + 1}`))));
    bellek.set(id, liste);
    return liste;
  };
  const yaz = async (m) => {
    if (depo.turnuvaMaclari) return depo.yaz(`tmac_${m.id}`, JSON.stringify(m));
    const liste = await maclari(m.turnuvaId);
    await depo.yaz(`tmac_${m.id}`, JSON.stringify(m));
    bellek.set(m.turnuvaId, liste.map((x) => x.id === m.id ? m : x));
  };
  const hepsiniYaz = async (id, yeni, onceki = []) => {
    const eklenen = yeni.map((m, i) => ({ ...m, turnuvaId: id, id: `${id}-${onceki.length + i + 1}` }));
    await Promise.all(eklenen.map((m) => depo.yaz(`tmac_${m.id}`, JSON.stringify(m))));
    await depo.yaz(adetAnahtari(id), String(onceki.length + eklenen.length));
    if (!depo.turnuvaMaclari) bellek.set(id, [...onceki, ...eklenen]);
  };
  const suren = async (tesisId) => (await turnuvalar({ tesisId })).filter((t2) => t2.tesisId === tesisId && t2.program && !t2.iptal);
  const tesisMaclari = async (tesisId, gun) => (await Promise.all((await suren(tesisId)).map(async (t2) => (await maclari(t2.id)).filter((m) => m.yer && (!gun || m.yer.gun === gun)).map((m) => ({ t: t2, m }))))).flat();
  const tesisin = async (tesisId, id) => {
    const t2 = await turnuvaOku(id);
    if (t2?.tesisId !== tesisId) throw hata8("Bu turnuva tesisinize ait değildir.");
    if (t2.iptal) throw hata8("İptal edilmiş turnuvada bu işlem yapılamaz.");
    return t2;
  };
  const programli = async (tesisId, id, macId, yayinda = true) => {
    const t2 = await tesisin(tesisId, id);
    const m = (await maclari(id)).find((x) => x.id === macId);
    if (!m || !t2.program) throw hata8("Maç bulunamadı.");
    if (yayinda && t2.program !== "yayinda") throw hata8("Bu işlem için maç programı yayımlanmış olmalıdır.");
    return { t: t2, m };
  };
  const bosluk = async (t2, gunler, haric) => {
    const tesis = await tesisler().tesis(t2.tesisId);
    if (!tesis) throw hata8("Tesis bulunamadı.");
    const ms = simdi();
    return Object.fromEntries(await Promise.all(gunler.map(async (gun) => {
      const dolu = await tesisler().doluSaatler(t2.tesisId, gun);
      const kendi = haric?.yer?.gun === gun && kortuTutar(haric, ms) ? macSaatleri(t2, haric) : [];
      const kalan = Object.fromEntries(Object.entries(dolu).map(([k, s]) => [k, k === haric?.yer?.kortId ? s.filter((x) => !kendi.includes(x)) : s]));
      return [gun, tesis.kortlar.map((k) => ({ id: k.id, ad: k.ad, saatler: new Set(bosSaatler(tesis, k.id, gun, kalan, ms)) }))];
    })));
  };
  const oynanacak = (t2, liste, haric) => liste.flatMap((m) => m.yer && m.id !== haric && m.sonuc?.hukmen !== "cekildi" ? [{ oyuncular: m.oyuncular, gun: m.yer.gun, saat: m.yer.saat, sure: macSuresi(t2, m) }] : []);
  const uygunluk = async (t2, kayitlar) => {
    const m = new Map(kayitlar.map((b) => [b.id, b]));
    const telefonlar = kayitlar.map((b) => b.telefon).filter(Boolean);
    const mesgul = await mesgulSaatler2(telefonlar);
    for (const d of await turnuvalar({ kisi: telefonlar })) {
      if (d.id === t2.id || d.program !== "yayinda" || d.iptal) continue;
      const digerKayitlar = new Map((await kayitlari(d.id)).map((b) => [b.id, b.telefon]));
      for (const x of await maclari(d.id)) if (x.yer && !x.sonuc) for (const o of x.oyuncular) for (const saat of macSaatleri(d, x)) mesgul.get(digerKayitlar.get(o ?? "") ?? "")?.add(`${x.yer.gun}|${saat}`);
    }
    return (id, gun, saat) => musait(m.get(id).musaitlik, gun, saat) && !mesgul.get(m.get(id).telefon)?.has(`${gun}|${saat}`);
  };
  const elemeKisi = (t2, liste, kategoriId) => {
    const grup = Math.max(0, ...liste.filter((m) => m.kategoriId === kategoriId && m.tur === 0).map((m) => m.grup)) + 1;
    return grup * cikanSayisi(t2, grup);
  };
  async function bekleyenleriYerlestir(t2) {
    const liste = await maclari(t2.id);
    const bekleyen = liste.filter(saatBekler);
    const ms = simdi();
    const bas = bugunden(t2.bas, ms);
    if (bekleyen.length === 0 || bas > t2.bit) return 0;
    const gunler = turnuvaGunleri({ bas, bit: t2.bit });
    const [bos, kayitlar] = await Promise.all([bosluk(t2, gunler), kayitlari(t2.id)]);
    const yerler = yerlestir(
      bekleyen.map((m) => {
        const son = sonGun(t2, m, elemeKisi(t2, liste, m.kategoriId));
        const turSayisi = Math.max(...liste.filter((x) => x.tur === 0 && x.kategoriId === m.kategoriId && x.grup === m.grup).map((x) => x.sira)) + 1;
        const onceki = m.tur === 0 ? [] : liste.filter((x) => x.kategoriId === m.kategoriId && (x.tur === m.tur * 2 ? x.sira >> 1 === m.sira : false) && x.yer && x.sonuc?.hukmen !== "cekildi");
        const enErken = Math.max(ms + HABER_MS, ...onceki.map((x) => macBasi(x) + (macSuresi(t2, x) + 1) * SAAT_MS5));
        return { id: m.id, oyuncular: m.oyuncular, sure: macSuresi(t2, m), enErken, enGec: son, hedef: m.tur === 0 && son > bas ? hedefGun(bas, son, m.sira, turSayisi) : bas };
      }),
      { gunler, bos, musait: await uygunluk(t2, kayitlar), mevcut: oynanacak(t2, liste) }
    );
    for (const m of bekleyen) if (yerler.has(m.id)) await yaz({ ...m, yer: yerler.get(m.id) });
    return yerler.size;
  }
  async function sonuclandir(t2, m, sonuc) {
    const liste = await maclari(t2.id);
    const ayni = liste.filter((x) => x.kategoriId === m.kategoriId);
    if (m.tur === 0 && ayni.some((x) => x.tur > 0)) throw hata8("Eleme tablosu oluşturulduğu için grup maçlarının sonucu değiştirilemez.");
    const sonraki = m.tur > 2 ? ayni.find((x) => x.tur === m.tur / 2 && x.sira === m.sira >> 1) : void 0;
    const gecen = sonuc.kazanan === null ? null : m.oyuncular[sonuc.kazanan];
    const degisir = sonraki && sonraki.oyuncular[m.sira % 2] !== gecen;
    if (degisir && sonraki.sonuc) throw hata8("Bir sonraki turun maçı sonuçlandığı için kazanan değiştirilemez.");
    await yaz({ ...m, sonuc });
    if (!degisir) return;
    const { geldi: _g, degisiklik: _d, erteleyen: _e, ...sade3 } = sonraki;
    const yeni = { ...sade3, yer: null, oyuncular: m.sira % 2 === 0 ? [gecen, sonraki.oyuncular[1]] : [sonraki.oyuncular[0], gecen] };
    await yaz(yeni);
    await cekileniEle(t2, yeni);
  }
  async function cekileniEle(t2, m) {
    if (m.sonuc || m.oyuncular.includes(null)) return;
    const kayitlar = await kayitlari(t2.id);
    const yan = m.oyuncular.findIndex((o) => kayitlar.find((b) => b.id === o)?.durum === "cekildi");
    if (yan < 0) return;
    const kazanan = 1 - yan;
    await sonuclandir(t2, m, { setler: hukmenSkoru(macBicimi(t2, m), kazanan), kazanan, hukmen: "cekildi" });
  }
  const baslamis = (m) => {
    if (m.oyuncular.includes(null)) throw hata8("Maçın oyuncuları henüz belli değildir.");
    if (!m.yer) throw hata8("Önce maçın gününü ve saatini belirleyiniz.");
    if (simdi() < macBasi(m)) throw hata8("Maç saati gelmeden sonuç kaydedilemez. Maç öne alındıysa önce saatini değiştiriniz.");
  };
  const panel = {
    async kuraCek(tesisId, id, seriler) {
      const t2 = await tesisin(tesisId, id);
      if (t2.program === "yayinda") throw hata8("Yayımlanan maç programı yeniden oluşturulamaz.");
      if (turnuvaDurumu(t2, simdi()) === "bitti") throw hata8("Turnuva tarihleri sona ermiştir. Önce bitiş tarihini ileri alınız.");
      const kayitlar = await kayitlari(id);
      if (kayitlar.some((b) => b.durum === "bekliyor")) throw hata8("Önce onay bekleyen kayıtları sonuçlandırınız.");
      const maclar = t2.kategoriler.flatMap((k) => {
        const oyuncular = kayitlar.filter((b) => b.durum === "onayli" && b.kategoriId === k.id).map((b) => b.id);
        if (oyuncular.length === 0) return [];
        if (oyuncular.length < EN_AZ_OYUNCU2) throw hata8(`${k.ad} kategorisinde en az ${EN_AZ_OYUNCU2} onaylı oyuncu bulunmalıdır. Oyuncuları başka bir kategoriye taşıyabilirsiniz.`);
        return kuraCek(oyuncular, seriler, grupSayisi(k, oyuncular.length), rastgele).flatMap((grup, g) => grupTurlari(grup).flatMap((tur, sira) => tur.map((o) => ({ kategoriId: k.id, tur: 0, grup: g, sira, oyuncular: o, yer: null }))));
      });
      if (maclar.length === 0) throw hata8("Turnuvada onaylı oyuncu bulunmamaktadır.");
      const taslak = { ...t2, program: "taslak" };
      await turnuvaYaz(taslak);
      await hepsiniYaz(id, maclar);
      await bekleyenleriYerlestir(taslak);
    },
    async taslakSil(tesisId, id) {
      const t2 = await tesisin(tesisId, id);
      if (t2.program !== "taslak") throw hata8("Silinecek bir taslak bulunmamaktadır.");
      await turnuvaYaz({ ...t2, program: void 0 });
      await hepsiniYaz(id, []);
    },
    async yayimla(tesisId, id) {
      const t2 = await tesisin(tesisId, id);
      if (t2.program !== "taslak") throw hata8("Yayımlanacak bir taslak bulunmamaktadır.");
      if (turnuvaDurumu(t2, simdi()) === "bitti") throw hata8("Turnuva tarihleri sona ermiştir. Önce bitiş tarihini ileri alınız.");
      const gecen = (await maclari(id)).filter((m) => m.yer && macBasi(m) <= simdi()).length;
      if (gecen > 0) throw hata8(`Taslaktaki ${gecen} maçın saati geçmiştir. Bu maçlara yeni saat belirleyiniz veya yeniden kura çekiniz.`);
      await turnuvaYaz({ ...t2, program: "yayinda" });
    },
    async elemeKur(tesisId, id, kategoriId) {
      const t2 = await tesisin(tesisId, id);
      const [liste, kayitlar] = await Promise.all([maclari(id), kayitlari(id)]);
      const grupMaclari = liste.filter((m) => m.kategoriId === kategoriId && m.tur === 0);
      if (t2.program !== "yayinda" || grupMaclari.length === 0) throw hata8("Bu kategorinin maç programı yayımlanmamıştır.");
      if (liste.some((m) => m.kategoriId === kategoriId && m.tur > 0)) throw hata8("Eleme tablosu daha önce oluşturulmuştur.");
      if (grupMaclari.some((m) => !m.sonuc)) throw hata8("Eleme tablosu, bütün grup maçları sonuçlandığında oluşturulabilir.");
      const cekilen = kayitlar.filter((b) => b.durum === "cekildi").map((b) => b.id);
      const grup = Math.max(...grupMaclari.map((m) => m.grup)) + 1;
      const cikanlar = Array.from({ length: grup }, (_, g) => grupTablosu(grupMaclari.filter((m) => m.grup === g), cekilen).map((x) => x.id).filter((o) => !cekilen.includes(o)).slice(0, cikanSayisi(t2, grup))).filter((g) => g.length > 0);
      if (cikanlar.flat().length < 2) throw hata8("Eleme tablosu için en az 2 oyuncu gerekmektedir.");
      await hepsiniYaz(id, elemeMaclari(elemeYerleri(cikanlar)).map((m) => ({ ...m, kategoriId, grup: 0, yer: null })), liste);
      await bekleyenleriYerlestir(t2);
    },
    otomatikYerlestir: async (tesisId, id) => bekleyenleriYerlestir(await tesisin(tesisId, id)),
    async macSaatleri(tesisId, id, macId, gun) {
      const { t: t2, m } = await programli(tesisId, id, macId, false);
      const [bos, kayitlar] = await Promise.all([bosluk(t2, [gun], m), kayitlari(id)]);
      const uygun = await uygunluk(t2, kayitlar);
      const saatler = (saat) => Array.from({ length: macSuresi(t2, m) }, (_, i) => saat + i);
      return Array.from({ length: 24 }, (_, saat) => ({
        saat,
        kortlar: bos[gun].filter((k) => saatler(saat).every((x) => k.saatler.has(x))).map(({ id: k, ad }) => ({ id: k, ad })),
        uygun: m.oyuncular.map((o) => o === null || saatler(saat).every((x) => uygun(o, gun, x)))
      })).filter((x) => x.kortlar.length > 0);
    },
    async macTasi(tesisId, id, macId, { kortId, gun, saat }, kim, aciklama) {
      const { t: t2, m } = await programli(tesisId, id, macId, false);
      const liste = await maclari(id);
      if (m.sonuc) throw hata8("Sonuçlanan maçın saati değiştirilemez.");
      if (m.oyuncular.includes(null)) throw hata8("Maçın oyuncuları henüz belli değildir.");
      if (gun < t2.bas || gun > gunEkle(t2.bit, EK_GUN)) throw hata8("Maç, turnuva tarihleri dışında bir güne yazılamaz.");
      if (kim !== null) {
        if (yani(m, kim) === null) throw hata8("Oyuncu bu maçta yer almamaktadır.");
        if (kalanErteleme(t2, liste, kim, m.tur) === 0) throw hata8("Oyuncunun bu dönem için erteleme hakkı kalmamıştır.");
      }
      const sure = macSuresi(t2, m);
      const kort = (await bosluk(t2, [gun], m))[gun].find((k) => k.id === kortId);
      if (!kort || !Array.from({ length: sure }, (_, i) => saat + i).every((x) => kort.saatler.has(x))) throw new RezervasyonHatasi("dolu", "Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.");
      const cakisan = oynanacak(t2, liste, m.id).some((x) => x.gun === gun && m.oyuncular.some((o) => x.oyuncular.includes(o)) && saat < x.saat + x.sure && x.saat < saat + sure);
      if (cakisan) throw hata8("Oyunculardan birinin aynı saatte başka bir turnuva maçı bulunmaktadır.");
      const bas = baslangicMs(gun, saat);
      const onceki = liste.filter((x) => m.tur > 0 && x.kategoriId === m.kategoriId && x.tur === m.tur * 2 && x.sira >> 1 === m.sira && x.yer && x.sonuc?.hukmen !== "cekildi");
      if (onceki.some((x) => macBasi(x) + macSuresi(t2, x) * SAAT_MS5 > bas)) throw hata8("Maç, bir önceki turun maçlarından sonraya yazılmalıdır.");
      const metin = aciklama.trim().slice(0, 200);
      const eski = m.yer ?? m.degisiklik?.eski;
      await yaz({
        ...m,
        geldi: void 0,
        yer: { kortId, kortAd: kort.ad, gun, saat },
        ...t2.program === "yayinda" && eski ? { degisiklik: { eski, ...kim ? { kim } : {}, ...metin || !m.yer && m.degisiklik?.aciklama ? { aciklama: metin || m.degisiklik?.aciklama } : {} } } : {},
        ...kim ? { erteleyen: [...m.erteleyen ?? [], kim] } : {}
      });
    },
    async gelisKaydet(tesisId, id, macId, yan, geldi) {
      const { m } = await programli(tesisId, id, macId);
      if (m.sonuc) throw hata8("Maç sonuçlandığı için geliş kaydı değiştirilemez.");
      if (m.yer?.gun !== trSimdi(simdi()).gun) throw hata8("Geliş kaydı yalnızca maç günü yapılabilir.");
      const yeni = [...m.geldi ?? [false, false]];
      yeni[yan] = geldi;
      await yaz({ ...m, geldi: yeni });
    },
    async skorKaydet(tesisId, id, macId, setler) {
      const { t: t2, m } = await programli(tesisId, id, macId);
      baslamis(m);
      const kazanan = skorKazanani(macBicimi(t2, m), setler);
      if (kazanan === null) throw new RezervasyonHatasi("gecersiz", "Girilen skor maç biçimine uygun değildir.");
      await sonuclandir(t2, m, { setler, kazanan });
      await bekleyenleriYerlestir(t2);
    },
    async hukmenKaydet(tesisId, id, macId, kaybeden, neden) {
      const { t: t2, m } = await programli(tesisId, id, macId);
      baslamis(m);
      if (neden === "gelmedi") {
        if (simdi() < macBasi(m) + t2.beklemeDakika * 6e4) throw hata8(`Hükmen mağlubiyet, maç saatinden ${t2.beklemeDakika} dakika sonra kaydedilebilir.`);
        if (kaybeden === "ikisi" ? m.geldi?.some(Boolean) : m.geldi?.[kaybeden]) throw hata8("Geldiği kaydedilen oyuncu için gelmeme nedeniyle hükmen mağlubiyet verilemez.");
        if (kaybeden !== "ikisi" && !m.geldi?.[1 - kaybeden]) throw hata8("Önce tesiste bulunan oyuncunun geldiğini kaydediniz.");
      }
      if (kaybeden === "ikisi" && (m.tur > 0 || neden !== "gelmedi")) throw hata8("Eleme maçında tura geçecek oyuncu belirlenmelidir.");
      const kazanan = kaybeden === "ikisi" ? null : 1 - kaybeden;
      await sonuclandir(t2, m, { setler: hukmenSkoru(macBicimi(t2, m), kazanan), kazanan, hukmen: neden });
      await bekleyenleriYerlestir(t2);
    },
    async yedekAl(tesisId, id, cekilenId, yedekId) {
      const t2 = await tesisin(tesisId, id);
      const [liste, kayitlar] = await Promise.all([maclari(id), kayitlari(id)]);
      const cekilen = kayitlar.find((b) => b.id === cekilenId);
      const yedek = kayitlar.find((b) => b.id === yedekId);
      const maclar = liste.filter((m) => yani(m, cekilenId) !== null);
      if (cekilen?.durum !== "cekildi" || yedek?.durum !== "yedek" || yedek.kategoriId !== cekilen.kategoriId) throw hata8("Bu oyuncunun yerine geçebilecek bir yedek bulunmamaktadır.");
      if (!yedekGecebilir(liste, cekilenId)) throw hata8("Maçlarına başlanan oyuncunun yerine yedek alınamaz.");
      const ms = simdi();
      const uygun = await uygunluk(t2, kayitlar);
      const bos = await bosluk(t2, [...new Set(maclar.flatMap((m) => m.yer ? [m.yer.gun] : []))]);
      for (const { sonuc: _s, geldi: _g, ...m } of maclar) {
        const kalir = m.yer && ms < macBasi(m) && macSaatleri(t2, m).every((x) => uygun(yedekId, m.yer.gun, x) && bos[m.yer.gun].find((k) => k.id === m.yer.kortId)?.saatler.has(x));
        await yaz({ ...m, yer: kalir ? m.yer : null, oyuncular: m.oyuncular.map((o) => o === cekilenId ? yedekId : o) });
      }
      await basvuruYaz({ ...yedek, durum: "onayli" });
      await bekleyenleriYerlestir(t2);
    }
  };
  const oyuncunun = async (t2, b, macId) => {
    const liste = await maclari(t2.id);
    const m = liste.find((x) => x.id === macId);
    if (t2.program !== "yayinda" || !m || yani(m, b.id) === null) throw hata8("Maç bulunamadı.");
    const engel = ertelemeEngeli(t2, liste, m, b.id, simdi());
    if (engel) throw hata8(engel);
    return { liste, m };
  };
  const ertelemeSecenekleri = async (t2, b, macId) => {
    const { liste, m } = await oyuncunun(t2, b, macId);
    const son = sonGun(t2, m, elemeKisi(t2, liste, m.kategoriId));
    const gunler = turnuvaGunleri({ bas: m.yer.gun, bit: son });
    const [bos, kayitlar] = await Promise.all([bosluk(t2, gunler), kayitlari(t2.id)]);
    const uygun = await uygunluk(t2, kayitlar);
    const sure = macSuresi(t2, m);
    const mevcut = oynanacak(t2, liste, m.id);
    return {
      m,
      secenekler: gunler.map((gun) => ({
        gun,
        saatler: Array.from({ length: 25 - sure }, (_, saat) => {
          const dilim = Array.from({ length: sure }, (_x, i) => saat + i);
          const kort = bos[gun].find((k) => dilim.every((x) => k.saatler.has(x)));
          return kort && baslangicMs(gun, saat) > macBasi(m) && dilim.every((x) => m.oyuncular.every((o) => uygun(o, gun, x))) && dinlenmis(m.oyuncular, gun, saat, sure, mevcut, true) ? { saat, kort } : null;
        }).filter((x) => x !== null)
      })).filter((x) => x.saatler.length > 0)
    };
  };
  return {
    maclari,
    panel,
    ertelemeSaatleri: async (t2, b, macId) => (await ertelemeSecenekleri(t2, b, macId)).secenekler.map(({ gun, saatler }) => ({ gun, saatler: saatler.map((x) => x.saat) })),
    async ertele(t2, b, macId, { gun, saat }, neden) {
      if (neden.trim().length < 3) throw new RezervasyonHatasi("gecersiz", "Mazeretinizi yazmanız gerekmektedir.");
      const { m, secenekler } = await ertelemeSecenekleri(t2, b, macId);
      const yeni = secenekler.find((x) => x.gun === gun)?.saatler.find((x) => x.saat === saat);
      if (!yeni) throw new RezervasyonHatasi("dolu", "Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.");
      await yaz({ ...m, yer: { kortId: yeni.kort.id, kortAd: yeni.kort.ad, gun, saat }, degisiklik: { eski: m.yer, kim: b.id, kendisi: true, aciklama: neden.trim().slice(0, 200) }, erteleyen: [...m.erteleyen ?? [], b.id] });
    },
    /** Kaydı çekildi olarak yazılmış oyuncunun kalan maçları rakiplerine geçer. */
    async cekildi(t2, basvuruId) {
      for (const { id } of (await maclari(t2.id)).filter((m) => yani(m, basvuruId) !== null)) await cekileniEle(t2, (await maclari(t2.id)).find((m) => m.id === id));
      await bekleyenleriYerlestir(t2);
    },
    async doluSaatler(tesisId, gun) {
      const sonuc = {};
      for (const { t: t2, m } of await tesisMaclari(tesisId, gun)) if (kortuTutar(m, simdi())) (sonuc[m.yer.kortId] ??= []).push(...macSaatleri(t2, m));
      return sonuc;
    },
    /** İki gün arasında (dahil) maçların tuttuğu saatler. */
    async araliktaki(tesisId, bas, bit) {
      return (await tesisMaclari(tesisId)).filter(({ m }) => m.yer.gun >= bas && m.yer.gun <= bit && kortuTutar(m, simdi())).flatMap(({ t: t2, m }) => macSaatleri(t2, m).map((saat) => ({ gun: m.yer.gun, kortId: m.yer.kortId, saat })));
    },
    async takvim(tesisId, gun) {
      const maclar = (await tesisMaclari(tesisId, gun)).filter(({ m }) => kortuTutar(m, simdi()));
      const adlar = await adlari(maclar.map((x) => x.t.id));
      return maclar.flatMap(({ t: t2, m }) => macSaatleri(t2, m).map((saat) => ({ macId: m.id, kortId: m.yer.kortId, saat, ad: m.oyuncular.map((o) => adlar[`${t2.id}|${o}`] ?? "").join(" - "), bitti: Boolean(m.sonuc) })));
    },
    /** Kapatılacak kortlardaki sonuçlanmamış maçlar. */
    async etkilenen(tesisId, gun, kortIdler, bas, bit) {
      const maclar = (await tesisMaclari(tesisId, gun)).filter(({ t: t2, m }) => !m.sonuc && kortIdler.includes(m.yer.kortId) && macSaatleri(t2, m).some((x) => x >= bas && x < bit));
      const adlar = await adlari(maclar.map((x) => x.t.id));
      return maclar.map(({ t: t2, m }) => ({ id: m.id, ad: m.oyuncular.map((o) => adlar[`${t2.id}|${o}`] ?? "").join(" - "), saatler: macSaatleri(t2, m), kortAd: m.yer.kortAd, basladi: simdi() >= macBasi(m) }));
    },
    /** Kort kapandığında maçı taşır; uygun kort yoksa maç saat bekler ve kimsenin hakkından düşmez. */
    async kortDegistir(macId, kort, neden) {
      const m = (await maclari(macId.slice(0, macId.lastIndexOf("-")))).find((x) => x.id === macId);
      if (!m?.yer) return;
      const metin = `Kort ${NEDENIYLE[neden]} kapatılmıştır.`;
      await yaz({ ...m, geldi: void 0, yer: kort ? { ...m.yer, kortId: kort.id, kortAd: kort.ad } : null, degisiklik: { eski: m.yer, aciklama: metin } });
    },
    /** Oyuncunun o günkü oynanacak maçları. */
    async oyuncuMaclari(telefon, gun) {
      const sonuc = [];
      for (const t2 of await turnuvalar({ kisi: telefon })) {
        if (t2.program !== "yayinda" || t2.iptal) continue;
        const b = (await kayitlari(t2.id)).find((x) => x.telefon === telefon && x.durum === "onayli");
        const tesis = b && await tesisler().tesis(t2.tesisId);
        if (!b || !tesis) continue;
        for (const m of await maclari(t2.id)) if (!m.sonuc && m.yer?.gun === gun && yani(m, b.id) !== null) sonuc.push({ ad: `${t2.ad} maçı`, yer: tesis.ad, saatler: macSaatleri(t2, m) });
      }
      return sonuc;
    },
    /** Saati gelmemiş ve sonuçlanmamış maçlar. */
    async yaklasan(tesisId) {
      const maclar = (await tesisMaclari(tesisId)).filter(({ m }) => !m.sonuc && macBasi(m) > simdi());
      const adlar = await adlari(maclar.map((x) => x.t.id));
      return maclar.map(({ t: t2, m }) => ({ ad: m.oyuncular.map((o) => adlar[`${t2.id}|${o}`] ?? "").join(" - "), kortAd: m.yer.kortAd, gun: m.yer.gun, saat: m.yer.saat, sure: macSuresi(t2, m) }));
    },
    async bekleyenMacKortu(tesisId, kalan) {
      return (await tesisMaclari(tesisId)).find(({ m }) => !m.sonuc && macBasi(m) > simdi() && !kalan.has(m.yer.kortId))?.m.yer.kortAd;
    }
  };
  async function adlari(idler) {
    return Object.fromEntries((await Promise.all([...new Set(idler)].map(async (id) => (await kayitlari(id)).map((b) => [`${id}|${b.id}`, b.ad])))).flat());
  }
}

// src/turnuva/ornekServis.ts
var hata9 = (metin) => new RezervasyonHatasi("degistirilemez", metin);
var gecersiz2 = (metin) => {
  if (metin) throw new RezervasyonHatasi("gecersiz", metin);
};
function ornekTurnuva({ depo, simdi, rastgele, sirayla, tesisler, mesgulSaatler: mesgulSaatler2 }) {
  const turnuvalar = koleksiyon(depo, "turnuva");
  const basvurular = koleksiyon(depo, "turnuvakayit");
  const kayitlari = async (id) => (await basvurular.hepsi({ turnuvaId: id })).filter((b) => b.turnuvaId === id);
  const mac = macServisi({ depo, simdi, rastgele, tesisler, turnuvaOku: turnuvalar.oku, turnuvaYaz: turnuvalar.yaz, turnuvalar: turnuvalar.hepsi, kayitlari, basvuruYaz: basvurular.yaz, mesgulSaatler: mesgulSaatler2 });
  const gorunum = async (t2, telefon, kayitlar) => {
    const tesis = await tesisler().tesis(t2.tesisId);
    const son = kayitlar.findLast((b) => b.turnuvaId === t2.id && b.telefon === telefon);
    if (!tesis || (tesis.yayinda === false || t2.iptal) && !son) return null;
    const { telefon: _, ...kendi } = son ?? { telefon };
    const maclar = t2.program === "yayinda" ? await mac.maclari(t2.id) : [];
    const oynayan = new Set(maclar.flatMap((m) => m.oyuncular));
    return {
      turnuva: t2,
      yer: { tesisAd: tesis.ad, semt: tesis.semt, sehir: tesis.sehir, acilis: tesis.acilis, kapanis: tesis.kapanis },
      katilanlar: Object.fromEntries(t2.kategoriler.map((k) => [k.id, kayitlar.filter((b) => b.turnuvaId === t2.id && b.durum === "onayli" && b.kategoriId === k.id).map((b) => b.ad)])),
      kendi: son ? kendi : null,
      // Mazeret yalnızca yazan oyuncuya ve tesise gösterilir.
      maclar: maclar.map((m) => m.degisiklik?.kim && m.degisiklik.kim !== son?.id ? { ...m, degisiklik: { ...m.degisiklik, aciklama: void 0 } } : m),
      cekilenler: kayitlar.filter((b) => b.turnuvaId === t2.id && oynayan.has(b.id) && b.durum === "cekildi").map((b) => b.id),
      adlar: Object.fromEntries(kayitlar.filter((b) => b.turnuvaId === t2.id && oynayan.has(b.id)).map((b) => [b.id, b.ad]))
    };
  };
  const kendiTurnuvasi = async (tesisId, id) => {
    const t2 = await turnuvalar.oku(id);
    if (t2?.tesisId !== tesisId) throw hata9("Bu turnuva tesisinize ait değildir.");
    return t2;
  };
  const tesisin = async (tesisId, id) => {
    const t2 = await kendiTurnuvasi(tesisId, id);
    if (!baslamadi(t2, simdi())) throw hata9("Başlamış veya iptal edilmiş turnuvada bu işlem yapılamaz.");
    return t2;
  };
  const tesisinKaydi = async (tesisId, basvuruId) => {
    const b = await basvurular.oku(basvuruId);
    if (!b) throw hata9("Kayıt bulunamadı.");
    return { b, t: await kendiTurnuvasi(tesisId, b.turnuvaId) };
  };
  const kayitDuzenlenir = (t2) => {
    if (t2.program) throw hata9("Gruplar oluşturulduğu için kayıtlar değiştirilemez.");
    if (!kayitlarAcik(t2, simdi())) throw hata9("Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.");
  };
  const surer = async (t2) => {
    if (["bitti", "iptal"].includes(turnuvaDurumu(t2, simdi(), await mac.maclari(t2.id)))) throw hata9("Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.");
  };
  const cek = async (t2, b, cikaran) => {
    if (t2.program === "taslak") throw hata9("Maç programı hazırlanmaktadır. Program yayımlandıktan sonra tekrar deneyiniz.");
    await basvurular.yaz({ ...b, durum: "cekildi", ...cikaran ? { cikaran } : {} });
    if (t2.program) await mac.cekildi(t2, b.id);
  };
  const oyuncunun = async (telefon, id) => {
    const [t2, liste] = await Promise.all([turnuvalar.oku(id), kayitlari(id)]);
    const b = liste.findLast((x) => x.telefon === telefon && etkin(x));
    if (!t2 || !b) throw hata9("Bu turnuvada etkin bir kaydınız bulunmamaktadır.");
    await surer(t2);
    return { t: t2, b };
  };
  const kategorisi = (t2, kategoriId) => {
    const k = t2.kategoriler.find((x) => x.id === kategoriId);
    if (!k) throw new RezervasyonHatasi("gecersiz", "Kategori seçilmelidir.");
    return k;
  };
  const yeri = (t2, kategoriId, liste, haric) => liste.filter((b) => b.id !== haric && b.durum === "onayli" && b.kategoriId === kategoriId).length < kontenjan(t2, kategorisi(t2, kategoriId)) ? "onayli" : "yedek";
  const ekle = async (t2, { telefon, ad }, { kategoriId, musaitlik }, ekleyen) => {
    kategorisi(t2, kategoriId);
    gecersiz2(musaitlikHatasi(t2, musaitlik));
    const liste = await kayitlari(t2.id);
    if (telefon && liste.some((b) => b.telefon === telefon && etkin(b))) throw hata9(ekleyen === "oyuncu" ? "Bu turnuvaya kaydınız bulunmaktadır." : "Bu cep telefonu numarasıyla kayıtlı bir oyuncu bulunmaktadır.");
    const durum = ekleyen === "oyuncu" ? "bekliyor" : yeri(t2, kategoriId, liste);
    await basvurular.ekle((id) => ({ id, turnuvaId: t2.id, telefon, ad, kategoriId, istenen: kategoriId, durum, ekleyen, musaitlik }));
    return durum;
  };
  const musaitlikYaz = async (t2, b, m) => {
    gecersiz2(musaitlikHatasi(t2, m));
    await basvurular.yaz({ ...b, musaitlik: m });
  };
  const kayitlariyla = async (ipucu) => {
    const liste = await turnuvalar.hepsi(ipucu);
    return [liste, liste.length > 0 ? await basvurular.hepsi({ turnuvaId: liste.map((t2) => t2.id) }) : []];
  };
  const oynananlar = async (telefon) => {
    const kisiler = telefon === void 0 ? null : [telefon].flat();
    const [liste, kayitlar] = await kayitlariyla(kisiler ? { kisi: kisiler } : void 0);
    const kayit = new Map(kayitlar.map((b) => [b.id, b]));
    const ilgili = liste.filter((t2) => t2.program === "yayinda" && (!kisiler || kayitlar.some((b) => b.turnuvaId === t2.id && kisiler.includes(b.telefon))));
    const sonuc = await Promise.all(ilgili.map(async (t2) => {
      const [tesis, maclar] = await Promise.all([tesisler().tesis(t2.tesisId), mac.maclari(t2.id)]);
      return maclar.flatMap((m) => {
        const [a, b] = m.oyuncular.map((id) => id === null ? void 0 : kayit.get(id));
        if (!m.sonuc || m.sonuc.hukmen || !m.yer || !a || !b || kisiler && !kisiler.includes(a.telefon) && !kisiler.includes(b.telefon)) return [];
        return [{ mac: m, turnuva: t2, tesisAd: tesis?.ad ?? "Tesis", taraflar: [a, b] }];
      });
    }));
    return sonuc.flat().sort((a, b) => macBasi(a.mac) - macBasi(b.mac));
  };
  const dereceler = async (telefon) => {
    const [liste, kayitlar] = await kayitlariyla({ kisi: telefon });
    const sonuc = await Promise.all(liste.filter((t2) => t2.program === "yayinda" && !t2.iptal).map(async (t2) => {
      const benim = kayitlar.filter((b) => b.turnuvaId === t2.id && b.telefon === telefon);
      if (benim.length === 0) return [];
      const [tesis, maclar] = await Promise.all([tesisler().tesis(t2.tesisId), mac.maclari(t2.id)]);
      return maclar.flatMap((m) => benim.flatMap((b) => {
        const derece = dereceBul(m, b.id);
        return derece ? [{ id: `d${m.id}`, derece, turnuva: t2.ad, kategori: t2.kategoriler.find((k) => k.id === m.kategoriId)?.ad ?? "", tesisAd: tesis?.ad ?? "Tesis", gun: m.yer?.gun ?? t2.bit }] : [];
      }));
    }));
    return sonuc.flat().sort((a, b) => b.gun.localeCompare(a.gun));
  };
  return {
    maclari: mac.maclari,
    oynananlar,
    dereceler,
    oyuncu: {
      async listele(telefon) {
        const [liste, kayitlar] = await kayitlariyla();
        return (await Promise.all(liste.map((t2) => gorunum(t2, telefon, kayitlar)))).filter((x) => x !== null).sort((a, b) => a.turnuva.bas.localeCompare(b.turnuva.bas));
      },
      async getir(telefon, id) {
        const [t2, kayitlar] = await Promise.all([turnuvalar.oku(id), kayitlari(id)]);
        return t2 && gorunum(t2, telefon, kayitlar);
      },
      kaydol: (kisi, id, istek) => sirayla(async () => {
        const t2 = await turnuvalar.oku(id);
        if (!t2 || turnuvaDurumu(t2, simdi()) !== "kayit") throw hata9("Bu turnuva için kayıtlar kapalıdır.");
        if ((await tesisler().tesis(t2.tesisId))?.yayinda === false) throw hata9("Bu tesis şu anda turnuva kaydı almamaktadır.");
        if ((await kayitlari(id)).findLast((b) => b.telefon === kisi.telefon)?.durum === "reddedildi") throw hata9("Kaydınız tesis tarafından onaylanmamıştır. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.");
        await ekle(t2, kisi, istek, "oyuncu");
      }),
      musaitlikKaydet: (telefon, id, m) => sirayla(async () => {
        const { t: t2, b } = await oyuncunun(telefon, id);
        await musaitlikYaz(t2, b, m);
      }),
      cekil: (telefon, id) => sirayla(async () => {
        const { t: t2, b } = await oyuncunun(telefon, id);
        if (!t2.program && !baslamadi(t2, simdi())) throw hata9("Turnuva başladığı için bu işlem uygulamadan yapılamaz. Lütfen tesisle iletişime geçiniz.");
        await cek(t2, b);
      }),
      async ertelemeSaatleri(telefon, id, macId) {
        const { t: t2, b } = await oyuncunun(telefon, id);
        return mac.ertelemeSaatleri(t2, b, macId);
      },
      ertele: (telefon, id, macId, yeni, neden) => sirayla(async () => {
        const { t: t2, b } = await oyuncunun(telefon, id);
        await mac.ertele(t2, b, macId, yeni, neden);
      })
    },
    panel: {
      async listele(tesisId) {
        const [liste, kayitlar] = await kayitlariyla({ tesisId });
        return Promise.all(liste.filter((t2) => t2.tesisId === tesisId).reverse().map(async (t2) => ({ turnuva: t2, basvurular: kayitlar.filter((b) => b.turnuvaId === t2.id), maclar: await mac.maclari(t2.id) })));
      },
      async getir(tesisId, id) {
        const t2 = await turnuvalar.oku(id);
        return t2?.tesisId === tesisId ? { turnuva: t2, basvurular: await kayitlari(id), maclar: await mac.maclari(id) } : null;
      },
      kaydet: (tesisId, id, gelen) => sirayla(async () => {
        const ayar = { ...gelen, ad: gelen.ad.trim(), ekKural: gelen.ekKural.trim(), kategoriler: gelen.kategoriler.map((k) => ({ ...k, ad: k.ad.trim() })) };
        const eski = id === null ? void 0 : await tesisin(tesisId, id);
        gecersiz2(turnuvaHatasi(ayar, simdi(), eski));
        if (eski?.program && (eski.bas !== ayar.bas || eski.bit !== ayar.bit || eski.sonKayit !== ayar.sonKayit)) throw hata9("Gruplar oluşturulduğu için turnuva tarihleri değiştirilemez.");
        if (!eski) return (await turnuvalar.ekle((yeni) => ({ ...ayar, id: yeni, tesisId }))).id;
        const kayitVar = (await kayitlari(eski.id)).some(etkin);
        if (kayitVar && kilitliDegisti(eski, ayar)) throw hata9("Kayıtlı oyuncu bulunduğu için kategoriler, maç biçimi, ücret ve turnuva kuralları değiştirilemez.");
        await turnuvalar.yaz({ ...eski, ...ayar, ...kayitVar && eski.ekKural !== ayar.ekKural ? { kuralDegisti: simdi() } : {} });
        return eski.id;
      }),
      iptal: (tesisId, id) => sirayla(async () => {
        const t2 = await kendiTurnuvasi(tesisId, id);
        if (!sonlandirilabilir(t2, simdi(), await mac.maclari(id))) throw hata9("Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.");
        await turnuvalar.yaz({ ...t2, iptal: true });
      }),
      bitisUzat: (tesisId, id, bit) => sirayla(async () => {
        const t2 = await kendiTurnuvasi(tesisId, id);
        if (!sonlandirilabilir(t2, simdi(), await mac.maclari(id))) throw hata9("Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.");
        if (bit <= t2.bit || bit < trSimdi(simdi()).gun) throw new RezervasyonHatasi("gecersiz", "Yeni bitiş tarihi, mevcut bitiş tarihinden ve bugünden sonra olmalıdır.");
        if (bit > gunEkle(t2.bas, EN_COK_GUN - 1)) throw new RezervasyonHatasi("gecersiz", `Turnuva en fazla ${EN_COK_GUN} gün sürebilir.`);
        await turnuvalar.yaz({ ...t2, bit });
      }),
      async bosKortSaati(tesisId, bas, bit) {
        const tesis = await tesisler().tesis(tesisId);
        if (!tesis) throw hata9("Tesis bulunamadı.");
        const gunler = await Promise.all(
          turnuvaGunleri({ bas, bit }).map(async (gun) => {
            const dolu = await tesisler().doluSaatler(tesisId, gun);
            return tesis.kortlar.reduce((n, k) => n + bosSaatler(tesis, k.id, gun, dolu, simdi()).length, 0);
          })
        );
        return gunler.reduce((a, b) => a + b, 0);
      },
      oyuncuEkle: (tesisId, id, kisi, istek) => sirayla(async () => {
        const t2 = await kendiTurnuvasi(tesisId, id);
        kayitDuzenlenir(t2);
        gecersiz2(oyuncuHatasi(kisi));
        return ekle(t2, kisi, istek, "tesis");
      }),
      onayla: (tesisId, basvuruId, kategoriId) => sirayla(async () => {
        const { b, t: t2 } = await tesisinKaydi(tesisId, basvuruId);
        kayitDuzenlenir(t2);
        if (!etkin(b)) throw hata9("Bu kayıt artık onaylanamaz.");
        const durum = yeri(t2, kategoriId, await kayitlari(t2.id), b.id);
        await basvurular.yaz({ ...b, kategoriId, durum });
        return durum;
      }),
      reddet: (tesisId, basvuruId, neden) => sirayla(async () => {
        const { b, t: t2 } = await tesisinKaydi(tesisId, basvuruId);
        kayitDuzenlenir(t2);
        if (b.durum !== "bekliyor") throw hata9("Yalnızca onay bekleyen kayıtlar reddedilebilir.");
        await basvurular.yaz({ ...b, durum: "reddedildi", ...neden.trim() ? { neden: neden.trim() } : {} });
      }),
      cikar: (tesisId, basvuruId) => sirayla(async () => {
        const { b, t: t2 } = await tesisinKaydi(tesisId, basvuruId);
        await surer(t2);
        if (!etkin(b)) throw hata9("Bu kayıt etkin değildir.");
        await cek(t2, b, "tesis");
      }),
      musaitlikKaydet: (tesisId, basvuruId, m) => sirayla(async () => {
        const { b, t: t2 } = await tesisinKaydi(tesisId, basvuruId);
        await surer(t2);
        if (!etkin(b)) throw hata9("Bu kayıt etkin değildir.");
        await musaitlikYaz(t2, b, m);
      }),
      kuraCek: (...a) => sirayla(() => mac.panel.kuraCek(...a)),
      taslakSil: (...a) => sirayla(() => mac.panel.taslakSil(...a)),
      yayimla: (...a) => sirayla(() => mac.panel.yayimla(...a)),
      elemeKur: (...a) => sirayla(() => mac.panel.elemeKur(...a)),
      otomatikYerlestir: (...a) => sirayla(() => mac.panel.otomatikYerlestir(...a)),
      macSaatleri: mac.panel.macSaatleri,
      macTasi: (...a) => sirayla(() => mac.panel.macTasi(...a)),
      gelisKaydet: (...a) => sirayla(() => mac.panel.gelisKaydet(...a)),
      skorKaydet: (...a) => sirayla(() => mac.panel.skorKaydet(...a)),
      hukmenKaydet: (...a) => sirayla(() => mac.panel.hukmenKaydet(...a)),
      yedekAl: (...a) => sirayla(() => mac.panel.yedekAl(...a))
    },
    /** Kort takvimi, doluluk ve kort kapatma için. */
    kort: { doluSaatler: mac.doluSaatler, takvim: mac.takvim, etkilenen: mac.etkilenen, kortDegistir: mac.kortDegistir, yaklasan: mac.yaklasan, araliktaki: mac.araliktaki, bekleyenMacKortu: mac.bekleyenMacKortu, oyuncuMaclari: mac.oyuncuMaclari }
  };
}

// src/yayin/servis.ts
function yayinServisi({ depo, simdi, tesisler, turnuvaMaclari }) {
  const maclar = koleksiyon(depo, "mac");
  const turnuvalar = koleksiyon(depo, "turnuva");
  const basvurular = koleksiyon(depo, "turnuvakayit");
  const profiller = koleksiyon(depo, "profil");
  const kayitlari = async (id) => (await basvurular.hepsi({ turnuvaId: id })).filter((b) => b.turnuvaId === id);
  return {
    async liste() {
      const ms = simdi();
      const { gun } = trSimdi(ms);
      const [tekler, liste] = await Promise.all([maclar.hepsi({ yayinda: true }), turnuvalar.hepsi({ yayinda: true })]);
      const numaralar = [...new Set(tekler.flatMap((m) => oynayanlar(m).filter((x) => x !== void 0 && m.yayin?.includes(x))))];
      const profilleri = numaralar.length > 0 ? (await profiller.hepsi({ kisi: numaralar })).filter(profilAcik) : [];
      const profilNo = (telefon) => profilleri.find((p) => p.telefon === telefon)?.id ?? null;
      const acik2 = await Promise.all(liste.filter((t2) => t2.webde && t2.bit >= gunEkle(gun, -TURNUVA_YAYIN_GUN)).map(async (t2) => {
        const tesis = await tesisler().tesis(t2.tesisId);
        if (!tesis || !turnuvaYayinda(t2, tesis)) return null;
        const programli = t2.program === "yayinda";
        const [hepsi, kayitlar] = await Promise.all([programli ? turnuvaMaclari(t2.id) : [], programli ? kayitlari(t2.id) : []]);
        const yakin = hepsi.filter((m) => m.yer && m.yer.gun <= gun && m.yer.gun >= gunEkle(gun, -YAYIN_GUN));
        return { ozet: yayinTurnuvasi(t2, tesis, hepsi, ms), maclar: yakin.map((m) => yayinTurnuvaMaci(t2, tesis, m, kayitlar, ms)) };
      }));
      const turnuva = acik2.filter((x) => x !== null);
      return {
        zaman: ms,
        maclar: yayinSirala([...tekler.map((m) => yayinMaci(m, ms, profilNo)).filter((x) => x !== null), ...turnuva.flatMap((x) => x.maclar)], ms),
        turnuvalar: turnuva.map((x) => x.ozet)
      };
    },
    async turnuva(id) {
      const t2 = await turnuvalar.oku(id);
      const tesis = t2 && await tesisler().tesis(t2.tesisId);
      if (!t2 || !tesis || !turnuvaYayinda(t2, tesis)) return null;
      const [hepsi, kayitlar] = await Promise.all([turnuvaMaclari(id), kayitlari(id)]);
      return yayinAyrintisi(t2, tesis, hepsi, kayitlar, simdi());
    },
    async oyuncu(no) {
      const p = await profiller.oku(no);
      if (!p) return null;
      const ms = simdi();
      const yayinda = (await maclar.hepsi({ kisi: p.telefon })).some((m) => yayinMaci(m, ms, (t2) => t2 === p.telefon ? p.id : null)?.profiller?.includes(p.id));
      return yayinda ? yayinProfili(p) : null;
    }
  };
}

// src/ders/kadro.ts
var gecersiz3 = (sorun) => {
  if (sorun) throw new RezervasyonHatasi("gecersiz", sorun);
};
function kadroIslemleri({ simdi, sirayla, rezler, paketler, tesis, hocalar, hocalarYaz, calisma, izinOku, izinYaz }) {
  async function cikarmaEngeli(tesisId, id) {
    const kendi = (await paketler.hepsi({ tesisId })).filter((p) => p.tesisId === tesisId && p.antrenorId === id);
    const kayitlar = kendi.length > 0 ? await rezler.hepsi({ paketId: kendi.map((p) => p.id) }) : [];
    const engel = kendi.find((p) => {
      const durum = paketDurumu({ paket: p, sayim: say(p, kayitlar) }, simdi());
      return durum === "talep" || durum === "aktif" || durum === "suresi-doldu" && p.uzatma === "istendi";
    });
    if (engel) return engel.kayit === "talep" ? `${engel.ad} tarafından gönderilen paket talebi yanıtlanmadan bu antrenör çıkarılamaz.` : `Kullanımda olan paketi bulunan antrenör çıkarılamaz. Önce ${engel.ad} adına tanımlı paketi başka bir antrenöre aktarınız veya iptal ediniz.`;
    const t2 = await tesis(tesisId);
    return t2 ? ayarHatasi({ ...t2, antrenorler: (await hocalar(tesisId)).filter((a) => a.id !== id) }) : null;
  }
  return {
    cikarmaEngeli,
    antrenorler: async (tesisId) => Promise.all((await hocalar(tesisId)).map(async (a) => ({ ...a, saatler: await calisma(tesisId, a.id), izinler: await izinOku(a.telefon) }))),
    antrenorKaydet: (tesisId, { id, ad, telefon }) => sirayla(tesisId, async () => {
      const liste = await hocalar(tesisId);
      const yeni = { id: id ?? `a${simdi()}`, ad, telefon };
      const eski = liste.find((a) => a.id === id);
      const son = id ? liste.map((a) => a.id === id ? yeni : a) : [...liste, yeni];
      gecersiz3(antrenorHatasi(son));
      if (eski && eski.telefon !== telefon && eski.ad !== ad) gecersiz3("Ad ve numara birlikte değiştirilemez. Farklı bir antrenör için yeni kayıt ekleyiniz.");
      if (eski && eski.telefon !== telefon && (await izinOku(telefon)).length === 0) await izinYaz(telefon, await izinOku(eski.telefon));
      await hocalarYaz(tesisId, son);
    }),
    antrenorCikar: (tesisId, id) => sirayla(tesisId, async () => {
      gecersiz3(await cikarmaEngeli(tesisId, id));
      await hocalarYaz(tesisId, (await hocalar(tesisId)).filter((a) => a.id !== id));
    })
  };
}

// src/turnuva/mesgul.ts
var mesgulSaatler = (depo, rezler, simdi) => async (telefonlar) => {
  const sonuc = new Map(telefonlar.map((t2) => [t2, /* @__PURE__ */ new Set()]));
  if (telefonlar.length === 0) return sonuc;
  for (const r of await rezler.hepsi({ kisi: telefonlar })) {
    if (!acik(r, simdi())) continue;
    for (const telefon of [r.telefon, ...(await davetliler(depo)(r.id)).map((k) => k.telefon)]) for (const x of saatleri(r)) sonuc.get(telefon)?.add(`${r.gun}|${x}`);
  }
  return sonuc;
};
export {
  BILDIRIM,
  EN_UZUN_VIDEO_SN,
  NEDEN_SINIRI,
  ORTAK,
  PAKET_HATIRLATMA_GUN,
  RezervasyonHatasi,
  acik,
  adGecerli,
  adSade,
  ornekAni as aniIslemleri,
  antrenorHatasi,
  ornekAntrenor as antrenorIslemleri,
  ayarHatasi,
  ayniIl,
  baslangicMs,
  ornekBildirim as bildirimMotoru,
  bilgiHatasi,
  birGunOnce,
  bitisi,
  ornekDavet as davetIslemleri,
  davetliler,
  degisiklikMetni,
  ornekDers as dersIslemleri,
  doluluk,
  durumu,
  enYakinBos,
  gunEkle,
  gunListesi,
  hatirlatmaZamani,
  ornekHesap as hesapIslemleri,
  ilBul,
  kadroIslemleri,
  macBasi,
  ornekMac as macIslemleri,
  mesgulSaatler,
  musteriIptali,
  oncekiAksam,
  paketIptalMetni,
  ornekRakip as rakipIslemleri,
  rezervasyonCekirdegi,
  saatleri,
  ornekSikayet as sikayetIslemleri,
  suresi,
  ornekTakip as takipIslemleri,
  telefonGecerli,
  trSimdi,
  ornekTurnuva as turnuvaIslemleri,
  yayinServisi
};
