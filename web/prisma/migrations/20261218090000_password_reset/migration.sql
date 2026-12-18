CREATE TABLE `password_resets` (
  `id` VARCHAR(191) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `code_hash` CHAR(64) NOT NULL,
  `attempts` INT NOT NULL DEFAULT 0,
  `expires_at` DATETIME(3) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (`id`),
  INDEX `password_resets_email_expires_at_idx` (`email`, `expires_at`),
  CONSTRAINT `password_resets_email_fkey` FOREIGN KEY (`email`) REFERENCES `users` (`email`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
