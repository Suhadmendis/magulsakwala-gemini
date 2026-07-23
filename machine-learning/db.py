import os
import pymysql
import pandas as pd
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    return pymysql.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", 3306)),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASS", ""),
        database=os.getenv("DB_NAME", "gemini_local"),
        charset="utf8mb4",
    )


def get_remote_connection():
    """Connect to the live/remote DB (server/config.php's DB) — short_topics lives here, not locally."""
    return pymysql.connect(
        host=os.getenv("REMOTE_DB_HOST", "127.0.0.1"),
        port=int(os.getenv("REMOTE_DB_PORT", 3306)),
        user=os.getenv("REMOTE_DB_USER", "root"),
        password=os.getenv("REMOTE_DB_PASS", ""),
        database=os.getenv("REMOTE_DB_NAME", ""),
        charset="utf8mb4",
    )


def load_short_topics(limit=None, topic_id=None) -> pd.DataFrame:
    sql = "SELECT id, topic, category, status, positive, negative, score FROM short_topics WHERE delete_flag = 0"
    params = None
    if topic_id is not None:
        sql += " AND id = %s"
        params = (topic_id,)
    sql += " ORDER BY id ASC"
    if limit:
        sql += f" LIMIT {int(limit)}"
    with get_remote_connection() as conn:
        return pd.read_sql(sql, conn, params=params)


def load_short_topics_for_hashtags(limit=None) -> pd.DataFrame:
    sql = "SELECT id, topic, category, lagna FROM short_topics WHERE delete_flag = 0"
    sql += " ORDER BY id ASC"
    if limit:
        sql += f" LIMIT {int(limit)}"
    with get_remote_connection() as conn:
        return pd.read_sql(sql, conn)


def update_short_topic_hashtags(conn, rows) -> None:
    """rows: list of dicts with id, hashtags."""
    if not rows:
        return
    sql = "UPDATE short_topics SET hashtags = %(hashtags)s WHERE id = %(id)s"
    with conn.cursor() as cur:
        cur.executemany(sql, rows)
    conn.commit()


def update_short_topic_scores(conn, rows) -> None:
    """rows: list of dicts with id, positive, negative, score."""
    if not rows:
        return
    sql = "UPDATE short_topics SET positive = %(positive)s, negative = %(negative)s, score = %(score)s WHERE id = %(id)s"
    with conn.cursor() as cur:
        cur.executemany(sql, rows)
    conn.commit()


def query(sql: str, params=None) -> pd.DataFrame:
    with get_connection() as conn:
        return pd.read_sql(sql, conn, params=params)


def load_channels() -> pd.DataFrame:
    return query("SELECT * FROM yt_channels")


def load_channel_videos() -> pd.DataFrame:
    return query("SELECT * FROM yt_channel_videos")


def load_channel_video_comments() -> pd.DataFrame:
    return query("SELECT * FROM yt_channel_video_comments")


def ensure_comment_analysis_table(conn) -> None:
    with conn.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS yt_comment_analysis (
                comment_id VARCHAR(255) PRIMARY KEY,
                video_id VARCHAR(255) NOT NULL,
                language VARCHAR(20),
                normalized_text TEXT,
                sentiment VARCHAR(20),
                sentiment_score FLOAT,
                emotion VARCHAR(20),
                intent VARCHAR(30),
                intent_confidence FLOAT,
                topics VARCHAR(500),
                toxicity_score FLOAT,
                profanity_score FLOAT,
                spam_score FLOAT,
                processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        """)
    conn.commit()


def upsert_comment_analysis(conn, rows) -> None:
    if not rows:
        return
    sql = """
        REPLACE INTO yt_comment_analysis
        (comment_id, video_id, language, normalized_text, sentiment, sentiment_score,
         emotion, intent, intent_confidence, topics, toxicity_score, profanity_score, spam_score)
        VALUES (%(comment_id)s, %(video_id)s, %(language)s, %(normalized_text)s, %(sentiment)s,
                %(sentiment_score)s, %(emotion)s, %(intent)s, %(intent_confidence)s, %(topics)s,
                %(toxicity_score)s, %(profanity_score)s, %(spam_score)s)
    """
    with conn.cursor() as cur:
        cur.executemany(sql, rows)
    conn.commit()


def load_comment_analysis() -> pd.DataFrame:
    return query("SELECT * FROM yt_comment_analysis")


def ensure_marriage_comment_analysis_table(conn) -> None:
    with conn.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS yt_marriage_comment_analysis (
                comment_id VARCHAR(255) PRIMARY KEY,
                video_id VARCHAR(255) NOT NULL,
                channel_ref VARCHAR(20),
                author_name VARCHAR(255),
                normalized_text TEXT,
                sentiment VARCHAR(20),
                marriage_intent VARCHAR(30),
                intent_confidence FLOAT,
                marriage_topics VARCHAR(300),
                like_count INT,
                published_at TIMESTAMP NULL,
                processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        """)
    conn.commit()


