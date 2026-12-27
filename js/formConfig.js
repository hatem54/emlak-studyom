/**
 * js/formConfig.js
 * Çift Dilli (TR / EN) Emlak İlan Form Yapılandırması ve Sıfır Veri Kayıplı Dil Senkronizasyonu
 */

const PROPERTY_FORMS_BILINGUAL = {
    // 🏠 KONUTLAR
    "satilik_daire": {
        trBadge: "SATILIK DAİRE",
        enBadge: "APARTMENT FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "6.750.000 TL", enValue: "$450,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "140 m²", enValue: "140 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "", enValue: "", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "3+1", enValue: "3+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_yas", trLabel: "Bina Yaşı", enLabel: "Building Age", trValue: "Sıfır", enValue: "Brand New", trFormat: "{value} Yaşında", enFormat: "{value}" },
            { id: "f_kat", trLabel: "Bulunduğu Kat", enLabel: "Floor", trValue: "5. Kat", enValue: "5th Floor", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_isitma", trLabel: "Isıtma", enLabel: "Heating", trValue: "Doğalgaz Kombi", enValue: "Gas Heating", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_konum", trLabel: "Konum", enLabel: "Location", trValue: "Merkezi", enValue: "Central Location", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "kiralik_daire": {
        trBadge: "KİRALIK DAİRE",
        enBadge: "APARTMENT FOR RENT",
        fields: [
            { id: "priceInput", trLabel: "Kira Bedeli", enLabel: "Monthly Rent", trValue: "25.000 TL", enValue: "$2,200 / mo", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "", enValue: "", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "100 m²", enValue: "100 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "2+1", enValue: "2+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_depozito", trLabel: "Depozito", enLabel: "Deposit", trValue: "2 Kira", enValue: "2 Months Rent", trFormat: "{value} Depozito", enFormat: "Deposit: {value}" },
            { id: "f_aidat", trLabel: "Aidat", enLabel: "HOA Dues", trValue: "1.000 TL", enValue: "$120 / mo", trFormat: "Aidat: {value}", enFormat: "HOA: {value}" },
            { id: "f_isitma", trLabel: "Isıtma", enLabel: "Heating", trValue: "Doğalgaz", enValue: "Natural Gas", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_konum", trLabel: "Konum", enLabel: "Location", trValue: "Merkeze Yakın", enValue: "Near Downtown", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_villa": {
        trBadge: "SATILIK VİLLA",
        enBadge: "VILLA FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "15.000.000 TL", enValue: "$1,250,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "300 m²", enValue: "300 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "250 m²", enValue: "250 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "500 m²", enValue: "500 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "5+2", enValue: "5+2 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_banyo", trLabel: "Banyo Sayısı", enLabel: "Bathrooms", trValue: "3", enValue: "3", trFormat: "{value} Banyo", enFormat: "{value} Baths" },
            { id: "f_havuz", trLabel: "Havuz", enLabel: "Pool", trValue: "Özel Havuzlu", enValue: "Private Pool", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Peyzajlı", enValue: "Landscaped", trFormat: "{value} Bahçe", enFormat: "{value} Garden" }
        ]
    },
    "kiralik_villa": {
        trBadge: "KİRALIK VİLLA",
        enBadge: "VILLA FOR RENT",
        fields: [
            { id: "priceInput", trLabel: "Kira Bedeli", enLabel: "Monthly Rent", trValue: "60.000 TL", enValue: "$4,800 / mo", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "280 m²", enValue: "280 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "220 m²", enValue: "220 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "400 m²", enValue: "400 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "4+1", enValue: "4+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_banyo", trLabel: "Banyo Sayısı", enLabel: "Bathrooms", trValue: "2", enValue: "2", trFormat: "{value} Banyo", enFormat: "{value} Baths" },
            { id: "f_havuz", trLabel: "Havuz", enLabel: "Pool", trValue: "Ortak Havuzlu", enValue: "Shared Pool", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Var", enValue: "Private Garden", trFormat: "{value} Bahçeli", enFormat: "{value}" }
        ]
    },
    "satilik_mustakil_ev": {
        trBadge: "SATILIK MÜSTAKİL EV",
        enBadge: "DETACHED HOUSE FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "8.500.000 TL", enValue: "$620,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "180 m²", enValue: "180 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "150 m²", enValue: "150 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "350 m²", enValue: "350 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "3+1", enValue: "3+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Geniş Bahçe", enValue: "Large Garden", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_isitma", trLabel: "Isıtma", enLabel: "Heating", trValue: "Kat Kaloriferi", enValue: "Central Heating", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_koy_evi": {
        trBadge: "SATILIK KÖY EVİ",
        enBadge: "COUNTRY HOUSE FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "2.500.000 TL", enValue: "$185,000", trFormat: "", enFormat: "" },
            { id: "f_alan", trLabel: "Ev Alanı", enLabel: "House Area", trValue: "100 m²", enValue: "100 m²", trFormat: "{value} Ev Alanı", enFormat: "{value} House" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "1000 m²", enValue: "1000 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "2+1", enValue: "2+1 Rooms", trFormat: "{value} Oda", enFormat: "{value}" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Meyve Bahçeli", enValue: "Fruit Orchard", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_ahir", trLabel: "Ahır", enLabel: "Barn", trValue: "Var", enValue: "Included", trFormat: "{value} Ahır", enFormat: "Barn: {value}" },
            { id: "f_su", trLabel: "Su Durumu", enLabel: "Water Supply", trValue: "Artezyen", enValue: "Artesian Well", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_residence": {
        trBadge: "SATILIK RESIDENCE",
        enBadge: "RESIDENCE FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "12.000.000 TL", enValue: "$890,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "150 m²", enValue: "150 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "", enValue: "", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "3+1", enValue: "3+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_kat", trLabel: "Kat", enLabel: "Floor", trValue: "15. Kat", enValue: "15th Floor", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_aidat", trLabel: "Aidat", enLabel: "HOA Dues", trValue: "2.500 TL", enValue: "$220 / mo", trFormat: "Aidat: {value}", enFormat: "HOA: {value}" },
            { id: "f_site", trLabel: "Site Özellikleri", enLabel: "Amenities", trValue: "Kapalı Havuz, Gym", enValue: "Indoor Pool, Gym", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_yazlik": {
        trBadge: "SATILIK YAZLIK",
        enBadge: "SUMMER HOME FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "7.000.000 TL", enValue: "$520,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "140 m²", enValue: "140 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "110 m²", enValue: "110 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "3+1", enValue: "3+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_deniz", trLabel: "Denize Uzaklık", enLabel: "To Beach", trValue: "100m", enValue: "100m", trFormat: "Denize {value}", enFormat: "{value} to Beach" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Müstakil", enValue: "Private", trFormat: "{value} Bahçe", enFormat: "{value} Garden" },
            { id: "f_manzara", trLabel: "Manzara", enLabel: "View", trValue: "Deniz Manzaralı", enValue: "Sea View", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_bungalov": {
        trBadge: "SATILIK BUNGALOV",
        enBadge: "BUNGALOW FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "3.500.000 TL", enValue: "$260,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "m²", enLabel: "Area", trValue: "60 m²", enValue: "60 m²", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "1+1", enValue: "1+1 Rooms", trFormat: "{value} Oda", enFormat: "{value}" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "300 m²", enValue: "300 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_isitma", trLabel: "Isıtma", enLabel: "Heating", trValue: "Şömine + Klima", enValue: "Fireplace & A/C", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_manzara", trLabel: "Manzara", enLabel: "View", trValue: "Doğa Manzaralı", enValue: "Nature View", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Özel Tasarım", enValue: "Custom Design", trFormat: "{value} Bahçe", enFormat: "{value} Garden" }
        ]
    },

    // 🏢 TİCARİ
    "satilik_dukkan": {
        trBadge: "SATILIK DÜKKAN",
        enBadge: "RETAIL STORE FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "9.000.000 TL", enValue: "$680,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Area", trValue: "150 m²", enValue: "150 m²", trFormat: "{value} Kapalı Alan", enFormat: "{value} Indoor Area" },
            { id: "f_cephe", trLabel: "Cephe", enLabel: "Frontage", trValue: "8 Metre", enValue: "8 Meters", trFormat: "{value} Cephe", enFormat: "{value} Frontage" },
            { id: "f_kat", trLabel: "Kat", enLabel: "Level", trValue: "Düz Giriş", enValue: "Street Level", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_aidat", trLabel: "Aidat", enLabel: "HOA Dues", trValue: "500 TL", enValue: "$60 / mo", trFormat: "Aidat: {value}", enFormat: "HOA: {value}" },
            { id: "f_kullanim", trLabel: "Kullanım Durumu", enLabel: "Occupancy", trValue: "Kiracılı", enValue: "Tenanted", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "kiralik_dukkan": {
        trBadge: "KİRALIK DÜKKAN",
        enBadge: "RETAIL STORE FOR RENT",
        fields: [
            { id: "priceInput", trLabel: "Kira Bedeli", enLabel: "Monthly Rent", trValue: "35.000 TL", enValue: "$2,900 / mo", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Area", trValue: "100 m²", enValue: "100 m²", trFormat: "{value} Kapalı Alan", enFormat: "{value} Indoor Area" },
            { id: "f_cephe", trLabel: "Cephe", enLabel: "Frontage", trValue: "5 Metre", enValue: "5 Meters", trFormat: "{value} Cephe", enFormat: "{value} Frontage" },
            { id: "f_kat", trLabel: "Kat", enLabel: "Level", trValue: "Giriş + Asma Kat", enValue: "Ground + Mezzanine", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_aidat", trLabel: "Aidat", enLabel: "HOA Dues", trValue: "300 TL", enValue: "$45 / mo", trFormat: "Aidat: {value}", enFormat: "HOA: {value}" },
            { id: "f_kullanim", trLabel: "Kullanım Durumu", enLabel: "Occupancy", trValue: "Boş", enValue: "Vacant", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_ofis": {
        trBadge: "SATILIK OFİS",
        enBadge: "OFFICE FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "4.500.000 TL", enValue: "$340,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Area", trValue: "80 m²", enValue: "80 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Sections", trValue: "2 Bölüm", enValue: "2 Sections", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_kat", trLabel: "Kat", enLabel: "Floor", trValue: "3. Kat", enValue: "3rd Floor", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_otopark", trLabel: "Otopark", enLabel: "Parking", trValue: "1 Araçlık", enValue: "1 Car Space", trFormat: "{value} Otopark", enFormat: "{value}" },
            { id: "f_asansor", trLabel: "Asansör", enLabel: "Elevator", trValue: "Var", enValue: "Available", trFormat: "{value} Asansör", enFormat: "Elevator: {value}" }
        ]
    },
    "kiralik_ofis": {
        trBadge: "KİRALIK OFİS",
        enBadge: "OFFICE FOR RENT",
        fields: [
            { id: "priceInput", trLabel: "Kira Bedeli", enLabel: "Monthly Rent", trValue: "15.000 TL", enValue: "$1,450 / mo", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Area", trValue: "100 m²", enValue: "100 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Sections", trValue: "3 Bölüm", enValue: "3 Sections", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_kat", trLabel: "Kat", enLabel: "Floor", trValue: "2. Kat", enValue: "2nd Floor", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_otopark", trLabel: "Otopark", enLabel: "Parking", trValue: "Var", enValue: "Included", trFormat: "{value} Otopark", enFormat: "Parking: {value}" },
            { id: "f_asansor", trLabel: "Asansör", enLabel: "Elevator", trValue: "Çift Asansör", enValue: "Dual Elevators", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_plaza_ofisi": {
        trBadge: "SATILIK PLAZA OFİSİ",
        enBadge: "PLAZA OFFICE FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "25.000.000 TL", enValue: "$1,850,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Area", trValue: "250 m²", enValue: "250 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_kat", trLabel: "Kat", enLabel: "Floor", trValue: "12. Kat", enValue: "12th Floor", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_toplanti", trLabel: "Toplantı Odası", enLabel: "Meeting Room", trValue: "Özel Toplantı Salonu", enValue: "Private Boardroom", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_otopark", trLabel: "Otopark", enLabel: "Parking", trValue: "4 Araçlık Tahsisli", enValue: "4 Reserved Spaces", trFormat: "{value} Otopark", enFormat: "{value}" },
            { id: "f_aidat", trLabel: "Aidat", enLabel: "HOA Dues", trValue: "4.500 TL", enValue: "$380 / mo", trFormat: "Aidat: {value}", enFormat: "HOA: {value}" }
        ]
    },
    "satilik_is_merkezi": {
        trBadge: "SATILIK İŞ MERKEZİ",
        enBadge: "BUSINESS CENTER FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "150.000.000 TL", enValue: "$9,500,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "Toplam m²", enLabel: "Total Area", trValue: "4000 m²", enValue: "4000 m²", trFormat: "{value} Toplam Alan", enFormat: "{value} Total Area" },
            { id: "f_kat", trLabel: "Kat Sayısı", enLabel: "Floors", trValue: "10 Katlı", enValue: "10 Stories", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_asansor", trLabel: "Asansör", enLabel: "Elevators", trValue: "Yük + Yolcu", enValue: "Freight + Passenger", trFormat: "{value} Asansör", enFormat: "{value}" },
            { id: "f_otopark", trLabel: "Otopark", enLabel: "Parking", trValue: "Açık/Kapalı Kapasite: 50", enValue: "50-Car Indoor/Outdoor", trFormat: "{value} Otopark", enFormat: "{value}" },
            { id: "f_kullanim", trLabel: "Kullanım Durumu", enLabel: "Occupancy", trValue: "Kısmi Kiracılı", enValue: "Partially Tenanted", trFormat: "{value}", enFormat: "{value}" }
        ]
    },

    // 🌲 ARSA
    "satilik_arsa": {
        trBadge: "SATILIK ARSA",
        enBadge: "LAND FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "5.000.000 TL", enValue: "$360,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Lot Area", trValue: "500 m²", enValue: "500 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_ada", trLabel: "Ada No", enLabel: "Block No", trValue: "145", enValue: "145", trFormat: "Ada: {value}", enFormat: "Block: {value}" },
            { id: "f_parsel", trLabel: "Parsel No", enLabel: "Parcel No", trValue: "12", enValue: "12", trFormat: "Parsel: {value}", enFormat: "Parcel: {value}" },
            { id: "f_imar", trLabel: "İmar Durumu", enLabel: "Zoning", trValue: "Konut İmarlı", enValue: "Residential Zoned", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_kaks", trLabel: "Kaks", enLabel: "FAR", trValue: "1.20", enValue: "1.20", trFormat: "Kaks: {value}", enFormat: "FAR: {value}" },
            { id: "f_gabari", trLabel: "Gabari", enLabel: "Max Height", trValue: "H: 15.50 (5 Kat)", enValue: "H: 15.50m / 5 Floors", trFormat: "Gabari: {value}", enFormat: "Height: {value}" }
        ]
    },
    "satilik_tarla": {
        trBadge: "SATILIK TARLA",
        enBadge: "FARMLAND FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "1.250.000 TL", enValue: "$95,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Land Area", trValue: "4500 m²", enValue: "4500 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_ada", trLabel: "Ada No", enLabel: "Block No", trValue: "112", enValue: "112", trFormat: "Ada: {value}", enFormat: "Block: {value}" },
            { id: "f_parsel", trLabel: "Parsel No", enLabel: "Parcel No", trValue: "3", enValue: "3", trFormat: "Parsel: {value}", enFormat: "Parcel: {value}" },
            { id: "f_su", trLabel: "Su Durumu", enLabel: "Water Supply", trValue: "Artezyen Su", enValue: "Artesian Water", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_cephe", trLabel: "Yola Cephe", enLabel: "Road Access", trValue: "Köy Yoluna Cepheli", enValue: "Country Road Frontage", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_bag_bahce": {
        trBadge: "SATILIK BAĞ-BAHÇE",
        enBadge: "ORCHARD FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "3.000.000 TL", enValue: "$220,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Land Area", trValue: "2000 m²", enValue: "2000 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_agac", trLabel: "Ağaç Sayısı", enLabel: "Trees", trValue: "50 Ceviz, 20 Kiraz", enValue: "50 Walnut, 20 Cherry", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_su", trLabel: "Su Durumu", enLabel: "Water Supply", trValue: "Sondaj Var", enValue: "Borehole Well", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_elektrik", trLabel: "Elektrik", enLabel: "Electricity", trValue: "Abonelik Mevcut", enValue: "Active Utility", trFormat: "Elektrik: {value}", enFormat: "Power: {value}" },
            { id: "f_cephe", trLabel: "Yola Cephe", enLabel: "Road Access", trValue: "Asfalt Cepheli", enValue: "Paved Road Frontage", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_ticari_arsa": {
        trBadge: "SATILIK TİCARİ ARSA",
        enBadge: "COMMERCIAL LAND FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "20.000.000 TL", enValue: "$1,450,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Lot Area", trValue: "1500 m²", enValue: "1500 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_ada", trLabel: "Ada No", enLabel: "Block No", trValue: "85", enValue: "85", trFormat: "Ada: {value}", enFormat: "Block: {value}" },
            { id: "f_parsel", trLabel: "Parsel No", enLabel: "Parcel No", trValue: "2", enValue: "2", trFormat: "Parsel: {value}", enFormat: "Parcel: {value}" },
            { id: "f_emsal", trLabel: "Emsal", enLabel: "FAR", trValue: "2.0", enValue: "2.0", trFormat: "Emsal: {value}", enFormat: "FAR: {value}" },
            { id: "f_imar", trLabel: "İmar Durumu", enLabel: "Zoning", trValue: "Ticari İmarlı", enValue: "Commercial Zoned", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_sanayi_arsasi": {
        trBadge: "SATILIK SANAYİ ARSASI",
        enBadge: "INDUSTRIAL LAND FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "45.000.000 TL", enValue: "$3,200,000", trFormat: "", enFormat: "" },
            { id: "f_m2", trLabel: "m²", enLabel: "Lot Area", trValue: "5000 m²", enValue: "5000 m²", trFormat: "{value} Alan", enFormat: "{value} Area" },
            { id: "f_ada", trLabel: "Ada No", enLabel: "Block No", trValue: "22", enValue: "22", trFormat: "Ada: {value}", enFormat: "Block: {value}" },
            { id: "f_parsel", trLabel: "Parsel No", enLabel: "Parcel No", trValue: "1", enValue: "1", trFormat: "Parsel: {value}", enFormat: "Parcel: {value}" },
            { id: "f_sanayi", trLabel: "Sanayi İmarlı", enLabel: "Industrial Zoned", trValue: "Evet", enValue: "Yes", trFormat: "Sanayi İmarlı: {value}", enFormat: "Industrial Zoned: {value}" },
            { id: "f_cephe", trLabel: "Yola Cephe", enLabel: "Road Access", trValue: "Otoyola Cepheli", enValue: "Highway Frontage", trFormat: "{value}", enFormat: "{value}" }
        ]
    },

    // 🏗️ PROJELER
    "satilik_konut_projesi": {
        trBadge: "SATILIK KONUT PROJESİ",
        enBadge: "RESIDENTIAL PROJECT",
        fields: [
            { id: "priceInput", trLabel: "Başlangıç Fiyatı", enLabel: "Starting Price", trValue: "5.000.000 TL'den Başlayan", enValue: "From $320,000", trFormat: "", enFormat: "" },
            { id: "f_teslim", trLabel: "Teslim Tarihi", enLabel: "Handover", trValue: "Aralık 2025", enValue: "Dec 2025", trFormat: "Teslim: {value}", enFormat: "Handover: {value}" },
            { id: "f_tipler", trLabel: "Daire Tipleri", enLabel: "Unit Types", trValue: "1+1, 2+1, 3+1", enValue: "1BR, 2BR, 3BR", trFormat: "Tipler: {value}", enFormat: "Units: {value}" },
            { id: "f_blok", trLabel: "Toplam Blok", enLabel: "Total Blocks", trValue: "4 Blok", enValue: "4 Towers", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_daire_sayisi", trLabel: "Toplam Daire", enLabel: "Total Units", trValue: "250 Daire", enValue: "250 Residences", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_lokasyon", trLabel: "Lokasyon", enLabel: "Location", trValue: "Merkez", enValue: "City Center", trFormat: "Konum: {value}", enFormat: "Location: {value}" }
        ]
    },
    "satilik_villa_projesi": {
        trBadge: "SATILIK VİLLA PROJESİ",
        enBadge: "VILLA PROJECT",
        fields: [
            { id: "priceInput", trLabel: "Başlangıç Fiyatı", enLabel: "Starting Price", trValue: "25.000.000 TL'den Başlayan", enValue: "From $1,650,000", trFormat: "", enFormat: "" },
            { id: "f_tipler", trLabel: "Villa Tipleri", enLabel: "Villa Types", trValue: "4+1, 5+2 Tripleks", enValue: "4BR, 5BR Triplex", trFormat: "Tipler: {value}", enFormat: "Types: {value}" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "Min 500m²", enValue: "Min 500m²", trFormat: "Arsa: {value}", enFormat: "Lot: {value}" },
            { id: "f_teslim", trLabel: "Teslim Tarihi", enLabel: "Handover", trValue: "Hemen Teslim", enValue: "Ready to Move In", trFormat: "Teslim: {value}", enFormat: "Handover: {value}" },
            { id: "f_lokasyon", trLabel: "Lokasyon", enLabel: "Location", trValue: "Doğa İçi", enValue: "Surrounded by Nature", trFormat: "Konum: {value}", enFormat: "Location: {value}" }
        ]
    },
    "satilik_rezidans_projesi": {
        trBadge: "SATILIK REZİDANS PROJESİ",
        enBadge: "LUXURY RESIDENCE PROJECT",
        fields: [
            { id: "priceInput", trLabel: "Başlangıç Fiyatı", enLabel: "Starting Price", trValue: "8.500.000 TL'den Başlayan", enValue: "From $580,000", trFormat: "", enFormat: "" },
            { id: "f_tipler", trLabel: "Daire Tipleri", enLabel: "Unit Types", trValue: "Stüdyo, 1+1, 2+1", enValue: "Studio, 1BR, 2BR", trFormat: "Tipler: {value}", enFormat: "Units: {value}" },
            { id: "f_teslim", trLabel: "Teslim Tarihi", enLabel: "Handover", trValue: "Haziran 2026", enValue: "June 2026", trFormat: "Teslim: {value}", enFormat: "Handover: {value}" },
            { id: "f_sosyal", trLabel: "Sosyal Alanlar", enLabel: "Amenities", trValue: "Havuz, Spa, Gym", enValue: "Pool, Spa, Gym", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_lokasyon", trLabel: "Lokasyon", enLabel: "Location", trValue: "İş Merkezi Yakını", enValue: "Business District", trFormat: "Konum: {value}", enFormat: "Location: {value}" }
        ]
    },
    "satilik_ticari_proje": {
        trBadge: "SATILIK TİCARİ PROJE",
        enBadge: "COMMERCIAL PROJECT",
        fields: [
            { id: "priceInput", trLabel: "Başlangıç Fiyatı", enLabel: "Starting Price", trValue: "15.000.000 TL'den Başlayan", enValue: "From $980,000", trFormat: "", enFormat: "" },
            { id: "f_teslim", trLabel: "Teslim Tarihi", enLabel: "Handover", trValue: "Ağustos 2025", enValue: "Aug 2025", trFormat: "Teslim: {value}", enFormat: "Handover: {value}" },
            { id: "f_dukkan", trLabel: "Dükkan Sayısı", enLabel: "Retail Units", trValue: "20", enValue: "20", trFormat: "{value} Dükkan", enFormat: "{value} Retail Units" },
            { id: "f_ofis", trLabel: "Ofis Sayısı", enLabel: "Office Units", trValue: "50", enValue: "50", trFormat: "{value} Ofis", enFormat: "{value} Offices" },
            { id: "f_lokasyon", trLabel: "Lokasyon", enLabel: "Location", trValue: "Ana Arter Üzeri", enValue: "Main Avenue", trFormat: "Konum: {value}", enFormat: "Location: {value}" }
        ]
    },

    // ⭐ PREMIUM
    "satilik_luks_villa": {
        trBadge: "SATILIK LÜKS VİLLA",
        enBadge: "LUXURY VILLA FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "35.000.000 TL", enValue: "$2,450,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "450 m²", enValue: "450 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "380 m²", enValue: "380 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "1000 m²", enValue: "1000 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "6+2", enValue: "6+2 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_havuz", trLabel: "Havuz", enLabel: "Pool", trValue: "Sonsuzluk Havuzu", enValue: "Infinity Pool", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_akilli", trLabel: "Akıllı Ev Sistemi", enLabel: "Smart Home", trValue: "Full Otomasyon", enValue: "Full Automation", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_peyzaj", trLabel: "Özel Peyzaj", enLabel: "Landscaping", trValue: "Mimari Tasarım", enValue: "Architectural Design", trFormat: "{value} Peyzaj", enFormat: "{value}" }
        ]
    },
    "satilik_deniz_manzarali": {
        trBadge: "SATILIK DENİZ MANZARALI",
        enBadge: "SEA VIEW HOME FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "18.000.000 TL", enValue: "$1,350,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "200 m²", enValue: "200 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "170 m²", enValue: "170 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "4+1", enValue: "4+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_deniz", trLabel: "Denize Mesafe", enLabel: "Beachfront", trValue: "Sıfır", enValue: "Waterfront", trFormat: "Denize {value}", enFormat: "{value}" },
            { id: "f_manzara", trLabel: "Manzara Türü", enLabel: "View Type", trValue: "Kapanmaz Full Deniz", enValue: "Panoramic Sea View", trFormat: "{value} Manzaralı", enFormat: "{value}" }
        ]
    },
    "satilik_havuzlu_villa": {
        trBadge: "SATILIK HAVUZLU VİLLA",
        enBadge: "POOL VILLA FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "22.500.000 TL", enValue: "$1,680,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "320 m²", enValue: "320 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "280 m²", enValue: "280 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "600 m²", enValue: "600 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "5+1", enValue: "5+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_olcu", trLabel: "Havuz Ölçüsü", enLabel: "Pool Size", trValue: "40 m²", enValue: "40 m²", trFormat: "{value} Özel Havuz", enFormat: "{value} Private Pool" },
            { id: "f_bahce", trLabel: "Bahçe", enLabel: "Garden", trValue: "Özel Mahremiyetli", enValue: "Secluded Private", trFormat: "{value} Bahçe", enFormat: "{value} Garden" }
        ]
    },
    "satilik_akilli_ev": {
        trBadge: "SATILIK AKILLI EV",
        enBadge: "SMART HOME FOR SALE",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "14.000.000 TL", enValue: "$980,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "160 m²", enValue: "160 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "135 m²", enValue: "135 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "3+1", enValue: "3+1 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_akilli", trLabel: "Akıllı Ev Özellikleri", enLabel: "Smart Features", trValue: "Uzaktan Erişim, İklimlendirme", enValue: "Remote Control, Climate", trFormat: "{value}", enFormat: "{value}" },
            { id: "f_enerji", trLabel: "Enerji Sınıfı", enLabel: "Energy Rating", trValue: "A+ Enerji", enValue: "A+ Energy", trFormat: "{value}", enFormat: "{value}" }
        ]
    },
    "satilik_ultra_luks_villa": {
        trBadge: "SATILIK ULTRA LÜKS VİLLA",
        enBadge: "ULTRA LUXURY VILLA",
        fields: [
            { id: "priceInput", trLabel: "Fiyat", enLabel: "Price", trValue: "75.000.000 TL", enValue: "$5,400,000", trFormat: "", enFormat: "" },
            { id: "f_brut", trLabel: "Brüt m²", enLabel: "Gross Area", trValue: "800 m²", enValue: "800 m²", trFormat: "{value} Brüt", enFormat: "{value} Gross" },
            { id: "f_net", trLabel: "Net m²", enLabel: "Net Area", trValue: "650 m²", enValue: "650 m²", trFormat: "{value} Net", enFormat: "{value} Net" },
            { id: "f_arsa", trLabel: "Arsa Alanı", enLabel: "Lot Size", trValue: "2000 m²", enValue: "2000 m²", trFormat: "{value} Arsa", enFormat: "{value} Lot" },
            { id: "f_oda", trLabel: "Oda Sayısı", enLabel: "Rooms", trValue: "8+2", enValue: "8+2 Rooms", trFormat: "{value} Geniş Oda", enFormat: "{value}" },
            { id: "f_otopark", trLabel: "Kapalı Otopark", enLabel: "Indoor Garage", trValue: "4 Araçlık", enValue: "4-Car Garage", trFormat: "{value} Otopark", enFormat: "{value}" },
            { id: "f_havuz", trLabel: "Özel Havuz", enLabel: "Private Pool", trValue: "Isıtmalı", enValue: "Heated", trFormat: "{value} Havuz", enFormat: "{value} Pool" },
            { id: "f_akilli", trLabel: "Akıllı Ev Sistemi", enLabel: "Smart Home", trValue: "KNX Sistem", enValue: "KNX Automation", trFormat: "{value}", enFormat: "{value}" }
        ]
    }
};

// Build active propertyForms object (starts in TR or EN depending on current ES_I18N state)
const propertyForms = {};
const _knownDefaultBadges = new Set([
    "SATILIK EV", "HOME FOR SALE",
    "SATILIK ARAZİ", "LAND FOR SALE",
    "ÖZEL İLAN", "CUSTOM LISTING"
]);
const _knownDefaultLabels = new Set();

(function initBilingualPropertyForms() {
    const isEnNow = () => Boolean(window.ES_I18N && typeof window.ES_I18N.isEn === 'function' && window.ES_I18N.isEn());

    Object.keys(PROPERTY_FORMS_BILINGUAL).forEach(key => {
        const def = PROPERTY_FORMS_BILINGUAL[key];
        _knownDefaultBadges.add(def.trBadge);
        _knownDefaultBadges.add(def.enBadge);
        propertyForms[key] = {
            badge: def.trBadge,
            fields: def.fields.map(f => {
                _knownDefaultLabels.add(f.trLabel);
                _knownDefaultLabels.add(f.enLabel);
                return {
                    id: f.id,
                    label: f.trLabel,
                    value: f.trValue,
                    canvasFormat: f.trFormat,
                    _trLabel: f.trLabel,
                    _enLabel: f.enLabel,
                    _trValue: f.trValue,
                    _enValue: f.enValue,
                    _trFormat: f.trFormat,
                    _enFormat: f.enFormat
                };
            }),
            _trBadge: def.trBadge,
            _enBadge: def.enBadge
        };
    });

    function applyConfigLanguage(lang) {
        const useEn = (lang === 'en');
        Object.keys(propertyForms).forEach(key => {
            const cfg = propertyForms[key];
            cfg.badge = useEn ? cfg._enBadge : cfg._trBadge;
            cfg.fields.forEach(f => {
                f.label = useEn ? f._enLabel : f._trLabel;
                f.value = useEn ? f._enValue : f._trValue;
                f.canvasFormat = useEn ? f._enFormat : f._trFormat;
            });
        });
    }

    // Track real user edits on dynamic form inputs so user-typed values are NEVER overwritten
    function bindUserEditTracking() {
        document.addEventListener('input', (e) => {
            const t = e && e.target;
            if (!t || !t.tagName) return;
            if (e.isTrusted && (t.closest('#dynamicFormContainer') || t.id === 'statusInput' || t.id === 'priceInput' || t.id.startsWith('canva'))) {
                t.dataset.userEditedForm = '1';
            }
        }, true);
    }

    // Enhance getSmartIconForLabel with English real-estate field keywords (preserving 100% Turkish matching)
    function enhanceSmartIconMatcher() {
        if (typeof window.getSmartIconForLabel !== 'function' || window.getSmartIconForLabel._enHooked) return;
        const origMatcher = window.getSmartIconForLabel;
        const wrapped = function (label) {
            const res = origMatcher(label);
            if (res && res !== 'fa-check-circle') return res;
            if (!label) return 'fa-check-circle';
            const l = String(label).toLowerCase();
            if (l.includes('garage') || l.includes('parking') || l.includes('car')) return 'fa-car';
            if (l.includes('pool')) return 'fa-swimming-pool';
            if (l.includes('sea') || l.includes('beach') || l.includes('water') || l.includes('lake') || l.includes('ocean')) return 'fa-water';
            if (l.includes('balcon') || l.includes('terrace') || l.includes('patio')) return 'fa-sun';
            if (l.includes('view') || l.includes('nature') || l.includes('mountain')) return 'fa-mountain';
            if (l.includes('floor') || l.includes('level') || l.includes('stor') || l.includes('tower') || l.includes('block') && !l.includes('block no')) return 'fa-layer-group';
            if (l.includes('room') || l.includes('bed') || l.includes('unit') || l.includes('section')) return 'fa-bed';
            if (l.includes('area') || l.includes('gross') || l.includes('net') || l.includes('lot') || l.includes('size') || l.includes('sqft')) return 'fa-ruler-combined';
            if (l.includes('age') || l.includes('date') || l.includes('handover') || l.includes('year')) return 'fa-calendar-alt';
            if (l.includes('heat') || l.includes('gas') || l.includes('fireplace')) return 'fa-fire';
            if (l.includes('a/c') || l.includes('climate') || l.includes('cool')) return 'fa-snowflake';
            if (l.includes('bath') || l.includes('restroom')) return 'fa-bath';
            if (l.includes('elevator') || l.includes('lift')) return 'fa-sort-numeric-up';
            if (l.includes('security') || l.includes('camera') || l.includes('smart')) return 'fa-shield-alt';
            if (l.includes('furnish') || l.includes('boardroom') || l.includes('meeting')) return 'fa-couch';
            if (l.includes('garden') || l.includes('landscap') || l.includes('tree') || l.includes('orchard')) return 'fa-tree';
            if (l.includes('deed') || l.includes('permit') || l.includes('occupan')) return 'fa-file-contract';
            if (l.includes('zon') || l.includes('block no') || l.includes('parcel') || l.includes('far') || l.includes('height') || l.includes('frontage') || l.includes('road')) return 'fa-drafting-compass';
            if (l.includes('loan') || l.includes('mortgage')) return 'fa-credit-card';
            if (l.includes('hoa') || l.includes('dues') || l.includes('rent') || l.includes('deposit') || l.includes('price')) return 'fa-coins';
            if (l.includes('metro') || l.includes('transit') || l.includes('highway')) return 'fa-subway';
            if (l.includes('amenit') || l.includes('residence') || l.includes('retail') || l.includes('office')) return 'fa-city';
            if (l.includes('power') || l.includes('electric') || l.includes('energy')) return 'fa-bolt';
            if (l.includes('phone') || l.includes('contact')) return 'fa-phone-alt';
            if (l.includes('locat') || l.includes('address')) return 'fa-map-marker-alt';
            if (l.includes('wifi') || l.includes('fiber') || l.includes('internet')) return 'fa-wifi';
            return res || 'fa-check-circle';
        };
        wrapped._enHooked = true;
        window.getSmartIconForLabel = wrapped;
    }

    // Hook switchPropertyType so newly rendered form section titles & buttons respect EN/TR
    function hookSwitchPropertyType() {
        if (typeof window.switchPropertyType !== 'function' || window.switchPropertyType._bilingualHooked) return;
        const origSwitch = window.switchPropertyType;
        const wrappedSwitch = function (type) {
            applyConfigLanguage(isEnNow() ? 'en' : 'tr');
            const res = origSwitch.apply(this, arguments);
            const container = document.getElementById('dynamicFormContainer');
            if (container && isEnNow()) {
                const secTitle = container.querySelector('.section-title');
                const cfg = propertyForms[type];
                if (secTitle && cfg) {
                    secTitle.innerHTML = `<i class="fa-solid fa-list-check" style="color:#0284c7; margin-right:6px;"></i>${cfg.badge} DETAILS`;
                }
                if (window.ES_I18N && typeof window.ES_I18N.translateSubtree === 'function') {
                    window.ES_I18N.translateSubtree(container);
                }
            }
            return res;
        };
        wrappedSwitch._bilingualHooked = true;
        window.switchPropertyType = wrappedSwitch;
    }

    function syncActiveFormDOM(lang) {
        const useEn = (lang === 'en');
        applyConfigLanguage(useEn ? 'en' : 'tr');
        enhanceSmartIconMatcher();
        hookSwitchPropertyType();

        const mode = window.currentMode || (typeof currentMode !== 'undefined' ? currentMode : 'satilik_daire');
        const cfg = propertyForms[mode];
        const container = document.getElementById('dynamicFormContainer');

        if (cfg) {
            // 1. Update section title inside #dynamicFormContainer
            if (container) {
                const secTitle = container.querySelector('.section-title');
                if (secTitle) {
                    secTitle.innerHTML = `<i class="fa-solid fa-list-check" style="color:#0284c7; margin-right:6px;"></i>${cfg.badge} ${useEn ? 'DETAILS' : 'BİLGİLERİ'}`;
                }
                const addBtn = container.querySelector('button[onclick*="addExtraField"]');
                if (addBtn) {
                    addBtn.textContent = useEn ? '+ Add Detail' : '+ Bilgi Ekle';
                }
            }

            // 2. Update field labels and ONLY unedited sample default input values
            cfg.fields.forEach(f => {
                const inp = document.getElementById(f.id);
                if (!inp) return;

                const lblEl = inp.previousElementSibling;
                if (lblEl && lblEl.tagName === 'LABEL') {
                    const curLbl = (lblEl.textContent || '').trim();
                    if (!curLbl || _knownDefaultLabels.has(curLbl)) {
                        lblEl.textContent = f.label;
                    }
                }

                if (inp.dataset.userEditedForm !== '1') {
                    const curVal = inp.value;
                    if (curVal === f._trValue || curVal === f._enValue) {
                        inp.value = useEn ? f._enValue : f._trValue;
                    }
                }
            });

            // 3. Update hidden statusInput & template title inputs ONLY if unedited sample badge
            const statusInp = document.getElementById('statusInput');
            if (statusInp && statusInp.dataset.userEditedForm !== '1') {
                const curSt = (statusInp.value || '').trim();
                if (!curSt || _knownDefaultBadges.has(curSt)) {
                    statusInp.value = cfg.badge;
                }
            }

            const titleIds = ['canvaTitle', 'canvaLTitle', 'canvaDTitle', 'canvaCTitle', 'canvaKTitle', 'canvaKurumsalTitle', 'canvaMTitle', 'canvaOTitle', 'canvaPTitle', 'canvaSTitle', 'canvaETitle'];
            titleIds.forEach(tid => {
                const tEl = document.getElementById(tid);
                if (tEl && tEl.dataset.userEditedForm !== '1') {
                    const curVal = (tEl.value || '').trim();
                    if (_knownDefaultBadges.has(curVal)) {
                        tEl.value = cfg.badge;
                    }
                }
            });

            // Sync unedited #canvaFeatures default sample text cleanly
            const cf = document.getElementById('canvaFeatures');
            if (cf && cf.dataset.userEditedForm !== '1') {
                const trDef = 'Geniş Teras Balkonlu & Manzaralı\nLüks Donanım & Modern Tasarım\nSite İçi Kapalı Otopark\nMerkezi Konumda';
                const enDef = 'Spacious Terrace Balcony & Scenic View\nLuxury Finishes & Modern Design\nCovered Gated Parking\nPrime Central Location';
                const norm = (cf.value || '').replace(/\r\n/g, '\n').trim();
                if (useEn && norm === trDef) cf.value = enDef;
                else if (!useEn && norm === enDef) cf.value = trDef;
            }

            // 4. Refresh quick details accordion labels/values if open
            const quickBrut = document.getElementById('quick_f_brut');
            const quickOda = document.getElementById('quick_f_oda');
            const quickPrice = document.getElementById('quick_priceInput');
            if (quickBrut && document.getElementById('f_brut')) quickBrut.value = document.getElementById('f_brut').value;
            if (quickOda && document.getElementById('f_oda')) quickOda.value = document.getElementById('f_oda').value;
            if (quickPrice && document.getElementById('priceInput')) quickPrice.value = document.getElementById('priceInput').value;
        } else if (mode === 'custom') {
            const statusInp = document.getElementById('statusInput');
            if (statusInp && statusInp.dataset.userEditedForm !== '1' && _knownDefaultBadges.has((statusInp.value || '').trim())) {
                statusInp.value = useEn ? 'CUSTOM LISTING' : 'ÖZEL İLAN';
            }
        }

        // 5. Refresh canvas preview (#elBadge, #elPrice, #infoLineText, Canva & Kolaj previews)
        // Kullanıcı tarafından elle düzenlenmiş tuval metinlerini koru (data-user-edited="1")
        const protectedTexts = [];
        document.querySelectorAll('#ui-layer [data-user-edited="1"]').forEach(el => {
            protectedTexts.push([el, el.innerHTML]);
        });
        if (typeof window.renderData === 'function') {
            window.renderData();
        } else if (typeof renderData === 'function') {
            renderData();
        }
        protectedTexts.forEach(([el, html]) => {
            if (el && el.isConnected) el.innerHTML = html;
        });
    }

    // Apply initial language immediately before ui-core.js builds initial form
    if (isEnNow()) {
        applyConfigLanguage('en');
    }

    bindUserEditTracking();

    const onReady = () => {
        enhanceSmartIconMatcher();
        hookSwitchPropertyType();
        if (isEnNow()) {
            syncActiveFormDOM('en');
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onReady);
    } else {
        setTimeout(onReady, 0);
    }

    window.addEventListener('es:langchange', (e) => {
        const nextLang = (e && e.detail && e.detail.lang) ? e.detail.lang : (isEnNow() ? 'en' : 'tr');
        syncActiveFormDOM(nextLang);
    });

    if (window.AppBus && typeof window.AppBus.on === 'function') {
        window.AppBus.on('lang:changed', (data) => {
            const nextLang = (data && data.lang) ? data.lang : (isEnNow() ? 'en' : 'tr');
            syncActiveFormDOM(nextLang);
        });
    }

    window.syncPropertyFormsLanguage = syncActiveFormDOM;
})();

window.propertyForms = propertyForms;
