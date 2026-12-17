package com.training.management.common;

import org.springframework.http.HttpStatus;

import java.util.List;

public class DomainException extends RuntimeException {

    private final HttpStatus status;
    private final ErrorCode errorCode;
    private final List<ApiErrorResponse.FieldErrorDetail> details;

    public DomainException(HttpStatus status, ErrorCode errorCode, String message) {
        this(status, errorCode, message, List.of());
    }

    public DomainException(
            HttpStatus status,
            ErrorCode errorCode,
            String message,
            List<ApiErrorResponse.FieldErrorDetail> details
    ) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
        this.details = details == null ? List.of() : List.copyOf(details);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public List<ApiErrorResponse.FieldErrorDetail> getDetails() {
        return details;
    }
}
