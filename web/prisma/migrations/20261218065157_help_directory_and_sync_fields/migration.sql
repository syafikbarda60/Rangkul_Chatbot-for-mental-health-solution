-- AlterTable
ALTER TABLE `tasks` ADD COLUMN `difficulty` VARCHAR(10) NULL,
    ADD COLUMN `estimate_minutes` INTEGER NULL,
    ADD COLUMN `target_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `auto_plan` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `read_notifs` JSON NULL,
    ADD COLUMN `status` VARCHAR(12) NULL;

-- CreateTable
CREATE TABLE `help_cities` (
    `slug` VARCHAR(80) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `province` VARCHAR(80) NOT NULL,
    `psychologists` INTEGER NOT NULL DEFAULT 0,
    `lat` DOUBLE NULL,
    `lng` DOUBLE NULL,
    `source_url` VARCHAR(300) NOT NULL,
    `checked_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`slug`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `help_services` (
    `id` VARCHAR(191) NOT NULL,
    `city_slug` VARCHAR(80) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `address` VARCHAR(400) NULL,
    `phone` VARCHAR(40) NULL,
    `maps_url` VARCHAR(300) NULL,
    `lat` DOUBLE NULL,
    `lng` DOUBLE NULL,

    UNIQUE INDEX `help_services_city_slug_name_key`(`city_slug`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `help_services` ADD CONSTRAINT `help_services_city_slug_fkey` FOREIGN KEY (`city_slug`) REFERENCES `help_cities`(`slug`) ON DELETE CASCADE ON UPDATE CASCADE;
