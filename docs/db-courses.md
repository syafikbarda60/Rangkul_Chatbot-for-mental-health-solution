# Courses rule — null for one-offs, row for recurring

Frontend (`TaskForm.tsx:courseIdFor`): trim + collapse spaces + slice(60) → empty = null. Case-insensitive reuse. Cap 30 rows/user → fallback null.

## Prisma (MariaDB `utf8mb4_unicode_ci` is case-insensitive, so UNIQUE covers `Organisasi` = `organisasi`)

```prisma
model Course {
  id     String @id @default(uuid())
  userId String @map("user_id")
  name   String @db.VarChar(60)
  color  String @db.VarChar(7)
  tasks  Task[]

  @@unique([userId, name]) // one name per user
  @@index([userId])
  @@map("courses")
}

model Task {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  courseId    String?  @map("course_id")
  course      Course?  @relation(fields: [courseId], references: [id], onDelete: SetNull)
  // ... rest
  @@index([userId])
  @@index([courseId])
  @@map("tasks")
}
```

## API normalize (port of `courseIdFor`)

1. `clean = name.trim().replace(/\s+/g,' ').slice(0,60)` → if empty return null.
2. `SELECT id FROM courses WHERE user_id=? AND name=?` → if found return id.
3. If `COUNT(*) >= 30` return null.
4. `INSERT` → on duplicate-key error (race), re-SELECT and return id.