def upsert_marriage_comment_analysis(conn, rows) -> None:
    if not rows:
        return
    sql = """
        REPLACE INTO yt_marriage_comment_analysis
        (comment_id, video_id, channel_ref, author_name, normalized_text, sentiment,
         marriage_intent, intent_confidence, marriage_topics, like_count, published_at)
        VALUES (%(comment_id)s, %(video_id)s, %(channel_ref)s, %(author_name)s, %(normalized_text)s,
                %(sentiment)s, %(marriage_intent)s, %(intent_confidence)s, %(marriage_topics)s,
                %(like_count)s, %(published_at)s)
    """
    with conn.cursor() as cur:
        cur.executemany(sql, rows)
    conn.commit()


def load_marriage_comment_analysis() -> pd.DataFrame:
    return query("SELECT * FROM yt_marriage_comment_analysis")


def ensure_horoscope_requests_table(conn) -> None:
    with conn.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS yt_horoscope_requests (
                comment_id VARCHAR(255) PRIMARY KEY,
                video_id VARCHAR(255) NOT NULL,
                channel_ref VARCHAR(20),
                author_name VARCHAR(255),
                normalized_text TEXT,
                request_type VARCHAR(40),
                confidence FLOAT,
                sentiment VARCHAR(20),
                emotion VARCHAR(20),
                birth_date VARCHAR(30),
                birth_time VARCHAR(20),
                birth_place VARCHAR(100),
                zodiac_sign VARCHAR(20),
                nakshatra VARCHAR(30),
                gender VARCHAR(10),
                age INT,
                like_count INT,
                published_at TIMESTAMP NULL,
                processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        """)
    conn.commit()


def upsert_horoscope_requests(conn, rows) -> None:
    if not rows:
        return
    sql = """
        REPLACE INTO yt_horoscope_requests
        (comment_id, video_id, channel_ref, author_name, normalized_text, request_type, confidence,
         sentiment, emotion, birth_date, birth_time, birth_place, zodiac_sign, nakshatra, gender, age,
         like_count, published_at)
        VALUES (%(comment_id)s, %(video_id)s, %(channel_ref)s, %(author_name)s, %(normalized_text)s,
                %(request_type)s, %(confidence)s, %(sentiment)s, %(emotion)s, %(birth_date)s,
                %(birth_time)s, %(birth_place)s, %(zodiac_sign)s, %(nakshatra)s, %(gender)s, %(age)s,
                %(like_count)s, %(published_at)s)
    """
    with conn.cursor() as cur:
        cur.executemany(sql, rows)
    conn.commit()


def load_horoscope_requests() -> pd.DataFrame:
    return query("SELECT * FROM yt_horoscope_requests")


def ensure_commenter_demographics_table(conn) -> None:
    with conn.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS yt_commenter_demographics (
                author_name VARCHAR(255) PRIMARY KEY,
                author_channel_id VARCHAR(255),
                predicted_gender VARCHAR(10) NOT NULL,
                confidence FLOAT,
                evidence_sources TEXT,
                total_comments INT,
                model_version VARCHAR(30),
                processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        """)
    conn.commit()


def upsert_commenter_demographics(conn, rows) -> None:
    if not rows:
        return
    sql = """
        REPLACE INTO yt_commenter_demographics
        (author_name, author_channel_id, predicted_gender, confidence, evidence_sources,
         total_comments, model_version)
        VALUES (%(author_name)s, %(author_channel_id)s, %(predicted_gender)s, %(confidence)s,
                %(evidence_sources)s, %(total_comments)s, %(model_version)s)
    """
    with conn.cursor() as cur:
        cur.executemany(sql, rows)
    conn.commit()


def load_commenter_demographics() -> pd.DataFrame:
    return query("SELECT * FROM yt_commenter_demographics")
