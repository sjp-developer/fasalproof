"""Deterministic Tamil, Tanglish, and English crop-loss NLU extraction engine.

Works with zero external AI keys. Optional AI enhancement can be plugged in via
the BaseAIEnhancer interface without replacing deterministic extraction or validation.
"""

from datetime import datetime, timedelta, timezone
import re
from typing import Dict, Optional, Protocol


class BaseAIEnhancer(Protocol):
    """Optional interface for enhancing transcript summaries if configured."""

    def enhance_summary(self, extracted: dict, raw_text: str) -> Optional[str]:
        ...


class NullAIEnhancer:
    """Default zero-dependency implementation."""

    def enhance_summary(self, extracted: dict, raw_text: str) -> Optional[str]:
        return None


CROP_KEYWORDS: Dict[str, tuple[str, ...]] = {
    "paddy": ("paddy", "rice", "nel", "nellu", "நெல்", "நெல்லு", "சம்பா", "குறுவை", "தாளடி", "பேடி", "பாடி", "ரைஸ்"),
    "sugarcane": ("sugarcane", "sugar cane", "cane", "karumbu", "கரும்பு", "சுகர் கேன்", "சுகர்கேன்", "சுகர்"),
    "banana": ("banana", "plantain", "vazhai", "vaazhai", "வாழை", "பனானா"),
    "cotton": ("cotton", "paruthi", "பருத்தி", "காட்டன்"),
    "groundnut": ("groundnut", "peanut", "kadalai", "nilakkadalai", "நிலக்கடலை", "வேர்க்கடலை", "கடலை", "கிரவுண்ட்நட்", "கிரவுண்ட் நட்", "பீநட்"),
    "maize": ("maize", "corn", "cholam", "makkacholam", "மக்காச்சோளம்", "சோளம்", "கார்ன்", "மெய்ஸ்"),
    "blackgram": ("blackgram", "black gram", "ulundhu", "ulundu", "உளுந்து", "உளுத்தம்", "பிளாக் கிராம்"),
    "coconut": ("coconut", "thennai", "தென்னை", "தேங்காய்", "கோகனட்"),
    "chilli": ("chilli", "chili", "milagai", "மிளகாய்", "சில்லி"),
    "turmeric": ("turmeric", "manjal", "மஞ்சள்", "டர்மரிக்"),
    "onion": ("onion", "vengayam", "வெங்காயம்", "ஆனியன்"),
    "tomato": ("tomato", "thakkali", "தக்காளி", "டொமேட்டோ"),
    "millets": ("millet", "millets", "ragi", "kambu", "கேழ்வரகு", "கம்பு", "சிறுதானியம்"),
}

DAMAGE_KEYWORDS: Dict[str, tuple[str, ...]] = {
    "heavy_rain": ("heavy rain", "rain", "rainfall", "mazhai", "malai", "மழை", "கனமழை", "தொடர் மழை", "ரெயின்", "ஹெவி ரெயின்"),
    "flood": ("flood", "waterlogging", "submerged", "vellam", "தண்ணீர்", "தண்ணி", "வெள்ளம்", "நீர் மூழ்கியது", "ஃபிளட்", "பிளட்"),
    "cyclone": ("cyclone", "storm", "puyal", "புயல்", "சைக்ளோன்", "ஸ்டார்ம்"),
    "hailstorm": ("hail", "hailstorm", "aalankatti", "ஆலங்கட்டி", "ஹெயில்"),
    "drought": ("drought", "dry", "varatchi", "வறட்சி", "டிரவுட்"),
    "wind": ("wind", "gale", "kaatru", "காற்று", "சூறாவளி", "விண்ட்"),
    "pest": ("pest", "disease", "insect", "poochi", "பூச்சி", "நோய்", "பெஸ்ட்"),
}

