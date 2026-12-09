# CORS ถัง media — อัปโหลดวิดีโอใหญ่จากมือถือ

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