<?php

function db_connect(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $config = require __DIR__ . '/config.php';

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['db_host'],
        $config['db_port'],
        $config['db_name']
    );

    $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    return $pdo;
}

function local_db_connect(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $config = require __DIR__ . '/config.local.php';

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['db_host'],
        $config['db_port'],
        $config['db_name']
    );

    $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    return $pdo;
}

function ensure_video_jobs_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS video_jobs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            topic VARCHAR(255) NOT NULL,
            script TEXT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function ensure_videos_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_videos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            youtube_account_ref VARCHAR(255) NULL,
            person_ref VARCHAR(255) NULL,
            reference VARCHAR(255) NOT NULL,
            title VARCHAR(255) NULL,
            description TEXT NULL,
            script TEXT NULL,
            thumbnail VARCHAR(255) NULL,
            audio_file_name VARCHAR(255) NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            posted TINYINT(1) NOT NULL DEFAULT 0,
            posted_at TIMESTAMP NULL,
            process_started_at TIMESTAMP NULL,
            process_completed_at TIMESTAMP NULL,
            process_duration_seconds INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");

    try {
        $pdo->exec('ALTER TABLE yt_videos ADD COLUMN audio_file_name VARCHAR(255) NULL AFTER thumbnail');
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1060) {
            throw $e;
        }
    }

    try {
        $pdo->exec('ALTER TABLE yt_videos ADD COLUMN video_file_name VARCHAR(255) NULL AFTER audio_file_name');
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1060) {
            throw $e;
        }
    }

    try {
        $pdo->exec('ALTER TABLE yt_videos ADD COLUMN topic_ref VARCHAR(255) NULL AFTER person_ref');
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1060) {
            throw $e;
        }
    }

    $scriptSectionColumns = ['hook', 'intro', 'ending', 'comment_cta'];
    foreach ($scriptSectionColumns as $column) {
        try {
            $pdo->exec("ALTER TABLE yt_videos ADD COLUMN {$column} TEXT NULL AFTER script");
        } catch (PDOException $e) {
            if ((int) $e->errorInfo[1] !== 1060) {
                throw $e;
            }
        }
    }
}

function ensure_lagna_video_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_lagna_video (
            id INT AUTO_INCREMENT PRIMARY KEY,
            youtube_account_ref VARCHAR(255) NULL,
            person_ref VARCHAR(255) NULL,
            topic_ref VARCHAR(255) NULL,
            unique_id VARCHAR(64) NULL,
            reference VARCHAR(255) NOT NULL,
            title VARCHAR(255) NULL,
            lagna VARCHAR(20) NULL,
            description TEXT NULL,
            script TEXT NULL,
            hashtags TEXT NULL,
            thumbnail VARCHAR(255) NULL,
            audio_file_name VARCHAR(255) NULL,
            video_file_name VARCHAR(255) NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            posted TINYINT(1) NOT NULL DEFAULT 0,
            posting_date DATE NULL,
            posted_at TIMESTAMP NULL,
            process_started_at TIMESTAMP NULL,
            process_completed_at TIMESTAMP NULL,
            process_duration_seconds INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");

    try {
        $pdo->exec('ALTER TABLE yt_lagna_video ADD COLUMN hashtags TEXT NULL AFTER script');
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1060) {
            throw $e;
        }
    }

    try {
        $pdo->exec('ALTER TABLE yt_lagna_video ADD UNIQUE KEY reference_unique (reference)');
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1061) {
            throw $e;
        }
    }
}

