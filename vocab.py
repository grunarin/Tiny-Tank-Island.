"""
English-Thai vocabulary bank for Cute Low-Poly Tank Battle!
Curated everyday & school vocabulary suitable for Thai students.
Each entry: (english_word, phonetic, correct_thai, [distractor1, distractor2, distractor3])
"""

import random

VOCAB_BANK = [
    # Nature & Island & Adventure
    ("Island", "/ˈaɪ.lənd/", "เกาะ", ["ภูเขา", "ทะเลทราย", "แม่น้ำ"]),
    ("Ocean", "/ˈoʊ.ʃən/", "มหาสมุทร", ["ป่าไม้", "ท้องฟ้า", "ก้อนเมฆ"]),
    ("Beach", "/biːtʃ/", "ชายหาด", ["สะพาน", "ถ้ำ", "น้ำตก"]),
    ("Wave", "/weɪv/", "คลื่น", ["ลม", "ฝน", "หิมะ"]),
    ("Bridge", "/brɪdʒ/", "สะพาน", ["ถนน", "ปราสาท", "หอคอย"]),
    ("Castle", "/ˈkæs.əl/", "ปราสาท", ["หมู่บ้าน", "โรงเรียน", "ตลาด"]),
    ("Forest", "/ˈfɔːr.ɪst/", "ป่าไม้", ["สวนดอกไม้", "ทุ่งหญ้า", "ทะเลสาบ"]),
    ("Mountain", "/ˈmaʊn.tən/", "ภูเขา", ["หุบเขา", "เกาะ", "ชายฝั่ง"]),
    ("River", "/ˈrɪv.ər/", "แม่น้ำ", ["บ่อน้ำ", "น้ำพุ", "ทะเล"]),
    ("Treasure", "/ˈtreʒ.ər/", "สมบัติ", ["แผนที่", "เข็มทิศ", "เรือใบ"]),
    ("Adventure", "/ədˈven.tʃər/", "การผจญภัย", ["การบ้าน", "การพักผ่อน", "การประชุม"]),
    ("Compass", "/ˈkʌm.pəs/", "เข็มทิศ", ["นาฬิกา", "กล้องส่องทางไกล", "ไฟฉาย"]),
    ("Victory", "/ˈvɪk.tər.i/", "ชัยชนะ", ["ความพ่ายแพ้", "การฝึกซ้อม", "ความเงียบ"]),
    ("Shield", "/ʃiːld/", "โล่ป้องกัน", ["ดาบ", "ธนู", "หมวก"]),
    ("Target", "/ˈtɑːr.ɡɪt/", "เป้าหมาย", ["จุดเริ่มต้น", "เส้นทาง", "อุปสรรค"]),
    ("Energy", "/ˈen.ər.dʒi/", "พลังงาน", ["ความเหนื่อยล้า", "น้ำหนัก", "ความสูง"]),
    ("Power", "/ˈpaʊ.ər/", "พลังอำนาจ", ["ความอ่อนแอ", "ความมืด", "ความช้า"]),
    ("Speed", "/spiːd/", "ความเร็ว", ["ระยะทาง", "ความกว้าง", "ความลึก"]),
    ("Rescue", "/ˈres.kjuː/", "ช่วยเหลือ", ["ซ่อนตัว", "ทำลาย", "ลืมเลือน"]),
    ("Protect", "/prəˈtekt/", "ปกป้อง", ["โจมตี", "หลบหนี", "ทำลาย"]),
    ("Capture", "/ˈkæp.tʃər/", "ยึดครอง / จับกุม", ["ปล่อยไป", "สร้างใหม่", "แบ่งปัน"]),
    ("Defend", "/dɪˈfend/", "ป้องกัน", ["ยอมแพ้", "ไล่ตาม", "ค้นหา"]),
    ("Brave", "/breɪv/", "กล้าหาญ", ["ขี้ขลาด", "ใจร้อน", "ขี้เกียจ"]),
    ("Clever", "/ˈklev.ər/", "ฉลาด", ["ง่วงนอน", "สับสน", "ประมาท"]),
    ("Teamwork", "/ˈtiːm.wɜːrk/", "การทำงานเป็นทีม", ["การทำงานคนเดียว", "การแข่งขัน", "การพักเบรก"]),

    # Action Verbs
    ("Explore", "/ɪkˈsplɔːr/", "สำรวจ", ["ซ่อมแซม", "ตกแต่ง", "ทำความสะอาด"]),
    ("Discover", "/dɪˈskʌv.ər/", "ค้นพบ", ["ทำหาย", "ปิดบัง", "ปฏิเสธ"]),
    ("Create", "/kriˈeɪt/", "สร้างสรรค์", ["คัดลอก", "ลบออก", "หยุดพัก"]),
    ("Improve", "/ɪmˈpruːv/", "พัฒนา / ปรับปรุง", ["ลดลง", "ทำเสีย", "ละเลย"]),
    ("Prepare", "/prɪˈper/", "เตรียมพร้อม", ["ยกเลิก", "จบลง", "รอคอย"]),
    ("Remember", "/rɪˈmem.bər/", "จดจำ", ["ลืม", "สงสัย", "เดา"]),
    ("Understand", "/ˌʌn.dərˈstænd/", "เข้าใจ", ["ไม่เห็นด้วย", "สับสน", "คัดค้าน"]),
    ("Choose", "/tʃuːz/", "เลือก", ["บังคับ", "ทิ้ง", "เปลี่ยนใจ"]),
    ("Share", "/ʃer/", "แบ่งปัน", ["เก็บไว้คนเดียว", "ซ่อน", "ขาย"]),
    ("Believe", "/bɪˈliːv/", "เชื่อมั่น", ["ลังเล", "กลัว", "โกรธ"]),
    ("Achieve", "/əˈtʃiːv/", "บรรลุผลสำเร็จ", ["ล้มเหลว", "เริ่มต้น", "ยอมแพ้"]),
    ("Support", "/səˈpɔːrt/", "สนับสนุน", ["ขัดขวาง", "ต่อต้าน", "วิจารณ์"]),
    ("Collect", "/kəˈlekt/", "เก็บรวบรวม", ["แจกจ่าย", "โยนทิ้ง", "ทำหล่น"]),
    ("Escape", "/ɪˈskeɪp/", "หลบหนี", ["กลับมา", "หยุดนิ่ง", "ต้อนรับ"]),
    ("Repair", "/rɪˈper/", "ซ่อมแซม", ["ทำพัง", "ซื้อใหม่", "ยืม"]),
    ("Follow", "/ˈfɑː.loʊ/", "ติดตาม", ["นำหน้า", "หนีไป", "หันหลัง"]),
    ("Arrive", "/əˈraɪv/", "มาถึง", ["ออกเดินทาง", "หลงทาง", "ผ่านไป"]),
    ("Decide", "/dɪˈsaɪd/", "ตัดสินใจ", ["ลังเลใจ", "ถามหา", "เลื่อนออกไป"]),
    ("Encourage", "/ɪnˈkɜːr.ɪdʒ/", "ให้กำลังใจ", ["ตำหนิ", "ห้ามปราม", "เพิกเฉย"]),
    ("Celebrate", "/ˈsel.ə.breɪt/", "เฉลิมฉลอง", ["เสียใจ", "บ่น", "เงียบสงบ"]),

    # Adjectives
    ("Bright", "/braɪt/", "สว่างสดใส", ["มืดครึ้ม", "หม่นหมอง", "ขุ่นมัว"]),
    ("Cheerful", "/ˈtʃɪr.fəl/", "ร่าเริงแจ่มใส", ["เศร้าสร้อย", "เบื่อหน่าย", "หงุดหงิด"]),
    ("Friendly", "/ˈfrend.li/", "เป็นมิตร", ["ดุร้าย", "เย็นชา", "เห็นแก่ตัว"]),
    ("Careful", "/ˈker.fəl/", "ระมัดระวัง", ["ประมาท", "รีบร้อน", "ซุ่มซ่าม"]),
    ("Helpful", "/ˈhelp.fəl/", "ชอบช่วยเหลือ", ["ไร้ประโยชน์", "ดื้อรั้น", "เกียจคร้าน"]),
    ("Honest", "/ˈɑː.nɪst/", "ซื่อสัตย์", ["โกหก", "เจ้าเล่ห์", "ขี้อาย"]),
    ("Patient", "/ˈpeɪ.ʃənt/", "อดทน", ["ใจร้อน", "อ่อนแอ", "ตื่นเต้น"]),
    ("Polite", "/pəˈlaɪt/", "สุภาพ", ["หยาบคาย", "เสียงดัง", "ก้าวร้าว"]),
    ("Curious", "/ˈkjʊr.i.əs/", "อยากรู้อยากเห็น", ["เบื่อหน่าย", "เฉยเมย", "กลัว"]),
    ("Creative", "/kriˈeɪ.tɪv/", "มีความคิดสร้างสรรค์", ["น่าเบื่อ", "ธรรมดา", "ซ้ำซาก"]),
    ("Strong", "/strɔːŋ/", "แข็งแรง", ["เปราะบาง", "ผอมแห้ง", "อ่อนเพลีย"]),
    ("Swift", "/swɪft/", "รวดเร็วว่องไว", ["เชื่องช้า", "หนักอึ้ง", "นิ่งเฉย"]),
    ("Peaceful", "/ˈpiːs.fəl/", "สงบสุข", ["วุ่นวาย", "อันตราย", "ตึงเครียด"]),
    ("Colorful", "/ˈkʌl.ər.fəl/", "มีสีสันสดใส", ["ไร้สีสัน", "ซีดจาง", "มืดมิด"]),
    ("Dangerous", "/ˈdeɪn.dʒər.əs/", "อันตราย", ["ปลอดภัย", "สะดวกสบาย", "ง่ายดาย"]),
    ("Ancient", "/ˈeɪn.ʃənt/", "โบราณ", ["ทันสมัย", "ใหม่เอี่ยม", "อนาคต"]),
    ("Tiny", "/ˈtaɪ.ni/", "จิ๋ว / เล็กมาก", ["มหึมา", "สูงใหญ่", "กว้างขวาง"]),
    ("Huge", "/hjuːdʒ/", "ใหญ่โตมาก", ["เล็กจิ๋ว", "แคบ", "บางเบา"]),
    ("Lucky", "/ˈlʌk.i/", "โชคดี", ["โชคร้าย", "น่าสงสาร", "ลำบาก"]),
    ("Proud", "/praʊd/", "ภาคภูมิใจ", ["อับอาย", "ผิดหวัง", "กังวล"]),

    # Daily Life, Science & School
    ("Knowledge", "/ˈnɑː.lɪdʒ/", "ความรู้", ["ความฝัน", "ความลับ", "ความเชื่อ"]),
    ("Science", "/ˈsaɪ.əns/", "วิทยาศาสตร์", ["ประวัติศาสตร์", "ภูมิศาสตร์", "ดนตรี"]),
    ("Library", "/ˈlaɪ.brer.i/", "ห้องสมุด", ["โรงอาหาร", "สนามกีฬา", "ห้องพยาบาล"]),
    ("Journey", "/ˈdʒɜːr.ni/", "การเดินทาง", ["ที่พักอาศัย", "จุดหมาย", "กระเป๋าเดินทาง"]),
    ("Weather", "/ˈweð.ər/", "สภาพอากาศ", ["ฤดูกาล", "อุณหภูมิ", "เวลา"]),
    ("Rainbow", "/ˈreɪn.boʊ/", "รุ้งกินน้ำ", ["พายุฝน", "ฟ้าแลบ", "หมอก"]),
    ("Sunlight", "/ˈsʌn.laɪt/", "แสงแดด", ["แสงจันทร์", "เงามืด", "แสงเทียน"]),
    ("Shadow", "/ˈʃæd.oʊ/", "เงา", ["แสงสว่าง", "กระจก", "ภาพวาด"]),
    ("Signal", "/ˈsɪɡ.nəl/", "สัญญาณ", ["เสียงกระซิบ", "ความเงียบ", "ข้อความลับ"]),
    ("Message", "/ˈmes.ɪdʒ/", "ข้อความ", ["รูปภาพ", "เพลง", "ตัวเลข"]),
    ("Challenge", "/ˈtʃæl.ɪndʒ/", "ความท้าทาย", ["ความสะดวก", "รางวัล", "วันหยุด"]),
    ("Success", "/səkˈses/", "ความสำเร็จ", ["ความผิดพลาด", "ปัญหา", "ข้อสงสัย"]),
    ("Balance", "/ˈbæl.əns/", "ความสมดุล", ["ความเอียง", "ความวุ่นวาย", "ความรีบ"]),
    ("Direction", "/dəˈrek.ʃən/", "ทิศทาง", ["ความเร็ว", "ระยะเวลา", "ความสูง"]),
    ("Horizon", "/həˈraɪ.zən/", "เส้นขอบฟ้า", ["พื้นดิน", "ใต้ทะเล", "ยอดเขา"]),
    ("Harbor", "/ˈhɑːr.bər/", "ท่าเรือ", ["สนามบิน", "สถานีรถไฟ", "ป้ายรถเมล์"]),
    ("Lighthouse", "/ˈlaɪt.haʊs/", "ประภาคาร", ["กังหันลม", "หอนาฬิกา", "บ้านต้นไม้"]),
    ("Coconut", "/ˈkoʊ.kə.nʌt/", "มะพร้าว", ["สับปะรด", "แตงโม", "มะม่วง"]),
    ("Dolphin", "/ˈdɑːl.fɪn/", "โลมา", ["ฉลาม", "วาฬ", "เต่าทะเล"]),
    ("Starfish", "/ˈstɑːr.fɪʃ/", "ปลาดาว", ["แมงกะพรุน", "ปูเสฉวน", "หอยมุก"]),
]


