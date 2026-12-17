package com.training.management.common;

import java.time.Instant;
import java.util.List;

public record ApiErrorResponse(
        Instant timestamp,
        int status,
        ErrorCode error,
        String message,
        List<FieldErrorDetail> details
) {
    public ApiErrorResponse {
        details = details == null ? List.of() : List.copyOf(details);
    }

    public static ApiErrorResponse of(Instant timestamp, int status, ErrorCode code, String message) {
        return new ApiErrorResponse(timestamp, status, code, message, List.of());
    }

    public static ApiErrorResponse of(
            Instant timestamp,
            int status,
            ErrorCode code,
            String message,
            List<FieldErrorDetail> details
    ) {
        return new ApiErrorResponse(timestamp, status, code, message, details);
    }

    public record FieldErrorDetail(String field, String message) {
    }
}
