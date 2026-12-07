package com.mobappdev.spotfix.utils;

import android.util.Patterns;

/** Simple form checks. Each method returns true when the value is OK. */
public final class Validator {

    private Validator() {
    }

    public static boolean isEmpty(String value) {
        return value == null || value.trim().isEmpty();
    }

    public static boolean isValidEmail(String email) {
        return !isEmpty(email) && Patterns.EMAIL_ADDRESS.matcher(email.trim()).matches();
    }

    public static boolean isValidPassword(String password) {
        return password != null && password.length() >= Constants.MIN_PASSWORD_LENGTH;
    }

    public static boolean isValidDescription(String description) {
        return description != null && description.trim().length() >= Constants.MIN_DESCRIPTION_LENGTH;
    }

    public static boolean isAllowedPhotoType(String mimeType) {
        return "image/jpeg".equals(mimeType) || "image/jpg".equals(mimeType) || "image/png".equals(mimeType);
    }

    public static boolean isAllowedPhotoSize(long bytes) {
        return bytes > 0 && bytes <= Constants.MAX_PHOTO_BYTES;
    }
}
