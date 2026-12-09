# CORS ถัง media — อัปโหลดวิดีโอใหญ่จากมือถือ

**วิดีโอทีมงาน:** ระบบส่งแบบ **แบ่งชิ้น** ผ่าน API แล้ว (ไม่ต้องพึ่ง CORS สำหรับวิดีโอ) — หน้า `/go/vdo-present` ไม่ควรขึ้น「เน็ตขัดข้อง」จาก CORS อีกหลัง deploy ล่าสุด

CORS ยังจำเป็นสำหรับอัปโหลดรูปใหญ่แบบส่งตรง GCS (ถ้าใช้)

ถ้า `npm run media:set-cors` ขึ้น `storage.buckets.update` denied ให้เจ้าของโปรเจกต์ GCP ตั้ง CORS เอง:

1. เปิด [Cloud Console](https://console.cloud.google.com/storage/browser/ice-mint-wedding-media) → ถัง `ice-mint-wedding-media` → **Permissions** หรือใช้ **gsutil** ด้วยบัญชี Owner
2. วางไฟล์ `cors.json` แล้วรัน:

```json
[
  {
    "origin": [
      "https://icemintwedding20dec26.com",
      "https://www.icemintwedding20dec26.com",
      "https://bluehousedecoration.github.io",
      "https://asia-southeast1-ice-mint-wedding.cloudfunctions.net",
      "http://127.0.0.1:5173",
      "http://localhost:5173"
    ],
    "method": ["GET", "HEAD", "PUT", "OPTIONS"],
    "responseHeader": ["Content-Type", "x-goog-content-length-range"],
    "maxAgeSeconds": 3600
  }
]
```

```bash
gsutil cors set cors.json gs://ice-mint-wedding-media
```

หลังตั้ง CORS แล้ว ลิงก์อัปโหลดทีมงาน (`/go/vdo-present?k=…`) จะส่ง MP4 ~200MB ตรงขึ้น GCS ได้