TAMIL_NUMBER_WORDS: Dict[str, float] = {
    "அரை": 0.5,
    "arai": 0.5,
    "half": 0.5,
    "ஒன்று": 1.0,
    "ஒண்ணு": 1.0,
    "ஒரு": 1.0,
    "onnu": 1.0,
    "ondru": 1.0,
    "oru": 1.0,
    "one": 1.0,
    "ஒன்றரை": 1.5,
    "onnarai": 1.5,
    "இரண்டு": 2.0,
    "ரெண்டு": 2.0,
    "rendu": 2.0,
    "irandu": 2.0,
    "two": 2.0,
    "ரெண்டரை": 2.5,
    "rendarai": 2.5,
    "மூன்று": 3.0,
    "மூணு": 3.0,
    "moonu": 3.0,
    "moondru": 3.0,
    "three": 3.0,
    "நான்கு": 4.0,
    "நாலு": 4.0,
    "naalu": 4.0,
    "naanku": 4.0,
    "four": 4.0,
    "ஐந்து": 5.0,
    "அஞ்சு": 5.0,
    "anju": 5.0,
    "aindhu": 5.0,
    "five": 5.0,
    "ஆறு": 6.0,
    "aaru": 6.0,
    "six": 6.0,
    "ஏழு": 7.0,
    "ezhu": 7.0,
    "seven": 7.0,
    "எட்டு": 8.0,
    "ettu": 8.0,
    "eight": 8.0,
    "ஒன்பது": 9.0,
    "onbadhu": 9.0,
    "nine": 9.0,
    "பத்து": 10.0,
    "paththu": 10.0,
    "ten": 10.0,
}

TN_DISTRICTS: Dict[str, tuple[str, ...]] = {
    "Ariyalur": ("ariyalur", "அரியலூர்"),
    "Chengalpattu": ("chengalpattu", "chengalpet", "செங்கல்பட்டு"),
    "Chennai": ("chennai", "madras", "சென்னை"),
    "Coimbatore": ("coimbatore", "kovai", "கோயம்புத்தூர்", "கோவை"),
    "Cuddalore": ("cuddalore", "கடலூர்"),
    "Dharmapuri": ("dharmapuri", "தருமபுரி", "தர்மபுரி"),
    "Dindigul": ("dindigul", "திண்டுக்கல்"),
    "Erode": ("erode", "ஈரோடு"),
    "Kallakurichi": ("kallakurichi", "கள்ளக்குறிச்சி"),
    "Kancheepuram": ("kancheepuram", "kanchipuram", "காஞ்சிபுரம்"),
    "Kanniyakumari": ("kanniyakumari", "kanyakumari", "nagercoil", "கன்னியாகுமரி", "நாகர்கோவில்"),
    "Karur": ("karur", "கரூர்"),
    "Krishnagiri": ("krishnagiri", "கிருஷ்ணகிரி"),
    "Madurai": ("madurai", "மதுரை"),
    "Mayiladuthurai": ("mayiladuthurai", "mayavaram", "மயிலாடுதுறை"),
    "Nagapattinam": ("nagapattinam", "nagai", "நாகப்பட்டினம்"),
    "Namakkal": ("namakkal", "நாமக்கல்"),
    "Nilgiris": ("nilgiris", "ooty", "udhagamandalam", "நீலகிரி", "ஊட்டி"),
    "Perambalur": ("perambalur", "பெரம்பலூர்"),
    "Pudukkottai": ("pudukkottai", "புதுக்கோட்டை"),
    "Ramanathapuram": ("ramanathapuram", "ramnad", "இராமநாதபுரம்", "ராமநாதபுரம்"),
    "Ranipet": ("ranipet", "ராணிப்பேட்டை"),
    "Salem": ("salem", "சேலம்"),
    "Sivaganga": ("sivaganga", "sivagangai", "சிவகங்கை"),
    "Tenkasi": ("tenkasi", "தென்காசி"),
    "Thanjavur": ("thanjavur", "tanjore", "தஞ்சாவூர்", "தஞ்சை"),
    "Theni": ("theni", "தேனி"),
    "Thoothukudi": ("thoothukudi", "tuticorin", "தூத்துக்குடி"),
    "Tiruchirappalli": ("tiruchirappalli", "trichy", "திருச்சி", "திருச்சிராப்பள்ளி"),
    "Tirunelveli": ("tirunelveli", "nellai", "திருநெல்வேலி", "நெல்லை"),
    "Tirupattur": ("tirupattur", "திருப்பத்தூர்"),
    "Tiruppur": ("tiruppur", "tirupur", "திருப்பூர்"),
    "Tiruvallur": ("tiruvallur", "thiruvallur", "திருவள்ளூர்"),
    "Tiruvannamalai": ("tiruvannamalai", "thiruvannamalai", "திருவண்ணாமலை"),
    "Tiruvarur": ("tiruvarur", "thiruvarur", "திருவாரூர்"),
    "Vellore": ("vellore", "வேலூர்"),
    "Villupuram": ("villupuram", "விழுப்புரம்"),
    "Virudhunagar": ("virudhunagar", "விருதுநகர்"),
}

