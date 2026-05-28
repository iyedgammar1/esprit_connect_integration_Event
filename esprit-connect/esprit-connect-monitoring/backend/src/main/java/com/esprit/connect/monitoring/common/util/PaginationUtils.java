package com.esprit.connect.monitoring.common.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public final class PaginationUtils {
    private static final int DEFAULT_SIZE = 50;
    private static final int MAX_SIZE = 100;

    private PaginationUtils() {
    }

    public static Pageable page(int page, int size) {
        return PageRequest.of(safePage(page), safeSize(size));
    }

    public static Pageable page(int page, int size, Sort sort) {
        return PageRequest.of(safePage(page), safeSize(size), sort);
    }

    public static int safePage(int page) {
        return Math.max(page, 0);
    }

    public static int safeSize(int size) {
        if (size <= 0) {
            return DEFAULT_SIZE;
        }
        return Math.min(size, MAX_SIZE);
    }
}
