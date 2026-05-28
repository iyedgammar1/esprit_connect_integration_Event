package tn.esprit.connect.verification;

import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;

@Service
public class CardOcrService {

    private static final Logger log = LoggerFactory.getLogger(CardOcrService.class);

    @Value("${app.verification.mock-ocr:false}")
    private boolean mockOcr;

    @Value("${app.verification.tesseract-data-path:}")
    private String tessDataPath;

    @Value("${app.verification.tesseract-language:fra+eng}")
    private String tessLanguage;

    public String extractText(MultipartFile file) throws IOException, TesseractException {
        try (InputStream in = file.getInputStream()) {
            BufferedImage image = ImageIO.read(in);
            if (image == null) {
                throw new IOException("Image illisible");
            }
            if (mockOcr) {
                return mockExtractPlaceholder(file.getOriginalFilename());
            }
            Tesseract tesseract = new Tesseract();
            if (tessDataPath != null && !tessDataPath.isBlank()) {
                tesseract.setDatapath(tessDataPath);
            }
            tesseract.setLanguage(tessLanguage);
            return tesseract.doOCR(image);
        } catch (UnsatisfiedLinkError | NoClassDefFoundError e) {
            log.warn("Tesseract native libs unavailable, falling back to mock OCR: {}", e.getMessage());
            return mockExtractPlaceholder(file.getOriginalFilename());
        }
    }

    /**
     * Mock OCR for dev without Tesseract — returns minimal text so validation fails unless
     * paired with real images in integration tests. Production must set mock-ocr=false.
     */
    private String mockExtractPlaceholder(String filename) {
        log.debug("Mock OCR for {}", filename);
        return "";
    }
}
