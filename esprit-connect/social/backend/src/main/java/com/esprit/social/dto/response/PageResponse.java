package com.esprit.social.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

/**
 * Wrapper générique pour les réponses paginées.
 */
@Data @Builder
public class PageResponse<T> {
    private List<T> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;
}
