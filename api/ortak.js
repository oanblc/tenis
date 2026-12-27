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
function telefonGecerli(sade2) {
  return /^5\d{9}$/.test(sade2);
}
var tesisTelefonuGecerli = (sade2) => /^(?:[2-58]\d{9}|444\d{4})$/.test(sade2);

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
  hocaEklendi: t("bina", (p) => ["Antrenör olarak eklendiniz", `${p.tesis} sizi antrenör olarak eklemiştir. Ders verebilmeniz için çalışma saatlerinizi belirtmeniz gerekmektedir.`]),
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

// src/bildirim/degisiklikMetni.ts
function degisiklikMetni(eski, yeni) {
  const an = anYaz(yeni.gun, yeni.saat);
  const metin = yeni.kayit === "iptal" && eski.kayit !== "iptal" && yeni.iptalEden === "tesis" ? BILDIRIM.rezIptal.yaz({ an, nedeniyle: yeni.iptalNedeni && NEDENIYLE[yeni.iptalNedeni] })[1] : yeni.tasima && eski.kortId !== yeni.kortId ? BILDIRIM.rezKort.yaz({ an, nedeniyle: NEDENIYLE[yeni.tasima.neden], kort: yeni.kortAd, ders: false })[1] : yeni.kisaltma && !eski.kisaltma ? BILDIRIM.rezKisa.yaz({ kort: yeni.kortAd, nedeniyle: NEDENIYLE[yeni.kisaltma.neden], aralik: aralikYaz(yeni.saat, bitisi(yeni)) })[1] : null;
  return metin && (metin.startsWith(yeni.tesisAd) ? metin : `${yeni.tesisAd}: ${metin}`);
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
export {
  NEDEN_SINIRI,
  ORTAK,
  RezervasyonHatasi,
  acik,
  adGecerli,
  adSade,
  ayarHatasi,
  ayniIl,
  bilgiHatasi,
  bitisi,
  degisiklikMetni,
  doluluk,
  durumu,
  enYakinBos,
  gunListesi,
  ilBul,
  musteriIptali,
  rezervasyonCekirdegi,
  suresi,
  telefonGecerli,
  trSimdi
};
