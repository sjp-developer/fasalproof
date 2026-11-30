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
    "Thanjavur": ("thanjavur", "tanjore", "தஞ்சாவூர்", "தஞ்சை"),
    "Tiruvarur": ("tiruvarur", "thiruvarur", "திருவாரூர்"),
    "Nagapattinam": ("nagapattinam", "nagai", "நாகப்பட்டினம்"),
    "Mayiladuthurai": ("mayiladuthurai", "மயிலாடுதுறை"),
    "Cuddalore": ("cuddalore", "கடலூர்"),
    "Madurai": ("madurai", "மதுரை"),
    "Tiruchirappalli": ("tiruchirappalli", "trichy", "திருச்சி"),
    "Erode": ("erode", "ஈரோடு"),
    "Coimbatore": ("coimbatore", "kovai", "கோயம்புத்தூர்", "கோவை"),
    "Salem": ("salem", "சேலம்"),
    "Tirunelveli": ("tirunelveli", "nellai", "திருநெல்வேலி"),
    "Villupuram": ("villupuram", "விழுப்புரம்"),
    "Kancheepuram": ("kancheepuram", "kanchipuram", "காஞ்சிபுரம்"),
    "Pudukkottai": ("pudukkottai", "புதுக்கோட்டை"),
    "Ariyalur": ("ariyalur", "அரியலூர்"),
}

KNOWN_VILLAGES: Dict[str, tuple[str, Optional[str]]] = {
    "thiruvaiyaru": ("Thiruvaiyaru", "Thanjavur"),
    "திருவையாறு": ("Thiruvaiyaru", "Thanjavur"),
    "kumbakonam": ("Kumbakonam", "Thanjavur"),
    "கும்பகோணம்": ("Kumbakonam", "Thanjavur"),
    "pattukkottai": ("Pattukkottai", "Thanjavur"),
    "பட்டுக்கோட்டை": ("Pattukkottai", "Thanjavur"),
    "orathanadu": ("Orathanadu", "Thanjavur"),
    "ஒரத்தநாடு": ("Orathanadu", "Thanjavur"),
    "mannargudi": ("Mannargudi", "Tiruvarur"),
    "மன்னார்குடி": ("Mannargudi", "Tiruvarur"),
    "sirkazhi": ("Sirkazhi", "Mayiladuthurai"),
    "சீர்காழி": ("Sirkazhi", "Mayiladuthurai"),
    "chidambaram": ("Chidambaram", "Cuddalore"),
    "சிதம்பரம்": ("Chidambaram", "Cuddalore"),
    "lalgudi": ("Lalgudi", "Tiruchirappalli"),
    "லால்குடி": ("Lalgudi", "Tiruchirappalli"),
    "melur": ("Melur", "Madurai"),
    "மேலூர்": ("Melur", "Madurai"),
}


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

    # Generic village pattern if not matched above
    if "village" not in extracted:
        village_match = re.search(
            r"(?:village|oor|ooru|ஊர்|கிராமம்)\s*[:#-]?\s*([A-Za-z\u0B80-\u0BFF\s]{2,40})",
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
