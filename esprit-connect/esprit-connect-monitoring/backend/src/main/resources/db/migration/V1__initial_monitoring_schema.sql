CREATE TABLE IF NOT EXISTS app_users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(140) NOT NULL,
    role VARCHAR(30) NOT NULL,
    avatar_url VARCHAR(500),
    presence_status VARCHAR(20),
    location_city VARCHAR(120),
    location_country VARCHAR(120),
    location_label VARCHAR(120),
    location_address VARCHAR(500),
    location_latitude DOUBLE,
    location_longitude DOUBLE,
    PRIMARY KEY (id),
    CONSTRAINT uk_app_users_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS companies (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    name VARCHAR(180) NOT NULL,
    description VARCHAR(600),
    logo_url VARCHAR(500),
    PRIMARY KEY (id),
    CONSTRAINT uk_companies_name UNIQUE (name),
    CONSTRAINT fk_companies_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_companies_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS industries (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    name VARCHAR(180) NOT NULL,
    description VARCHAR(600),
    PRIMARY KEY (id),
    CONSTRAINT uk_industries_name UNIQUE (name),
    CONSTRAINT fk_industries_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_industries_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS job_functions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    name VARCHAR(180) NOT NULL,
    description VARCHAR(600),
    PRIMARY KEY (id),
    CONSTRAINT uk_job_functions_name UNIQUE (name),
    CONSTRAINT fk_job_functions_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_job_functions_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentor_profiles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    user_id BIGINT NOT NULL,
    company_id BIGINT NOT NULL,
    industry_id BIGINT NOT NULL,
    job_function_id BIGINT NOT NULL,
    job_title VARCHAR(160) NOT NULL,
    biography VARCHAR(2000),
    field_of_study VARCHAR(160),
    degree VARCHAR(160),
    graduation_year VARCHAR(40),
    institution_program VARCHAR(240),
    other_education_degree VARCHAR(160),
    other_education_graduation_year VARCHAR(40),
    phone VARCHAR(40),
    address VARCHAR(300),
    latitude DOUBLE,
    longitude DOUBLE,
    available BIT(1) NOT NULL,
    match_percentage INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_mentor_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_mentor_profiles_user FOREIGN KEY (user_id) REFERENCES app_users(id),
    CONSTRAINT fk_mentor_profiles_company FOREIGN KEY (company_id) REFERENCES companies(id),
    CONSTRAINT fk_mentor_profiles_industry FOREIGN KEY (industry_id) REFERENCES industries(id),
    CONSTRAINT fk_mentor_profiles_job_function FOREIGN KEY (job_function_id) REFERENCES job_functions(id),
    CONSTRAINT fk_mentor_profiles_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_mentor_profiles_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentor_profile_skills (
    mentor_profile_id BIGINT NOT NULL,
    skill VARCHAR(120),
    INDEX idx_mentor_profile_skills_profile (mentor_profile_id),
    CONSTRAINT fk_mentor_profile_skills_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    user_id BIGINT NOT NULL,
    max_mentees INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_mentoring_settings_user UNIQUE (user_id),
    CONSTRAINT fk_mentoring_settings_user FOREIGN KEY (user_id) REFERENCES app_users(id),
    CONSTRAINT fk_mentoring_settings_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_mentoring_settings_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_offer_help (
    settings_id BIGINT NOT NULL,
    option_name VARCHAR(80),
    INDEX idx_offer_help_settings (settings_id),
    CONSTRAINT fk_offer_help_settings FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_seek_help (
    settings_id BIGINT NOT NULL,
    option_name VARCHAR(80),
    INDEX idx_seek_help_settings (settings_id),
    CONSTRAINT fk_seek_help_settings FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_offer_mentoring (
    settings_id BIGINT NOT NULL,
    goal_name VARCHAR(80),
    INDEX idx_offer_mentoring_settings (settings_id),
    CONSTRAINT fk_offer_mentoring_settings FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentoring_settings_seek_mentoring (
    settings_id BIGINT NOT NULL,
    goal_name VARCHAR(80),
    INDEX idx_seek_mentoring_settings (settings_id),
    CONSTRAINT fk_seek_mentoring_settings FOREIGN KEY (settings_id) REFERENCES mentoring_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentorship_requests (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    mentor_profile_id BIGINT NOT NULL,
    requester_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL,
    message VARCHAR(1200),
    requested_at DATETIME(6) NOT NULL,
    responded_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_mentorship_requests_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id),
    CONSTRAINT fk_mentorship_requests_requester FOREIGN KEY (requester_id) REFERENCES app_users(id),
    CONSTRAINT fk_mentorship_requests_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_mentorship_requests_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mentorship_relationships (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    request_id BIGINT NOT NULL,
    mentor_profile_id BIGINT NOT NULL,
    mentee_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    notes VARCHAR(1200),
    PRIMARY KEY (id),
    CONSTRAINT uk_mentorship_relationships_request UNIQUE (request_id),
    CONSTRAINT fk_relationships_request FOREIGN KEY (request_id) REFERENCES mentorship_requests(id),
    CONSTRAINT fk_relationships_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id),
    CONSTRAINT fk_relationships_mentee FOREIGN KEY (mentee_id) REFERENCES app_users(id),
    CONSTRAINT fk_relationships_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_relationships_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matching_scores (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    user_id BIGINT NOT NULL,
    mentor_profile_id BIGINT NOT NULL,
    score INT NOT NULL,
    recommended BIT(1) NOT NULL,
    calculated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_matching_user_profile UNIQUE (user_id, mentor_profile_id),
    CONSTRAINT fk_matching_scores_user FOREIGN KEY (user_id) REFERENCES app_users(id),
    CONSTRAINT fk_matching_scores_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id),
    CONSTRAINT fk_matching_scores_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_matching_scores_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id),
    INDEX idx_matching_user (user_id),
    INDEX idx_matching_profile (mentor_profile_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matching_score_reasons (
    matching_score_id BIGINT NOT NULL,
    reason VARCHAR(300),
    INDEX idx_matching_score_reasons_score (matching_score_id),
    CONSTRAINT fk_matching_score_reasons_score FOREIGN KEY (matching_score_id) REFERENCES matching_scores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS direct_conversations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    participant_one_id BIGINT NOT NULL,
    participant_two_id BIGINT NOT NULL,
    last_message_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_direct_conversations_one FOREIGN KEY (participant_one_id) REFERENCES app_users(id),
    CONSTRAINT fk_direct_conversations_two FOREIGN KEY (participant_two_id) REFERENCES app_users(id),
    INDEX idx_conversation_participant_one (participant_one_id),
    INDEX idx_conversation_participant_two (participant_two_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS direct_messages (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    conversation_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    recipient_id BIGINT NOT NULL,
    body VARCHAR(4000) NOT NULL,
    attachment_name VARCHAR(260),
    attachment_content_type VARCHAR(120),
    attachment_data LONGBLOB,
    read_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_direct_messages_conversation FOREIGN KEY (conversation_id) REFERENCES direct_conversations(id),
    CONSTRAINT fk_direct_messages_sender FOREIGN KEY (sender_id) REFERENCES app_users(id),
    CONSTRAINT fk_direct_messages_recipient FOREIGN KEY (recipient_id) REFERENCES app_users(id),
    INDEX idx_direct_message_conversation (conversation_id),
    INDEX idx_direct_message_sender (sender_id),
    INDEX idx_direct_message_recipient (recipient_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    type VARCHAR(40) NOT NULL,
    sender_user_id BIGINT NOT NULL,
    receiver_user_id BIGINT NOT NULL,
    sender_name VARCHAR(160),
    receiver_name VARCHAR(160),
    title VARCHAR(180) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    status VARCHAR(20) NOT NULL,
    action_url VARCHAR(500),
    metadata TEXT,
    follow_request_status VARCHAR(20),
    read_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_sender FOREIGN KEY (sender_user_id) REFERENCES app_users(id),
    CONSTRAINT fk_notifications_receiver FOREIGN KEY (receiver_user_id) REFERENCES app_users(id),
    INDEX idx_notification_receiver_status (receiver_user_id, status),
    INDEX idx_notification_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_invitations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    created_by_id BIGINT,
    updated_by_id BIGINT,
    sender_id BIGINT NOT NULL,
    recipient_id BIGINT NOT NULL,
    mentor_profile_id BIGINT,
    from_date_time DATETIME(6) NOT NULL,
    to_date_time DATETIME(6) NOT NULL,
    timezone VARCHAR(80) NOT NULL,
    meeting_type VARCHAR(30) NOT NULL,
    topic VARCHAR(250),
    body_html TEXT,
    status VARCHAR(30) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_schedule_sender FOREIGN KEY (sender_id) REFERENCES app_users(id),
    CONSTRAINT fk_schedule_recipient FOREIGN KEY (recipient_id) REFERENCES app_users(id),
    CONSTRAINT fk_schedule_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id),
    CONSTRAINT fk_schedule_created_by FOREIGN KEY (created_by_id) REFERENCES app_users(id),
    CONSTRAINT fk_schedule_updated_by FOREIGN KEY (updated_by_id) REFERENCES app_users(id),
    INDEX idx_schedule_sender (sender_id),
    INDEX idx_schedule_recipient (recipient_id),
    INDEX idx_schedule_mentor_profile (mentor_profile_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_interactions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    actor_id BIGINT NOT NULL,
    target_user_id BIGINT,
    target_mentor_profile_id BIGINT,
    type VARCHAR(60) NOT NULL,
    summary VARCHAR(300) NOT NULL,
    metadata VARCHAR(2000),
    occurred_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_user_interactions_actor FOREIGN KEY (actor_id) REFERENCES app_users(id),
    CONSTRAINT fk_user_interactions_target_user FOREIGN KEY (target_user_id) REFERENCES app_users(id),
    CONSTRAINT fk_user_interactions_target_profile FOREIGN KEY (target_mentor_profile_id) REFERENCES mentor_profiles(id),
    INDEX idx_interaction_actor (actor_id),
    INDEX idx_interaction_target_user (target_user_id),
    INDEX idx_interaction_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS video_call_sessions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    initiator_id BIGINT NOT NULL,
    recipient_id BIGINT NOT NULL,
    mentor_profile_id BIGINT,
    meeting_id VARCHAR(120) NOT NULL,
    display_name VARCHAR(120),
    status VARCHAR(30) NOT NULL,
    started_at DATETIME(6),
    ended_at DATETIME(6),
    duration_seconds INT,
    PRIMARY KEY (id),
    CONSTRAINT fk_video_calls_initiator FOREIGN KEY (initiator_id) REFERENCES app_users(id),
    CONSTRAINT fk_video_calls_recipient FOREIGN KEY (recipient_id) REFERENCES app_users(id),
    CONSTRAINT fk_video_calls_profile FOREIGN KEY (mentor_profile_id) REFERENCES mentor_profiles(id),
    INDEX idx_video_call_initiator (initiator_id),
    INDEX idx_video_call_recipient (recipient_id),
    INDEX idx_video_call_mentor_profile (mentor_profile_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
