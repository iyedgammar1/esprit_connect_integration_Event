CREATE DATABASE IF NOT EXISTS esprit_connect_monitoring
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE esprit_connect_monitoring;

CREATE TABLE IF NOT EXISTS app_users (
  id BIGINT NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(140) NOT NULL,
  role VARCHAR(30) NOT NULL,
  avatar_url VARCHAR(500),
  location_city VARCHAR(120),
  location_country VARCHAR(120),
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_app_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS companies (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(600),
  logo_url VARCHAR(500),
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_companies_name (name),
  CONSTRAINT fk_companies_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_companies_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS industries (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(600),
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_industries_name (name),
  CONSTRAINT fk_industries_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_industries_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS job_functions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(600),
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_job_functions_name (name),
  CONSTRAINT fk_job_functions_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_job_functions_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentor_profiles (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  company_id BIGINT NOT NULL,
  industry_id BIGINT NOT NULL,
  job_function_id BIGINT NOT NULL,
  job_title VARCHAR(160) NOT NULL,
  biography VARCHAR(2000),
  phone VARCHAR(40),
  address VARCHAR(300),
  latitude DOUBLE,
  longitude DOUBLE,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  match_percentage INT NOT NULL DEFAULT 42,
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_mentor_profiles_user (user_id),
  KEY idx_mentor_profiles_company (company_id),
  KEY idx_mentor_profiles_industry (industry_id),
  KEY idx_mentor_profiles_job_function (job_function_id),
  CONSTRAINT fk_mentor_profiles_user FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE,
  CONSTRAINT fk_mentor_profiles_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_mentor_profiles_industry FOREIGN KEY (industry_id) REFERENCES industries(id),
  CONSTRAINT fk_mentor_profiles_job_function FOREIGN KEY (job_function_id) REFERENCES job_functions(id),
  CONSTRAINT fk_mentor_profiles_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_mentor_profiles_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentor_profile_skills (
  mentor_profile_id BIGINT NOT NULL,
  skill VARCHAR(120),
  KEY idx_mentor_profile_skills_profile (mentor_profile_id),
  UNIQUE KEY uk_mentor_profile_skill (mentor_profile_id, skill),
  CONSTRAINT fk_mentor_profile_skills_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  max_mentees INT NOT NULL DEFAULT 1,
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_mentoring_settings_user (user_id),
  CONSTRAINT fk_mentoring_settings_user FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE,
  CONSTRAINT fk_mentoring_settings_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_mentoring_settings_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_offer_help (
  settings_id BIGINT NOT NULL,
  option_name VARCHAR(80),
  KEY idx_settings_offer_help (settings_id),
  UNIQUE KEY uk_settings_offer_help (settings_id, option_name),
  CONSTRAINT fk_settings_offer_help FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_seek_help (
  settings_id BIGINT NOT NULL,
  option_name VARCHAR(80),
  KEY idx_settings_seek_help (settings_id),
  UNIQUE KEY uk_settings_seek_help (settings_id, option_name),
  CONSTRAINT fk_settings_seek_help FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_offer_mentoring (
  settings_id BIGINT NOT NULL,
  goal_name VARCHAR(80),
  KEY idx_settings_offer_mentoring (settings_id),
  UNIQUE KEY uk_settings_offer_mentoring (settings_id, goal_name),
  CONSTRAINT fk_settings_offer_mentoring FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_seek_mentoring (
  settings_id BIGINT NOT NULL,
  goal_name VARCHAR(80),
  KEY idx_settings_seek_mentoring (settings_id),
  UNIQUE KEY uk_settings_seek_mentoring (settings_id, goal_name),
  CONSTRAINT fk_settings_seek_mentoring FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentorship_requests (
  id BIGINT NOT NULL AUTO_INCREMENT,
  mentor_profile_id BIGINT NOT NULL,
  requester_id BIGINT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  message VARCHAR(1200),
  requested_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  responded_at DATETIME(6),
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_requests_mentor (mentor_profile_id),
  KEY idx_requests_requester (requester_id),
  CONSTRAINT fk_requests_mentor FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_requests_requester FOREIGN KEY (requester_id) REFERENCES app_users(id) ON DELETE CASCADE,
  CONSTRAINT fk_requests_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_requests_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentorship_relationships (
  id BIGINT NOT NULL AUTO_INCREMENT,
  request_id BIGINT NOT NULL,
  mentor_profile_id BIGINT NOT NULL,
  mentee_id BIGINT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  start_date DATE NOT NULL,
  end_date DATE,
  notes VARCHAR(1200),
  created_by_id BIGINT,
  updated_by_id BIGINT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_relationship_request (request_id),
  CONSTRAINT fk_relationship_request FOREIGN KEY (request_id) REFERENCES mentorship_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_relationship_mentor FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_relationship_mentee FOREIGN KEY (mentee_id) REFERENCES app_users(id) ON DELETE CASCADE,
  CONSTRAINT fk_relationship_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_relationship_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO app_users (id, first_name, last_name, email, role, location_city, location_country, created_at, updated_at) VALUES
  (1, 'Admin', 'Esprit', 'admin@esprit.tn', 'ADMIN', 'Tunis', 'Tunisie', NOW(6), NOW(6)),
  (2, 'Khalil', 'Belhedi', 'khalil.belhedi@esprit.tn', 'ALUMNI', 'Tunis', 'Tunisie', NOW(6), NOW(6)),
  (3, 'Eya', 'Rahmouni', 'eya.rahmouni@esprit.tn', 'ALUMNI', 'Tunis', 'Tunisie', NOW(6), NOW(6)),
  (4, 'Fedi', 'Mouelhi', 'fedi.mouelhi@esprit.tn', 'ALUMNI', 'Tunis', 'Tunisie', NOW(6), NOW(6)),
  (5, 'Yasmine', 'Ben Ali', 'yasmine.benali@esprit.tn', 'STUDENT', 'Tunis', 'Tunisie', NOW(6), NOW(6));

INSERT IGNORE INTO companies (id, name, description, created_by_id, updated_by_id, created_at, updated_at) VALUES
  (1, "ESPRIT (Ecole Superieure Privee d'Ingenierie et de Technologies)", 'Ecole d''ingenierie et technologies', 1, 1, NOW(6), NOW(6)),
  (2, 'Esprit', 'Honoris United Universities', 1, 1, NOW(6), NOW(6)),
  (3, 'Esprit School of Business', 'Business school', 1, 1, NOW(6), NOW(6));

INSERT IGNORE INTO industries (id, name, description, created_by_id, updated_by_id, created_at, updated_at) VALUES
  (1, 'Computer Software', 'Developpement logiciel', 1, 1, NOW(6), NOW(6)),
  (2, 'Information Technology and Services', 'Services IT', 1, 1, NOW(6), NOW(6)),
  (3, 'Computer & Network Security', 'Securite reseau', 1, 1, NOW(6), NOW(6));

INSERT IGNORE INTO job_functions (id, name, description, created_by_id, updated_by_id, created_at, updated_at) VALUES
  (1, 'Engineering', 'Software engineering', 1, 1, NOW(6), NOW(6)),
  (2, 'Information Technology', 'Infrastructure et IT', 1, 1, NOW(6), NOW(6)),
  (3, 'Consulting', 'Conseil', 1, 1, NOW(6), NOW(6)),
  (4, 'Education', 'Formation et enseignement', 1, 1, NOW(6), NOW(6)),
  (5, 'Business Development', 'Developpement business', 1, 1, NOW(6), NOW(6));

INSERT IGNORE INTO mentor_profiles (id, user_id, company_id, industry_id, job_function_id, job_title, biography, phone, address, latitude, longitude, available, match_percentage, created_by_id, updated_by_id, created_at, updated_at) VALUES
  (1, 2, 1, 1, 1, 'Software Engineer', 'Mentor alumni disponible pour aider les etudiants Esprit a preparer leurs entretiens.', '+216 00 000 000', 'Tunis, Tunisie', 36.8065, 10.1815, TRUE, 42, 1, 1, NOW(6), NOW(6)),
  (2, 3, 2, 2, 2, 'IT Consultant', 'Accompagnement sur les choix de carriere IT et les stages.', '+216 00 000 000', 'Tunis, Tunisie', 36.8065, 10.1815, TRUE, 42, 1, 1, NOW(6), NOW(6)),
  (3, 4, 3, 3, 3, 'Cybersecurity Consultant', 'Conseils en cybersecurite, reseaux et certification.', '+216 00 000 000', 'Tunis, Tunisie', 36.8065, 10.1815, TRUE, 42, 1, 1, NOW(6), NOW(6));

INSERT IGNORE INTO mentor_profile_skills (mentor_profile_id, skill) VALUES
  (1, 'Java'), (1, 'Spring Boot'), (1, 'Angular'),
  (2, 'Cloud'), (2, 'ITSM'), (2, 'Agile'),
  (3, 'Security'), (3, 'Networks'), (3, 'Audit');

INSERT IGNORE INTO mentoring_settings (id, user_id, max_mentees, created_by_id, updated_by_id, created_at, updated_at) VALUES
  (1, 2, 1, 1, 1, NOW(6), NOW(6));

INSERT IGNORE INTO mentoring_settings_offer_help (settings_id, option_name) VALUES
  (1, 'INTRODUCTION_TO_CONNECTIONS'), (1, 'ANSWER_INDUSTRY_QUESTIONS'), (1, 'OPEN_DOORS_AT_WORKPLACE'), (1, 'MEET_FOR_COFFEE');

INSERT IGNORE INTO mentoring_settings_seek_help (settings_id, option_name) VALUES
  (1, 'INTRODUCTION_TO_CONNECTIONS'), (1, 'ANSWER_INDUSTRY_QUESTIONS'), (1, 'OPEN_DOORS_AT_WORKPLACE'), (1, 'MEET_FOR_COFFEE');

INSERT IGNORE INTO mentoring_settings_offer_mentoring (settings_id, goal_name) VALUES
  (1, 'MENTOR_YOUNG_PROFESSIONAL'), (1, 'MENTOR_STUDENT'), (1, 'CAREER_ADVICE'), (1, 'RESUME_REVIEW'), (1, 'INTERNSHIP');

INSERT IGNORE INTO mentoring_settings_seek_mentoring (settings_id, goal_name) VALUES
  (1, 'MENTOR_YOUNG_PROFESSIONAL'), (1, 'MENTOR_STUDENT'), (1, 'CAREER_ADVICE'), (1, 'RESUME_REVIEW'), (1, 'INTERNSHIP');
