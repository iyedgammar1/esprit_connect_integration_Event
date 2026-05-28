package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.common.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class AttachmentStorageService {
    private final Path root;
    private final long maxSizeBytes;
    private final Set<String> allowedContentTypes;

    public AttachmentStorageService(
            @Value("${app.upload.attachments-dir:uploads/direct-message-attachments}") String attachmentsDir,
            @Value("${app.upload.max-attachment-size-bytes:5242880}") long maxSizeBytes,
            @Value("${app.upload.allowed-content-types:}") String allowedContentTypes) {
        this.root = Paths.get(attachmentsDir).toAbsolutePath().normalize();
        this.maxSizeBytes = maxSizeBytes;
        this.allowedContentTypes = Stream.of(allowedContentTypes.split(","))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .collect(Collectors.toSet());
    }

    public byte[] decodeAndValidate(String value, String contentType) {
        if (!StringUtils.hasText(value)) {
            return null;
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(value);
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException("La piece jointe est invalide.");
        }
        validate(bytes.length, contentType);
        return bytes;
    }

    public StoredAttachment store(Long messageId, String originalName, String contentType, byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            return null;
        }
        String safeName = sanitize(originalName);
        String extension = extensionOf(safeName);
        String storedName = messageId + "-" + UUID.randomUUID() + extension;
        try {
            Files.createDirectories(root);
            Path target = root.resolve(storedName).normalize();
            if (!target.startsWith(root)) {
                throw new BadRequestException("Nom de fichier invalide.");
            }
            Files.write(target, bytes);
            return new StoredAttachment(safeName, normalizeContentType(contentType), root.relativize(target).toString(), (long) bytes.length);
        } catch (IOException ex) {
            throw new BadRequestException("Impossible d'enregistrer la piece jointe.");
        }
    }

    public Resource load(String storagePath) {
        if (!StringUtils.hasText(storagePath)) {
            throw new BadRequestException("Piece jointe introuvable.");
        }
        Path target = root.resolve(storagePath).normalize();
        if (!target.startsWith(root) || !Files.exists(target)) {
            throw new BadRequestException("Piece jointe introuvable.");
        }
        return new PathResource(target);
    }

    private void validate(long size, String contentType) {
        if (size > maxSizeBytes) {
            throw new BadRequestException("La piece jointe depasse la taille maximale autorisee.");
        }
        String normalizedType = normalizeContentType(contentType);
        if (!allowedContentTypes.isEmpty() && !allowedContentTypes.contains(normalizedType)) {
            throw new BadRequestException("Type de piece jointe non autorise: " + normalizedType);
        }
    }

    private String normalizeContentType(String contentType) {
        return StringUtils.hasText(contentType) ? contentType.trim().toLowerCase() : "application/octet-stream";
    }

    private String sanitize(String name) {
        String value = StringUtils.hasText(name) ? name.trim() : "attachment";
        return value.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    private String extensionOf(String name) {
        int index = name.lastIndexOf('.');
        if (index < 0 || index == name.length() - 1) {
            return "";
        }
        String extension = name.substring(index);
        return extension.length() > 16 ? "" : extension;
    }

    public record StoredAttachment(String fileName, String contentType, String storagePath, Long sizeBytes) {}
}