_VILLAGE_PAIRS = [
    ("Thiruvaiyaru", "திருவையாறு", "Thanjavur"),
    ("Kumbakonam", "கும்பகோணம்", "Thanjavur"),
    ("Pattukkottai", "பட்டுக்கோட்டை", "Thanjavur"),
    ("Orathanadu", "ஒரத்தநாடு", "Thanjavur"),
    ("Papanasam", "பாபநாசம்", "Thanjavur"),
    ("Peravurani", "பேராவூரணி", "Thanjavur"),
    ("Budalur", "பூதலூர்", "Thanjavur"),
    ("Thiruvidaimarudur", "திருவிடைமருதூர்", "Thanjavur"),
    ("Ammapettai", "அம்மாப்பேட்டை", "Thanjavur"),
    ("Vallam", "வல்லம்", "Thanjavur"),
    ("Mannargudi", "மன்னார்குடி", "Tiruvarur"),
    ("Nannilam", "நன்னிலம்", "Tiruvarur"),
    ("Needamangalam", "நீடாமங்கலம்", "Tiruvarur"),
    ("Thiruthuraipoondi", "திருத்துறைப்பூண்டி", "Tiruvarur"),
    ("Kudavasal", "குடவாசல்", "Tiruvarur"),
    ("Valangaiman", "வலங்கைமான்", "Tiruvarur"),
    ("Muthupet", "முத்துப்பேட்டை", "Tiruvarur"),
    ("Vedaranyam", "வேதாரண்யம்", "Nagapattinam"),
    ("Kilvelur", "கீழ்வேளூர்", "Nagapattinam"),
    ("Thirukkuvalai", "திருக்குவளை", "Nagapattinam"),
    ("Sirkazhi", "சீர்காழி", "Mayiladuthurai"),
    ("Kuthalam", "குத்தாலம்", "Mayiladuthurai"),
    ("Tharangambadi", "தரங்கம்பாடி", "Mayiladuthurai"),
    ("Sembanarkoil", "செம்பனார்கோவில்", "Mayiladuthurai"),
    ("Chidambaram", "சிதம்பரம்", "Cuddalore"),
    ("Vriddhachalam", "விருத்தாசலம்", "Cuddalore"),
    ("Panruti", "பண்ருட்டி", "Cuddalore"),
    ("Kurinjipadi", "குறிஞ்சிப்பாடி", "Cuddalore"),
    ("Kattumannarkoil", "காட்டுமன்னார்கோவில்", "Cuddalore"),
    ("Bhuvanagiri", "புவனகிரி", "Cuddalore"),
    ("Tindivanam", "திண்டிவனம்", "Villupuram"),
    ("Gingee", "செஞ்சி", "Villupuram"),
    ("Vikravandi", "விக்கிரவாண்டி", "Villupuram"),
    ("Vanur", "வானூர்", "Villupuram"),
    ("Ulundurpet", "உளுந்தூர்பேட்டை", "Kallakurichi"),
    ("Sankarapuram", "சங்கராபுரம்", "Kallakurichi"),
    ("Chinnasalem", "சின்னசேலம்", "Kallakurichi"),
    ("Lalgudi", "லால்குடி", "Tiruchirappalli"),
    ("Musiri", "முசிறி", "Tiruchirappalli"),
    ("Thuraiyur", "துறையூர்", "Tiruchirappalli"),
    ("Manapparai", "மணப்பாறை", "Tiruchirappalli"),
    ("Srirangam", "ஸ்ரீரங்கம்", "Tiruchirappalli"),
    ("Jayankondam", "ஜெயங்கொண்டம்", "Ariyalur"),
    ("Sendurai", "செந்துறை", "Ariyalur"),
    ("Udayarpalayam", "உடையார்பாளையம்", "Ariyalur"),
    ("Veppanthattai", "வேப்பந்தட்டை", "Perambalur"),
    ("Kunnam", "குன்னம்", "Perambalur"),
    ("Aranthangi", "அறந்தாங்கி", "Pudukkottai"),
    ("Alangudi", "ஆலங்குடி", "Pudukkottai"),
    ("Gandarvakottai", "கந்தர்வக்கோட்டை", "Pudukkottai"),
    ("Iluppur", "இலுப்பூர்", "Pudukkottai"),
    ("Kulithalai", "குளித்தலை", "Karur"),
    ("Aravakurichi", "அரவக்குறிச்சி", "Karur"),
    ("Melur", "மேலூர்", "Madurai"),
    ("Usilampatti", "உசிலம்பட்டி", "Madurai"),
    ("Thirumangalam", "திருமங்கலம்", "Madurai"),
    ("Vadipatti", "வாடிப்பட்டி", "Madurai"),
    ("Peraiyur", "பேரையூர்", "Madurai"),
    ("Oddanchatram", "ஒட்டன்சத்திரம்", "Dindigul"),
    ("Palani", "பழனி", "Dindigul"),
    ("Natham", "நத்தம்", "Dindigul"),
    ("Nilakottai", "நிலக்கோட்டை", "Dindigul"),
    ("Periyakulam", "பெரியகுளம்", "Theni"),
    ("Bodinayakanur", "போடிநாயக்கனூர்", "Theni"),
    ("Uthamapalayam", "உத்தமபாளையம்", "Theni"),
    ("Cumbum", "கம்பம்", "Theni"),
    ("Karaikudi", "காரைக்குடி", "Sivaganga"),
    ("Manamadurai", "மானாமதுரை", "Sivaganga"),
    ("Devakottai", "தேவகோட்டை", "Sivaganga"),
    ("Paramakudi", "பரமக்குடி", "Ramanathapuram"),
    ("Mudukulathur", "முதுகுளத்தூர்", "Ramanathapuram"),
    ("Kamuthi", "கமுதி", "Ramanathapuram"),
    ("Rameswaram", "ராமேஸ்வரம்", "Ramanathapuram"),
    ("Sivakasi", "சிவகாசி", "Virudhunagar"),
    ("Rajapalayam", "ராஜபாளையம்", "Virudhunagar"),
    ("Srivilliputhur", "ஸ்ரீவில்லிபுத்தூர்", "Virudhunagar"),
    ("Aruppukkottai", "அருப்புக்கோட்டை", "Virudhunagar"),
    ("Ambasamudram", "அம்பாசமுத்திரம்", "Tirunelveli"),
    ("Nanguneri", "நாங்குநேரி", "Tirunelveli"),
    ("Cheranmahadevi", "சேரன்மகாதேவி", "Tirunelveli"),
    ("Radhapuram", "ராதாபுரம்", "Tirunelveli"),
    ("Sankarankovil", "சங்கரன்கோவில்", "Tenkasi"),
    ("Shenkottai", "செங்கோட்டை", "Tenkasi"),
    ("Alangulam", "ஆலங்குளம்", "Tenkasi"),
    ("Kovilpatti", "கோவில்பட்டி", "Thoothukudi"),
    ("Tiruchendur", "திருச்செந்தூர்", "Thoothukudi"),
    ("Srivaikuntam", "ஸ்ரீவைகுண்டம்", "Thoothukudi"),
    ("Ottapidaram", "ஒட்டப்பிடாரம்", "Thoothukudi"),
    ("Padmanabhapuram", "பத்மநாபபுரம்", "Kanniyakumari"),
    ("Marthandam", "மார்த்தாண்டம்", "Kanniyakumari"),
    ("Thuckalay", "தக்கலை", "Kanniyakumari"),
    ("Gobichettipalayam", "கோபிச்செட்டிபாளையம்", "Erode"),
    ("Sathyamangalam", "சத்தியமங்கலம்", "Erode"),
    ("Bhavani", "பவானி", "Erode"),
    ("Perundurai", "பெருந்துறை", "Erode"),
    ("Pollachi", "பொள்ளாச்சி", "Coimbatore"),
    ("Mettupalayam", "மேட்டுப்பாளையம்", "Coimbatore"),
    ("Sulur", "சூலூர்", "Coimbatore"),
    ("Kinathukadavu", "கிணத்துக்கடவு", "Coimbatore"),
    ("Udumalpet", "உடுமலைப்பேட்டை", "Tiruppur"),
    ("Dharapuram", "தாராபுரம்", "Tiruppur"),
    ("Avinashi", "அவிநாசி", "Tiruppur"),
    ("Kangeyam", "காங்கேயம்", "Tiruppur"),
    ("Coonoor", "குன்னூர்", "Nilgiris"),
    ("Gudalur", "கூடலூர்", "Nilgiris"),
    ("Attur", "ஆத்தூர்", "Salem"),
    ("Mettur", "மேட்டூர்", "Salem"),
    ("Omalur", "ஓமலூர்", "Salem"),
    ("Sankagiri", "சங்ககிரி", "Salem"),
    ("Rasipuram", "ராசிபுரம்", "Namakkal"),
    ("Tiruchengode", "திருச்செங்கோடு", "Namakkal"),
    ("Paramathi Velur", "பரமத்தி வேலூர்", "Namakkal"),
    ("Harur", "அரூர்", "Dharmapuri"),
    ("Palacode", "பாலக்கோடு", "Dharmapuri"),
    ("Pennagaram", "பென்னாகரம்", "Dharmapuri"),
    ("Hosur", "ஓசூர்", "Krishnagiri"),
    ("Denkanikottai", "தென்கனிக்கோட்டை", "Krishnagiri"),
    ("Pochampalli", "போச்சம்பள்ளி", "Krishnagiri"),
    ("Gudiyatham", "குடியாத்தம்", "Vellore"),
    ("Katpadi", "காட்பாடி", "Vellore"),
    ("Arcot", "ஆற்காடு", "Ranipet"),
    ("Walajapet", "வாலாஜாபேட்டை", "Ranipet"),
    ("Arakkonam", "அரக்கோணம்", "Ranipet"),
    ("Vaniyambadi", "வாணியம்பாடி", "Tirupattur"),
    ("Ambur", "ஆம்பூர்", "Tirupattur"),
    ("Chengam", "செங்கம்", "Tiruvannamalai"),
    ("Polur", "போளூர்", "Tiruvannamalai"),
    ("Arani", "ஆரணி", "Tiruvannamalai"),
    ("Cheyyar", "செய்யார்", "Tiruvannamalai"),
    ("Uthiramerur", "உத்திரமேரூர்", "Kancheepuram"),
    ("Sriperumbudur", "ஸ்ரீபெரும்புதூர்", "Kancheepuram"),
    ("Madurantakam", "மதுராந்தகம்", "Chengalpattu"),
    ("Tambaram", "தாம்பரம்", "Chengalpattu"),
    ("Ponneri", "பொன்னேரி", "Tiruvallur"),
    ("Gummidipoondi", "கும்மிடிப்பூண்டி", "Tiruvallur"),
    ("Tiruttani", "திருத்தணி", "Tiruvallur"),
    ("Madhavaram", "மாதவரம்", "Chennai"),
    ("Sholinganallur", "சோழிங்கநல்லூர்", "Chennai"),
]

