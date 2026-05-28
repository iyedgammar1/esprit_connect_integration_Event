package tn.esprit.connect.linkedin;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import tn.esprit.connect.linkedin.dto.*;

@RestController
@RequestMapping("/auth/linkedin")
public class LinkedInAuthController {

    private final LinkedInAuthService linkedInAuthService;

    public LinkedInAuthController(LinkedInAuthService linkedInAuthService) {
        this.linkedInAuthService = linkedInAuthService;
    }

    @PostMapping("/login")
    public LinkedInMessageResponse login(@Valid @RequestBody LinkedInLoginRequest request) {
        return linkedInAuthService.login(request);
    }

    @PostMapping("/forgot-password")
    public LinkedInForgotPasswordResponse forgotPassword(@Valid @RequestBody LinkedInEmailRequest request) {
        return linkedInAuthService.requestResetCode(request);
    }

    @PostMapping("/verify-code")
    public LinkedInVerifyCodeResponse verifyCode(@Valid @RequestBody LinkedInVerifyCodeRequest request) {
        return linkedInAuthService.verifyCode(request);
    }

    @PostMapping("/reset-password")
    public LinkedInMessageResponse resetPassword(@Valid @RequestBody LinkedInResetPasswordRequest request) {
        return linkedInAuthService.resetPassword(request);
    }
}
