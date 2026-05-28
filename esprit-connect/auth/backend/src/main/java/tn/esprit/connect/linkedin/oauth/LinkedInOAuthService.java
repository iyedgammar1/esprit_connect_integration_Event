package tn.esprit.connect.linkedin.oauth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;
import tn.esprit.connect.linkedin.oauth.dto.LinkedInTokenResponse;
import tn.esprit.connect.linkedin.oauth.dto.LinkedInUserInfo;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Service
public class LinkedInOAuthService {

    private static final Logger log = LoggerFactory.getLogger(LinkedInOAuthService.class);

    private static final String AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
    private static final String TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
    private static final String USERINFO_URL = "https://api.linkedin.com/v2/userinfo";
    private static final String SCOPE = "openid profile email";

    @Value("${app.linkedin.client-id}")
    private String clientId;

    @Value("${app.linkedin.client-secret}")
    private String clientSecret;

    @Value("${app.linkedin.redirect-uri}")
    private String redirectUri;

    private final RestClient restClient = RestClient.create();

    public String buildAuthorizationUrl(String state) {
        return UriComponentsBuilder.fromHttpUrl(AUTH_URL)
                .queryParam("response_type", "code")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", URLEncoder.encode(redirectUri, StandardCharsets.UTF_8))
                .queryParam("scope", URLEncoder.encode(SCOPE, StandardCharsets.UTF_8))
                .queryParam("state", state)
                .build(false)
                .toUriString();
    }

    public LinkedInTokenResponse exchangeCodeForToken(String code) {
        String body = "grant_type=authorization_code"
                + "&code=" + URLEncoder.encode(code, StandardCharsets.UTF_8)
                + "&redirect_uri=" + URLEncoder.encode(redirectUri, StandardCharsets.UTF_8)
                + "&client_id=" + URLEncoder.encode(clientId, StandardCharsets.UTF_8)
                + "&client_secret=" + URLEncoder.encode(clientSecret, StandardCharsets.UTF_8);

        return restClient.post()
                .uri(TOKEN_URL)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(body)
                .retrieve()
                .body(LinkedInTokenResponse.class);
    }

    public LinkedInUserInfo fetchUserInfo(String accessToken) {
        return restClient.get()
                .uri(USERINFO_URL)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .body(LinkedInUserInfo.class);
    }
}
