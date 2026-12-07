# Endless War Battlefield

เว็บเกมการ์ดตั้งต้น ใช้ Next.js + React + TypeScript สำหรับส่วนหน้า และ Express + TypeScript สำหรับ API

## เริ่มใช้งาน

ใช้ Node.js 20.9 ขึ้นไป และ npm เปิด Terminal ที่โฟลเดอร์หลักของโปรเจกต์:

```sh
npm ci
npm run dev
```

หลังติดตั้งครั้งแรกแล้ว ใช้ `npm run dev` ได้เลย

- เว็บไซต์: http://localhost:3000
- API ตรวจสอบเซิร์ฟเวอร์: http://localhost:4000/api/health
- หยุดเซิร์ฟเวอร์ทั้งสองด้วย `Ctrl+C`

หากต้องการทำเฉพาะหน้าเว็บ ใช้ `npm run dev:frontend` ส่วน API ใช้ `npm run dev:backend`

## โครงสร้างและแนวทางจัดไฟล์

```text
Frontend/
  public/images/       # ภาพที่นำมาแสดงบนเว็บไซต์ แยกตามประเภท
  src/
    assets/brand/      # โลโก้ PNG โปร่งใส ใช้ static import ให้ URL เปลี่ยนตามเนื้อหาไฟล์
    app/               # เส้นทางหน้าเว็บ, layout และ global styles
    features/          # แยกโค้ดตามฟีเจอร์ เช่น home, deck, battle
      home/components/ # หน้าเริ่มต้นและ styles ของหน้านี้
      auth/components/ # ปุ่มบัญชีและ popup Login / Signin
Backend/
  src/
    config/            # ค่าตั้งต้นและ environment
    modules/           # แยก API ตามงาน เช่น health, cards, players
      health/          # API ตรวจสอบสถานะเซิร์ฟเวอร์
    routes/            # จุดรวม API routes
    app.ts             # Express app และ middleware
    server.ts          # จุดเริ่มรันเซิร์ฟเวอร์
Source/                # รูปภาพ โลโก้ และวิดีโอต้นฉบับ
package.json           # คำสั่งส่วนกลางและ npm workspaces
package-lock.json      # ล็อกเวอร์ชันแพ็กเกจให้ติดตั้งซ้ำได้
```

เพิ่มงานใหม่ใน `features/<ชื่อฟีเจอร์>` และ `modules/<ชื่อโมดูล>` เก็บ component, styles และ logic ที่ใช้เฉพาะงานนั้นไว้ด้วยกัน สร้าง `src/components/ui` และย้าย component ไปไว้เมื่อมีการใช้ร่วมกันจริง ๆ ส่วน `app` ใช้สำหรับประกอบหน้าและกำหนดเส้นทาง

รูปต้นฉบับอยู่ใน `Source` ส่วนรูปที่พร้อมใช้บนหน้าเว็บอยู่ใน `Frontend/public/images` อย่าใส่ข้อมูลลับใน `public` หรือส่งไฟล์ฝั่ง Backend ไปใช้ใน Client Component

โลโก้เว็บใช้ `Frontend/src/assets/brand/Endless War Battlefield-LogoWhiteBG.png` เพียงไฟล์เดียว ซึ่งคัดลอกจากไฟล์ชื่อเดียวกันใน `Source/Logo` และส่ง PNG ต้นฉบับโดยไม่แปลงรูป เพื่อรักษาความโปร่งใส การเปลี่ยนโลโก้ต้อง deploy โค้ดล่าสุดด้วย ไม่ใช่ redeploy commit เก่าที่ยังอ้างอิงรูปพื้นดำ

## คำสั่งตรวจสอบและ build

```sh
npm run lint
npm run typecheck
npm run build
```

หลัง build แล้ว ใช้ `npm run start:frontend` และ `npm run start:backend` แยก Terminal เพื่อรัน production build

ติดตั้งแพ็กเกจเพิ่มเติมให้ระบุ workspace:

```sh
npm install <package-name> --workspace=@endless-war/frontend
npm install <package-name> --workspace=@endless-war/backend
```

## การตั้งค่า Backend

ค่าเริ่มต้นทำงานได้ทันที หากต้องการเปลี่ยนค่า ให้คัดลอก `Backend/.env.example` เป็น `Backend/.env`:

```dotenv
PORT=4000
FRONTEND_ORIGIN=http://localhost:3000
```

`GET /api/health` ตอบกลับ:

```json
{ "status": "ok", "service": "endless-war-backend" }
```

## ขอบเขตเวอร์ชันตั้งต้น

หน้าเว็บใช้ภาษาอังกฤษ พร้อมฟอนต์ Cinzel และ Manrope ที่ติดตั้งไว้ในโปรเจกต์ ปุ่ม “Start Game” แสดงข้อความแจ้งว่าระบบเกมกำลังเตรียมอยู่ ยังไม่มีระบบต่อสู้ เด็ค บัญชีผู้ใช้ หรือฐานข้อมูล และหน้าเริ่มต้นยังไม่จำเป็นต้องเรียก API

ปุ่ม “Login” และ “Signin” เปิด popup พร้อมสวิตช์เลื่อนสลับโหมดและแอนิเมชันเปิด–ปิด Login มี Username และ Password ส่วน Signin เพิ่ม Email และ Confirm Password พร้อมตรวจรูปแบบอีเมลและรหัสผ่านที่ยืนยัน เป็น UI ตัวอย่างเท่านั้น ยังไม่เชื่อม API หรือสร้างบัญชีจริง ข้อมูลที่กรอกไม่ถูกส่งหรือบันทึก และล้างเมื่อปิด popup

Popup ใช้ฟอนต์ Manrope เพื่อความอ่านง่าย มีปุ่ม Show / Hide แยกสำหรับ Password และ Confirm Password และ scrollbar โทนเดียวกับเว็บในเบราว์เซอร์ที่รองรับ รองรับการตั้งค่าลดแอนิเมชันของระบบ

อ้างอิงการตั้งค่า Next.js: https://nextjs.org/docs/app/getting-started/installation