function ensure_voice_settings_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_voice_settings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            reference VARCHAR(255) NOT NULL,
            voice VARCHAR(50) NOT NULL,
            style VARCHAR(50) NOT NULL,
            pace VARCHAR(20) NOT NULL,
            accent VARCHAR(50) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function ensure_persons_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_persons (
            id INT AUTO_INCREMENT PRIMARY KEY,
            reference VARCHAR(255) NOT NULL,
            name VARCHAR(255) NULL,
            voice_settings VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function ensure_thumbnail_bg_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_thumbnail_bg (
            id INT AUTO_INCREMENT PRIMARY KEY,
            reference VARCHAR(255) NOT NULL,
            url VARCHAR(500) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function ensure_topics_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_topics (
            id INT AUTO_INCREMENT PRIMARY KEY,
            reference VARCHAR(255) NOT NULL,
            topic VARCHAR(255) NOT NULL,
            period VARCHAR(20) NULL,
            planet VARCHAR(50) NULL,
            rashi VARCHAR(50) NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");

    try {
        $pdo->exec("ALTER TABLE yt_topics ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending' AFTER rashi");
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1060) {
            throw $e;
        }
    }

    $topicColumns = [
        'house' => 'INT NULL',
        'placement_type' => 'VARCHAR(50) NULL',
        'nakshatra' => 'VARCHAR(50) NULL',
        'ascendant' => 'VARCHAR(50) NULL',
        'duration_minutes' => 'INT NULL',
        'target_audience' => 'VARCHAR(255) NULL',
        'notes' => 'TEXT NULL',
        'search_keyword' => 'VARCHAR(255) NULL',
    ];

    foreach ($topicColumns as $column => $definition) {
        try {
            $pdo->exec("ALTER TABLE yt_topics ADD COLUMN {$column} {$definition}");
        } catch (PDOException $e) {
            if ((int) $e->errorInfo[1] !== 1060) {
                throw $e;
            }
        }
    }
}

function ensure_shorts_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS shorts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            lagna VARCHAR(20) NOT NULL,
            date DATE NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            content TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function ensure_short_topics_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS short_topics (
            id INT AUTO_INCREMENT PRIMARY KEY,
            topic VARCHAR(255) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");

    try {
        $pdo->exec('ALTER TABLE short_topics ADD COLUMN category VARCHAR(50) NULL AFTER topic');
    } catch (PDOException $e) {
        if ((int) $e->errorInfo[1] !== 1060) {
            throw $e;
        }
    }

    $newColumns = [
        'lagna' => 'VARCHAR(20) NULL',
        'delete_flag' => 'TINYINT(1) NOT NULL DEFAULT 0',
        'reviewed' => 'TINYINT(1) NOT NULL DEFAULT 0',
        'posting_date' => 'DATE NULL',
        'hashtags' => 'TEXT NULL',
        'posting_time' => 'TIME NULL',
        'business_category' => 'VARCHAR(30) NULL',
        'positive' => 'DECIMAL(5,2) NULL',
        'negative' => 'DECIMAL(5,2) NULL',
        'score' => 'DECIMAL(5,2) NULL',
    ];
    foreach ($newColumns as $column => $definition) {
        try {
            $pdo->exec("ALTER TABLE short_topics ADD COLUMN {$column} {$definition}");
        } catch (PDOException $e) {
            if ((int) $e->errorInfo[1] !== 1060) {
                throw $e;
            }
        }
    }
}

function ensure_channels_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_channels (
            id INT AUTO_INCREMENT PRIMARY KEY,
            handle VARCHAR(255) NULL,
            channel_id VARCHAR(255) NULL,
            title VARCHAR(255) NULL,
            subscriber_count BIGINT NULL,
            view_count BIGINT NULL,
            video_count INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");

    $pdo->exec('ALTER TABLE yt_channels MODIFY handle VARCHAR(255) NULL');
    $pdo->exec('ALTER TABLE yt_channels MODIFY channel_id VARCHAR(255) NULL');

    $channelColumns = [
        'hidden_subscriber_count' => 'TINYINT(1) NULL',
        'thumbnail_url' => 'VARCHAR(500) NULL',
        'reference' => 'VARCHAR(20) NULL',
    ];
    foreach ($channelColumns as $column => $definition) {
        try {
            $pdo->exec("ALTER TABLE yt_channels ADD COLUMN {$column} {$definition}");
        } catch (PDOException $e) {
            if ((int) $e->errorInfo[1] !== 1060) {
                throw $e;
            }
        }
    }
}

function ensure_channel_videos_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_channel_videos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            channel_ref VARCHAR(20) NOT NULL,
            video_id VARCHAR(255) NOT NULL,
            title VARCHAR(500) NULL,
            view_count BIGINT NULL,
            published_at TIMESTAMP NULL,
            thumbnail_url VARCHAR(500) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function ensure_channel_video_comments_table(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS yt_channel_video_comments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            video_id VARCHAR(255) NOT NULL,
            comment_id VARCHAR(255) NOT NULL,
            author_name VARCHAR(255) NULL,
            text TEXT NULL,
            like_count INT NULL,
            reply_count INT NULL,
            published_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    ");
}

function send_cors_headers(): void {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, OPTIONS');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}
