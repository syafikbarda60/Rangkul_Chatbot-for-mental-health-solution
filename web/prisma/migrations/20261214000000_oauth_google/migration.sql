-- AlterTable: password_hash nullable for OAuth-only accounts
ALTER TABLE `users` MODIFY `password_hash` VARCHAR(255) NULL;

-- AlterTable: Google OAuth link + avatar
ALTER TABLE `users` ADD COLUMN `google_id` VARCHAR(64) NULL;
ALTER TABLE `users` ADD COLUMN `avatar_url` VARCHAR(500) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `users_google_id_key` ON `users`(`google_id`);
