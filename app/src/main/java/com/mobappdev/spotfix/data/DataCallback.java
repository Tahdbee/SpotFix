package com.mobappdev.spotfix.data;

import androidx.annotation.StringRes;

/**
 * Result of an async (Firebase-style) call.
 * Errors are passed as a string resource ID so all messages stay in strings.xml.
 */
public interface DataCallback<T> {

    void onSuccess(T result);

    void onError(@StringRes int messageRes);
}