ALL_STANDARD_MEANINGS = list({item[2] for item in VOCAB_BANK})


def parse_custom_vocab(raw_text: str) -> list[dict]:
    """
    Parse teacher-entered custom vocabulary text.
    Supported line formats:
      - Simple:   Word = คำแปล   (also accepts Tab, ',', ':', or ' - ')
      - Advanced: Word = คำแปลถูก | ตัวหลอก1 | ตัวหลอก2 | ตัวหลอก3
    Returns list of dicts: {"word", "phonetic", "correct", "distractors"}
    """
    entries: list[dict] = []
    seen_words: set[str] = set()
    if not raw_text:
        return entries

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue

        # Split word and meaning part
        sep_used = None
        for sep in ("\t", "=", ":", " - ", ","):
            if sep in line:
                sep_used = sep
                break
        if not sep_used:
            continue

        left, right = line.split(sep_used, 1)
        word = left.strip()[:40]
        right = right.strip()
        if not word or not right:
            continue

        # Optional explicit distractors via "|"
        parts = [p.strip()[:60] for p in right.split("|") if p.strip()]
        if not parts:
            continue
        correct = parts[0]
        explicit_distractors = [d for d in parts[1:] if d != correct][:3]

        key = word.lower()
        if key in seen_words:
            continue
        seen_words.add(key)

        entries.append(
            {
                "word": word,
                "phonetic": "",
                "correct": correct,
                "distractors": explicit_distractors,
            }
        )
        if len(entries) >= 200:
            break

    return entries


