# New Year 2027 - เว็บการ์ดเซอร์ไพรส์ปีใหม่และพลุ Interactive

โปรเจกต์นี้ผมทำเป็นเว็บ Static ล้วนสำหรับส่งคำอวยพรปีใหม่ 2027 แยกโหมดระหว่าง **แฟน** (โทน Velvet Plum & Rose Gold, พลุหัวใจ, คูปองพิเศษ) และ **เพื่อน** (โทน Midnight Navy & Champagne Gold, พลุหลากสี, เสี่ยงทายคำทำนายปี 2027) โดยซองจดหมายจะล็อกไว้จนกว่าจะถึง `2027-01-01 00:00:00 (+07:00)` และเปิดอ่านพร้อมพลุชุดใหญ่และเสียงจริงได้ทันที

## โครงสร้างไฟล์

- `config.js` - ไฟล์ตั้งค่าหลักไฟล์เดียวสำหรับแก้ชื่อผู้ส่ง, คีย์ลับแฟน, ข้อความจดหมาย, คูปอง และคำทำนาย
- `index.html` - โครงหน้าเว็บหลัก, ฟอนต์ Google Fonts และ Open Graph meta แบบไม่สปอยล์โหมดแฟน
- `styles.css` - Design tokens สองธีม, สไตล์ปุ่มเหรียญตรา/ตราครั่ง และอนิเมชั่นแบบ GPU-composited
- `fireworks.js` - Canvas engine ท้องฟ้าดาว ดาวตก และพลุแบบ Delta-Time รองรับมือถือและจอ 60Hz/120Hz
- `audio.js` - ตัวเล่นไฟล์เสียง MP3 บันทึกจริงจาก `assets/audio/` (ไม่มีการเจนเสียง)
- `app.js` - ลอจิกแยกลิงก์, ตัวนับถอยหลังเวลาไทย, การเปิดซอง, เก็บคูปองลง `localStorage` และสุ่มคำทำนาย
- `assets/images/` - ภาพตกแต่งโปร่งใสและภาพพื้นหลังบรรยากาศจาก Wikimedia Commons
- `assets/audio/` - ไฟล์เสียงพลุ กระดาษ ระฆัง และเพลงบรรยากาศจาก Freesound (CC0) และ Wikimedia Commons (Public Domain)

## วิธีแก้ข้อความก่อนส่งจริง

เปิดไฟล์ `config.js` แล้วแก้เฉพาะส่วนที่อยู่ใน `[...]` รวมถึง:
1. `lockUntilMidnight` - ตอนนี้ตั้งไว้เป็น `false` เพื่อให้เปิดเช็กการ์ดได้ทันที ก่อนแชร์ให้คนอื่นเปลี่ยนเป็น `true` เพื่อล็อกซองรอ `00:00 น.`
2. `partnerKey` - ตั้งคำลับสำหรับลิงก์แฟน (เช่น `"for-you"` หรือคำเฉพาะที่รู้กันสองคน)
3. `senderName` - ชื่อเล่นของคุณ
4. `partner` - ชื่อแฟน ข้อความจดหมาย และรายการคูปองปี 2027
5. `friends` - ข้อความถึงเพื่อน และรายการคำทำนายปี 2027

## รูปแบบลิงก์สำหรับส่งและทดสอบ

- **ลิงก์เข้ากลุ่มเพื่อน (ค่าเริ่มต้น):** `/`
- **ลิงก์เพื่อนรายคน (ขึ้นชื่อหน้าซองอัตโนมัติ):** `/?name=ชื่อเพื่อน`
- **ลิงก์แฟน:** `/?to=<partnerKey>` (เช่น `/?to=for-you`)
- **โหมดเทสต์หลัง 00:00 (ดูซองปลดล็อกและเปิดอ่าน):** เติม `?preview=1` หรือ `&preview=1`
- **โหมดเทสต์ล็อกซองก่อน 00:00 (แม้ `lockUntilMidnight: false`):** เติม `?lock=1` หรือ `&lock=1`
- **โหมดเทสต์จำลองนับถอยหลัง 10 วินาทีสุดท้าย:** เติม `?countdown=10` หรือ `&countdown=10`

## การรันทดสอบในเครื่อง

```powershell
npx --yes serve . -l 4173
```

จากนั้นเปิดเบราว์เซอร์ไปที่ `http://localhost:4173`

## แหล่งที่มาและไลเซนส์ของไฟล์สื่อฟรี (Credits)

### รูปภาพและลวดลายโปร่งใส (Wikimedia Commons)
- `wax-seal-gold.svg` - `File:Gold_seal.svg` (Public Domain)
- `wax-seal-ribbon.svg` - `File:Gold_seal_v2.svg` (Public Domain)
- `wax-seal-antique.png` - `File:1840_wax_seal_from_Serbian_tailor_guild_in_Sombor.png` (Public Domain)
- `frame-bleeding-heart.svg` - `File:Art_Nouveau_bleeding-heart_frame,_Serões,_1901.svg` (Public Domain)
- `frame-art-nouveau.svg` - `File:Art_Nouveau_floral_frame,_Serões,_1901.svg` (Public Domain)
- `fortune-frame.svg` - `File:Barcelona_Art_Nouveau_Tracery_Frame.svg` (Public Domain)
- `flourish-corner.svg` - `File:Art_Nouveau_flourish.svg` (Public Domain)
- `divider-flourish.svg` - `File:End_flourish.svg` (CC0)
- `fleuron-ornament.svg` - `File:Art_Nouveau_fleuron.svg` (Public Domain)
- `rose-ornament.svg` - `File:Rose_with_leafs.svg` (CC0)
- `star-burst.svg` - `File:13-pointed_star_4_line.svg` (CC0)
- `bell-ornament.svg` - `File:Bell,_or.svg` (CC BY-SA 4.0)
- `bg-fireworks-night.jpg` - `File:2014-01-01_00-11-24_feux-artifices-belfort.jpg` (CC BY 3.0)
- `bg-sparkler-warm.jpg` - `File:2017_-_here_we_go!_(Unsplash).jpg` (CC0)

### ไฟล์เสียงบันทึกจริง (Freesound & Wikimedia Commons)
- `firework-boom-1.mp3`, `firework-boom-2.mp3`, `firework-boom-3.mp3` - Freesound IDs `722296`, `722287`, `722271` (CC0)
- `firework-finale.mp3` - Freesound ID `117616` (CC0)
- `paper-open.mp3` - Freesound ID `397549` (CC0)
- `chime-reveal.mp3` - Freesound ID `639429` (CC0)
- `stamp-thump.mp3` - Freesound ID `683031` (CC0)
- `bgm-partner.mp3` - Freesound ID `210799` (*gentle music box*, CC0)
- `bgm-friends.mp3` - Wikimedia Commons (*Auld Lang Syne (2020)*, United States Air Force Band of Mid-America, Public Domain)
