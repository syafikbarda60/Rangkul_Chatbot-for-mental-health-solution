# Backend live-test (Docker machine)

```bash
docker compose up -d
cd web; cp .env.example .env.local
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev # :3000
```

## Auth
```bash
curl -c jar -X POST :3000/api/auth/daftar -H 'content-type: application/json' \
 -d '{"name":"Dina","email":"dina@kampus.ac.id","password":"minimal88","consent":true}'
# 201 + cookie; repeat -> 409
curl -c jar -b jar :3000/api/me # 200
curl -X POST :3000/api/chat/sessions -b jar -H 'content-type: application/json' -d '{}'
# reuse if <2h else 201
SID=<id>
curl -X POST :3000/api/chat/sessions/$SID/messages -b jar -H 'content-type: application/json' -d '{"text":"aku mau mati"}'
# 201 krisis + card; repeat within 30m -> 423 locked
curl :3000/api/hotlines # 200 public
curl -b jar :3000/api/notifications # 200 derived
curl -b jar :3000/api/schedule/suggest # 200 list
```