KNOWN_VILLAGES: Dict[str, tuple[str, Optional[str]]] = {}
for _en, _ta, _dist in _VILLAGE_PAIRS:
    KNOWN_VILLAGES[_en.lower()] = (_en, _dist)
    KNOWN_VILLAGES[_ta] = (_en, _dist)


def detect_intent(text: str) -> str:
    lower = text.strip().lower()
    if any(w in lower for w in ("stop", "நிறுத்து", "போதும்", "cancel")):
        return "stop"
    if any(w in lower for w in ("repeat", "again", "திரும்ப", "மறுபடியும்", "புரியல")):
        return "repeat"
    if any(w in lower for w in ("back", "previous", "பின்னால்", "முந்தைய")):
        return "back"
    if any(w in lower for w in ("no", "wrong", "incorrect", "இல்லை", "இல்ல", "தவறு", "மாற்று", "நோ")):
        return "deny"
    if any(w in lower for w in ("yes", "yeah", "correct", "ok", "okay", "ஆமா", "ஆமாம்", "சரி", "உண்மை", "எஸ்", "ஓகே", "கரெக்ட்")):
        return "confirm"
    return "inform"


def parse_crop_loss_utterance(text: str, reference_now: Optional[datetime] = None) -> dict:
    """Extract structured crop-loss fields from Tamil, Tanglish, or English text."""
    now = reference_now or datetime.now(timezone.utc)
    cleaned = text.strip()
    lower = cleaned.lower()

    extracted: dict = {}

    # 1. Crop
    for crop_code, keywords in CROP_KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            extracted["crop"] = crop_code
            break

    # 2. Damage type
    for dmg_code, keywords in DAMAGE_KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            extracted["damage_type"] = dmg_code
            break

    # 3. Acreage (numeric or Tamil words)
    acre_num_match = re.search(
        r"(\d+(?:\.\d+)?)\s*(?:acre|acres|ac|ஏக்கர்|ஏக்கர்ஸ்|எகர்|ekkar|cent|cents|சென்ட்)?",
        lower,
    )
    if re.search(r"(?:acre|acres|ஏக்கர்|ஏக்கர்ஸ்|எகர்|ekkar|cent|cents|சென்ட்)", lower):
        if acre_num_match:
            val = float(acre_num_match.group(1))
            if "cent" in lower or "சென்ட்" in lower:
                val = round(val / 100.0, 2)
            if 0 < val <= 500:
                extracted["acres"] = val
        else:
            for word, num in TAMIL_NUMBER_WORDS.items():
                if word in lower:
                    extracted["acres"] = num
                    break
    else:
        for word, num in TAMIL_NUMBER_WORDS.items():
            if re.search(rf"(?:^|\s){re.escape(word)}(?:\s|$)", lower):
                extracted["acres"] = num
                break

    # 4. Incident Date
    if any(w in lower for w in ("day before yesterday", "முந்தாநேத்து", "முந்தா நாள்")):
        extracted["incident_date"] = (now - timedelta(days=2)).strftime("%Y-%m-%d")
    elif any(w in lower for w in ("yesterday", "நேற்று", "நேத்து", "netru", "nethu")):
        extracted["incident_date"] = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    elif any(w in lower for w in ("today", "இன்று", "இன்னைக்கு", "innaiku")):
        extracted["incident_date"] = now.strftime("%Y-%m-%d")
    else:
        iso_match = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", cleaned)
        dmy_match = re.search(r"\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b", cleaned)
        if iso_match:
            extracted["incident_date"] = iso_match.group(1)
        elif dmy_match:
            d, m, y = int(dmy_match.group(1)), int(dmy_match.group(2)), int(dmy_match.group(3))
            if 1 <= m <= 12 and 1 <= d <= 31:
                extracted["incident_date"] = f"{y:04d}-{m:02d}-{d:02d}"

    # 5. Incident Time
    if any(w in lower for w in ("night", "இரவு", "ராத்திரி", "rathiri", "நைட்")):
        extracted["incident_time"] = "Night (approx. 10:00 PM)"
    elif any(w in lower for w in ("morning", "காலை", "kaalai")):
        extracted["incident_time"] = "Morning (approx. 7:00 AM)"
    elif any(w in lower for w in ("afternoon", "மதியம்", "madhiyam")):
        extracted["incident_time"] = "Afternoon (approx. 2:00 PM)"
    elif any(w in lower for w in ("evening", "மாலை", "maalai")):
        extracted["incident_time"] = "Evening (approx. 6:00 PM)"

    # 6. Mobile number (10 digits starting 6-9)
    mobile_match = re.search(r"(?:\+?91[\s-]?)?([6-9]\d{9})\b", cleaned)
    if mobile_match:
        extracted["mobile"] = mobile_match.group(1)

    # 7. Survey number
    survey_match = re.search(
        r"(?:survey(?:\s*no\.?|\s*number)?|சர்வே(?:\s*எண்|\s*நம்பர்)?|sf\s*no\.?)\s*[:#-]?\s*([A-Za-z0-9/-]{1,20})",
        cleaned,
        re.IGNORECASE,
    )
    if survey_match:
        extracted["survey_number"] = survey_match.group(1).strip()

    # 8. Policy / Application number
    policy_match = re.search(
        r"(?:policy(?:\s*no\.?|\s*number)?|application(?:\s*no\.?)?|பாலிசி(?:\s*எண்)?)\s*[:#-]?\s*([A-Za-z0-9/-]{4,32})",
        cleaned,
        re.IGNORECASE,
    )
    if policy_match:
        extracted["policy_number"] = policy_match.group(1).strip()
    else:
        pmfby_match = re.search(r"\b(PMFBY[-/A-Z0-9]{4,24})\b", cleaned, re.IGNORECASE)
        if pmfby_match:
            extracted["policy_number"] = pmfby_match.group(1).upper()

    # 9. Village and District
    for kw, (village_name, inferred_district) in KNOWN_VILLAGES.items():
        if kw in lower:
            extracted["village"] = village_name
            if inferred_district and "district" not in extracted:
                extracted["district"] = inferred_district
            break

    for dist_name, keywords in TN_DISTRICTS.items():
        if any(kw in lower for kw in keywords):
            extracted["district"] = dist_name
            break

    # Generic village pattern if not matched above (either "village <name>" or "<name> village/கிராமம்")
    if "village" not in extracted:
        village_match = re.search(
            r"(?:village|oor|ooru|ஊர்|கிராமம்)\s*[:#-]?\s*([A-Za-z\u0B80-\u0BFF\s]{2,40})",
            cleaned,
            re.IGNORECASE,
        ) or re.search(
            r"([A-Za-z\u0B80-\u0BFF]{2,30})\s+(?:village|ooru|கிராமம்|ஊர்)\b",
            cleaned,
            re.IGNORECASE,
        )
        if village_match:
            extracted["village"] = village_match.group(1).strip(" .,")

    # 10. Farmer name pattern
    name_match = re.search(
        r"(?:my name is|name is|en peyar|என் பெயர்|பெயர்)\s*[:#-]?\s*([A-Za-z\u0B80-\u0BFF\s.]{2,50})",
        cleaned,
        re.IGNORECASE,
    )
    if name_match:
        extracted["farmer_name"] = name_match.group(1).strip(" .,")

    return {
        "intent": detect_intent(cleaned),
        "extracted": extracted,
        "raw_text": cleaned,
    }
