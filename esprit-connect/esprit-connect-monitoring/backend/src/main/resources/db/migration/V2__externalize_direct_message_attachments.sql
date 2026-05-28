ALTER TABLE direct_messages
    ADD COLUMN attachment_storage_path VARCHAR(500),
    ADD COLUMN attachment_size_bytes BIGINT;
