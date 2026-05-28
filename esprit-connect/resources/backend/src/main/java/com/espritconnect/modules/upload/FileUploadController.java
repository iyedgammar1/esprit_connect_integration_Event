package com.espritconnect.modules.upload;

import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.*;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/files")
@PreAuthorize("isAuthenticated()")
public class FileUploadController {

    private static final Set<String> ALLOWED_TYPES = Set.of(
            // Documents
            "application/pdf",
            "text/plain",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            // Images (couverture de dossier)
            "image/png",
            "image/jpeg",
            "image/jpg",
            "image/gif",
            "image/webp",
            "image/svg+xml"
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            // Documents
            ".pdf", ".txt", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx",
            // Images
            ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"
    );

    private static final Set<String> IMAGE_EXTENSIONS = Set.of(
            ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"
    );

    @Value("${app.upload.dir}")
    private String uploadDir;

    @Value("${app.upload.base-url}")
    private String baseUrl;

    @PostMapping("/upload")
    public ResponseEntity<Map<String, String>> upload(@RequestParam("file") MultipartFile file) {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Le fichier est vide."));
        }

        String originalName = file.getOriginalFilename() != null
                ? file.getOriginalFilename() : "file";
        String ext = originalName.contains(".")
                ? originalName.substring(originalName.lastIndexOf('.')).toLowerCase()
                : "";

        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Format non autorisé. Formats acceptés : PDF, TXT, DOC(X), PPT(X), XLS(X), PNG, JPG, GIF, WEBP, SVG"));
        }

        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank()
                && !ALLOWED_TYPES.contains(contentType)
                && !contentType.startsWith("text/")
                && !contentType.startsWith("image/")) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Type MIME non autorisé : " + contentType));
        }

        try {
            Path dir = Paths.get(uploadDir);
            Files.createDirectories(dir);

            String storedName = UUID.randomUUID() + ext;
            Path target = dir.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = baseUrl.endsWith("/")
                    ? baseUrl + storedName
                    : baseUrl + "/" + storedName;

            log.info("Fichier téléchargé : {} → {}", originalName, target);

            Map<String, String> response = new HashMap<>();
            response.put("url",          fileUrl);
            response.put("originalName", originalName);
            response.put("storedName",   storedName);
            response.put("size",         String.valueOf(file.getSize()));
            response.put("type",         ext.replace(".", "").toUpperCase());

            // Génération de la couverture :
            //  - PDF  → rendu de la 1ère page en PNG
            //  - Image → l'image elle-même sert de couverture
            if (IMAGE_EXTENSIONS.contains(ext)) {
                response.put("coverUrl", fileUrl);
            } else if (".pdf".equals(ext)) {
                String coverName = generatePdfCover(target, dir);
                if (coverName != null) {
                    String coverUrl = baseUrl.endsWith("/")
                            ? baseUrl + coverName
                            : baseUrl + "/" + coverName;
                    response.put("coverUrl", coverUrl);
                }
            }

            return ResponseEntity.ok(response);

        } catch (IOException e) {
            log.error("Erreur I/O lors de l'enregistrement du fichier", e);
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Erreur serveur lors de l'enregistrement du fichier : " + e.getMessage()));
        } catch (Exception e) {
            log.error("Erreur inattendue lors de l'upload", e);
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Erreur upload : " + e.getClass().getSimpleName() + " - " + e.getMessage()));
        }
    }

    /**
     * Rend la première page du PDF en PNG et la sauvegarde à côté du fichier.
     * Retourne le nom du fichier image généré, ou null en cas d'erreur.
     */
    private String generatePdfCover(Path pdfFile, Path dir) {
        String coverName = pdfFile.getFileName().toString().replaceFirst("\\.pdf$", "") + "-cover.png";
        Path coverPath = dir.resolve(coverName);
        try (PDDocument document = Loader.loadPDF(pdfFile.toFile())) {
            if (document.getNumberOfPages() == 0) {
                log.warn("PDF sans page : {}", pdfFile);
                return null;
            }
            PDFRenderer renderer = new PDFRenderer(document);
            // 120 DPI = bon compromis qualité / taille
            BufferedImage image = renderer.renderImageWithDPI(0, 120, ImageType.RGB);
            ImageIO.write(image, "png", coverPath.toFile());
            log.info("Couverture PDF générée : {}", coverPath);
            return coverName;
        } catch (Exception e) {
            log.error("Impossible de générer la couverture PDF pour {}", pdfFile, e);
            return null;
        }
    }
}