def generate_question(used_words: set | None = None, custom_vocab: list[dict] | None = None) -> dict:
    """Return a randomized 4-choice English -> Thai vocabulary question."""
    if custom_vocab:
        pool = custom_vocab
        if used_words:
            remaining = [item for item in custom_vocab if item["word"] not in used_words]
            if remaining:
                pool = remaining
        picked = random.choice(pool)
        word = picked["word"]
        phonetic = picked.get("phonetic", "")
        correct_thai = picked["correct"]

        # Build 3 unique distractors: explicit -> other custom meanings -> standard meanings
        distractors: list[str] = []
        for d in picked.get("distractors", []):
            if d and d != correct_thai and d not in distractors:
                distractors.append(d)

        if len(distractors) < 3:
            other_custom = [
                item["correct"]
                for item in custom_vocab
                if item["correct"] != correct_thai and item["correct"] not in distractors
            ]
            random.shuffle(other_custom)
            for m in other_custom:
                if len(distractors) >= 3:
                    break
                if m not in distractors:
                    distractors.append(m)

        if len(distractors) < 3:
            fallback = [m for m in ALL_STANDARD_MEANINGS if m != correct_thai and m not in distractors]
            random.shuffle(fallback)
            for m in fallback:
                if len(distractors) >= 3:
                    break
                distractors.append(m)

        choices = [correct_thai] + distractors[:3]
        random.shuffle(choices)
        correct_index = choices.index(correct_thai)
        return {
            "word": word,
            "phonetic": phonetic,
            "choices": choices,
            "correct_index": correct_index,
            "correct_meaning": correct_thai,
        }

    pool = VOCAB_BANK
    if used_words:
        remaining = [item for item in VOCAB_BANK if item[0] not in used_words]
        if remaining:
            pool = remaining
    word, phonetic, correct_thai, distractors = random.choice(pool)
    choices = [correct_thai] + list(distractors)
    random.shuffle(choices)
    correct_index = choices.index(correct_thai)
    return {
        "word": word,
        "phonetic": phonetic,
        "choices": choices,
        "correct_index": correct_index,
        "correct_meaning": correct_thai,
    }
