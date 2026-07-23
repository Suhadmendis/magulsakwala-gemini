

Table yt_videos {
  id int [pk, increment]
  youtube_account_ref varchar(255)
  person_ref varchar(255) [ref: > yt_persons.reference, note: 'app-level join, not FK']
  topic_ref varchar(255) [ref: > yt_topics.reference, note: 'app-level join, not FK']
  reference varchar(255) [not null, note: 'e.g. REF-1001, used for generated filenames']
  title varchar(255)
  description text
  script text
  hook text
  intro text
  ending text
  comment_cta text
  thumbnail varchar(255)
  audio_file_name varchar(255)
  video_file_name varchar(255)
  status yt_videos_status [not null, default: 'pending']
  posted tinyint [not null, default: 0]
  posted_at timestamp
  process_started_at timestamp
  process_completed_at timestamp
  process_duration_seconds int
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
  updated_at timestamp [default: `CURRENT_TIMESTAMP`, note: 'ON UPDATE CURRENT_TIMESTAMP']
}

Enum yt_videos_status {
  pending
  draft
  audio_generated
  thumbnail_generated
  video_generated
  posted
}

Table yt_persons {
  id int [pk, increment]
  reference varchar(255) [not null]
  name varchar(255)
  voice_settings varchar(255) [not null, ref: > yt_voice_settings.reference, note: 'app-level join, not FK']
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

Table yt_voice_settings {
  id int [pk, increment]
  reference varchar(255) [not null]
  voice varchar(50) [not null]
  style varchar(50) [not null]
  pace varchar(20) [not null]
  accent varchar(50) [not null]
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

Table yt_thumbnail_bg {
  id int [pk, increment]
  reference varchar(255) [not null]
  url varchar(500) [not null]
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

Table yt_topics {
  id int [pk, increment]
  reference varchar(255) [not null]
  topic varchar(255) [not null]
  period varchar(20)
  planet varchar(50)
  rashi varchar(50)
  status yt_topics_status [not null, default: 'pending']
  house int
  placement_type varchar(50)
  nakshatra varchar(50)
  ascendant varchar(50)
  duration_minutes int
  target_audience varchar(255)
  notes text
  search_keyword varchar(255)
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

Enum yt_topics_status {
  pending
  reviewed
  drafted
  posted
  returned
  transferred
}

Table video_jobs {
  id int [pk, increment]
  topic varchar(255) [not null]
  script text
  status video_jobs_status [not null, default: 'pending']
  created_at timestamp [default: `CURRENT_TIMESTAMP`]

  Note: 'Legacy/standalone job queue table — not linked to yt_videos by any ref column. Not present in the live DB as of 2026-07-17; created lazily by ensure_video_jobs_table() only if scripts.php is hit.'
}

Enum video_jobs_status {
  pending
  processing
  done
  failed
}

Table shorts {
  id int [pk, increment]
  lagna varchar(20) [not null, note: 'zodiac ascendant, one row = one short video, e.g. Aries']
  date date
  status varchar(20) [not null, default: 'pending']
  content text
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

// --- Unrelated app tables, same live DB, no code in this repo references them ---

Table content {
  id int [pk, increment]
  page varchar(50) [not null, note: 'indexed']
  section varchar(50) [not null]
  "key" varchar(80) [not null]
  content_en mediumtext [not null]
  content_si mediumtext
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
  updated_at timestamp [default: `CURRENT_TIMESTAMP`]
}

Table lagna_mapping {
  id int [pk, increment]
  lagna varchar(20) [not null, note: 'indexed']
  house tinyint [not null]
  sign varchar(20) [not null]
}

Table registrations {
  id int [pk, increment]
  name varchar(255) [not null]
  email varchar(255) [not null]
  gender varchar(20) [not null]
  dob date [not null]
  district varchar(100) [not null]
  birth_time time
  photo_path varchar(255)
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

Table transit {
  id int [pk, increment]
  date date [not null, note: 'indexed']
  time time [not null]
  planet varchar(20) [not null]
  longitude decimal(8,4) [not null]
  rashi varchar(20) [not null]
  degree_in_sign decimal(7,4) [not null]
  nakshatra varchar(30) [not null]
  pada tinyint [not null]
  created_at timestamp [not null, default: `CURRENT_TIMESTAMP`]
}

Table users {
  id int [pk, increment]
  name varchar(255) [not null]
  email varchar(255) [not null, unique]
  password_hash varchar(255)
  google_id varchar(255) [unique]
  avatar_url varchar(500)
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

