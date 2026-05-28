package com.esprit.connect.monitoring.config;

import com.esprit.connect.monitoring.websocket.VideoCallSignalingHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private final VideoCallSignalingHandler videoCallSignalingHandler;

    public WebSocketConfig(VideoCallSignalingHandler videoCallSignalingHandler) {
        this.videoCallSignalingHandler = videoCallSignalingHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(videoCallSignalingHandler, "/ws/monitoring/video-signaling")
                .setAllowedOrigins(
                        "http://localhost:4200",
                        "http://127.0.0.1:4200",
                        "http://localhost:4201",
                        "http://127.0.0.1:4201",
                        "http://localhost:4202",
                        "http://127.0.0.1:4202",
                        "http://localhost:4203",
                        "http://127.0.0.1:4203",
                        "http://localhost:4204",
                        "http://127.0.0.1:4204"
                );
    }
}
