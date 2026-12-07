package com.mobappdev.spotfix.utils;

/**
 * All fixed values used across the app, in ONE place.
 * Data values (stored in Firestore) are lowercase; the user-facing labels live in strings.xml.
 */
public final class Constants {

    private Constants() {
    }

    // Report status (one-way: submitted -> in_progress -> completed)
    public static final String STATUS_SUBMITTED = "submitted";
    public static final String STATUS_IN_PROGRESS = "in_progress";
    public static final String STATUS_COMPLETED = "completed";

    // User roles
    public static final String ROLE_REPORTER = "reporter";
    public static final String ROLE_TECHNICIAN = "technician";

    // Urgency
    public static final String URGENCY_LOW = "low";
    public static final String URGENCY_MEDIUM = "medium";
    public static final String URGENCY_HIGH = "high";

    // Firestore collections (for Ray)
    public static final String COLLECTION_USERS = "users";
    public static final String COLLECTION_COMPLAINTS = "complaints";

    // Intent extras
    public static final String EXTRA_REPORT_ID = "extra_report_id";

    // Validation rules
    public static final int MIN_PASSWORD_LENGTH = 8;
    public static final int MIN_DESCRIPTION_LENGTH = 10;
    public static final long MAX_PHOTO_BYTES = 5L * 1024 * 1024; // 5 MB

    /** Returns the status that comes right after {@code status}, or null if there is none. */
    public static String nextStatus(String status) {
        if (STATUS_SUBMITTED.equals(status)) return STATUS_IN_PROGRESS;
        if (STATUS_IN_PROGRESS.equals(status)) return STATUS_COMPLETED;
        return null;
    }
}
