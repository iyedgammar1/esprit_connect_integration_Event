package com.esprit.connect.monitoring.service;

import com.esprit.connect.monitoring.dto.VideoCallEndRequest;
import com.esprit.connect.monitoring.dto.VideoCallRequest;
import com.esprit.connect.monitoring.dto.VideoCallResponse;

import java.util.List;

public interface VideoCallService {
    List<VideoCallResponse> findHistoryWithContact(Long contactUserId);
    List<VideoCallResponse> findHistoryWithContact(Long contactUserId, int page, int size);
    List<VideoCallResponse> findMyHistory();
    List<VideoCallResponse> findMyHistory(int page, int size);
    VideoCallResponse findById(Long id);
    VideoCallResponse start(VideoCallRequest request);
    VideoCallResponse join(Long id);
    VideoCallResponse end(Long id, VideoCallEndRequest request);
    VideoCallResponse cancel(Long id);
}
